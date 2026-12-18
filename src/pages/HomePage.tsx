import { ArrowRight, Cable, Headphones, Keyboard, Laptop, Monitor, ShieldCheck, Smartphone, Tablet, Watch, Truck, CreditCard, BadgeCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../components/ProductCard'
import { useStore } from '../context/StoreContext'
import heroDevices from '../assets/hero-devices.svg'

const categories = [
  { name: 'Смартфоны', icon: Smartphone },
  { name: 'Ноутбуки', icon: Laptop },
  { name: 'Планшеты', icon: Tablet },
  { name: 'Наушники', icon: Headphones },
  { name: 'Смарт-часы', icon: Watch },
  { name: 'Мониторы', icon: Monitor },
  { name: 'Клавиатуры и мыши', icon: Keyboard },
  { name: 'Аксессуары', icon: Cable },
] as const

export default function HomePage() {
  const { products } = useStore()
  const hits = products.filter((product) => product.isHit).slice(0, 4)
  const hitIds = new Set(hits.map((product) => product.id))
  const promos = products.filter((product) => product.isPromo && !hitIds.has(product.id)).slice(0, 4)
  const seasonalBanners = [
    { title: 'Зимний апгрейд', highlight: 'до −25%', description: 'Выгодные цены на технику для дома и работы.', tag: 'До конца декабря', href: '/catalog?promo=true', icon: Sparkles, style: 'winter' },
    { title: 'Ноутбуки для учёбы и работы', highlight: 'Выберите свой темп', description: 'Лёгкие модели, мощные процессоры и яркие экраны.', tag: 'Подборка недели', href: `/catalog?category=${encodeURIComponent('Ноутбуки')}`, icon: Laptop, style: 'work' },
    { title: 'Аудио и гаджеты дня', highlight: 'Звук без компромиссов', description: 'Наушники и устройства для каждого дня.', tag: 'В наличии', href: `/catalog?category=${encodeURIComponent('Наушники')}`, icon: Headphones, style: 'audio' },
  ]

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Техника, которую выбирают</span>
            <h1>Технологии, которые меняют жизнь</h1>
            <p>Выбирайте лучшие устройства, сравнивайте характеристики и собирайте идеальную конфигурацию.</p>
            <div className="hero-actions">
              <Link className="button primary" to="/catalog">Перейти в каталог <ArrowRight size={18} /></Link>
              <Link className="button secondary" to="/catalog?promo=true">Смотреть акции</Link>
            </div>
          </div>
          <div className="hero-visual" aria-label="Современная техника">
            <img className="hero-device-art" src={heroDevices} alt="Иллюстрация смартфона и ноутбука" />
            <span className="hero-chip">до −25%</span>
            <div className="hero-product-card"><span>Подборка сезона</span><strong>Новые возможности</strong></div>
          </div>
        </div>
      </section>

      <section className="container seasonal-section">
        <div className="section-heading"><div><span>Выгодные покупки</span><h2>Сезонные скидки</h2></div></div>
        <div className="seasonal-grid">
          {seasonalBanners.map(({ title, highlight, description, tag, href, icon: Icon, style }) => (
            <Link className={`seasonal-banner ${style}`} to={href} key={title}>
              <span className="seasonal-tag">{tag}</span>
              <div className="seasonal-copy">
                <h3>{title}</h3>
                <strong>{highlight}</strong>
                <p>{description}</p>
                <span className="seasonal-link">Смотреть подборку <ArrowRight size={15} /></span>
              </div>
              <div className="seasonal-art" aria-hidden="true"><Icon size={74} strokeWidth={1.2} /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-heading"><div><span>Популярные разделы</span><h2>Категории техники</h2></div></div>
        <div className="category-grid">
          {categories.map(({ name, icon: Icon }) => {
            const count = products.filter((product) => product.category === name).length
            return (
              <Link className="category-card" to={`/catalog?category=${encodeURIComponent(name)}`} key={name}>
                <div className="category-icon"><Icon size={30} /></div>
                <div><strong>{name}</strong><span>{count} товара</span></div>
                <ArrowRight size={18} />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container section">
        <div className="section-heading"><div><span>Выбор покупателей</span><h2>Хиты продаж</h2></div><Link to="/catalog?hit=true">Смотреть все <ArrowRight size={16} /></Link></div>
        <div className="product-grid">{hits.map((product) => <ProductCard product={product} key={product.id} />)}</div>
      </section>

      <section className="container section promo-section">
        <div className="section-heading"><div><span>Лучшие цены</span><h2>Специальные предложения</h2></div><Link to="/catalog?promo=true">Все акции <ArrowRight size={16} /></Link></div>
        <div className="product-grid">{promos.map((product) => <ProductCard product={product} key={product.id} />)}</div>
      </section>

      <section className="container benefits">
        {[['Гарантия качества', ShieldCheck, 'Официальная гарантия на всю технику'], ['Быстрая доставка', Truck, 'Доставка курьером или в пункт выдачи'], ['Безопасная оплата', CreditCard, 'Карта или оплата при получении'], ['Поддержка покупателей', BadgeCheck, 'Поможем выбрать и решить вопросы']].map(([title, Icon, text]) => {
          const BenefitIcon = Icon as typeof ShieldCheck
          return <div className="benefit" key={title as string}><BenefitIcon size={28} /><div><strong>{title as string}</strong><span>{text as string}</span></div></div>
        })}
      </section>
    </>
  )
}
