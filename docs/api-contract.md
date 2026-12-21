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
    "code": "sourcing",
    "title": "Подбираем товары",
    "description": "Часть позиций уже подобрана, по остальным подбор продолжается.",
    "next": "Пока не обработаны все позиции, мы остаёмся на этом этапе.",
    "actionRequired": false,
    "actionText": null,
    "steps": [
      { "code": "received", "title": "Заявка получена", "state": "done", "note": null },
      { "code": "sourcing", "title": "Подбор товаров", "state": "current", "note": "Подобрано 9 из 10. Ищем оставшуюся позицию." },
      { "code": "clarification", "title": "Уточнение", "state": "upcoming", "note": null },
      { "code": "payment", "title": "Оплата", "state": "upcoming", "note": null },
      { "code": "fulfilment", "title": "Отгрузка", "state": "upcoming", "note": null }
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
      },
      "statusNote": null,
      "actions": []
    },
    {
      "id": 10,
      "status": "pending",
      "clientName": "Тройник DN160/110 45°",
      "quantity": 4,
      "unit": "шт.",
      "proposal": null,
      "statusNote": "Подбираем у поставщиков. Цену и срок сообщим, когда подберём.",
      "actions": []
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
- `stage.code` и `steps[].code`: `received` | `sourcing` | `clarification` | `payment` | `fulfilment`.
- `stage.steps[].state`: `done` | `current` | `upcoming`; `note` — короткое пояснение только у текущего этапа, у остальных `null`.
- `payment.status`: `not_invoiced` | `unpaid` | `paid`.
- `invoice`: `null`, пока счёт не выставлен (этапы 1–2).
- `items[].status`: `matched` | `pending` | `unavailable` (подобрать не удалось) | `excluded` (исключена по решению покупателя).
- `items[].actions`: действия, которые сервер разрешает покупателю над позицией: `exclude`, `discuss_replacement`. Страница показывает кнопки только для перечисленных.
- `items[].proposal`: `null`, если позиция не `matched`. Внутри все поля обязательны.
- `summary.totalKopecks`: `null`, пока итог не рассчитан (этапы 1–2). **Не `0`.**
- Инварианты: `totalKopecks` = сумма `lineTotalKopecks` по `matched`; `lineTotalKopecks` = `quantity × unitPriceKopecks`; `quotedItems` = число `matched`.

## GET /api/orders/:number/invoice
PDF-счёт. Ответ `200`: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="invoice-DEMO-853933.pdf"`, тело — файл.
Требует авторизации (в моке принимается любой `Authorization: Bearer ...`; клиент отправляет `Bearer demo-token`).

## POST /api/orders/:number/items/:id/exclude
Исключить позицию из заказа (доступно, если в `actions` есть `exclude`). Ответ `200`: обновлённая заявка (в формате `GET /api/orders/:number`); заявка переходит к этапу оплаты. Если действие недоступно: `409 action_not_allowed`; нет позиции: `404 item_not_found`.

## POST /api/orders/:number/items/:id/replacement
Попросить менеджера обсудить замену (доступно, если в `actions` есть `discuss_replacement`). Ответ `202`: `{ "message": "Менеджер свяжется с вами по замене." }`. Статус заявки и позиции не меняется.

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
| 409 | `action_not_allowed` | действие над позицией сейчас недоступно |
| 404 | `item_not_found` | нет позиции с таким номером |
| 500 | `internal_error` | сбой сервера |
| 504 | `timeout` | сервер не ответил вовремя (имитируется в демо) |

## Демо-режим (только `VITE_DEMO=true` / мок)
- Заголовок запроса `X-Demo-Stage: received | sourcing_started | sourcing_partial | clarification | payment | fulfilment` задаёт сценарий (этап `sourcing` показан двумя сценариями). По умолчанию `sourcing_partial`. Описание: `docs/statuses.md`.
- Заголовок `X-Demo-Fail: 403 | 404 | 500 | timeout` имитирует ошибку.
- Реальный бэкенд эти заголовки не знает и игнорирует.
- Демо-панель показывает журнал запросов, перехваченных моком (метод, путь, код, время, демо-заголовки). Мок сообщает о каждом запросе DOM-событием `mock-api:request`, поэтому панель и мок друг от друга не зависят.
- Страница в обычном режиме эти заголовки не отправляет; их добавляет только `DemoPanel` через общий клиент.

## Соответствие исходным данным
`materials/order.json` → ответ мока: `items[i]` разбирается на запрос клиента (`clientName`, `quantity`, `unit`) и `proposal` (`supplierName`, `supplierSku`, цена, сумма, срок); `processedCount/totalCount/totalKopecks` → `summary`; `invoice.url/filename` → не отдаётся клиенту, URL строится из номера заявки.
