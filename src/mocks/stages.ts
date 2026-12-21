import type { Order, PaymentStatus, StageCode } from '../api/schemas'
import raw from './order.json'

/** «Серверная» логика: по этапу собирает ответ API. Страница эту логику не знает. */

interface StageDef {
  code: StageCode
  stepTitle: string
  title: string
  description: string
  next: string
  actionRequired: boolean
  actionText: string | null
  payment: PaymentStatus
}

export const STAGES: StageDef[] = [
  {
    code: 'received',
    stepTitle: 'Заявка получена',
    title: 'Заявка получена',
    description: 'Мы приняли вашу заявку, она в очереди на обработку.',
    next: 'Менеджер начнёт подбор товаров.',
    actionRequired: false,
    actionText: null,
    payment: 'not_invoiced',
  },
  {
    code: 'sourcing',
    stepTitle: 'Подбор товаров',
    title: 'Подбираем товары',
    description: 'Сотрудники ищут товары у поставщиков по вашим позициям.',
    next: 'Сообщим, когда будут цены и сроки.',
    actionRequired: false,
    actionText: null,
    payment: 'not_invoiced',
  },
  {
    code: 'partially_quoted',
    stepTitle: 'Предложение',
    title: 'Предложение готово частично',
    description:
      'Подобрана часть позиций, по остальным подбор продолжается. Выставлен предварительный счёт на подобранные позиции.',
    next: 'Подберём оставшиеся позиции, итог может измениться.',
    actionRequired: false,
    actionText: null,
    payment: 'unpaid',
  },
  {
    code: 'needs_decision',
    stepTitle: 'Ваше решение',
    title: 'Нужно ваше решение',
    description: 'Одну позицию подобрать не удалось.',
    next: 'Менеджер ждёт вашего ответа по замене этой позиции.',
    actionRequired: true,
    actionText:
      'Оплатите счёт на подобранные позиции или свяжитесь с менеджером, чтобы обсудить замену недостающей позиции.',
    payment: 'unpaid',
  },
  {
    code: 'in_fulfilment',
    stepTitle: 'Отгрузка',
    title: 'Оплачено, готовим отгрузку',
    description: 'Оплата получена, товары комплектуются.',
    next: 'Передадим заказ в отгрузку в указанные сроки.',
    actionRequired: false,
    actionText: null,
    payment: 'paid',
  },
]

export const DEFAULT_STAGE: StageCode = 'partially_quoted'

export const PAYMENT_TITLES: Record<PaymentStatus, string> = {
  not_invoiced: 'Счёт ещё не выставлен',
  unpaid: 'Ожидает оплаты',
  paid: 'Оплачено',
}

export function isStageCode(value: string | null): value is StageCode {
  return STAGES.some((s) => s.code === value)
}

export const ORDER_NUMBER = raw.number

export function buildOrder(stageCode: StageCode): Order {
  const stageIndex = STAGES.findIndex((s) => s.code === stageCode)
  const stage = STAGES[stageIndex]
  const quoting = stageIndex >= 2 // с этапа 3 есть предложение по подобранным позициям
  const decided = stageIndex >= 3 // с этапа 4 неподобранная позиция признана недоступной

  const items: Order['items'] = raw.items.map((item) => {
    const base = { id: item.id, clientName: item.clientName, quantity: item.quantity, unit: item.unit }
    if (quoting && item.status === 'matched') {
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
      }
    }
    if (decided && item.status === 'pending') {
      return {
        ...base,
        status: 'unavailable' as const,
        proposal: null,
        statusNote:
          'Поставщики не смогли предложить эту позицию. В итог она не входит, менеджер свяжется с вами по замене.',
      }
    }
    return {
      ...base,
      status: 'pending' as const,
      proposal: null,
      statusNote: quoting
        ? 'Подбираем у поставщиков. Цену и срок сообщим, когда подберём.'
        : stageIndex === 0
          ? 'Позиция в очереди на подбор.'
          : 'Ищем подходящий товар у поставщиков.',
    }
  })

  const matched = items.filter((i) => i.proposal !== null)
  const total = matched.reduce((acc, i) => acc + (i.proposal?.lineTotalKopecks ?? 0), 0)
  const totalItems = items.length
  const isFinal = decided

  return {
    number: raw.number,
    currency: 'RUB',
    stage: {
      code: stage.code,
      title: stage.title,
      description: stage.description,
      next: stage.next,
      actionRequired: stage.actionRequired,
      actionText: stage.actionText,
      steps: STAGES.map((s, i) => ({
        code: s.code,
        title: s.stepTitle,
        state: i < stageIndex ? 'done' : i === stageIndex ? 'current' : 'upcoming',
      })),
    },
    payment: { status: stage.payment, title: PAYMENT_TITLES[stage.payment] },
    payer: raw.payer,
    invoice: quoting
      ? {
          number: raw.invoice.number,
          isPreliminary: !isFinal,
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
      isFinal,
      note: !quoting
        ? 'Итог будет рассчитан, когда мы подберём товары.'
        : isFinal
          ? `Итог по ${matched.length} из ${totalItems} позиций. Позиция, которую не удалось подобрать, в итог не входит.`
          : `Итог по ${matched.length} из ${totalItems} позиций. Остальные позиции ещё в подборе, итог может измениться.`,
    },
  }
}
