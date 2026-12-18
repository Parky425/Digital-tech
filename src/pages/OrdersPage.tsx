import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ShoppingBag, Trash2, RotateCcw, Wallet as WalletIcon, CreditCard } from 'lucide-react'
import { useStore } from '../context/useStore'
import { categoryPlaceholder } from '../utils/productImage'
import type { PaymentMethod } from '../types'
import { PromoCodeForm } from '../components/PromoCodeForm'

export default function OrdersPage() {
  const { cart, products, orders, createOrder, total, subtotal, discount, promoCode, applyPromoCode, removePromoCode, repeatOrder, clearOrders, notify, wallet, refundOrder } = useStore()
  const [delivery, setDelivery] = useState<'Курьерская доставка' | 'Самовывоз'>('Курьерская доставка')
  const [payment, setPayment] = useState<PaymentMethod>('Карта при получении')
  const [values, setValues] = useState({ name: '', phone: '', email: '', address: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [walletError, setWalletError] = useState('')
  const totalKopecks = Math.round(total * 100)
  const walletHasFunds = wallet.balanceKopecks >= totalKopecks
  const walletAfterPayment = wallet.balanceKopecks - totalKopecks

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!values.name.trim()) nextErrors.name = 'Введите имя и фамилию'
    if (!/^(\+7|8)[\d\s\-()]{10,}$/.test(values.phone)) nextErrors.phone = 'Введите корректный телефон'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Введите корректный email'
    if (delivery === 'Курьерская доставка' && values.address.trim().length < 5) nextErrors.address = 'Укажите адрес доставки'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    if (payment === 'Оплата виртуальным кошельком' && !walletHasFunds) {
      setWalletError('Недостаточно средств. Пополните демо-кошелёк или выберите другой способ оплаты.')
      return
    }
    setWalletError('')
    const order = createOrder({
      delivery,
      payment,
      customer: {
        name: values.name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        ...(delivery === 'Курьерская доставка' ? { address: values.address.trim() } : {}),
      },
    })
    if (order) setConfirmation(order.id)
  }

  const setValue = (key: keyof typeof values, value: string) => setValues((current) => ({ ...current, [key]: value }))

  return (
    <div className="container orders-page">
      {confirmation && <section className="order-confirmation"><CheckCircle2 size={48} /><div><h1>Заказ успешно оформлен!</h1><p>Номер заказа: <b>{confirmation}</b></p></div></section>}
      {cart.length > 0 && !confirmation && (
        <section className="checkout-section">
          <div className="page-heading"><div><span>Оформление</span><h1>Данные заказа</h1></div></div>
          <form className="checkout-layout" onSubmit={submit} noValidate>
            <div className="checkout-form">
              <div className="form-grid">
                <label>Имя и фамилия<input value={values.name} onChange={(event) => setValue('name', event.target.value)} placeholder="Иван Иванов" />{errors.name && <small className="form-error">{errors.name}</small>}</label>
                <label>Телефон<input value={values.phone} onChange={(event) => setValue('phone', event.target.value)} placeholder="+7 (999) 000-00-00" />{errors.phone && <small className="form-error">{errors.phone}</small>}</label>
                <label className="full">Email<input value={values.email} onChange={(event) => setValue('email', event.target.value)} placeholder="example@mail.ru" />{errors.email && <small className="form-error">{errors.email}</small>}</label>
              </div>
              <fieldset><legend>Способ получения</legend><div className="choice-grid">{(['Курьерская доставка', 'Самовывоз'] as const).map((item) => <label className={delivery === item ? 'choice active' : 'choice'} key={item}><input type="radio" name="delivery" checked={delivery === item} onChange={() => setDelivery(item)} /><span>{item}</span></label>)}</div></fieldset>
              {delivery === 'Курьерская доставка' && <label className="address-field">Адрес доставки<input value={values.address} onChange={(event) => setValue('address', event.target.value)} placeholder="Город, улица, дом, квартира" />{errors.address && <small className="form-error">{errors.address}</small>}</label>}
              <fieldset><legend>Способ оплаты</legend><div className="choice-grid payment-choices">
                {([
                  ['Оплата виртуальным кошельком', WalletIcon, 'Виртуальный кошелёк'],
                  ['Карта при получении', CreditCard, 'Карта при получении'],
                ] as const).map(([item, Icon, label]) => <label className={payment === item ? 'choice active' : 'choice'} key={item}><input type="radio" name="payment" checked={payment === item} onChange={() => { setPayment(item); setWalletError('') }} /><Icon size={18} /><span>{label}</span></label>)}
              </div></fieldset>
              {payment === 'Оплата виртуальным кошельком' && <div className={`wallet-checkout ${walletHasFunds ? 'funds-ok' : 'funds-short'}`}>
                <div><span>Баланс кошелька</span><strong>{(wallet.balanceKopecks / 100).toLocaleString('ru-RU')} ₽</strong></div>
                <div><span>Сумма заказа</span><strong>{total.toLocaleString('ru-RU')} ₽</strong></div>
                <div><span>Остаток после покупки</span><strong>{walletHasFunds ? (walletAfterPayment / 100).toLocaleString('ru-RU') + ' ₽' : 'Недостаточно средств'}</strong></div>
                {!walletHasFunds && <Link className="wallet-topup-link" to="/wallet">Пополнить демо-кошелёк →</Link>}
                {walletError && <small className="form-error">{walletError}</small>}
              </div>}
            </div>
            <aside className="checkout-summary">
              <h2>Итого к оплате</h2>
              <div className="checkout-totals"><p><span>Сумма товаров</span><b>{subtotal.toLocaleString('ru-RU')} ₽</b></p>{discount > 0 && <p className="discount-row"><span>Скидка {promoCode}</span><b>−{discount.toLocaleString('ru-RU')} ₽</b></p>}</div>
              <strong>{total.toLocaleString('ru-RU')} ₽</strong>
              <p>{cart.reduce((sum, item) => sum + item.quantity, 0)} товара в заказе</p>
              <PromoCodeForm promoCode={promoCode} applyPromoCode={applyPromoCode} removePromoCode={removePromoCode} />
              <button className="button primary checkout-button" type="submit" disabled={payment === 'Оплата виртуальным кошельком' && !walletHasFunds}>Оформить заказ</button>
              {payment === 'Оплата виртуальным кошельком' && !walletHasFunds && <small className="form-error">Недостаточно средств на балансе</small>}
            </aside>
          </form>
        </section>
      )}

      <section className="orders-history">
        <div className="section-heading"><div><span>Все покупки</span><h2>История заказов</h2></div>{orders.length > 0 && !clearConfirm && <button className="button secondary" onClick={() => setClearConfirm(true)}><Trash2 size={16} />Очистить историю</button>}{clearConfirm && <div className="clear-confirm"><span>Очистить все заказы?</span><button className="button secondary" onClick={() => setClearConfirm(false)}>Отмена</button><button className="button danger" onClick={() => { clearOrders(); setClearConfirm(false); notify('История заказов очищена') }}>Очистить</button></div>}</div>
        {!orders.length ? <div className="empty-state compact"><ShoppingBag size={38} /><h2>Вы ещё не совершали покупок</h2><Link className="button primary" to="/catalog">Перейти в каталог</Link></div> :
          <div className="orders-list">{orders.map((order) => <article className="order-card" key={order.id}>
            <header><div><span>Заказ</span><strong>{order.id}</strong></div><span className={`status ${order.status === 'Доставлен' ? 'delivered' : order.status === 'Возвращён' ? 'returned' : ''}`}>{order.status}</span></header>
            <div className="order-timeline">
              {(order.status === 'Возвращён' ? ['Оформлен', 'Подтверждён', 'Возврат выполнен'] : ['Оформлен', 'Подтверждён', 'Доставлен']).map((step, index) => {
                const currentIndex = order.status === 'Возвращён' ? 2 : ['Оформлен', 'Подтверждён', 'Доставлен'].indexOf(order.status)
                return <div className={index <= currentIndex ? 'step active' : 'step'} key={step}><span>{index + 1}</span><b>{step}</b></div>
              })}
            </div>
            <p className="order-date">{new Date(order.date).toLocaleDateString('ru-RU', { day:'numeric', month:'long', year:'numeric' })} · {order.delivery} · {order.payment}</p>
            {order.customer && <p className="order-date">Получатель: {order.customer.name} · {order.customer.phone} · {order.customer.email}{order.customer.address ? ` · ${order.customer.address}` : ''}</p>}
            <div className="order-items">{order.items.map((item) => { const product = products.find((entry) => entry.id === item.productId)!; return <div className="order-item" key={item.key}><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = categoryPlaceholder(product.category) }} /><div><strong>{product.title}</strong><span>{Object.values(item.configuration).filter(Boolean).join(' · ')}</span><small>{item.quantity} шт. × {item.unitPrice.toLocaleString('ru-RU')} ₽</small></div></div> })}</div>
            <footer><span>Промокод: <b>{order.promoCode || 'не применён'}</b></span><div className="order-actions"><button className="button secondary repeat-button" onClick={() => repeatOrder(order)}><RotateCcw size={15} />Повторить заказ</button>{!order.refunded && order.status !== 'Возвращён' && <button className="button secondary refund-button" onClick={() => { const result = refundOrder(order.id); if (!result.ok) notify(result.message) }}><WalletIcon size={15} />Вернуть средства</button>}</div><div><small>Скидка {order.discount.toLocaleString('ru-RU')} ₽</small>{order.bonusPoints !== undefined && <small className="order-bonus-points">Кэшбэк +{order.bonusPoints.toLocaleString('ru-RU')} баллов</small>}<strong>{order.total.toLocaleString('ru-RU')} ₽</strong></div></footer>
          </article>)}</div>}
      </section>
    </div>
  )
}
