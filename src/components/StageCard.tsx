import type { Order } from '../api/schemas'

export default function StageCard({ stage }: { stage: Order['stage'] }) {
  return (
    <section
      aria-labelledby="stage-title"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Что сейчас</p>
      <h2 id="stage-title" className="mt-1 text-xl font-semibold text-slate-900">
        {stage.title}
      </h2>
      <p className="mt-2 text-slate-700">{stage.description}</p>

      <p className="mt-4 text-xs font-medium tracking-wide text-slate-500 uppercase">
        Что дальше
      </p>
      <p className="mt-1 text-slate-700">{stage.next}</p>

      {stage.actionRequired && stage.actionText && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950"
        >
          <p className="font-semibold">Требуется ваше действие</p>
          <p className="mt-1 text-sm">{stage.actionText}</p>
        </div>
      )}
    </section>
  )
}
