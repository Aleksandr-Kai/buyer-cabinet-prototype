import { describe, expect, it } from 'vitest'
import { decisionOn, notIncluded, pluralForm, remainingSearch, withoutThese } from './text'

describe('тексты с числом позиций', () => {
  it('склоняет слово по числу', () => {
    const f = (n: number) => pluralForm(n, 'позицию', 'позиции', 'позиций')
    expect([1, 2, 4, 5, 11, 12, 21, 22, 25].map(f)).toEqual([
      'позицию',
      'позиции',
      'позиции',
      'позиций',
      'позиций',
      'позиций',
      'позицию',
      'позиции',
      'позиций',
    ])
  })

  it('одна позиция', () => {
    expect(remainingSearch(1)).toBe('Ищем оставшуюся позицию.')
    expect(withoutThese(1)).toBe('без этой позиции')
    expect(decisionOn(1)).toBe('недостающей позиции')
    expect(notIncluded(1)).toContain('Позиция, которую')
  })

  it('несколько позиций', () => {
    expect(remainingSearch(3)).toBe('Ищем оставшиеся позиции.')
    expect(withoutThese(2)).toBe('без этих позиций')
    expect(decisionOn(2)).toBe('недостающим позициям')
    expect(notIncluded(2)).toContain('Позиции, которые')
  })
})
