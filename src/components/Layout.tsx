import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ShoppingCart, GitCompareArrows, PackageCheck, Search, Menu, X, Heart, Wallet as WalletIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../context/useStore'
import { categoryPlaceholder } from '../utils/productImage'
import { ProductAssistant } from './ProductAssistant'

export function Layout() {
  const { cart, compare, favorites, toast, products } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpenKey, setMenuOpenKey] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [searchOpenKey, setSearchOpenKey] = useState<string | null>(null)
  const menuOpen = menuOpenKey === location.key
  const searchOpen = searchOpenKey === location.key
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const suggestions = search.trim()
    ? products.filter((product) => `${product.title} ${product.brand} ${product.category}`.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 5)
    : []
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  useEffect(() => {
    const closeTransientHeader = () => {
      setMenuOpenKey(null)
      setSearchOpenKey(null)
    }
    window.addEventListener('popstate', closeTransientHeader)
    return () => window.removeEventListener('popstate', closeTransientHeader)
  }, [])

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    setSearchOpenKey(null)
    navigate(`/catalog?search=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="app-shell">
      <header className="header">
        <div className="container header-inner">
          <Link className="logo" to="/">DIGITAL<span>TECH</span></Link>
          <button className="icon-button mobile-menu" onClick={() => setMenuOpenKey(menuOpen ? null : location.key)} aria-label="Меню">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <nav className={menuOpen ? 'nav open' : 'nav'}>
            <NavLink to="/" end>Главная</NavLink>
            <NavLink to="/catalog">Каталог</NavLink>
            <NavLink to="/compare" className="nav-counter"><GitCompareArrows size={18} />Сравнение {compare.length > 0 && <b>{compare.length}</b>}</NavLink>
            <NavLink to="/orders"><PackageCheck size={18} />Заказы</NavLink>
            <NavLink to="/wallet"><WalletIcon size={18} />Кошелёк</NavLink>
          </nav>
          <div className="header-tools">
            <form className={searchOpen ? 'header-search is-open' : 'header-search'} onSubmit={submitSearch}>
              <Search className="header-search-icon" size={17} />
              <button className="header-search-toggle" type="button" aria-label="Поиск" onClick={() => setSearchOpenKey(searchOpen ? null : location.key)}><Search size={19} /></button>
              <input value={search} onFocus={() => setSuggestionsOpen(true)} onChange={(event) => { setSearch(event.target.value); setSuggestionsOpen(true) }} placeholder="Поиск товаров" aria-label="Поиск" />
              <button className="header-search-close" type="button" aria-label="Закрыть поиск" onClick={() => { setSearchOpenKey(null); setSuggestionsOpen(false) }}><X size={18} /></button>
              {suggestionsOpen && suggestions.length > 0 && (
                <div className="search-suggestions">
                  {suggestions.map((product) => (
                    <button type="button" key={product.id} onClick={() => { setSuggestionsOpen(false); navigate(`/product/${product.id}`) }}>
                      <img src={product.image} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = categoryPlaceholder(product.category) }} />
                      <span><b>{product.title}</b><small>{product.brand} · {product.price.toLocaleString('ru-RU')} ₽</small></span>
                    </button>
                  ))}
                </div>
              )}
            </form>
            <button className="header-favorite" onClick={() => navigate('/catalog?favorites=true')} aria-label="Избранное">
              <Heart size={19} />
              {favorites.length > 0 && <b>{favorites.length}</b>}
            </button>
            <Link className="header-cart" to="/cart" aria-label={`Корзина${cartCount > 0 ? `, ${cartCount} товара` : ''}`}>
              <ShoppingCart size={19} />
              {cartCount > 0 && <b>{cartCount}</b>}
            </Link>
          </div>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="container footer-inner">
          <Link className="logo light" to="/">DIGITAL<span>TECH</span></Link>
          <p>Современная техника для работы и жизни</p>
          <span>© 2026 DIGITALTECH</span>
        </div>
      </footer>
      {toast && <div className="toast">{toast}</div>}
      <ProductAssistant />
    </div>
  )
}
