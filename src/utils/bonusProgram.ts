import { siteDecorations } from '../data/siteDecorations'
import type { BonusProgramState, BonusTransaction, SiteDecorationId } from '../types'

const MAX_BONUS_TRANSACTIONS = 5000
const decorationIds = new Set(siteDecorations.map((decoration) => decoration.id))

export const ORDER_SUCCESS_EVENT = 'digitaltech:order-success'

export function emptyBonusProgram(): BonusProgramState {
  return { points: 0, transactions: [], purchasedDecor: [], enabledDecor: [] }
}

export function calculateCashback(total: number): number {
  if (!Number.isSafeInteger(total) || total <= 0) return 0
  const points = Math.round(total * 0.12)
  return Number.isSafeInteger(points) ? points : 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validTransaction(value: unknown): value is BonusTransaction {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    Number.isFinite(Date.parse(value.date)) &&
    (value.type === 'Начисление' || value.type === 'Списание') &&
    Number.isSafeInteger(value.points) && Number(value.points) > 0 &&
    typeof value.description === 'string'
}

function validDecorationIds(value: unknown): SiteDecorationId[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is SiteDecorationId =>
    typeof id === 'string' && decorationIds.has(id as SiteDecorationId)
  ))]
}

export function parseBonusProgram(value: unknown): BonusProgramState {
  if (!isRecord(value)) return emptyBonusProgram()
  const points = Number.isSafeInteger(value.points) && Number(value.points) >= 0
    ? Number(value.points)
    : 0
  const transactions = Array.isArray(value.transactions)
    ? value.transactions.filter(validTransaction).slice(0, MAX_BONUS_TRANSACTIONS)
    : []
  const purchasedDecor = validDecorationIds(value.purchasedDecor)
  const owned = new Set(purchasedDecor)
  const enabledDecor = validDecorationIds(value.enabledDecor).filter((id) => owned.has(id))
  return { points, transactions, purchasedDecor, enabledDecor }
}

export function awardCashback(
  program: BonusProgramState,
  total: number,
  orderId: string,
  date: string,
): { program: BonusProgramState; points: number } {
  const points = calculateCashback(total)
  const id = `cashback:${orderId}`
  if (!points || program.transactions.some((transaction) => transaction.id === id)) {
    return { program, points: 0 }
  }
  const transaction: BonusTransaction = {
    id,
    date,
    type: 'Начисление',
    points,
    description: `Кэшбэк за заказ ${orderId}`,
  }
  return {
    program: {
      ...program,
      points: program.points + points,
      transactions: [transaction, ...program.transactions].slice(0, MAX_BONUS_TRANSACTIONS),
    },
    points,
  }
}

export function purchaseDecoration(
  program: BonusProgramState,
  id: SiteDecorationId,
  transactionId: string,
  date: string,
): { ok: boolean; program: BonusProgramState; message: string } {
  const decoration = siteDecorations.find((item) => item.id === id)
  if (!decoration) return { ok: false, program, message: 'Декор не найден' }
  if (program.purchasedDecor.includes(id)) {
    return { ok: true, program, message: 'Декор уже куплен' }
  }
  if (program.points < decoration.price) {
    return { ok: false, program, message: `Не хватает ${decoration.price - program.points} баллов` }
  }
  const transaction: BonusTransaction = {
    id: transactionId,
    date,
    type: 'Списание',
    points: decoration.price,
    description: `Покупка декора «${decoration.name}»`,
  }
  return {
    ok: true,
    program: {
      ...program,
      points: program.points - decoration.price,
      transactions: [transaction, ...program.transactions].slice(0, MAX_BONUS_TRANSACTIONS),
      purchasedDecor: [...program.purchasedDecor, id],
      enabledDecor: [...program.enabledDecor, id],
    },
    message: `«${decoration.name}» куплен и включён`,
  }
}

export function toggleDecoration(program: BonusProgramState, id: SiteDecorationId): BonusProgramState {
  if (!program.purchasedDecor.includes(id)) return program
  const enabledDecor = program.enabledDecor.includes(id)
    ? program.enabledDecor.filter((item) => item !== id)
    : [...program.enabledDecor, id]
  return { ...program, enabledDecor }
}
