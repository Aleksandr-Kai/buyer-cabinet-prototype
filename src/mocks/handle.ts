// Временная заглушка этапа 1. Полная версия появится на этапе 2.
import order from './order.json'

export async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (pathname === `/api/orders/${order.number}`) {
    return Response.json({ number: order.number, itemsCount: order.items.length })
  }
  return Response.json(
    { error: { code: 'order_not_found', message: 'Заявка не найдена' } },
    { status: 404 },
  )
}
