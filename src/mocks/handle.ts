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
  if (fail === '403') return errorResponse(403, 'forbidden', 'Нет доступа к заявке')
  if (fail === '404') return errorResponse(404, 'order_not_found', 'Заявка не найдена')
  if (fail === 'timeout') return errorResponse(504, 'timeout', 'Сервер не ответил вовремя')

  if (parts[0] !== 'orders' || parts.length < 2 || parts.length > 5) {
    return errorResponse(404, 'not_found', 'Ресурс не найден')
  }
  if (!/^Bearer\s+\S+/.test(request.headers.get('Authorization') ?? '')) {
    return errorResponse(401, 'unauthorized', 'Нужно войти в кабинет')
  }

  const [, number, sub, itemId, action] = parts
  if (number !== ORDER_NUMBER) {
    return errorResponse(404, 'order_not_found', 'Заявка не найдена')
  }

  const stageHeader = request.headers.get('X-Demo-Stage')
  const scenario = isScenario(stageHeader) ? stageHeader : DEFAULT_SCENARIO
  const order = buildOrder(scenario)

  if (sub === undefined) {
    return request.method === 'GET'
      ? Response.json(order)
      : errorResponse(405, 'method_not_allowed', 'Метод не поддерживается')
  }

  if (sub === 'invoice' && itemId === undefined) {
    if (request.method !== 'GET') {
      return errorResponse(405, 'method_not_allowed', 'Метод не поддерживается')
    }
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

  // POST /api/orders/:number/items/:id/exclude | replacement
  if (sub === 'items' && itemId !== undefined && (action === 'exclude' || action === 'replacement')) {
    if (request.method !== 'POST') {
      return errorResponse(405, 'method_not_allowed', 'Метод не поддерживается')
    }
    const item = order.items.find((i) => String(i.id) === itemId)
    if (!item) return errorResponse(404, 'item_not_found', 'Позиция не найдена')
    const needed = action === 'exclude' ? 'exclude' : 'discuss_replacement'
    if (!item.actions.includes(needed)) {
      return errorResponse(409, 'action_not_allowed', 'Это действие сейчас недоступно')
    }
    if (action === 'exclude') {
      // Позиция исключена: подбор завершён, заявка переходит к оплате.
      return Response.json(buildOrder('payment'))
    }
    return Response.json({ message: 'Менеджер свяжется с вами по замене.' }, { status: 202 })
  }

  return errorResponse(404, 'not_found', 'Ресурс не найден')
}
