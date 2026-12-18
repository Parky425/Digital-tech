import { describe, expect, it } from 'vitest'
import { calculateCashback, emptyBonusProgram, parseBonusProgram, purchaseDecoration } from './bonusProgram'

describe('bonus program', () => {
  it('calculates cashback at 12 percent of the final order total', () => {
    expect(calculateCashback(10000)).toBe(1200)
    expect(calculateCashback(105)).toBe(13)
    expect(calculateCashback(-100)).toBe(0)
  })

  it('charges points once when buying decoration', () => {
    const starting = { ...emptyBonusProgram(), points: 100 }
    const purchase = purchaseDecoration(starting, 'snowfall', 'decor-1', '2026-12-18T00:00:00.000Z')

    expect(purchase.ok).toBe(true)
    expect(purchase.program.points).toBe(40)
    expect(purchase.program.purchasedDecor).toContain('snowfall')
    expect(purchase.program.enabledDecor).toContain('snowfall')

    const repeated = purchaseDecoration(purchase.program, 'snowfall', 'decor-2', '2026-12-18T00:00:00.000Z')
    expect(repeated.ok).toBe(true)
    expect(repeated.program.points).toBe(40)
    expect(repeated.program.transactions).toHaveLength(1)
  })

  it('rejects a decoration purchase when the balance is insufficient', () => {
    const starting = { ...emptyBonusProgram(), points: 10 }
    const result = purchaseDecoration(starting, 'snowfall', 'decor-1', '2026-12-18T00:00:00.000Z')

    expect(result.ok).toBe(false)
    expect(result.program).toBe(starting)
    expect(result.program.points).toBe(10)
  })

  it('validates saved points, transaction history, and owned decorations', () => {
    const restored = parseBonusProgram({
      points: 250,
      transactions: [
        { id: 'ok', date: '2026-12-18T00:00:00.000Z', type: 'Начисление', points: 120, description: 'Заказ' },
        { id: 'bad', date: 'not-a-date', type: 'Списание', points: 500, description: 'Invalid' },
      ],
      purchasedDecor: ['snowfall', 'unknown', 'snowfall'],
      enabledDecor: ['garland', 'snowfall'],
    })

    expect(restored).toEqual({
      points: 250,
      transactions: [{ id: 'ok', date: '2026-12-18T00:00:00.000Z', type: 'Начисление', points: 120, description: 'Заказ' }],
      purchasedDecor: ['snowfall'],
      enabledDecor: ['snowfall'],
    })
    expect(parseBonusProgram({ points: -1 }).points).toBe(0)
    expect(parseBonusProgram(null)).toEqual(emptyBonusProgram())
  })
})
