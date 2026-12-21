# Контракт API

База: `/api` (в режиме `real` префикс `VITE_API_URL`). Формат: JSON, UTF-8. Деньги: целые числа в копейках. Валюта: `RUB`.

## GET /api/orders/:number
Заявка покупателя.

Ответ `200`:
```json
{
  "number": "853933",
  "currency": "RUB",
  "stage": {
    "code": "partially_quoted",
    "title": "Предложение готово частично",
    "description": "Подобрана часть позиций, по остальным подбор продолжается.",
    "next": "Подберём оставшиеся позиции, итог может измениться.",
    "actionRequired": false,
    "actionText": null,
    "steps": [
      { "code": "received", "title": "Заявка получена", "state": "done" },
      { "code": "sourcing", "title": "Подбор товаров", "state": "done" },
      { "code": "partially_quoted", "title": "Предложение готово частично", "state": "current" },
      { "code": "needs_decision", "title": "Ваше решение", "state": "upcoming" },
      { "code": "in_fulfilment", "title": "Отгрузка", "state": "upcoming" }
    ]
  },
  "payment": { "status": "unpaid", "title": "Ожидает оплаты" },
  "payer": {
    "name": "ООО Учебный покупатель",
    "inn": "0000000000",
    "kpp": "000000000",
    "address": "Учебный адрес, дом 0",
    "email": "buyer@example.com",
    "isFictional": true,
    "note": "Вымышленные учебные реквизиты. Не для реальных платежей."
  },
  "invoice": {
    "number": "DEMO-853933",
    "isPreliminary": true,
    "isTraining": true,
    "coversItems": 9,
    "totalItems": 10,
    "note": "Учебный счёт. Не для реальных платежей."
  },
  "items": [
    {
      "id": 1,
      "status": "matched",
      "clientName": "Труба НПВХ для наружной канализации SN4 Ду110, 3 м",
      "quantity": 8,
      "unit": "шт.",
      "proposal": {
        "supplierName": "Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм",
        "supplierSku": "DEMO-001",
        "unitPriceKopecks": 203800,
        "lineTotalKopecks": 1630400,
        "shippingEta": "2-3 рабочих дня после оплаты"
      }
    },
    {
      "id": 10,
      "status": "pending",
      "clientName": "Тройник DN160/110 45°",
      "quantity": 4,
      "unit": "шт.",
      "proposal": null,
      "statusNote": "Подбираем у поставщиков. Цену и срок сообщим, когда подберём."
    }
  ],
  "summary": {
    "totalItems": 10,
    "quotedItems": 9,
    "totalKopecks": 13178600,
    "isFinal": false,
    "note": "Итог по 9 из 10 позициям. Позиция 10 ещё в подборе, итог может измениться."
  }
}
```

Поля:
- `stage.steps[].state`: `done` | `current` | `upcoming`.
- `payment.status`: `not_invoiced` | `unpaid` | `paid`.
- `invoice`: `null`, пока счёт не выставлен (этапы 1–2).
- `items[].status`: `matched` | `pending` | `unavailable`.
- `items[].proposal`: `null`, если позиция не `matched`. Внутри все поля обязательны.
- `summary.totalKopecks`: `null`, пока итог не рассчитан (этапы 1–2). **Не `0`.**
- Инварианты: `totalKopecks` = сумма `lineTotalKopecks` по `matched`; `lineTotalKopecks` = `quantity × unitPriceKopecks`; `quotedItems` = число `matched`.

## GET /api/orders/:number/invoice
PDF-счёт. Ответ `200`: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="invoice-DEMO-853933.pdf"`, тело — файл.
Требует авторизации (в моке принимается любой `Authorization: Bearer ...`; клиент отправляет `Bearer demo-token`).

## Ошибки
Формат тела:
```json
{ "error": { "code": "order_not_found", "message": "Заявка не найдена" } }
```

| HTTP | `code` | Когда |
|---|---|---|
| 401 | `unauthorized` | нет или недействительный токен |
| 403 | `forbidden` | заявка принадлежит другому покупателю |
| 404 | `order_not_found` | заявки нет (мок знает только `853933`) |
| 409 | `invoice_not_ready` | счёт ещё не выставлен (`invoice: null`) |
| 500 | `internal_error` | сбой сервера |
| 504 | `timeout` | сервер не ответил вовремя (имитируется в демо) |

## Демо-режим (только `VITE_DEMO=true` / мок)
- Заголовок запроса `X-Demo-Stage: received | sourcing | partially_quoted | needs_decision | in_fulfilment` задаёт этап. По умолчанию `partially_quoted`.
- Заголовок `X-Demo-Fail: 404 | 500 | timeout` имитирует ошибку.
- Реальный бэкенд эти заголовки не знает и игнорирует.
- Страница в обычном режиме эти заголовки не отправляет; их добавляет только `DemoPanel` через общий клиент.

## Соответствие исходным данным
`materials/order.json` → ответ мока: `items[i]` разбирается на запрос клиента (`clientName`, `quantity`, `unit`) и `proposal` (`supplierName`, `supplierSku`, цена, сумма, срок); `processedCount/totalCount/totalKopecks` → `summary`; `invoice.url/filename` → не отдаётся клиенту, URL строится из номера заявки.
