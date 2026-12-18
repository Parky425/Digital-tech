import { promoCodes } from '../data/promos'

export type PromoValidation =
  | { ok: true; code: string; message: string }
  | { ok: false; message: string }

export function validatePromoCode(code: string, subtotal: number): PromoValidation {
  const normalized = code.trim().toUpperCase()
  const promo = Object.prototype.hasOwnProperty.call(promoCodes, normalized) ? promoCodes[normalized] : undefined
  if (!promo) return { ok: false, message: 'Промокод не найден' }
  if (promo.minSubtotal !== undefined && subtotal < promo.minSubtotal) {
    return { ok: false, message: `Минимальная сумма заказа для ${normalized} — ${promo.minSubtotal.toLocaleString('ru-RU')} ₽` }
  }
  return { ok: true, code: normalized, message: `Промокод ${normalized} применён` }
}

export function calculatePromoDiscount(code: string | null, subtotal: number): number {
  const promo = code && Object.prototype.hasOwnProperty.call(promoCodes, code) ? promoCodes[code] : undefined
  if (!promo || (promo.minSubtotal !== undefined && subtotal < promo.minSubtotal)) return 0
  const discount = promo.type === 'percent' ? Math.round(subtotal * promo.value / 100) : promo.value
  return Math.min(discount, subtotal)
}
