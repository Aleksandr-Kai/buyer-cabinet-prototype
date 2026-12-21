import type { ItemAction, Order, PaymentStatus, StageCode } from '../api/schemas'
import raw from './order.json'
import { decisionOn, notIncluded, remainingSearch, withoutThese } from './text'

/**
 * «Серверная» логика: по сценарию собирает ответ API. Страница эту логику не знает.
 *
 * Этап подбора длится, пока не обработана вся заявка. Поэтому у этапа `sourcing`
 * два демо-сценария: подбор только начат и «подобрано 9 из 10».
 */

export type Scenario =
  | 'received'
  | 'sourcing_started'
  | 'sourcing_partial'
  | 'clarification'
  | 'payment'
  | 'fulfilment'

export const SCENARIOS: Scenario[] = [
  'received',
  'sourcing_started',
  'sourcing_partial',
  'clarification',
  'payment',
  'fulfilment',
]

export const DEFAULT_SCENARIO: Scenario = 'sourcing_partial'

export function isScenario(value: string | null): value is Scenario {
  return SCENARIOS.some((s) => s === value)
}

const STEPS: { code: StageCode; title: string }[] = [
  { code: 'received', title: 'Заявка получена' },
  { code: 'sourcing', title: 'Подбор товаров' },
  { code: 'clarification', title: 'Уточнение' },
  { code: 'payment', title: 'Оплата' },
  { code: 'fulfilment', title: 'Отгрузка' },
]

const PAYMENT_TITLES: Record<PaymentStatus, string> = {
  not_invoiced: 'Счёт ещё не выставлен',
  unpaid: 'Ожидает оплаты',
  paid: 'Оплачено',
}

/** Сколько позиций в заявке и сколько из них без предложения. */
interface Counts {
  quoted: number
  total: number
  missing: number
}

interface ScenarioDef {
  stage: StageCode
  title: string
  description: string
  next: string
  stepNote: (c: Counts) => string
  actionText: ((c: Counts) => string) | null
  /** Показывать ли предложения по подобранным позициям. */
  showQuotes: boolean
  /** Что с позицией, по которой предложения нет. */
  unquoted: { status: 'pending' | 'unavailable' | 'excluded'; note: string; actions: ItemAction[] }
  /** Подбор завершён и итог окончательный. */
  final: boolean
  payment: PaymentStatus
  paymentTitle?: string
  summaryNote: (c: Counts) => string
}

const SCENARIO_DEFS: Record<Scenario, ScenarioDef> = {
  received: {
    stage: 'received',
    title: 'Заявка получена',
    description: 'Мы приняли вашу заявку, она в очереди на обработку.',
    next: 'Менеджер начнёт подбор товаров.',
    stepNote: () => 'Заявка принята, ждёт своей очереди.',
    actionText: null,
    showQuotes: false,
    unquoted: { status: 'pending', note: 'Позиция в очереди на подбор.', actions: [] },
    final: false,
    payment: 'not_invoiced',
    summaryNote: () => 'Итог будет рассчитан, когда мы подберём товары.',
  },
  sourcing_started: {
    stage: 'sourcing',
    title: 'Подбираем товары',
    description: 'Сотрудники ищут товары у поставщиков для каждой позиции вашей заявки.',
    next: 'Пока не обработаны все позиции, мы остаёмся на этом этапе. Затем либо уточним недостающее, либо выставим счёт.',
    stepNote: (c) => `Ищем товары у поставщиков: пока подобрано 0 из ${c.total}.`,
    actionText: null,
    showQuotes: false,
    unquoted: { status: 'pending', note: 'Ищем подходящий товар у поставщиков.', actions: [] },
    final: false,
    payment: 'not_invoiced',
    summaryNote: () => 'Итог будет рассчитан, когда мы подберём товары.',
  },
  sourcing_partial: {
    stage: 'sourcing',
    title: 'Подбираем товары',
    description:
      'Часть позиций уже подобрана, по остальным подбор продолжается. Выставлен предварительный счёт на подобранные позиции.',
    next: 'Пока не обработаны все позиции, мы остаёмся на этом этапе. Затем либо уточним недостающее, либо выставим окончательный счёт.',
    stepNote: (c) => `Подобрано ${c.quoted} из ${c.total}. ${remainingSearch(c.missing)}`,
    actionText: null,
    showQuotes: true,
    unquoted: {
      status: 'pending',
      note: 'Подбираем у поставщиков. Цену и срок сообщим, когда подберём.',
      actions: [],
    },
    final: false,
    payment: 'unpaid',
    paymentTitle: 'Не оплачено (счёт предварительный)',
    summaryNote: (c) =>
      `Итог по ${c.quoted} из ${c.total} позиций. Остальные позиции ещё в подборе, итог может измениться.`,
  },
  clarification: {
    stage: 'clarification',
    title: 'Нужно ваше уточнение',
    description: 'Мы обработали все позиции, но не по всем удалось подобрать товар.',
    next: 'После вашего решения выставим окончательный счёт.',
    stepNote: () => 'Некоторые позиции подобрать не удалось. Требуется Ваше решение.',
    actionText: (c) =>
      `Выберите: оплатить заказ ${withoutThese(c.missing)} или обсудить с менеджером возможную замену.`,
    showQuotes: true,
    unquoted: {
      status: 'unavailable',
      note: 'Поставщики не смогли предложить эту позицию. Вы можете исключить её из заказа или обсудить замену с менеджером.',
      actions: ['exclude', 'discuss_replacement'],
    },
    final: false,
    payment: 'unpaid',
    paymentTitle: 'Не оплачено (счёт предварительный)',
    summaryNote: (c) =>
      `Итог по ${c.quoted} из ${c.total} позиций. Окончательным станет после вашего решения по ${decisionOn(c.missing)}.`,
  },
  payment: {
    stage: 'payment',
    title: 'Ожидаем оплату',
    description: 'Все позиции обработаны, окончательный счёт готов.',
    next: 'После оплаты передадим заказ в отгрузку.',
    stepNote: () => 'Счёт готов, ждём оплату.',
    actionText: () => 'Оплатите счёт, чтобы мы передали заказ в отгрузку.',
    showQuotes: true,
    unquoted: {
      status: 'excluded',
      note: 'Позиция исключена из заказа по вашему решению.',
      actions: [],
    },
    final: true,
    payment: 'unpaid',
    summaryNote: (c) => `Окончательный итог по ${c.quoted} из ${c.total} позиций. ${notIncluded(c.missing)}`,
  },
  fulfilment: {
    stage: 'fulfilment',
    title: 'Оплачено, готовим отгрузку',
    description: 'Оплата получена, товары комплектуются.',
    next: 'Передадим заказ в отгрузку в указанные сроки.',
    stepNote: () => 'Оплата получена, комплектуем заказ.',
    actionText: null,
    showQuotes: true,
    unquoted: {
      status: 'excluded',
      note: 'Позиция исключена из заказа по вашему решению.',
      actions: [],
    },
    final: true,
    payment: 'paid',
    summaryNote: (c) => `Окончательный итог по ${c.quoted} из ${c.total} позиций. ${notIncluded(c.missing)}`,
  },
}

