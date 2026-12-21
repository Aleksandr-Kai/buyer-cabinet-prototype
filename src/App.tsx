import { useOrder } from './api/orders'
import ActionNotice from './components/ActionNotice'
import { ErrorState, OrderSkeleton, RefreshFailedNotice } from './components/PageState'
import ItemsList from './components/ItemsList'
import PageHeader from './components/PageHeader'
import Requisites from './components/Requisites'
import StatusStepper from './components/StatusStepper'
import Totals from './components/Totals'

const ORDER_NUMBER = '853933'

export default function App() {
  const { data, error, isError, isPending, refetch } = useOrder(ORDER_NUMBER)

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 antialiased">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {isPending && <OrderSkeleton />}
        {isError && !data && <ErrorState error={error} onRetry={() => void refetch()} />}
        {data && (
          <>
            {isError && <RefreshFailedNotice error={error} onRetry={() => void refetch()} />}
            <PageHeader order={data} />
            <ActionNotice stage={data.stage} />
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <StatusStepper steps={data.stage.steps} />
            </div>
            <ItemsList order={data} />
            <Totals order={data} />
            <Requisites payer={data.payer} />
          </>
        )}
      </main>
    </div>
  )
}
