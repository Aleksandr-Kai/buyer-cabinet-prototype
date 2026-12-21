import { z } from 'zod'

/** Контракт API: docs/api-contract.md. Любой ответ сервера проходит через эти схемы. */

export const stageCodeSchema = z.enum([
  'received',
  'sourcing',
  'clarification',
  'payment',
  'fulfilment',
])
export type StageCode = z.infer<typeof stageCodeSchema>

export const paymentStatusSchema = z.enum(['not_invoiced', 'unpaid', 'paid'])
export type PaymentStatus = z.infer<typeof paymentStatusSchema>

const kopecks = z.number().int().nonnegative()

const stepSchema = z.object({
  code: stageCodeSchema,
  title: z.string(),
  state: z.enum(['done', 'current', 'upcoming']),
  /** Короткое пояснение под активным этапом: что происходит или почему мы здесь. У остальных null. */
  note: z.string().nullable(),
})

const stageSchema = z.object({
  code: stageCodeSchema,
  title: z.string(),
  description: z.string(),
  next: z.string(),
  actionRequired: z.boolean(),
  actionText: z.string().nullable(),
  steps: z.array(stepSchema).min(1),
})

const payerSchema = z.object({
  name: z.string(),
  inn: z.string(),
  kpp: z.string(),
  address: z.string(),
  email: z.string(),
  isFictional: z.boolean(),
  note: z.string(),
})

const invoiceSchema = z.object({
  number: z.string(),
  isPreliminary: z.boolean(),
  isTraining: z.boolean(),
  coversItems: z.number().int().nonnegative(),
  totalItems: z.number().int().positive(),
  note: z.string(),
})

const proposalSchema = z.object({
  supplierName: z.string(),
  supplierSku: z.string(),
  unitPriceKopecks: kopecks,
  lineTotalKopecks: kopecks,
  shippingEta: z.string().nullable(),
})

const itemSchema = z
  .object({
    id: z.number().int().positive(),
    status: z.enum(['matched', 'pending', 'unavailable', 'excluded']),
    clientName: z.string(),
    quantity: z.number().positive(),
    unit: z.string(),
    proposal: proposalSchema.nullable(),
    statusNote: z.string().nullable(),
    /** Действия, которые сервер разрешает покупателю над этой позицией. */
    actions: z.array(z.enum(['exclude', 'discuss_replacement'])),
  })
  .refine((item) => (item.status === 'matched') === (item.proposal !== null), {
    message: 'proposal должен быть задан ровно у позиций со статусом matched',
  })
  .refine(
    (item) =>
      item.proposal === null ||
      item.proposal.lineTotalKopecks === item.quantity * item.proposal.unitPriceKopecks,
    { message: 'сумма позиции не равна количество × цена' },
  )

const summarySchema = z.object({
  totalItems: z.number().int().positive(),
  quotedItems: z.number().int().nonnegative(),
  /** null — итог ещё не рассчитан. Это не ноль. */
  totalKopecks: kopecks.nullable(),
  isFinal: z.boolean(),
  note: z.string(),
})

export const orderSchema = z
  .object({
    number: z.string(),
    currency: z.literal('RUB'),
    stage: stageSchema,
    payment: z.object({ status: paymentStatusSchema, title: z.string() }),
    payer: payerSchema,
    invoice: invoiceSchema.nullable(),
    items: z.array(itemSchema).min(1),
    summary: summarySchema,
  })
  .superRefine((order, ctx) => {
    const matched = order.items.filter((i) => i.proposal !== null)
    const sum = matched.reduce((acc, i) => acc + (i.proposal?.lineTotalKopecks ?? 0), 0)
    const expected = matched.length === 0 ? null : sum
    if (order.summary.totalKopecks !== expected) {
      ctx.addIssue({ code: 'custom', message: 'итог не равен сумме подобранных позиций' })
    }
    if (order.summary.quotedItems !== matched.length) {
      ctx.addIssue({ code: 'custom', message: 'quotedItems не равен числу подобранных позиций' })
    }
  })

export type Order = z.infer<typeof orderSchema>
export type OrderItem = Order['items'][number]
export type ItemAction = OrderItem['actions'][number]

export const replacementResponseSchema = z.object({ message: z.string() })

export const apiErrorBodySchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
})
