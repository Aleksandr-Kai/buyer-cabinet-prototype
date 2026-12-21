# Карта проекта (для агентов)

Прототип страницы заявки покупателя. Тестовое задание, срок 24 ч. Язык интерфейса и документации: русский.

## Файлы-ориентиры
- `PLAN.md`: пошаговый план, отмечать `[x]` по мере выполнения
- `notes/architecture-decisions.md`: принятые решения и причины, **приватно**, не публиковать и не коммитить
- `materials/`: исходные материалы задания (`brief.md`, `order.json`, `positions.csv`, `invoice-demo.pdf`), не публиковать и не коммитить
- `docs/statuses.md`, `docs/api-contract.md`: статусы и контракт API (создаются на этапе 0)

## Стек
Vite, React, TypeScript, Tailwind, TanStack Query, Zod, Vitest. Деплой на статический хостинг, CI на GitHub Actions.

## Структура (целевая)
```
src/
  api/        client.ts, orders.ts, schemas.ts  — единственное место, где страница общается с «бэкендом»
  components/ StatusStepper, StatusBanner, ItemCard, ItemsTable, Totals, Requisites
  demo/       DemoPanel (только при VITE_DEMO=true)
  mocks/      handle.ts, install.ts, stages.ts, order.json, assets/invoice-demo.pdf
  lib/        format.ts
docs/         statuses.md, api-contract.md
```

## Правила (обязательные)
1. Страница получает данные только через `src/api/*` и `fetch('/api/...')`. **Не импортировать** `order.json` и код из `src/mocks/` в компоненты.
2. Мок: `handle(request: Request): Promise<Response>`; `install.ts` подменяет `window.fetch` для `/api/*`. Подключается динамическим импортом при `VITE_API_MODE=mock`, до рендера.
3. Итог, видимость позиций и доступность счёта вычисляются в моке («бэкенде»), а не в компонентах.
4. Деньги хранятся в копейках, целыми числами; показ через `Intl` в `lib/format.ts`. Не использовать float.
5. Цена, сумма, срок позиции `pending` равны `null`. **`null` не равно 0**: не выводить «0 ₽», `null`, `undefined`. Показывать «Ожидает подбора».
6. Все ответы API проверяются Zod-схемами в `src/api/schemas.ts`.
7. Счёт скачивается через `fetch` → blob → `a.download`. Статической ссылки на PDF в `public/` нет.
8. Демо-логика только в `src/demo/` и в моке; страница о ней не знает. Панель включается `VITE_DEMO=true`.
9. Обработка заявки и оплата: две независимые оси статусов, показываются раздельно.
10. Контрольное число: итог по 9 подобранным позициям = 13 178 600 коп. = 131 786 ₽.

## Переменные окружения
- `VITE_API_MODE`: `mock` | `real`
- `VITE_API_URL`: адрес реального API (для `real`)
- `VITE_DEMO`: `true` включает демо-панель

## Команды (после этапа 1)
```bash
npm i
npm run dev      # разработка
npm test         # тесты
npm run build    # сборка в dist/
npm run lint
```

## Перед публикацией
- `notes/` и `materials/` в `.gitignore`
- Сдавать ссылку на production-домен, проверить в инкогнито и на телефоне
