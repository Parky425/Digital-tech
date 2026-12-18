import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ShoppingCart, SlidersHorizontal, X } from 'lucide-react'
import { ProductCard } from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import { DEFAULT_MAX_PRICE, isCatalogSort, readCatalogFilters, writeCatalogFilters, type CatalogFilters } from '../utils/catalogFilters'

export default function CatalogPage() {
  const { products, favorites, addAvailableFavoritesToCart } = useStore()
  const [params, setParams] = useSearchParams()
  const filters = readCatalogFilters(params)
  const { search, category, brand, promo, hit, maxPrice, sort, favoritesOnly } = filters
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  useEffect(() => { const timer = window.setTimeout(() => setLoading(false), 320); return () => window.clearTimeout(timer) }, [])
  const updateFilters = (updates: Partial<CatalogFilters>) => {
    setParams((current) => writeCatalogFilters({ ...readCatalogFilters(current), ...updates }), { replace: true })
  }

  const brands = [...new Set(products.map((product) => product.brand))]
  const categories = [...new Set(products.map((product) => product.category))]
  const availableFavoriteCount = favorites.filter((id) => products.some((product) => product.id === id && product.available)).length

  const filtered = useMemo(() => {
    const result = products.filter((product) =>
      (!search || `${product.title} ${product.brand} ${product.category}`.toLowerCase().includes(search.toLowerCase())) &&
      (!category || product.category === category) &&
      (!brand || product.brand === brand) &&
      (!promo || product.isPromo) &&
      (!hit || product.isHit) &&
      (!favoritesOnly || favorites.includes(product.id)) &&
      product.price <= maxPrice
    )
    if (sort === 'cheap') result.sort((a, b) => a.price - b.price)
    if (sort === 'expensive') result.sort((a, b) => b.price - a.price)
    if (sort === 'discount') result.sort((a, b) => ((b.oldPrice ? b.oldPrice - b.price : 0) - (a.oldPrice ? a.oldPrice - a.price : 0)))
    if (sort === 'popular') result.sort((a, b) => b.reviews - a.reviews)
    return result
  }, [products, search, category, brand, promo, hit, favoritesOnly, favorites, maxPrice, sort])

  const reset = () => setParams(new URLSearchParams(), { replace: true })

  return (
    <div className="container catalog-page">
      <div className="page-heading">
        <div><span>{favoritesOnly ? 'Сохранённые товары' : 'Полный ассортимент'}</span><h1>{favoritesOnly ? 'Избранное' : 'Каталог товаров'}</h1></div>
        <div className="catalog-heading-actions">
          {favoritesOnly && <button className="button primary favorites-add-button" onClick={addAvailableFavoritesToCart} disabled={availableFavoriteCount === 0}><ShoppingCart size={17} />Добавить доступные в корзину</button>}
          <button className="button secondary mobile-filter" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={18} />Фильтры</button>
        </div>
      </div>
      <div className="catalog-layout">
        <aside className={filtersOpen ? 'filters open' : 'filters'}>
          <div className="filters-head"><strong>Фильтры</strong><button className="icon-button" onClick={() => setFiltersOpen(false)} aria-label="Закрыть"><X size={18} /></button></div>
          <label>Поиск<input value={search} onChange={(event) => updateFilters({ search: event.target.value })} placeholder="Название или бренд" /></label>
          <label>Категория<select value={category} onChange={(event) => updateFilters({ category: event.target.value })}><option value="">Все категории</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Бренд<select value={brand} onChange={(event) => updateFilters({ brand: event.target.value })}><option value="">Все бренды</option>{brands.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="range-label">Цена до: <b>{maxPrice.toLocaleString('ru-RU')} ₽</b><input type="range" min="20000" max={DEFAULT_MAX_PRICE} step="5000" value={maxPrice} onChange={(event) => updateFilters({ maxPrice: Number(event.target.value) })} /></label>
          <label className="check"><input type="checkbox" checked={promo} onChange={(event) => updateFilters({ promo: event.target.checked })} />Только со скидкой</label>
          <label className="check"><input type="checkbox" checked={hit} onChange={(event) => updateFilters({ hit: event.target.checked })} />Только хиты продаж</label>
          <label className="check"><input type="checkbox" checked={favoritesOnly} onChange={(event) => updateFilters({ favoritesOnly: event.target.checked })} />Только избранное</label>
          <button className="button secondary reset" onClick={reset}>Сбросить фильтры</button>
        </aside>
        {filtersOpen && <button className="filter-backdrop" onClick={() => setFiltersOpen(false)} aria-label="Закрыть фильтры" />}
        <section className="catalog-results">
          <div className="catalog-toolbar"><span>Найдено товаров: <b>{filtered.length}</b></span><select value={sort} onChange={(event) => updateFilters({ sort: isCatalogSort(event.target.value) ? event.target.value : 'popular' })} aria-label="Сортировка"><option value="popular">Популярные сначала</option><option value="cheap">Сначала дешёвые</option><option value="expensive">Сначала дорогие</option><option value="discount">По размеру скидки</option></select></div>
          {loading ? <div className="product-grid catalog-grid">{Array.from({ length: 6 }).map((_, index) => <div className="product-skeleton" key={index}><div /><span /><span /><span /></div>)}</div> :
            filtered.length ? <div className="product-grid catalog-grid">{filtered.map((product) => <ProductCard product={product} key={product.id} />)}</div> :
            <div className="empty-state"><SlidersHorizontal size={42} /><h2>Ничего не найдено</h2><p>Попробуйте изменить параметры фильтрации.</p><button className="button primary" onClick={reset}>Сбросить фильтры</button></div>}
        </section>
      </div>
    </div>
  )
}
