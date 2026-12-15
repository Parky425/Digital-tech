import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { ProductCard } from '../components/ProductCard'
import { useStore } from '../context/StoreContext'

export default function CatalogPage() {
  const { products, favorites } = useStore()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [search, setSearch] = useState(params.get('search') || '')
  const [category, setCategory] = useState(params.get('category') || '')
  const [brand, setBrand] = useState('')
  const [promo, setPromo] = useState(params.get('promo') === 'true')
  const [hit, setHit] = useState(params.get('hit') === 'true')
  const [maxPrice, setMaxPrice] = useState(130000)
  const [sort, setSort] = useState('popular')
  const [favoritesOnly, setFavoritesOnly] = useState(params.get('favorites') === 'true')
  const [loading, setLoading] = useState(true)
  useEffect(() => { const timer = window.setTimeout(() => setLoading(false), 320); return () => window.clearTimeout(timer) }, [])
  useEffect(() => {
    setSearch(params.get('search') || '')
    setCategory(params.get('category') || '')
    setPromo(params.get('promo') === 'true')
    setHit(params.get('hit') === 'true')
    setFavoritesOnly(params.get('favorites') === 'true')
  }, [params])

  const brands = [...new Set(products.map((product) => product.brand))]
  const categories = [...new Set(products.map((product) => product.category))]

  const filtered = useMemo(() => {
    const result = products.filter((product) =>
      (!search || `${product.title} ${product.brand}`.toLowerCase().includes(search.toLowerCase())) &&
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

  const reset = () => {
    setSearch(''); setCategory(''); setBrand(''); setPromo(false); setHit(false); setFavoritesOnly(false); setMaxPrice(130000); setSort('popular'); setParams({})
  }

  return (
    <div className="container catalog-page">
      <div className="page-heading"><div><span>Полный ассортимент</span><h1>Каталог товаров</h1></div><button className="button secondary mobile-filter" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={18} />Фильтры</button></div>
      <div className="catalog-layout">
        <aside className={filtersOpen ? 'filters open' : 'filters'}>
          <div className="filters-head"><strong>Фильтры</strong><button className="icon-button" onClick={() => setFiltersOpen(false)} aria-label="Закрыть"><X size={18} /></button></div>
          <label>Поиск<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Название или бренд" /></label>
          <label>Категория<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Все категории</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Бренд<select value={brand} onChange={(event) => setBrand(event.target.value)}><option value="">Все бренды</option>{brands.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="range-label">Цена до: <b>{maxPrice.toLocaleString('ru-RU')} ₽</b><input type="range" min="20000" max="130000" step="5000" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} /></label>
          <label className="check"><input type="checkbox" checked={promo} onChange={(event) => setPromo(event.target.checked)} />Только со скидкой</label>
          <label className="check"><input type="checkbox" checked={hit} onChange={(event) => setHit(event.target.checked)} />Только хиты продаж</label>
          <label className="check"><input type="checkbox" checked={favoritesOnly} onChange={(event) => setFavoritesOnly(event.target.checked)} />Только избранное</label>
          <button className="button secondary reset" onClick={reset}>Сбросить фильтры</button>
        </aside>
        {filtersOpen && <button className="filter-backdrop" onClick={() => setFiltersOpen(false)} aria-label="Закрыть фильтры" />}
        <section className="catalog-results">
          <div className="catalog-toolbar"><span>Найдено товаров: <b>{filtered.length}</b></span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Сортировка"><option value="popular">Популярные сначала</option><option value="cheap">Сначала дешёвые</option><option value="expensive">Сначала дорогие</option><option value="discount">По размеру скидки</option></select></div>
          {loading ? <div className="product-grid catalog-grid">{Array.from({ length: 6 }).map((_, index) => <div className="product-skeleton" key={index}><div /><span /><span /><span /></div>)}</div> :
            filtered.length ? <div className="product-grid catalog-grid">{filtered.map((product) => <ProductCard product={product} key={product.id} />)}</div> :
            <div className="empty-state"><SlidersHorizontal size={42} /><h2>Ничего не найдено</h2><p>Попробуйте изменить параметры фильтрации.</p><button className="button primary" onClick={reset}>Сбросить фильтры</button></div>}
        </section>
      </div>
    </div>
  )
}
