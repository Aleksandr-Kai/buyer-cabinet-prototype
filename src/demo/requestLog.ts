/**
 * Журнал запросов, перехваченных мок-API. Мок сообщает о запросах DOM-событием,
 * поэтому демо-панель и мок друг о друге не знают.
 */

export const MOCK_REQUEST_EVENT = 'mock-api:request'

export interface MockRequestEntry {
  id: number
  time: Date
  method: string
  path: string
  status: number
  durationMs: number
  /** Значения демо-заголовков, если они были отправлены. */
  demo: string | null
}

const MAX_ENTRIES = 50

let entries: MockRequestEntry[] = []
let nextId = 1
let started = false
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((listener) => listener())

/** Начинает собирать журнал. Вызывается один раз при включении демо. */
export function startRequestLog(): void {
  if (started) return
  started = true
  window.addEventListener(MOCK_REQUEST_EVENT, (event) => {
    const detail = (event as CustomEvent<Omit<MockRequestEntry, 'id' | 'time'>>).detail
    entries = [{ ...detail, id: nextId++, time: new Date() }, ...entries].slice(0, MAX_ENTRIES)
    emit()
  })
}

export function clearRequestLog(): void {
  entries = []
  emit()
}

export const getRequestLog = (): MockRequestEntry[] => entries

export function subscribeRequestLog(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
