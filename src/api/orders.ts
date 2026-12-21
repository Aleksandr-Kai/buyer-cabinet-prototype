import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, apiFetch } from './client'
import { orderSchema, replacementResponseSchema, type Order } from './schemas'

async function parseOrder(response: Response): Promise<Order> {
  const parsed = orderSchema.safeParse(await response.json())
  if (!parsed.success) {
    console.error('Ответ API не соответствует контракту', parsed.error)
    throw new ApiError(502, 'invalid_response', 'Сервер вернул данные в неожиданном формате')
  }
  return parsed.data
}

const orderPath = (number: string) => `/api/orders/${encodeURIComponent(number)}`

export async function getOrder(number: string): Promise<Order> {
  return parseOrder(await apiFetch(orderPath(number)))
}

export interface InvoiceFile {
  blob: Blob
  filename: string
}

export async function getInvoice(number: string): Promise<InvoiceFile> {
  const response = await apiFetch(`${orderPath(number)}/invoice`)
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `invoice-${number}.pdf`
  return { blob: await response.blob(), filename }
}

/** Исключить позицию из заказа. Возвращает обновлённую заявку. */
export async function excludeItem(number: string, itemId: number): Promise<Order> {
  return parseOrder(await apiFetch(`${orderPath(number)}/items/${itemId}/exclude`, { method: 'POST' }))
}

/** Попросить менеджера обсудить замену. Статус заявки не меняется. */
export async function requestReplacement(number: string, itemId: number): Promise<string> {
  const response = await apiFetch(`${orderPath(number)}/items/${itemId}/replacement`, {
    method: 'POST',
  })
  return replacementResponseSchema.parse(await response.json()).message
}

export function useOrder(number: string) {
  return useQuery({
    queryKey: ['order', number],
    queryFn: () => getOrder(number),
    retry: false,
  })
}

export function useExcludeItem(number: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: number) => excludeItem(number, itemId),
    onSuccess: (order) => queryClient.setQueryData(['order', number], order),
  })
}

export function useRequestReplacement(number: string) {
  return useMutation({ mutationFn: (itemId: number) => requestReplacement(number, itemId) })
}
