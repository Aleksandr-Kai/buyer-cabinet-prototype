const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 2,
})
const wholeRubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})

/**
 * Форматирует сумму из копеек. Принимает только число: отсутствие цены (null)
 * нельзя превратить в «0 ₽», его нужно показывать как состояние позиции.
 */
export function formatMoney(kopecks: number): string {
  const value = kopecks / 100
  return Number.isInteger(value) ? wholeRubles.format(value) : rubles.format(value)
}

export function formatQuantity(quantity: number, unit: string): string {
  return `${new Intl.NumberFormat('ru-RU').format(quantity)} ${unit}`
}
