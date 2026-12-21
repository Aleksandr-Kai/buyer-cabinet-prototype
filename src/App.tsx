import { useEffect, useState } from 'react'

export default function App() {
  const [state, setState] = useState('загрузка…')

  useEffect(() => {
    fetch('/api/orders/853933')
      .then((r) => r.json())
      .then((data) => setState(JSON.stringify(data)))
      .catch((e) => setState(`ошибка: ${e}`))
  }, [])

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Кабинет покупателя</h1>
      <p className="mt-2 text-slate-600">Заглушка этапа 1. Ответ API: {state}</p>
    </main>
  )
}
