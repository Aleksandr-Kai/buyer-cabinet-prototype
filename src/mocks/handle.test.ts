import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { getOrderFromResponse } from './testUtils'
import { orderSchema } from '../api/schemas'
import { handle, type HandlerDeps } from './handle'
import { SCENARIOS } from './stages'

const deps: HandlerDeps = {
  loadInvoice: async () => {
    const buf = await readFile(new URL('./assets/invoice-demo.pdf', import.meta.url))
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  },
}

const call = (path: string, headers: Record<string, string> = {}) =>
  handle(
    new Request(`http://localhost${path}`, {
      headers: { Authorization: 'Bearer test', ...headers },
    }),
    deps,
  )

describe('GET /api/orders/:number', () => {
  it('по умолчанию отдаёт итог 131 786 ₽ по 9 из 10 позиций', async () => {
    const response = await call('/api/orders/853933')
    expect(response.status).toBe(200)
    const order = await getOrderFromResponse(response)
    expect(order.summary.totalKopecks).toBe(13_178_600)
    expect(order.summary.quotedItems).toBe(9)
    expect(order.summary.totalItems).toBe(10)
    expect(order.summary.isFinal).toBe(false)
    expect(order.stage.code).toBe('sourcing')
    expect(order.payment.status).toBe('unpaid')
  })

  it('сумма позиции равна количество × цена', async () => {
    const order = await getOrderFromResponse(await call('/api/orders/853933'))
    for (const item of order.items) {
      if (item.proposal) {
        expect(item.proposal.lineTotalKopecks).toBe(item.quantity * item.proposal.unitPriceKopecks)
      }
    }
  })

  it('позиция без подбора не входит в итог и не имеет цены', async () => {
    const order = await getOrderFromResponse(await call('/api/orders/853933'))
    const pending = order.items.find((i) => i.status === 'pending')
    expect(pending?.id).toBe(10)
    expect(pending?.proposal).toBeNull()
    expect(pending?.statusNote).toBeTruthy()
  })

  it.each(SCENARIOS)('сценарий %s проходит валидацию контракта', async (code) => {
    const response = await call('/api/orders/853933', { 'X-Demo-Stage': code })
    expect(orderSchema.safeParse(await response.json()).success).toBe(true)
  })

  it('до подбора итог равен null, а не нулю', async () => {
    for (const code of ['received', 'sourcing_started'] as const) {
      const order = await getOrderFromResponse(
        await call('/api/orders/853933', { 'X-Demo-Stage': code }),
      )
      expect(order.summary.totalKopecks).toBeNull()
      expect(order.invoice).toBeNull()
      expect(order.payment.status).toBe('not_invoiced')
    }
  })

  it('подбор остаётся текущим этапом, пока обработаны не все позиции', async () => {
    for (const code of ['sourcing_started', 'sourcing_partial'] as const) {
      const order = await getOrderFromResponse(
        await call('/api/orders/853933', { 'X-Demo-Stage': code }),
      )
      expect(order.stage.code).toBe('sourcing')
      expect(order.stage.steps.find((s) => s.state === 'current')?.code).toBe('sourcing')
      expect(order.stage.actionRequired).toBe(false)
    }
  })

  it('пояснение есть только у активного этапа', async () => {
    for (const code of SCENARIOS) {
      const order = await getOrderFromResponse(
        await call('/api/orders/853933', { 'X-Demo-Stage': code }),
      )
      const withNote = order.stage.steps.filter((s) => s.note !== null)
      expect(withNote).toHaveLength(1)
      expect(withNote[0].state).toBe('current')
    }
  })

  it('уточнение: позиция 10 недоступна, нужно действие, итог ещё не окончательный', async () => {
    const order = await getOrderFromResponse(
      await call('/api/orders/853933', { 'X-Demo-Stage': 'clarification' }),
    )
    expect(order.stage.code).toBe('clarification')
    expect(order.stage.actionRequired).toBe(true)
    expect(order.items.find((i) => i.id === 10)?.status).toBe('unavailable')
    expect(order.summary.totalKopecks).toBe(13_178_600)
    expect(order.summary.isFinal).toBe(false)
    expect(order.invoice?.isPreliminary).toBe(true)
  })

  it('оплата: итог окончательный, счёт не предварительный, ждём оплату', async () => {
    const order = await getOrderFromResponse(
      await call('/api/orders/853933', { 'X-Demo-Stage': 'payment' }),
    )
    expect(order.stage.code).toBe('payment')
    expect(order.stage.actionRequired).toBe(true)
    expect(order.summary.isFinal).toBe(true)
    expect(order.invoice?.isPreliminary).toBe(false)
    expect(order.payment.status).toBe('unpaid')
    expect(order.summary.totalKopecks).toBe(13_178_600)
  })

  it('отгрузка только после оплаты', async () => {
    const order = await getOrderFromResponse(
      await call('/api/orders/853933', { 'X-Demo-Stage': 'fulfilment' }),
    )
    expect(order.stage.code).toBe('fulfilment')
    expect(order.payment.status).toBe('paid')
  })

  it('ошибки: чужая заявка, нет токена, имитация сбоя', async () => {
    expect((await call('/api/orders/000')).status).toBe(404)
    const noAuth = await handle(new Request('http://localhost/api/orders/853933'), deps)
    expect(noAuth.status).toBe(401)
    expect((await call('/api/orders/853933', { 'X-Demo-Fail': '500' })).status).toBe(500)
    const forbidden = await call('/api/orders/853933', { 'X-Demo-Fail': '403' })
    expect(forbidden.status).toBe(403)
    expect((await forbidden.json()).error.code).toBe('forbidden')
  })
})

