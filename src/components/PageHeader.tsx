import type { Order } from '../api/schemas'

const PAYMENT_STYLES: Record<Order['payment']['status'], string> = {
  not_invoiced: 'bg-slate-100 text-slate-800 ring-slate-300',
  unpaid: 'bg-amber-100 text-amber-950 ring-amber-300',
  paid: 'bg-emerald-100 text-emerald-950 ring-emerald-300',
}

function Badge({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <span
      className={`inline-flex flex-wrap items-baseline gap-x-1.5 rounded-full px-3 py-1 text-sm ring-1 ring-inset ${className}`}
    >
      <span className="opacity-70">{label}:</span>
      <span className="font-medium">{value}</span>
    </span>
  )
}

export default function PageHeader({ order }: { order: Order }) {
  return (
    <header>
      <p className="text-sm text-slate-600">Кабинет покупателя</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        Заявка № {order.number}
      </h1>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge
          label="Обработка"
          value={order.stage.title}
          className="bg-blue-100 text-blue-950 ring-blue-300"
        />
        <Badge
          label="Оплата"
          value={order.payment.title}
          className={PAYMENT_STYLES[order.payment.status]}
        />
      </div>
    </header>
  )
}
