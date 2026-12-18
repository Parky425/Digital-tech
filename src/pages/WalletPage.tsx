import { ArrowDownLeft, ArrowUpRight, Wallet as WalletIcon, Plus, Clock3, Download, Upload, RotateCcw, Coins, Gift } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRef, useState } from 'react'
import { useStore } from '../context/useStore'
import { MAX_TOP_UP_KOPECKS, MAX_WALLET_BALANCE_KOPECKS, MIN_TOP_UP_KOPECKS } from '../context/storeConstants'
import type { WalletTransactionType } from '../types'

const money = (kopecks: number) => `${(kopecks / 100).toLocaleString('ru-RU', { minimumFractionDigits: kopecks % 100 ? 2 : 0, maximumFractionDigits: 2 })} ₽`
const filters: Array<'Все операции' | WalletTransactionType> = ['Все операции', 'Пополнение', 'Покупка', 'Возврат средств']
const quickAmounts = [1000, 5000, 10000, 25000, 50000, 100000]

export default function WalletPage() {
  const { wallet, bonusProgram, orders, topUp, getTransactions, resetDemoData, importDemoData } = useStore()
  const importInput = useRef<HTMLInputElement>(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'Все операции' | WalletTransactionType>('Все операции')
  const [sortNewest, setSortNewest] = useState(true)
  const [resetConfirmation, setResetConfirmation] = useState(false)
  const [demoError, setDemoError] = useState('')
  const [demoMessage, setDemoMessage] = useState('')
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

  const exportDemoData = () => {
    const data = {
      format: 'digitaltech-demo',
      version: 1,
      exportedAt: new Date().toISOString(),
      orders,
      wallet,
    }
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `digitaltech-demo-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setDemoError('')
    setDemoMessage('Экспорт заказов и кошелька сохранён в JSON')
  }

  const importDemoFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setDemoMessage('')
    if (file.size > 5_000_000) {
      setDemoError('Файл слишком большой (максимум 5 МБ)')
      return
    }
    try {
      const value: unknown = JSON.parse(await file.text())
      if (!value || typeof value !== 'object' || Array.isArray(value) ||
          (value as Record<string, unknown>).format !== 'digitaltech-demo') {
        setDemoError('Выберите JSON-файл экспорта DIGITALTECH')
        return
      }
      const result = importDemoData(value)
      setDemoError(result.ok ? '' : result.message)
      setDemoMessage(result.ok ? result.message : '')
    } catch (importError) {
      console.error('Не удалось импортировать демо-данные', importError)
      setDemoError('Не удалось прочитать JSON-файл. Проверьте его формат.')
    }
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

      <section className="bonus-overview">
        <div><span><Gift size={18} />Кэшбэк 12% с каждой покупки</span><strong>{bonusProgram.points.toLocaleString('ru-RU')} <small>баллов</small></strong></div>
        <Link className="button secondary" to="/decor">Открыть магазин декора</Link>
      </section>
      <section className="bonus-history">
        <div className="section-heading"><div><span>Бонусная программа</span><h2>История баллов</h2></div></div>
        {!bonusProgram.transactions.length
          ? <div className="wallet-empty"><div><Coins size={28} /></div><h3>Баллов пока нет</h3><p>Бонусы начисляются после оформления заказа.</p></div>
          : <div className="bonus-transactions">{bonusProgram.transactions.slice(0, 8).map((transaction) => (
            <article className="bonus-transaction" key={transaction.id}>
              <div><strong>{transaction.description}</strong><small>{new Date(transaction.date).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
              <b className={transaction.type === 'Начисление' ? 'bonus-credit' : 'bonus-debit'}>{transaction.type === 'Начисление' ? '+' : '−'}{transaction.points.toLocaleString('ru-RU')}</b>
            </article>
          ))}</div>}
      </section>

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

      <section className="demo-tools">
        <div className="section-heading"><div><span>Инструменты разработчика</span><h2>Данные демо-магазина</h2></div></div>
        <p>Экспортируйте или восстановите историю заказов и баланс кошелька. Импорт заменит только эти данные; сброс удалит корзину, историю, баллы, декор и остальные данные магазина в этом браузере.</p>
        <div className="demo-tool-actions">
          <button className="button secondary" type="button" onClick={exportDemoData}><Download size={17} />Экспортировать JSON</button>
          <button className="button secondary" type="button" onClick={() => importInput.current?.click()}><Upload size={17} />Импортировать JSON</button>
          <input ref={importInput} type="file" accept=".json,application/json" onChange={importDemoFile} hidden />
          {!resetConfirmation
            ? <button className="button danger" type="button" onClick={() => { setDemoError(''); setDemoMessage(''); setResetConfirmation(true) }}><RotateCcw size={17} />Сбросить демо-данные</button>
            : <div className="demo-reset-confirm" role="alert"><span>Удалить корзину, заказы, кошелёк, избранное и подписки?</span><button className="button secondary" type="button" onClick={() => setResetConfirmation(false)}>Отмена</button><button className="button danger" type="button" onClick={() => { resetDemoData(); setResetConfirmation(false); setDemoMessage('Демо-данные сброшены') }}>Подтвердить сброс</button></div>}
        </div>
        {demoError && <small className="form-error" role="alert">{demoError}</small>}
        {demoMessage && <small className="demo-tool-message" role="status">{demoMessage}</small>}
      </section>
    </div>
  )
}
