import { useState } from 'react'
import type { Order } from '../api/schemas'

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-sm text-slate-500">{term}</dt>
      <dd className="text-slate-900">{children}</dd>
    </div>
  )
}

export default function Requisites({ payer }: { payer: Order['payer'] }) {
  const [open, setOpen] = useState(false)

  return (
    <section
      aria-labelledby="payer-title"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="payer-title" className="text-lg font-semibold text-slate-900">
          Плательщик
        </h2>
        {payer.isFictional && (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
            учебные данные
          </span>
        )}
      </div>

      <p className="mt-2 text-lg font-medium text-slate-900">{payer.name}</p>
      <p className="mt-0.5 text-sm text-slate-600">
        ИНН {payer.inn} · КПП {payer.kpp}
      </p>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="payer-details"
        onClick={() => setOpen((v) => !v)}
        className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-blue-700 underline-offset-2 hover:underline md:hidden"
      >
        {open ? 'Скрыть реквизиты' : 'Показать все реквизиты'}
      </button>

      <dl
        id="payer-details"
        className={`mt-4 space-y-3 border-t border-slate-100 pt-4 ${open ? 'block' : 'hidden'} md:block`}
      >
        <Row term="Адрес">{payer.address}</Row>
        <Row term="Эл. почта">{payer.email}</Row>
      </dl>

      <p className="mt-4 text-xs text-slate-500">{payer.note}</p>
    </section>
  )
}
