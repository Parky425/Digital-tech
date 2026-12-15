import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { GitCompareArrows, ShoppingCart, Star, ShieldCheck, Box } from 'lucide-react'
import { useStore, configurationPrice, getDefaultConfiguration } from '../context/StoreContext'
import type { SelectedConfiguration } from '../types'

export default function ProductPage() {
  const { id } = useParams()
  const { products, addToCart, addToCompare } = useStore()
  const product = products.find((item) => item.id === Number(id))
  const [config, setConfig] = useState<SelectedConfiguration>(() => product ? getDefaultConfiguration(product) : {})

  if (!product) return <div className="container empty-state"><h1>Товар не найден</h1><Link className="button primary" to="/catalog">В каталог</Link></div>

  const price = configurationPrice(product, config)
  const update = (key: keyof SelectedConfiguration, value: string) => setConfig((current) => ({ ...current, [key]: value }))
  const sku = `DT-${product.id}-${Object.values(config).filter(Boolean).join('-').replace(/\s+/g, '')}`
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0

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

  return (
    <div className="container product-page">
      <nav className="breadcrumbs"><Link to="/">Главная</Link><span>/</span><Link to="/catalog">Каталог</Link><span>/</span><b>{product.title}</b></nav>
      <div className="product-detail-grid">
        <div className="product-gallery"><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.src = 'https://placehold.co/800x800/f1f5ff/3157d5?text=DIGITALTECH' }} /></div>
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
          <button className="button primary buy-button" onClick={() => addToCart(product, config, price)}><ShoppingCart size={19} />Добавить в корзину</button>
          <button className="button secondary buy-button" onClick={() => addToCompare(product.id)}><GitCompareArrows size={19} />К сравнению</button>
          <div className="buy-benefits"><span><ShieldCheck size={18} /> Официальная гарантия</span><span><Box size={18} /> Быстрая доставка</span></div>
        </aside>
      </div>
      <section className="spec-section"><h2>Характеристики</h2><div className="spec-grid">{Object.entries(product.specifications).map(([key, value]) => <div key={key}><span>{{ processor:'Процессор', ram:'Оперативная память', memory:'Встроенная память', display:'Дисплей', refreshRate:'Частота обновления', battery:'Аккумулятор', os:'Операционная система', weight:'Вес' }[key] || key}</span><strong>{value}</strong></div>)}</div></section>
    </div>
  )
}
