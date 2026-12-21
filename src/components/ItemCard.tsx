import { useState } from 'react'
import { useExcludeItem, useRequestReplacement } from '../api/orders'
import type { OrderItem } from '../api/schemas'
import { formatMoney, formatQuantity } from '../lib/format'

const STATUS: Record<OrderItem['status'], { label: string; className: string }> = {
  matched: { label: 'Подобрано', className: 'bg-emerald-100 text-emerald-950 ring-emerald-300' },
  pending: { label: 'Ожидает подбора', className: 'bg-sky-100 text-sky-950 ring-sky-300' },
  // Тот же тёплый цвет, что у плашки «Требуется ваше действие»: позиция требует внимания.
  unavailable: {
    label: 'Подобрать не удалось',
    className: 'bg-amber-50 text-amber-950 ring-amber-300',
  },
  excluded: {
    label: 'Исключена из заказа',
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

function ItemActions({ item, orderNumber }: { item: OrderItem; orderNumber: string }) {
  const exclude = useExcludeItem(orderNumber)
  const replacement = useRequestReplacement(orderNumber)
  const [confirming, setConfirming] = useState(false)
  const canExclude = item.actions.includes('exclude')
  const canDiscuss = item.actions.includes('discuss_replacement')
  const error = exclude.error ?? replacement.error
  const busy = exclude.isPending || replacement.isPending

  const button =
    'rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      {confirming ? (
        <div role="group" aria-label="Подтверждение исключения" className="space-y-3">
          <p className="text-sm text-slate-800">
            Исключить позицию «{item.clientName}» из заказа? Заказ перейдёт к оплате без неё.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => exclude.mutate(item.id)}
              className={`${button} border-slate-900 bg-slate-900 text-white hover:bg-slate-800`}
            >
              {exclude.isPending ? 'Исключаем…' : 'Да, исключить'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(false)}
              className={`${button} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}
            >
              Отмена
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canExclude && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
              className={`${button} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}
            >
              Исключить из заказа
            </button>
          )}
          {canDiscuss && !replacement.isSuccess && (
            <button
              type="button"
              disabled={busy}
              onClick={() => replacement.mutate(item.id)}
              className={`${button} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}
            >
              {replacement.isPending ? 'Отправляем…' : 'Обсудить замену'}
            </button>
          )}
        </div>
      )}

      {replacement.isSuccess && (
        <p
          role="status"
          className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950"
        >
          {replacement.data}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          Не удалось выполнить действие: {error.message}
        </p>
      )}
    </div>
  )
}

export default function ItemCard({
  item,
  index,
  orderNumber,
}: {
  item: OrderItem
  index: number
  orderNumber: string
}) {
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
            {item.status === 'pending'
              ? 'Цена, сумма и срок отгрузки появятся, когда позиция будет подобрана.'
              : item.status === 'unavailable'
                ? 'Цены и срока нет: подобрать эту позицию не удалось.'
                : 'Цена и срок не указываются: позиция исключена из заказа.'}
          </div>
        )}
      </dl>

      {item.actions.length > 0 && <ItemActions item={item} orderNumber={orderNumber} />}
    </li>
  )
}
