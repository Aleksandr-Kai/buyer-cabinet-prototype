import { setHeaderProvider } from '../api/client'
import { stageCodeSchema, type StageCode } from '../api/schemas'

/**
 * Состояние демо-режима: выбранный этап и имитация сбоя.
 * Хранится в URL (?stage=…&fail=…), поэтому на любое состояние можно дать прямую ссылку.
 * Страница про демо ничего не знает: панель лишь добавляет заголовки к запросам.
 */

export const DEMO_STAGES: { code: StageCode; label: string }[] = [
  { code: 'received', label: '1. Заявка получена' },
  { code: 'sourcing', label: '2. Подбор товаров' },
  { code: 'partially_quoted', label: '3. Предложение частично' },
  { code: 'needs_decision', label: '4. Нужно решение' },
  { code: 'in_fulfilment', label: '5. Оплачено, отгрузка' },
]

export const DEMO_FAILS = [
  { code: 'none', label: 'Без сбоя' },
  { code: '404', label: 'Ошибка 404' },
  { code: '500', label: 'Ошибка 500' },
  { code: 'timeout', label: 'Таймаут' },
] as const

export type DemoFail = (typeof DEMO_FAILS)[number]['code']

export interface DemoState {
  stage: StageCode | null
  fail: DemoFail
}

function readUrl(): DemoState {
  const params = new URLSearchParams(window.location.search)
  const stage = stageCodeSchema.safeParse(params.get('stage'))
  const fail = DEMO_FAILS.find((f) => f.code === params.get('fail'))?.code ?? 'none'
  return { stage: stage.success ? stage.data : null, fail }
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
  setHeaderProvider(() => {
    const headers: Record<string, string> = {}
    if (state.stage) headers['X-Demo-Stage'] = state.stage
    if (state.fail !== 'none') headers['X-Demo-Fail'] = state.fail
    return headers
  })
}
