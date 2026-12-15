import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag, Tag } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { categoryPlaceholder } from '../utils/productImage'
import { MAX_CART_QUANTITY } from '../context/StoreContext'

export default function CartPage() {
  const { cart, products, removeFromCart, updateQuantity, clearCart, promoCode, applyPromoCode, removePromoCode, subtotal, discount, total } = useStore()
  const [code, setCode] = useState('')
  const [promoError, setPromoError] = useState('')
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0)

  const submitPromo = (event: React.FormEvent) => {
    event.preventDefault()
    const result = applyPromoCode(code)
    setPromoError(result.ok ? '' : result.message)
  }

  if (!cart.length) return <div className="container empty-state"><ShoppingBag size={46} /><h1>В корзине пока пусто</h1><p>Добавьте технику из каталога, чтобы оформить заказ.</p><Link className="button primary" to="/catalog">Перейти в каталог</Link></div>

  return (
    <div className="container cart-page">
      <div className="page-heading"><div><span>Ваш выбор · {totalQuantity} из {MAX_CART_QUANTITY} товаров</span><h1>Корзина</h1></div><button className="button secondary" onClick={clearCart}><Trash2 size={17} />Очистить корзину</button></div>
      <div className="cart-layout">
        <section className="cart-items">
          {cart.map((item) => {
            const product = products.find((entry) => entry.id === item.productId)!
            return (
              <article className="cart-item" key={item.key}>
                <Link to={`/product/${product.id}`}><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = categoryPlaceholder(product.category) }} /></Link>
                <div className="cart-item-info"><span>{product.brand}</span><Link to={`/product/${product.id}`}><strong>{product.title}</strong></Link><p>{Object.entries(item.configuration).map(([, value]) => value).filter(Boolean).join(' · ')}</p><small>Артикул: {item.sku}</small></div>
                <div className="quantity"><button onClick={() => updateQuantity(item.key, item.quantity - 1)} disabled={item.quantity <= 1}><Minus size={15} /></button><b>{item.quantity}</b><button onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={totalQuantity >= MAX_CART_QUANTITY} aria-label="Увеличить количество"><Plus size={15} /></button></div>
                <div className="cart-item-price"><strong>{(item.unitPrice * item.quantity).toLocaleString('ru-RU')} ₽</strong><small>{item.unitPrice.toLocaleString('ru-RU')} ₽ за шт.</small></div>
                <button className="icon-button remove-item" onClick={() => removeFromCart(item.key)} aria-label="Удалить"><Trash2 size={18} /></button>
              </article>
            )
          })}
        </section>
        <aside className="cart-summary">
          <h2>Ваш заказ</h2>
          <div className="summary-lines"><p><span>Сумма товаров</span><b>{subtotal.toLocaleString('ru-RU')} ₽</b></p>{discount > 0 && <p className="discount-row"><span>Скидка{promoCode && ` (${promoCode})`}</span><b>−{discount.toLocaleString('ru-RU')} ₽</b></p>}<p className="total-row"><span>Итого</span><b>{total.toLocaleString('ru-RU')} ₽</b></p></div>
          <form className="promo-form" onSubmit={submitPromo}><label><Tag size={16} />Промокод</label><div><input value={code} onChange={(event) => setCode(event.target.value)} placeholder="Введите код" /><button className="button secondary" type="submit">Применить</button></div>{promoError && <small className="form-error">{promoError}</small>}</form>
          <div className="promo-list" aria-label="Доступные промокоды">
            <span>Доступные коды:</span>
            {['TECH10', 'SAVE1500', 'HIT5', 'FIRST15', 'BONUS2000'].map((promo) => (
              <button type="button" key={promo} onClick={() => setCode(promo)}>{promo}</button>
            ))}
          </div>
          {promoCode && <button className="remove-promo" onClick={() => removePromoCode()}>Удалить промокод {promoCode}</button>}
          <Link className="button primary checkout-button" to="/orders">Перейти к оформлению</Link>
        </aside>
      </div>
    </div>
  )
}
