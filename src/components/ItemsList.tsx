import type { Order } from '../api/schemas'
import ItemCard from './ItemCard'

export default function ItemsList({ order }: { order: Order }) {
  const { quotedItems, totalItems } = order.summary
  const percent = Math.round((quotedItems / totalItems) * 100)
  // Позиции, по которым нужно решение покупателя, показываем первыми (порядок остальных сохраняется).
  const items = [...order.items].sort(
    (a, b) => Number(b.actions.length > 0) - Number(a.actions.length > 0),
  )

  return (
    <section aria-labelledby="items-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="items-title" className="text-xl font-semibold text-slate-900">
          Товарные позиции
        </h2>
        <p className="text-sm text-slate-600">
          Подобрано {quotedItems} из {totalItems}
        </p>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label="Подобрано позиций"
        aria-valuemin={0}
        aria-valuemax={totalItems}
        aria-valuenow={quotedItems}
      >
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} />
      </div>

      <ol className="mt-4 space-y-3">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} orderNumber={order.number} />
        ))}
      </ol>
    </section>
  )
}
