import { useQueryClient } from '@tanstack/react-query'
import type { Order } from '../api/schemas'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  DEFAULT_DEMO_STAGE,
  DEMO_FAILS,
  DEMO_STAGES,
  getDemoState,
  setDemoState,
  subscribeDemo,
  type DemoFail,
  type DemoStage,
} from './demoState'
import { clearRequestLog, getRequestLog, subscribeRequestLog } from './requestLog'

const PLAY_STEP_MS = 2500

/** Панель для оценки интерфейса: имитирует действия сотрудников и сбои сервера. */
export default function DemoPanel() {
  const queryClient = useQueryClient()
  const state = useSyncExternalStore(subscribeDemo, getDemoState)
  const log = useSyncExternalStore(subscribeRequestLog, getRequestLog)
  const [open, setOpen] = useState(() => window.innerWidth >= 1280)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const current = state.stage ?? DEFAULT_DEMO_STAGE
  const currentIndex = DEMO_STAGES.findIndex((s) => s.code === current)

  function apply(patch: Parameters<typeof setDemoState>[0]) {
    setDemoState(patch)
    void queryClient.invalidateQueries({ queryKey: ['order'] })
  }

  function stopPlaying() {
    window.clearInterval(timer.current)
    setPlaying(false)
  }

  function play() {
    stopPlaying()
    setPlaying(true)
    let index = 0
    apply({ stage: DEMO_STAGES[0].code, fail: 'none' })
    timer.current = window.setInterval(() => {
      index += 1
      if (index >= DEMO_STAGES.length) {
        stopPlaying()
        return
      }
      apply({ stage: DEMO_STAGES[index].code })
    }, PLAY_STEP_MS)
  }

  useEffect(() => () => window.clearInterval(timer.current), [])

  // Когда сам сервер перевёл заявку на другой этап (например, после «Исключить из заказа»),
  // панель подстраивается под него, чтобы её выбор не расходился с тем, что видно на странице.
  useEffect(() => {
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return
      if (event.query.queryKey[0] !== 'order') return
      const data = event.query.state.data as Order | undefined
      if (!data) return
      const active = getDemoState().stage ?? DEFAULT_DEMO_STAGE
      const implied: DemoStage =
        data.stage.code === 'sourcing'
          ? active.startsWith('sourcing')
            ? active
            : 'sourcing_partial'
          : data.stage.code
      if (implied !== active) setDemoState({ stage: implied })
    })
  }, [queryClient])

  return (
    <aside
      aria-label="Демо-режим"
      className="fixed right-3 bottom-3 z-50 max-h-[calc(100vh-1.5rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg border border-amber-300 bg-amber-50 text-sm text-slate-900 shadow-lg"
    >
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2 font-medium"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>Демо-режим</span>
        <span className="text-xs font-normal text-slate-600">
          {open ? 'свернуть' : `сценарий ${currentIndex + 1} из ${DEMO_STAGES.length}`}
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-amber-200 px-3 py-3">
          <p className="text-xs text-slate-600">
            Инструмент для оценки прототипа: имитирует действия сотрудников компании. В готовом
            кабинете его нет.
          </p>

          <div role="group" aria-label="Этап обработки заявки" className="grid gap-1">
            {DEMO_STAGES.map((stage) => (
              <button
                key={stage.code}
                type="button"
                aria-pressed={stage.code === current}
                onClick={() => {
                  stopPlaying()
                  apply({ stage: stage.code })
                }}
                className={`rounded border px-2 py-1.5 text-left ${
                  stage.code === current
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-amber-200 bg-white hover:bg-amber-100'
                }`}
              >
                {stage.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={playing ? stopPlaying : play}
            className="w-full rounded border border-slate-400 bg-white px-2 py-1.5 hover:bg-slate-100"
          >
            {playing ? 'Остановить' : 'Показать ход заявки'}
          </button>

          <label className="block">
            <span className="mb-1 block text-xs text-slate-600">Имитация сбоя сервера</span>
            <select
              value={state.fail}
              onChange={(e) => apply({ fail: e.target.value as DemoFail })}
              className="w-full rounded border border-amber-200 bg-white px-2 py-1.5"
            >
              {DEMO_FAILS.map((fail) => (
                <option key={fail.code} value={fail.code}>
                  {fail.label}
                </option>
              ))}
            </select>
          </label>

          <section aria-label="Журнал запросов к API">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-xs font-medium text-slate-700">
                Журнал запросов{log.length > 0 && ` (${log.length})`}
              </h2>
              {log.length > 0 && (
                <button
                  type="button"
                  onClick={clearRequestLog}
                  className="text-xs text-blue-700 hover:underline"
                >
                  Очистить
                </button>
              )}
            </div>
            <ol
              aria-live="polite"
              className="max-h-44 space-y-1 overflow-y-auto rounded border border-amber-200 bg-white p-1.5 font-mono text-[11px] leading-snug"
            >
              {log.length === 0 && (
                <li className="px-1 py-0.5 font-sans text-xs text-slate-500">
                  Запросов пока нет.
                </li>
              )}
              {log.map((entry) => (
                <li key={entry.id} className="rounded px-1 py-0.5 odd:bg-slate-50">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-slate-500">{entry.time.toLocaleTimeString('ru-RU')}</span>
                    <span className="font-semibold">{entry.method}</span>
                    <span
                      className={`font-semibold ${
                        entry.status >= 500
                          ? 'text-red-700'
                          : entry.status >= 400
                            ? 'text-amber-800'
                            : 'text-emerald-700'
                      }`}
                    >
                      {entry.status}
                    </span>
                    <span className="ml-auto text-slate-500">{entry.durationMs} мс</span>
                  </div>
                  <div className="break-all text-slate-800">{entry.path}</div>
                  {entry.demo && <div className="text-slate-500">{entry.demo}</div>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </aside>
  )
}
