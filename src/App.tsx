import { getInvoice, useOrder } from './api/orders'
import ActionNotice from './components/ActionNotice'
import { ErrorState, OrderSkeleton } from './components/PageState'
import ItemsList from './components/ItemsList'
import PageHeader from './components/PageHeader'
import Requisites from './components/Requisites'
import StatusStepper from './components/StatusStepper'
import { saveBlob } from './lib/download'
import { formatMoney } from './lib/format'

const ORDER_NUMBER = '853933'

export default function App() {
  const { data, error, isError, isPending, refetch } = useOrder(ORDER_NUMBER)

  async function download() {
    const { blob, filename } = await getInvoice(ORDER_NUMBER)
    saveBlob(blob, filename)
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {isPending && <OrderSkeleton />}
        {isError && <ErrorState error={error} onRetry={() => void refetch()} />}
        {!isError && data && (
          <>
            <PageHeader order={data} />
            <ActionNotice stage={data.stage} />
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <StatusStepper steps={data.stage.steps} />
            </div>
            <ItemsList order={data} />
            <Requisites payer={data.payer} />

            {/* Временный блок: заменится на этапах 5–6 (позиции, итог, счёт). */}
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
              Итого:{' '}
              {data.summary.totalKopecks === null
                ? 'не рассчитан'
                : formatMoney(data.summary.totalKopecks)}
              <button
                className="ml-4 rounded bg-slate-900 px-3 py-1.5 text-white disabled:opacity-40"
                disabled={data.invoice === null}
                onClick={download}
              >
                Скачать счёт
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
