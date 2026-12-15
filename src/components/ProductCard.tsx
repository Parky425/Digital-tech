import { GitCompareArrows, Heart, ShoppingCart, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore, getDefaultConfiguration, configurationPrice } from '../context/StoreContext'
import type { Product } from '../types'

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, addToCompare, favorites, toggleFavorite } = useStore()
  const isFavorite = favorites.includes(product.id)
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0
  const imageFallback = (event: React.SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.src = 'https://placehold.co/600x600/f1f5ff/3157d5?text=DIGITALTECH'
  }

  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <div className="product-badges">
          {discount > 0 && <span className="badge sale">−{discount}%</span>}
          {product.isHit && <span className="badge hit">Хит</span>}
          {product.isPromo && <span className="badge promo">Акция</span>}
        </div>
        <Link to={`/product/${product.id}`}>
          <img src={product.image} alt={product.title} onError={imageFallback} />
        </Link>
        <button className="card-compare" onClick={() => addToCompare(product.id)} title="Сравнить" aria-label={`Сравнить ${product.title}`}>
          <GitCompareArrows size={18} />
        </button>
        <button className={isFavorite ? 'card-favorite active' : 'card-favorite'} onClick={() => toggleFavorite(product.id)} title={isFavorite ? 'Удалить из избранного' : 'В избранное'} aria-label={isFavorite ? `Удалить ${product.title} из избранного` : `Добавить ${product.title} в избранное`}>
          <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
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
          <button className="cart-button" onClick={() => addToCart(product, getDefaultConfiguration(product), configurationPrice(product, getDefaultConfiguration(product)))} aria-label={`Добавить ${product.title} в корзину`}>
            <ShoppingCart size={19} />
          </button>
        </div>
      </div>
    </article>
  )
}
