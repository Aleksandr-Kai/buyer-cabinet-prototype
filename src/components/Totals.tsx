import type { Order } from '../api/schemas'
import { formatMoney } from '../lib/format'
import InvoiceButton from './InvoiceButton'

/** Итог по подобранным позициям и счёт. Все цифры и тексты приходят от сервера. */
export default function Totals({ order }: { order: Order }) {
  const { summary, invoice } = order
  const total = summary.totalKopecks
  const calculated = total !== null

  return (
    <section
      aria-labelledby="totals-title"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="totals-title" className="text-sm font-medium text-slate-600">
              {calculated
                ? `Итого по подобранным позициям (${summary.quotedItems} из ${summary.totalItems})`
                : 'Итого'}
            </h2>
            {calculated && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  summary.isFinal
                    ? 'bg-emerald-100 text-emerald-950 ring-emerald-300'
                    : 'bg-amber-50 text-amber-950 ring-amber-300'
                }`}
              >
                {summary.isFinal ? 'окончательно' : 'предварительно'}
              </span>
            )}
          </div>

          <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
            {total !== null ? formatMoney(total) : 'Пока не рассчитан'}
          </p>
          <p className="mt-2 max-w-prose text-sm text-slate-700">{summary.note}</p>
        </div>

        <InvoiceButton orderNumber={order.number} invoice={invoice} />
      </div>
    </section>
  )
}
