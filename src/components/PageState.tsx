import { ApiError } from '../api/client'

export function OrderSkeleton() {
  return (
    <div role="status" aria-label="Загрузка заявки" className="animate-pulse space-y-4 motion-reduce:animate-none">
      <div className="h-4 w-40 rounded bg-slate-200" />
      <div className="h-9 w-64 rounded bg-slate-200" />
      <div className="flex gap-2">
        <div className="h-8 w-56 rounded-full bg-slate-200" />
        <div className="h-8 w-48 rounded-full bg-slate-200" />
      </div>
      <div className="h-40 rounded-xl bg-slate-200" />
      <div className="h-24 rounded-xl bg-slate-200" />
      <div className="h-36 rounded-xl bg-slate-200" />
      <span className="sr-only">Загрузка…</span>
    </div>
  )
}

function describe(error: Error): { title: string; hint: string } {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return { title: 'Заявка не найдена', hint: 'Проверьте номер заявки или обратитесь к менеджеру.' }
    }
    if (error.status === 401) {
      return { title: 'Нужно войти в кабинет', hint: 'Войдите в кабинет, чтобы увидеть свою заявку.' }
    }
    if (error.status === 403) {
      return {
        title: 'Нет доступа к заявке',
        hint: 'Эта заявка недоступна для вашей учётной записи. Проверьте, что вы вошли под нужным аккаунтом, или обратитесь к менеджеру.',
      }
    }
    if (error.status === 0) {
      return { title: 'Нет соединения', hint: 'Проверьте интернет и повторите попытку.' }
    }
    if (error.status === 504 || error.code === 'timeout') {
      return { title: 'Сервер не ответил', hint: 'Ответ идёт слишком долго. Повторите попытку.' }
    }
    if ((error.status === 502 && error.code !== 'invalid_response') || error.status === 503) {
      return {
        title: 'Сервис временно недоступен',
        hint: 'Повторите попытку чуть позже.',
      }
    }
    if (error.status >= 500) {
      return {
        title: 'Ошибка на сервере',
        hint: 'Не удалось загрузить заявку. Повторите попытку. Если ошибка повторится, обратитесь к менеджеру.',
      }
    }
  }
  return { title: 'Не удалось загрузить заявку', hint: 'Повторите попытку.' }
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { title, hint } = describe(error)
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-1 text-sm">{hint}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 min-h-11 rounded-lg bg-red-900 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
      >
        Повторить
      </button>
    </div>
  )
}

/** Показывается над уже загруженной заявкой, если фоновое обновление не удалось. */
export function RefreshFailedNotice({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { title } = describe(error)
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
    >
      <p>
        <span className="font-semibold">Не удалось обновить данные: {title.toLowerCase()}.</span>{' '}
        Показаны данные на момент последней загрузки.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 items-center font-medium underline underline-offset-2"
      >
        Повторить
      </button>
    </div>
  )
}
