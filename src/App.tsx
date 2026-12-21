import { getInvoice, useOrder } from './api/orders'
import { formatMoney } from './lib/format'
import { saveBlob } from './lib/download'

const ORDER_NUMBER = '853933'

// Временная страница этапа 2: проверка связки клиент → API. Заменится на этапах 4–6.
export default function App() {
  const { data, error, isPending } = useOrder(ORDER_NUMBER)

  async function download() {
    const { blob, filename } = await getInvoice(ORDER_NUMBER)
    saveBlob(blob, filename)
  }

  if (isPending) return <p className="p-6">Загрузка…</p>
  if (error) return <p className="p-6 text-red-700">Ошибка: {error.message}</p>

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Заявка № {data.number}</h1>
      <p className="mt-2">{data.stage.title}</p>
      <p className="mt-2">
        Итого: {data.summary.totalKopecks === null ? 'не рассчитан' : formatMoney(data.summary.totalKopecks)}
      </p>
      <button
        className="mt-4 rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-40"
        disabled={data.invoice === null}
        onClick={download}
      >
        Скачать счёт
      </button>
    </main>
  )
}
