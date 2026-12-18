import { describe, expect, it } from 'vitest'
import { debitWallet } from './wallet'

describe('wallet debit', () => {
  it('debits the balance and records the purchase transaction', () => {
    const result = debitWallet(
      { balanceKopecks: 2500000, transactions: [] },
      1250000,
      'Оплата заказа DT-001',
      'WT-001',
      '2026-12-18T00:00:00.000Z',
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.wallet.balanceKopecks).toBe(1250000)
    expect(result.wallet.transactions[0]).toMatchObject({
      type: 'Покупка',
      amountKopecks: 1250000,
      balanceBeforeKopecks: 2500000,
      balanceAfterKopecks: 1250000,
      description: 'Оплата заказа DT-001',
    })
  })

  it('rejects a debit that exceeds the wallet balance without changing it', () => {
    const wallet = { balanceKopecks: 10000, transactions: [] }
    const result = debitWallet(wallet, 10001, 'Заказ', 'WT-002', '2026-12-18T00:00:00.000Z')

    expect(result).toMatchObject({ ok: false, message: 'Недостаточно средств в виртуальном кошельке' })
    expect(wallet.balanceKopecks).toBe(10000)
    expect(wallet.transactions).toHaveLength(0)
  })
})
