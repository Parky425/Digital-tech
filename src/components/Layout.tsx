import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ShoppingCart, GitCompareArrows, PackageCheck, Search, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'

export function Layout() {
  const { cart, compare, toast } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  useEffect(() => setMenuOpen(false), [location.pathname])

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    navigate(`/catalog?search=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="app-shell">
      <header className="header">
        <div className="container header-inner">
          <Link className="logo" to="/">DIGITAL<span>TECH</span></Link>
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Меню">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <nav className={menuOpen ? 'nav open' : 'nav'}>
            <NavLink to="/" end>Главная</NavLink>
            <NavLink to="/catalog">Каталог</NavLink>
            <NavLink to="/compare" className="nav-counter"><GitCompareArrows size={18} />Сравнение {compare.length > 0 && <b>{compare.length}</b>}</NavLink>
            <NavLink to="/cart" className="nav-counter"><ShoppingCart size={18} />Корзина {cartCount > 0 && <b>{cartCount}</b>}</NavLink>
            <NavLink to="/orders"><PackageCheck size={18} />Заказы</NavLink>
          </nav>
          <form className="header-search" onSubmit={submitSearch}>
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск товаров" aria-label="Поиск" />
          </form>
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
    </div>
  )
}
