import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { BellRing, GitCompareArrows, Heart, ShoppingCart, Star, ShieldCheck, Box } from 'lucide-react'
import { useStore } from '../context/useStore'
import { configurationPrice, getDefaultConfiguration } from '../context/storeHelpers'
import type { SelectedConfiguration } from '../types'
import { ProductCard } from '../components/ProductCard'
import { categoryPlaceholder } from '../utils/productImage'

export default function ProductPage() {
  const { id } = useParams()
  const { products, addToCart, addToCompare, favorites, toggleFavorite, reviews, addReview, markViewed, recentIds, restockSubscriptions, subscribeToRestock, unsubscribeFromRestock } = useStore()
  const product = products.find((item) => item.id === Number(id))
  const [config, setConfig] = useState<SelectedConfiguration>(() => product ? getDefaultConfiguration(product) : {})
  const [reviewText, setReviewText] = useState('')
  const [reviewName, setReviewName] = useState('')
  const [reviewRating, setReviewRating] = useState(5)

  useEffect(() => {
    if (product) markViewed(product.id)
  }, [product, markViewed])

  if (!product) return <div className="container empty-state"><h1>Товар не найден</h1><Link className="button primary" to="/catalog">В каталог</Link></div>

  const price = configurationPrice(product, config)
  const update = (key: keyof SelectedConfiguration, value: string) => setConfig((current) => ({ ...current, [key]: value }))
  const sku = `DT-${product.id}-${Object.values(config).filter(Boolean).join('-').replace(/\s+/g, '')}`
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0
  const isSubscribed = restockSubscriptions.includes(product.id)
  const customReviews = reviews[product.id] || []
  const similar = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4)
  const accessoryCategory = product.category === 'Смартфоны' ? 'Наушники' : product.category === 'Ноутбуки' ? 'Наушники' : 'Смарт-часы'
  const accessories = products.filter((item) => item.category === accessoryCategory).slice(0, 2)
  const recent = recentIds.map((id) => products.find((item) => item.id === id)).filter((item): item is typeof product => item !== undefined && item.id !== product.id).slice(0, 4)

  const optionBlock = (title: string, key: keyof SelectedConfiguration, options?: { label: string; value: string; price: number }[]) => options ? (
    <div className="config-block">
      <div className="config-title"><strong>{title}</strong><span>{config[key]}</span></div>
      <div className={key === 'color' ? 'color-options' : 'option-grid'}>
        {options.map((option) => (
          <button key={option.value} className={config[key] === option.value ? 'option active' : 'option'} onClick={() => update(key, option.value)}>
            {key === 'color' && <i className={`color-dot ${option.value}`} />}
            <span>{option.label}</span>
            {option.price > 0 && <small>+{option.price.toLocaleString('ru-RU')} ₽</small>}
          </button>
        ))}
      </div>
    </div>
  ) : null

  const submitReview = (event: React.FormEvent) => {
    event.preventDefault()
    if (!reviewName.trim() || !reviewText.trim()) return
    addReview(product.id, { author: reviewName.trim(), rating: reviewRating, text: reviewText.trim() })
    setReviewName('')
    setReviewText('')
    setReviewRating(5)
  }

  return (
    <div className="container product-page">
      <nav className="breadcrumbs"><Link to="/">Главная</Link><span>/</span><Link to="/catalog">Каталог</Link><span>/</span><b>{product.title}</b></nav>
      <div className="product-detail-grid">
        <div className="product-gallery"><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = categoryPlaceholder(product.category) }} /></div>
        <div className="product-detail">
          <span className="product-brand">{product.brand}</span>
          <h1>{product.title}</h1>
          <div className="rating large"><Star size={17} fill="currentColor" /> {product.rating} <span>{product.reviews} отзывов</span></div>
          <p className="detail-description">{product.description}</p>
          <div className="availability"><span></span>{product.available ? 'В наличии' : 'Нет в наличии'} · Гарантия {product.warranty}</div>
          {optionBlock('Память', 'memory', product.configurations.memory)}
          {optionBlock('Цвет корпуса', 'color', product.configurations.colors)}
          {optionBlock('SSD', 'ssd', product.configurations.ssd)}
          {optionBlock('Оперативная память', 'ram', product.configurations.ram)}
          {optionBlock('Размер', 'size', product.configurations.size)}
        </div>
        <aside className="buy-card">
          {discount > 0 && <span className="discount-label">Скидка {discount}%</span>}
          <div className="detail-price"><strong>{price.toLocaleString('ru-RU')} ₽</strong>{product.oldPrice && <del>{product.oldPrice.toLocaleString('ru-RU')} ₽</del>}</div>
          <div className="summary-config"><span>Конфигурация</span><b>{Object.values(config).filter(Boolean).join(' · ')}</b><small>Артикул: {sku}</small></div>
          <button className="button primary buy-button" onClick={() => addToCart(product, config, price)} disabled={!product.available}><ShoppingCart size={19} />{product.available ? 'Добавить в корзину' : 'Нет в наличии'}</button>
          {!product.available && <button className={isSubscribed ? 'button secondary buy-button restock-detail subscribed' : 'button secondary buy-button restock-detail'} onClick={() => isSubscribed ? unsubscribeFromRestock(product.id) : subscribeToRestock(product.id)}><BellRing size={18} />{isSubscribed ? 'Отменить подписку' : 'Сообщить о поступлении'}</button>}
          <button className="button secondary buy-button" onClick={() => addToCompare(product.id)}><GitCompareArrows size={19} />К сравнению</button>
          <button className={favorites.includes(product.id) ? 'button secondary buy-button favorite-active' : 'button secondary buy-button'} onClick={() => toggleFavorite(product.id)}><Heart size={19} fill={favorites.includes(product.id) ? 'currentColor' : 'none'} />{favorites.includes(product.id) ? 'В избранном' : 'В избранное'}</button>
          <div className="buy-benefits"><span><ShieldCheck size={18} /> Официальная гарантия</span><span><Box size={18} /> Быстрая доставка</span></div>
        </aside>
      </div>
      <section className="spec-section"><h2>Характеристики</h2><div className="spec-grid">{Object.entries(product.specifications).map(([key, value]) => <div key={key}><span>{{ processor:'Процессор', ram:'Оперативная память', memory:'Встроенная память', display:'Дисплей', refreshRate:'Частота обновления', battery:'Аккумулятор', os:'Операционная система', weight:'Вес' }[key] || key}</span><strong>{value}</strong></div>)}</div></section>
      <section className="reviews-section">
        <div className="section-heading"><div><span>Отзывы покупателей</span><h2>Рейтинг и отзывы</h2></div></div>
        <div className="reviews-layout">
          <div className="reviews-summary"><strong>{product.rating}</strong><div className="stars-large">{[1,2,3,4,5].map((star) => <Star key={star} size={18} fill={star <= Math.round(product.rating) ? 'currentColor' : 'none'} />)}<span>{product.reviews + customReviews.length} отзывов</span></div></div>
          <form className="review-form" onSubmit={submitReview}>
            <h3>Оставить отзыв</h3>
            <input value={reviewName} onChange={(event) => setReviewName(event.target.value)} placeholder="Ваше имя" required />
            <div className="review-rating">{[1,2,3,4,5].map((star) => <button type="button" key={star} onClick={() => setReviewRating(star)} aria-label={`${star} звёзд`}><Star size={20} fill={star <= reviewRating ? 'currentColor' : 'none'} /></button>)}</div>
            <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} placeholder="Расскажите о покупке" required />
            <button className="button primary" type="submit">Опубликовать отзыв</button>
          </form>
        </div>
        {customReviews.length > 0 && <div className="review-list">{customReviews.map((review) => <article className="review-item" key={review.id}><div><strong>{review.author}</strong><span>{new Date(review.date).toLocaleDateString('ru-RU')}</span></div><div className="review-stars">{[1,2,3,4,5].map((star) => <Star key={star} size={14} fill={star <= review.rating ? 'currentColor' : 'none'} />)}</div><p>{review.text}</p></article>)}</div>}
      </section>
      {similar.length > 0 && <section className="recommendation-section"><div className="section-heading"><div><span>Для вас</span><h2>Похожие товары</h2></div></div><div className="product-grid">{similar.map((item) => <ProductCard product={item} key={item.id} />)}</div></section>}
      {accessories.length > 0 && <section className="recommendation-section"><div className="section-heading"><div><span>Комплект</span><h2>Вместе с этим покупают</h2></div></div><div className="product-grid">{accessories.map((item) => <ProductCard product={item} key={item.id} />)}</div></section>}
      {recent.length > 0 && <section className="recommendation-section"><div className="section-heading"><div><span>История</span><h2>Недавно просмотренные</h2></div></div><div className="product-grid">{recent.map((item) => <ProductCard product={item} key={item.id} />)}</div></section>}
    </div>
  )
}
