import { handle } from './handle'

/** Подменяет window.fetch для адресов /api/*. Остальные запросы идут в оригинальный fetch. */
export function installMockApi(): void {
  const originalFetch = window.fetch.bind(window)

  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    const url = new URL(request.url, window.location.origin)
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
      return originalFetch(input, init)
    }
    const started = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 400))
    const response = await handle(request)
    console.info(
      `[mock-api] ${request.method} ${url.pathname} → ${response.status} (${Math.round(performance.now() - started)} мс)`,
    )
    return response
  }
}
