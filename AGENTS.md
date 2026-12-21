# Карта проекта (для агентов)

Прототип страницы заявки покупателя. Тестовое задание, срок 24 ч. Язык интерфейса и документации: русский.

## Файлы-ориентиры
- `PLAN.md`: пошаговый план, отмечать `[x]` по мере выполнения
- `notes/architecture-decisions.md`: принятые решения и причины, **приватно**, не публиковать и не коммитить
- `materials/`: исходные материалы задания (`brief.md`, `order.json`, `positions.csv`, `invoice-demo.pdf`), не публиковать и не коммитить
- `docs/statuses.md`, `docs/api-contract.md`: статусы, демо-сценарии и контракт API; при изменении поведения обновлять вместе с кодом
- `README.md`: описание для проверяющих; разделы «Использование AI» и «Предложение по серверной части» пишет автор

## Стек
Vite, React, TypeScript, Tailwind, TanStack Query, Zod, Vitest. Деплой на статический хостинг, CI на GitHub Actions.

## Структура
```
src/
  api/        client.ts, orders.ts, schemas.ts  — единственное место, где страница общается с «бэкендом»
  components/ PageHeader, ActionNotice, StatusStepper, ItemsList, ItemCard, Requisites, PageState
              (этап 6 добавит блок итога и кнопку счёта)
  demo/       DemoPanel, demoState, requestLog (только при VITE_DEMO=true)
  mocks/      handle.ts, install.ts, stages.ts, text.ts, order.json, assets/invoice-demo.pdf
  lib/        format.ts, download.ts
docs/         statuses.md, api-contract.md
```

## Правила (обязательные)
1. Страница получает данные только через `src/api/*` и `fetch('/api/...')`. **Не импортировать** `order.json` и код из `src/mocks/` в компоненты.
2. Мок: `handle(request: Request): Promise<Response>`; `install.ts` подменяет `window.fetch` для `/api/*`. Подключается динамическим импортом при `VITE_API_MODE=mock`, до рендера.
3. Итог, видимость позиций и доступность счёта вычисляются в моке («бэкенде»), а не в компонентах.
4. Деньги хранятся в копейках, целыми числами; показ через `Intl` в `lib/format.ts`. Не использовать float.
5. У позиции без предложения (`pending`, `unavailable`, `excluded`) `proposal` равен `null`, итог до подбора тоже `null`. **`null` не равно 0**: не выводить «0 ₽», `null`, `undefined`. Показывать состояние позиции.
6. Все ответы API проверяются Zod-схемами в `src/api/schemas.ts`.
7. Счёт скачивается через `fetch` → blob → `a.download`. Статической ссылки на PDF в `public/` нет.
8. Демо-логика только в `src/demo/` и в моке; страница о ней не знает. Панель включается `VITE_DEMO=true`.
9. Обработка заявки и оплата: две независимые оси статусов, показываются раздельно.
10. Тексты статусов, пояснения, доступные действия над позицией (`actions`) и доступность счёта (`invoice`) приходят от сервера. В компонентах не зашивать коды сценариев и этапов и не вычислять эти правила.
11. Осознанно оставлено, не удалять: `PRIORITIZE_ACTIONABLE_ITEMS = false` в `ItemsList.tsx` (пересортировка позиций с решением).
12. Контрольное число: итог по 9 подобранным позициям = 13 178 600 коп. = 131 786 ₽.

## Переменные окружения
- `VITE_API_MODE`: `mock` | `real`
- `VITE_API_URL`: адрес реального API (для `real`)
- `VITE_DEMO`: `true` включает демо-панель

## Команды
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
