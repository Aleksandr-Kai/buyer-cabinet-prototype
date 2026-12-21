import { orderSchema, type Order } from '../api/schemas'

export async function getOrderFromResponse(response: Response): Promise<Order> {
  return orderSchema.parse(await response.json())
}