describe('GET /api/orders/:number/invoice', () => {
  it('отдаёт PDF с именем файла', async () => {
    const response = await call('/api/orders/853933/invoice')
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/pdf')
    expect(response.headers.get('Content-Disposition')).toContain('invoice-DEMO-853933.pdf')
    const bytes = new Uint8Array(await response.arrayBuffer())
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe('%PDF-')
  })

  it('до выставления счёта отвечает 409', async () => {
    const response = await call('/api/orders/853933/invoice', { 'X-Demo-Stage': 'sourcing_started' })
    expect(response.status).toBe(409)
  })
})

const post = (path: string, headers: Record<string, string> = {}) =>
  handle(
    new Request(`http://localhost${path}`, {
      method: 'POST',
      headers: { Authorization: 'Bearer test', ...headers },
    }),
    deps,
  )

describe('действия над позицией', () => {
  it('на этапе уточнения у позиции 10 доступны оба действия, у остальных нет', async () => {
    const order = await getOrderFromResponse(
      await call('/api/orders/853933', { 'X-Demo-Stage': 'clarification' }),
    )
    expect(order.items.find((i) => i.id === 10)?.actions).toEqual(['exclude', 'discuss_replacement'])
    expect(order.items.filter((i) => i.id !== 10).every((i) => i.actions.length === 0)).toBe(true)
  })

  it('в других сценариях действий над позицией нет', async () => {
    for (const code of ['sourcing_partial', 'payment', 'fulfilment'] as const) {
      const order = await getOrderFromResponse(
        await call('/api/orders/853933', { 'X-Demo-Stage': code }),
      )
      expect(order.items.every((i) => i.actions.length === 0)).toBe(true)
    }
  })

  it('исключение позиции переводит заявку к оплате, итог не меняется', async () => {
    const response = await post('/api/orders/853933/items/10/exclude', {
      'X-Demo-Stage': 'clarification',
    })
    expect(response.status).toBe(200)
    const order = await getOrderFromResponse(response)
    expect(order.stage.code).toBe('payment')
    expect(order.items.find((i) => i.id === 10)?.status).toBe('excluded')
    expect(order.summary.totalKopecks).toBe(13_178_600)
    expect(order.summary.isFinal).toBe(true)
  })

  it('обсуждение замены не меняет статус и возвращает сообщение', async () => {
    const response = await post('/api/orders/853933/items/10/replacement', {
      'X-Demo-Stage': 'clarification',
    })
    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({ message: 'Менеджер свяжется с вами по замене.' })
  })

  it('недоступное действие даёт 409, неизвестная позиция 404', async () => {
    expect((await post('/api/orders/853933/items/10/exclude')).status).toBe(409)
    expect(
      (await post('/api/orders/853933/items/99/exclude', { 'X-Demo-Stage': 'clarification' }))
        .status,
    ).toBe(404)
  })
})
