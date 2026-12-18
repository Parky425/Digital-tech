import { BellRing, GitCompareArrows, Heart, ShoppingCart, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/useStore'
import { getDefaultConfiguration, configurationPrice } from '../context/storeHelpers'
import type { Product } from '../types'
import { categoryPlaceholder } from '../utils/productImage'

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, addToCompare, favorites, toggleFavorite, restockSubscriptions, subscribeToRestock, unsubscribeFromRestock } = useStore()
  const isFavorite = favorites.includes(product.id)
  const isSubscribed = restockSubscriptions.includes(product.id)
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0
  const imageFallback = (event: React.SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.onerror = null
    event.currentTarget.src = categoryPlaceholder(product.category)
  }

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <div className="card-topbar">
          <div className="product-badges">
            {discount > 0 && <span className="badge sale">−{discount}%</span>}
            {!product.available
              ? <span className="badge unavailable">Нет в наличии</span>
              : product.isHit
                ? <span className="badge hit">Хит</span>
                : product.isPromo && <span className="badge promo">Акция</span>}
          </div>
          <div className="card-actions">
            <button className="card-compare" onClick={() => addToCompare(product.id)} title="Сравнить" aria-label={`Сравнить ${product.title}`}>
              <GitCompareArrows size={17} />
            </button>
            <button className={isFavorite ? 'card-favorite active' : 'card-favorite'} onClick={() => toggleFavorite(product.id)} title={isFavorite ? 'Удалить из избранного' : 'В избранное'} aria-label={isFavorite ? `Удалить ${product.title} из избранного` : `Добавить ${product.title} в избранное`}>
              <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <Link to={`/product/${product.id}`}>
          <img src={product.image} alt={product.title} onError={imageFallback} />
        </Link>
      </div>
      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <Link className="product-title" to={`/product/${product.id}`}>{product.title}</Link>
        <p className="product-spec">{Object.values(product.specifications).slice(0, 3).filter((value) => value !== '—').join(' · ')}</p>
        <div className="rating"><Star size={14} fill="currentColor" /> {product.rating} <span>({product.reviews})</span></div>
        <div className="product-bottom">
          <div className="price">
            <strong>{configurationPrice(product, getDefaultConfiguration(product)).toLocaleString('ru-RU')} ₽</strong>
            {product.oldPrice && <del>{product.oldPrice.toLocaleString('ru-RU')} ₽</del>}
          </div>
          <button className="cart-button" onClick={() => addToCart(product, getDefaultConfiguration(product), configurationPrice(product, getDefaultConfiguration(product)))} aria-label={product.available ? `Добавить ${product.title} в корзину` : `${product.title} сейчас недоступен`} disabled={!product.available}>
            <ShoppingCart size={19} />
          </button>
        </div>
        {!product.available && <button className={isSubscribed ? 'restock-button subscribed' : 'restock-button'} type="button" onClick={() => isSubscribed ? unsubscribeFromRestock(product.id) : subscribeToRestock(product.id)}>
          <BellRing size={15} />{isSubscribed ? 'Отменить подписку' : 'Сообщить о поступлении'}
        </button>}
      </div>
    </article>
  )
}
