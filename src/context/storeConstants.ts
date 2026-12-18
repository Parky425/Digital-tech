import type { Wallet } from '../types'
import { MAX_WALLET_BALANCE_KOPECKS } from '../utils/wallet'

export { MAX_WALLET_BALANCE_KOPECKS }

export const MAX_CART_QUANTITY = 20
export const MIN_TOP_UP_KOPECKS = 10_000
export const MAX_TOP_UP_KOPECKS = 10_000_000

export const emptyWallet: Wallet = { balanceKopecks: 0, transactions: [] }
