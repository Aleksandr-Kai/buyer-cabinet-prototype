import { apiErrorBodySchema } from '../api/schemas'
import { buildOrder, DEFAULT_SCENARIO, isScenario, ORDER_NUMBER } from './stages'

/** Мок «бэкенда»: принимает настоящий Request, возвращает настоящий Response. */

export interface HandlerDeps {
  /** Возвращает байты PDF-счёта. */
  loadInvoice: () => Promise<ArrayBuffer>
}

function errorResponse(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } } satisfies typeof apiErrorBodySchema._output, {
    status,
  })
}

export async function handle(request: Request, deps: HandlerDeps): Promise<Response> {
  const url = new URL(request.url)
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean)

  // Демо: имитация сбоев. Реальный бэкенд этот заголовок игнорирует.
  const fail = request.headers.get('X-Demo-Fail')
  if (fail === '500') return errorResponse(500, 'internal_error', 'Внутренняя ошибка сервера')
  if (fail === '404') return errorResponse(404, 'order_not_found', 'Заявка не найдена')
  if (fail === 'timeout') return errorResponse(504, 'timeout', 'Сервер не ответил вовремя')

  if (parts[0] !== 'orders' || parts.length < 2 || parts.length > 3) {
    return errorResponse(404, 'not_found', 'Ресурс не найден')
  }
  if (request.method !== 'GET') {
    return errorResponse(405, 'method_not_allowed', 'Метод не поддерживается')
  }
  if (!/^Bearer\s+\S+/.test(request.headers.get('Authorization') ?? '')) {
    return errorResponse(401, 'unauthorized', 'Нужно войти в кабинет')
  }

  const [, number, sub] = parts
  if (number !== ORDER_NUMBER) {
    return errorResponse(404, 'order_not_found', 'Заявка не найдена')
  }

  const stageHeader = request.headers.get('X-Demo-Stage')
  const order = buildOrder(isScenario(stageHeader) ? stageHeader : DEFAULT_SCENARIO)

  if (sub === undefined) return Response.json(order)

  if (sub === 'invoice') {
    if (order.invoice === null) {
      return errorResponse(409, 'invoice_not_ready', 'Счёт ещё не выставлен')
    }
    return new Response(await deps.loadInvoice(), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${order.invoice.number}.pdf"`,
      },
    })
  }
  return errorResponse(404, 'not_found', 'Ресурс не найден')
}
