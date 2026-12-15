import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Wallet as WalletIcon, Plus, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore, MAX_TOP_UP_KOPECKS, MAX_WALLET_BALANCE_KOPECKS, MIN_TOP_UP_KOPECKS } from '../context/StoreContext'
import type { WalletTransactionType } from '../types'

const money = (kopecks: number) => `${(kopecks / 100).toLocaleString('ru-RU', { minimumFractionDigits: kopecks % 100 ? 2 : 0, maximumFractionDigits: 2 })} ₽`
const filters: Array<'Все операции' | WalletTransactionType> = ['Все операции', 'Пополнение', 'Покупка', 'Возврат средств']
const quickAmounts = [1000, 5000, 10000, 25000, 50000, 100000]

export default function WalletPage() {
  const { wallet, topUp, getTransactions } = useStore()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'Все операции' | WalletTransactionType>('Все операции')
  const [sortNewest, setSortNewest] = useState(true)
  const balance = wallet.balanceKopecks
  const remaining = MAX_WALLET_BALANCE_KOPECKS - balance
  const progress = Math.min(100, balance / MAX_WALLET_BALANCE_KOPECKS * 100)

  const transactions = getTransactions()
    .filter((item) => filter === 'Все операции' || item.type === filter)
    .sort((a, b) => sortNewest
      ? new Date(b.date).getTime() - new Date(a.date).getTime()
      : new Date(a.date).getTime() - new Date(b.date).getTime())

  const submitTopUp = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^\d+$/.test(amount)) {
      setError('Введите целую сумму цифрами')
      return
    }
    const rubles = Number(amount)
    const kopecks = rubles * 100
    if (!Number.isSafeInteger(kopecks) || kopecks < MIN_TOP_UP_KOPECKS) {
      setError('Минимальное пополнение — 100 ₽')
      return
    }
    if (kopecks > MAX_TOP_UP_KOPECKS) {
      setError('Максимальное пополнение за одну операцию — 100 000 ₽')
      return
    }
    if (kopecks > remaining) {
      setError(`Сумма превышает доступный лимит. Сейчас можно пополнить не более ${money(remaining)}.`)
      return
    }
    const result = topUp(rubles)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setError('')
    setAmount('')
  }

  const chooseAmount = (value: number) => {
    setAmount(String(value))
    setError('')
  }

  return (
    <div className="container wallet-page">
      <div className="page-heading"><div><span>Демо-сервис DIGITALTECH</span><h1>Виртуальный кошелёк</h1></div><Link className="button secondary" to="/orders">К заказам</Link></div>
      <div className="wallet-layout">
        <section className="wallet-balance-card">
          <div className="wallet-card-top"><span><WalletIcon size={20} />Демо-баланс</span><span className="wallet-demo-tag">Не реальные деньги</span></div>
          <strong className="wallet-balance">{money(balance)}</strong>
          <div className="wallet-limit-line"><span>Лимит кошелька</span><b>{money(MAX_WALLET_BALANCE_KOPECKS)}</b></div>
          <div className="wallet-progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>
          <div className="wallet-limit-line"><span>Доступно для пополнения</span><b>{money(remaining)}</b></div>
        </section>

        <section className="wallet-topup-card">
          <div className="section-heading"><div><span>Мгновенное зачисление</span><h2>Пополнить кошелёк</h2></div></div>
          <div className="quick-amounts">{quickAmounts.map((value) => <button type="button" key={value} onClick={() => chooseAmount(value)} className={amount === String(value) ? 'active' : ''}>{value.toLocaleString('ru-RU')} ₽</button>)}</div>
          <form onSubmit={submitTopUp} noValidate>
            <label htmlFor="wallet-amount">Своя сумма, ₽</label>
            <div className="wallet-input-row"><input id="wallet-amount" type="text" inputMode="numeric" pattern="[0-9]*" value={amount} onChange={(event) => {
              const next = event.target.value
              if (/^\d*$/.test(next)) {
                setAmount(next)
                setError('')
              } else setError('Разрешены только цифры')
            }} placeholder="От 100 до 100 000" /><button className="button primary" type="submit"><Plus size={17} />Пополнить</button></div>
            {error && <small className="form-error wallet-error" role="alert">{error}</small>}
            <p className="wallet-hint">Минимум 100 ₽ · не более 100 000 ₽ за операцию</p>
          </form>
        </section>
      </div>

      <section className="wallet-history">
        <div className="section-heading"><div><span>Движение средств</span><h2>История операций</h2></div><div className="wallet-history-controls">
          <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} aria-label="Фильтр операций">{filters.map((item) => <option key={item}>{item}</option>)}</select>
          <button className="button secondary" onClick={() => setSortNewest((current) => !current)}><Clock3 size={16} />{sortNewest ? 'Сначала новые' : 'Сначала старые'}</button>
        </div></div>
        {!transactions.length ? <div className="wallet-empty"><div><WalletIcon size={30} /></div><h3>Операций пока нет</h3><p>Пополните виртуальный кошелёк — запись появится здесь.</p></div> :
          <div className="wallet-transactions">{transactions.map((transaction) => {
            const isCredit = transaction.type !== 'Покупка'
            const Icon = transaction.type === 'Покупка' ? ArrowUpRight : ArrowDownLeft
            return <article className="wallet-transaction" key={transaction.id}>
              <div className={`transaction-icon ${isCredit ? 'credit' : 'debit'}`}><Icon size={19} /></div>
              <div className="transaction-main"><strong>{transaction.type}</strong><span>{transaction.description}</span><small>{new Date(transaction.date).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
              <div className="transaction-balance"><span>Баланс: {money(transaction.balanceBeforeKopecks)} → {money(transaction.balanceAfterKopecks)}</span><strong className={isCredit ? 'credit-text' : 'debit-text'}>{isCredit ? '+' : '−'}{money(transaction.amountKopecks)}</strong></div>
            </article>
          })}
        </div>}
      </section>
    </div>
  )
}
