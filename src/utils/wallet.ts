import type { Wallet, WalletTransaction, WalletTransactionType } from '../types'

export const MAX_WALLET_BALANCE_KOPECKS = 100_000_000

export type WalletOperationResult =
  | { ok: true; wallet: Wallet; message: string }
  | { ok: false; message: string }

export function applyWalletTransaction(
  wallet: Wallet,
  type: WalletTransactionType,
  amountKopecks: number,
  description: string,
  direction: 1 | -1,
  id: string,
  date: string,
): WalletOperationResult {
  const nextBalance = wallet.balanceKopecks + direction * amountKopecks
  if (!Number.isSafeInteger(amountKopecks) || amountKopecks <= 0 ||
      !Number.isSafeInteger(nextBalance) || nextBalance < 0 || nextBalance > MAX_WALLET_BALANCE_KOPECKS) {
    return {
      ok: false,
      message: direction === -1 && nextBalance < 0
        ? 'Недостаточно средств в виртуальном кошельке'
        : 'Операция превышает допустимый лимит кошелька',
    }
  }
  const transaction: WalletTransaction = {
    id,
    date,
    type,
    amountKopecks,
    balanceBeforeKopecks: wallet.balanceKopecks,
    balanceAfterKopecks: nextBalance,
    description,
  }
  return {
    ok: true,
    wallet: { balanceKopecks: nextBalance, transactions: [transaction, ...wallet.transactions] },
    message: type === 'Пополнение'
      ? 'Баланс успешно пополнен'
      : type === 'Покупка'
        ? 'Оплата кошельком прошла успешно'
        : 'Средства возвращены на кошелёк',
  }
}

export function debitWallet(wallet: Wallet, amountKopecks: number, description: string, id: string, date: string): WalletOperationResult {
  return applyWalletTransaction(wallet, 'Покупка', amountKopecks, description, -1, id, date)
}
