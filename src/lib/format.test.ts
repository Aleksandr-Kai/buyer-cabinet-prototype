import { describe, expect, it } from 'vitest'
import { formatMoney } from './format'

const norm = (s: string) => s.replace(/[  ]/g, ' ')

describe('formatMoney', () => {
  it('форматирует копейки в рубли', () => {
    expect(norm(formatMoney(13_178_600))).toBe('131 786 ₽')
    expect(norm(formatMoney(203_800))).toBe('2 038 ₽')
  })
  it('показывает копейки, если они есть', () => {
    expect(norm(formatMoney(150))).toBe('1,50 ₽')
  })
})
