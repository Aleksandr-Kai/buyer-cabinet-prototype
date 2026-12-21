import { useMutation } from '@tanstack/react-query'
import { getInvoice } from '../api/orders'
import type { Order } from '../api/schemas'
import { saveBlob } from '../lib/download'

export default function InvoiceButton({
  orderNumber,
  invoice,
}: {
  orderNumber: string
  invoice: Order['invoice']
}) {
  const download = useMutation({
    mutationFn: async () => {
      const file = await getInvoice(orderNumber)
      saveBlob(file.blob, file.filename)
    },
  })

  const unavailable = invoice === null

  return (
    <div className="md:max-w-xs md:text-right">
      <button
        type="button"
        disabled={unavailable || download.isPending}
        aria-busy={download.isPending}
        onClick={() => download.mutate()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-base font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 md:w-auto"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16h12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {download.isPending ? 'Скачиваем…' : 'Скачать счёт (PDF)'}
      </button>

      {invoice ? (
        <div className="mt-2 text-sm text-slate-700">
          <p>
            Счёт № {invoice.number} на {invoice.coversItems} из {invoice.totalItems} позиций
            {invoice.isPreliminary && (
              <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-950 ring-1 ring-amber-300 ring-inset">
                предварительный
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">{invoice.note}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-slate-600">
          Счёт появится, когда мы подберём товары.
        </p>
      )}

      {download.isError && (
        <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-left text-sm text-red-950">
          <p>Не удалось скачать счёт: {download.error.message}</p>
          <button
            type="button"
            onClick={() => download.mutate()}
            className="mt-1 font-medium underline underline-offset-2"
          >
            Повторить
          </button>
        </div>
      )}
    </div>
  )
}
