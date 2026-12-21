/** Тексты, зависящие от числа позиций: «одну позицию», «две позиции», «пять позиций». */

export function pluralForm(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return few
  return many
}

/** «Одну позицию подобрать не удалось» / «Не удалось подобрать 3 позиции». */
export const notFound = (n: number): string =>
  n === 1
    ? 'Одну позицию подобрать не удалось'
    : `Не удалось подобрать ${n} ${pluralForm(n, 'позицию', 'позиции', 'позиций')}`

export const remainingSearch = (n: number): string =>
  n === 1 ? 'Ищем оставшуюся позицию.' : 'Ищем оставшиеся позиции.'

export const withoutThese = (n: number): string => (n === 1 ? 'без этой позиции' : 'без этих позиций')

export const decisionOn = (n: number): string =>
  n === 1 ? 'недостающей позиции' : 'недостающим позициям'

export const notIncluded = (n: number): string =>
  n === 1
    ? 'Позиция, которую не удалось подобрать, в заказ не входит.'
    : 'Позиции, которые не удалось подобрать, в заказ не входят.'
