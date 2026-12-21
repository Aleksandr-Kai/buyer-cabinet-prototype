import type { OrderItem } from '../api/schemas'
import { formatMoney, formatQuantity } from '../lib/format'

const STATUS: Record<OrderItem['status'], { label: string; className: string }> = {
  matched: { label: 'Подобрано', className: 'bg-emerald-100 text-emerald-950 ring-emerald-300' },
  pending: { label: 'Ожидает подбора', className: 'bg-sky-100 text-sky-950 ring-sky-300' },
  unavailable: {
    label: 'Подобрать не удалось',
    className: 'bg-slate-200 text-slate-900 ring-slate-400',
  },
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-400 md:rotate-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Stat({
  label,
  children,
  strong,
}: {
  label: string
  children: React.ReactNode
  strong?: boolean
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-0.5 tabular-nums ${strong ? 'text-base font-semibold text-slate-900' : 'text-slate-800'}`}>
        {children}
      </dd>
    </div>
  )
}

export default function ItemCard({ item, index }: { item: OrderItem; index: number }) {
  const status = STATUS[item.status]
  const { proposal } = item
  const muted = proposal === null

  return (
    <li
      className={`rounded-xl border p-4 shadow-sm sm:p-5 ${
        muted ? 'border-slate-200 bg-slate-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">Позиция {index + 1}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${status.className}`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-start md:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Вы запросили
          </p>
          <p className="mt-1 break-words text-slate-900">{item.clientName}</p>
        </div>

        <div className="md:pt-6">
          <Arrow />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Предлагаем</p>
          {proposal ? (
            <>
              <p className="mt-1 break-words text-slate-900">{proposal.supplierName}</p>
              <p className="mt-1 text-xs text-slate-500">Артикул {proposal.supplierSku}</p>
            </>
          ) : (
            <div className="mt-1 rounded-lg border border-dashed border-slate-300 bg-white/60 p-3 text-sm text-slate-700">
              <p>{item.statusNote}</p>
              <p className="mt-1 text-xs text-slate-500">В итог эта позиция не входит.</p>
            </div>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 md:grid-cols-4">
        <Stat label="Количество">{formatQuantity(item.quantity, item.unit)}</Stat>
        {proposal ? (
          <>
            <Stat label="Цена за единицу">{formatMoney(proposal.unitPriceKopecks)}</Stat>
            <Stat label="Сумма по позиции" strong>
              {formatMoney(proposal.lineTotalKopecks)}
            </Stat>
            <Stat label="Срок отгрузки">
              {proposal.shippingEta ?? 'Срок уточняется'}
            </Stat>
          </>
        ) : (
          <div className="col-span-2 text-sm text-slate-600 md:col-span-3">
            Цена, сумма и срок отгрузки появятся, когда позиция будет подобрана.
          </div>
        )}
      </dl>
    </li>
  )
}
