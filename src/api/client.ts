import { apiErrorBodySchema } from './schemas'

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

type HeaderProvider = () => Record<string, string>
let extraHeaders: HeaderProvider = () => ({})

/** Позволяет демо-панели добавлять свои заголовки, не меняя код страницы. */
export function setHeaderProvider(provider: HeaderProvider): void {
  extraHeaders = provider
}

// Авторизации в прототипе нет: подставляется демо-токен. В реальном проекте токен выдаст вход в кабинет.
const getToken = () => 'demo-token'

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${getToken()}`)
  for (const [key, value] of Object.entries(extraHeaders())) headers.set(key, value)

  let response: Response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'network_error', 'Нет соединения с сервером')
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const parsed = apiErrorBodySchema.safeParse(body)
    throw parsed.success
      ? new ApiError(response.status, parsed.data.error.code, parsed.data.error.message)
      : new ApiError(response.status, 'unknown_error', `Ошибка сервера (${response.status})`)
  }
  return response
}
