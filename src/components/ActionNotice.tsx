import type { Order } from '../api/schemas'

/** Плашка «нужно действие покупателя». Показывается только когда сервер её запросил. */
export default function ActionNotice({ stage }: { stage: Order['stage'] }) {
  if (!stage.actionRequired || !stage.actionText) return null
  return (
    <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <p className="font-semibold">Требуется ваше действие</p>
      <p className="mt-1 text-sm">{stage.actionText}</p>
    </div>
  )
}
