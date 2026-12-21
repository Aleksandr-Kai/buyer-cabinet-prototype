import { useQuery } from '@tanstack/react-query'
import { ApiError, apiFetch } from './client'
import { orderSchema, type Order } from './schemas'

export async function getOrder(number: string): Promise<Order> {
  const response = await apiFetch(`/api/orders/${encodeURIComponent(number)}`)
  const parsed = orderSchema.safeParse(await response.json())
  if (!parsed.success) {
    console.error('Ответ API не соответствует контракту', parsed.error)
    throw new ApiError(502, 'invalid_response', 'Сервер вернул данные в неожиданном формате')
  }
  return parsed.data
}

export interface InvoiceFile {
  blob: Blob
  filename: string
}

export async function getInvoice(number: string): Promise<InvoiceFile> {
  const response = await apiFetch(`/api/orders/${encodeURIComponent(number)}/invoice`)
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `invoice-${number}.pdf`
  return { blob: await response.blob(), filename }
}

export function useOrder(number: string) {
  return useQuery({
    queryKey: ['order', number],
    queryFn: () => getOrder(number),
    retry: false,
  })
}
