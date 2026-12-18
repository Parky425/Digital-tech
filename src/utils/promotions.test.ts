import { describe, expect, it } from 'vitest'
import { calculatePromoDiscount, validatePromoCode } from './promotions'

describe('checkout promotions', () => {
  it('applies SAVE10 as a ten-percent discount', () => {
    expect(validatePromoCode(' save10 ', 20000)).toMatchObject({ ok: true, code: 'SAVE10' })
    expect(calculatePromoDiscount('SAVE10', 20000)).toBe(2000)
  })

  it('requires the minimum order amount for TECH5000', () => {
    expect(validatePromoCode('TECH5000', 49999).ok).toBe(false)
    expect(validatePromoCode('TECH5000', 50000).ok).toBe(true)
    expect(calculatePromoDiscount('TECH5000', 50000)).toBe(5000)
    expect(calculatePromoDiscount('TECH5000', 3000)).toBe(0)
  })

  it('rejects inherited object property names as promo codes', () => {
    expect(validatePromoCode('constructor', 100000).ok).toBe(false)
    expect(calculatePromoDiscount('toString', 100000)).toBe(0)
  })
})
