import { setHeaderProvider } from '../api/client'
import { startRequestLog } from './requestLog'

/**
 * Состояние демо-режима: выбранный этап и имитация сбоя.
 * Хранится в URL (?stage=…&fail=…), поэтому на любое состояние можно дать прямую ссылку.
 * Страница про демо ничего не знает: панель лишь добавляет заголовки к запросам.
 */

/** Сценарии демо. Значения передаются серверу в заголовке X-Demo-Stage. */
export const DEMO_STAGES = [
  { code: 'received', label: '1. Заявка получена' },
  { code: 'sourcing_started', label: '2. Подбор: только начали' },
  { code: 'sourcing_partial', label: '2. Подбор: подобрано 9 из 10' },
  { code: 'clarification', label: '3. Уточнение' },
  { code: 'payment', label: '4. Ожидаем оплату' },
  { code: 'fulfilment', label: '5. Оплачено, отгрузка' },
] as const

export type DemoStage = (typeof DEMO_STAGES)[number]['code']

export const DEFAULT_DEMO_STAGE: DemoStage = 'sourcing_partial'

export const DEMO_FAILS = [
  { code: 'none', label: 'Без сбоя' },
  { code: '403', label: 'Ошибка 403' },
  { code: '404', label: 'Ошибка 404' },
  { code: '500', label: 'Ошибка 500' },
  { code: 'timeout', label: 'Таймаут' },
] as const

export type DemoFail = (typeof DEMO_FAILS)[number]['code']

export interface DemoState {
  stage: DemoStage | null
  fail: DemoFail
}

function readUrl(): DemoState {
  const params = new URLSearchParams(window.location.search)
  const stage = DEMO_STAGES.find((s) => s.code === params.get('stage'))?.code ?? null
  const fail = DEMO_FAILS.find((f) => f.code === params.get('fail'))?.code ?? 'none'
  return { stage, fail }
}

let state: DemoState = readUrl()
const listeners = new Set<() => void>()

export function setDemoState(patch: Partial<DemoState>): void {
  state = { ...state, ...patch }
  const url = new URL(window.location.href)
  if (state.stage) url.searchParams.set('stage', state.stage)
  else url.searchParams.delete('stage')
  if (state.fail !== 'none') url.searchParams.set('fail', state.fail)
  else url.searchParams.delete('fail')
  window.history.replaceState(null, '', url)
  listeners.forEach((listener) => listener())
}

export function subscribeDemo(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getDemoState = (): DemoState => state

/** Подключает демо-заголовки к запросам. Вызывается только при VITE_DEMO=true. */
export function initDemo(): void {
  startRequestLog()
  setHeaderProvider(() => {
    const headers: Record<string, string> = {}
    if (state.stage) headers['X-Demo-Stage'] = state.stage
    if (state.fail !== 'none') headers['X-Demo-Fail'] = state.fail
    return headers
  })
}