export const ORDER_NUMBER = raw.number

export function buildOrder(scenario: Scenario): Order {
  const def = SCENARIO_DEFS[scenario]
  const stageIndex = STEPS.findIndex((s) => s.code === def.stage)

  const items: Order['items'] = raw.items.map((item) => {
    const base = { id: item.id, clientName: item.clientName, quantity: item.quantity, unit: item.unit }
    if (def.showQuotes && item.status === 'matched') {
      return {
        ...base,
        status: 'matched' as const,
        proposal: {
          supplierName: item.supplierName!,
          supplierSku: item.supplierSku!,
          unitPriceKopecks: item.unitPriceKopecks!,
          lineTotalKopecks: item.lineTotalKopecks!,
          shippingEta: item.shippingEta,
        },
        statusNote: null,
        actions: [],
      }
    }
    return {
      ...base,
      status: def.unquoted.status,
      proposal: null,
      statusNote: def.unquoted.note,
      actions: def.unquoted.actions,
    }
  })

  const matched = items.filter((i) => i.proposal !== null)
  const total = matched.reduce((acc, i) => acc + (i.proposal?.lineTotalKopecks ?? 0), 0)
  const totalItems = items.length
  // Позиции без предложения считаем по исходным данным, а не по тому, что показано в сценарии.
  const missing = raw.items.filter((i) => i.status !== 'matched').length
  const counts: Counts = {
    quoted: raw.items.length - missing,
    total: totalItems,
    missing,
  }

  return {
    number: raw.number,
    currency: 'RUB',
    stage: {
      code: def.stage,
      title: def.title,
      description: def.description,
      next: def.next,
      actionRequired: def.actionText !== null,
      actionText: def.actionText ? def.actionText(counts) : null,
      steps: STEPS.map((s, i) => ({
        code: s.code,
        title: s.title,
        state: i < stageIndex ? 'done' : i === stageIndex ? 'current' : 'upcoming',
        note: i === stageIndex ? def.stepNote(counts) : null,
      })),
    },
    payment: { status: def.payment, title: def.paymentTitle ?? PAYMENT_TITLES[def.payment] },
    payer: raw.payer,
    invoice: matched.length
      ? {
          number: raw.invoice.number,
          isPreliminary: !def.final,
          isTraining: raw.invoice.isTraining,
          coversItems: matched.length,
          totalItems,
          note: raw.invoice.note,
        }
      : null,
    items,
    summary: {
      totalItems,
      quotedItems: matched.length,
      totalKopecks: matched.length === 0 ? null : total,
      isFinal: def.final,
      note: def.summaryNote(counts),
    },
  }
}
