import invoiceUrl from './assets/invoice-demo.pdf?url'
import { handle, type HandlerDeps } from './handle'

/** Подменяет window.fetch для адресов /api/*. Остальные запросы идут в оригинальный fetch. */
export function installMockApi(): void {
  const originalFetch = window.fetch.bind(window)

  const deps: HandlerDeps = {
    loadInvoice: async () => (await originalFetch(invoiceUrl)).arrayBuffer(),
  }

  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    const url = new URL(request.url, window.location.origin)
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
      return originalFetch(input, init)
    }
    const started = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 400))
    const response = await handle(request, deps)
    const durationMs = Math.round(performance.now() - started)
    console.info(`[mock-api] ${request.method} ${url.pathname} → ${response.status} (${durationMs} мс)`)

    // Сообщаем о запросе всем, кому интересно (например, демо-панели).
    const demoHeaders = ['X-Demo-Stage', 'X-Demo-Fail']
      .map((name) => [name, request.headers.get(name)] as const)
      .filter(([, value]) => value)
      .map(([name, value]) => `${name.replace('X-Demo-', '').toLowerCase()}=${value}`)
    window.dispatchEvent(
      new CustomEvent('mock-api:request', {
        detail: {
          method: request.method,
          path: url.pathname,
          status: response.status,
          durationMs,
          demo: demoHeaders.length ? demoHeaders.join(', ') : null,
        },
      }),
    )
    return response
  }
}
