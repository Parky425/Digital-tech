import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, ArrowRight } from 'lucide-react'
import { useStore } from '../context/useStore'
import { getDefaultConfiguration, configurationPrice } from '../context/storeHelpers'
import type { Product } from '../types'
import { categoryPlaceholder } from '../utils/productImage'

export default function ComparePage() {
  const { products, compare, removeFromCompare, clearCompare } = useStore()
  const [differencesOnly, setDifferencesOnly] = useState(false)
  const selected = compare.map((id) => products.find((product) => product.id === id)).filter((product): product is Product => Boolean(product))

  if (!selected.length) return <div className="container empty-state"><GitIcon /><h1>Сравнение пусто</h1><p>Добавляйте товары с карточек или страниц товара.</p><Link className="button primary" to="/catalog">Перейти в каталог</Link></div>

  const getConfigText = (product: Product) => Object.values(getDefaultConfiguration(product)).filter(Boolean).join(' · ')
  const specRows = [
    { label: 'Цена', getValue: (product: Product) => configurationPrice(product, getDefaultConfiguration(product)).toLocaleString('ru-RU') + ' ₽' },
    { label: 'Бренд', getValue: (product: Product) => product.brand },
    { label: 'Категория', getValue: (product: Product) => product.category },
    { label: 'Конфигурация', getValue: getConfigText },
    { label: 'Процессор', getValue: (product: Product) => product.specifications.processor || '—' },
    { label: 'Оперативная память', getValue: (product: Product) => product.specifications.ram || '—' },
    { label: 'Встроенная память', getValue: (product: Product) => product.specifications.memory || '—' },
    { label: 'Дисплей', getValue: (product: Product) => product.specifications.display || '—' },
    { label: 'Частота обновления', getValue: (product: Product) => product.specifications.refreshRate || '—' },
    { label: 'Аккумулятор', getValue: (product: Product) => product.specifications.battery || '—' },
    { label: 'Операционная система', getValue: (product: Product) => product.specifications.os || '—' },
    { label: 'Вес', getValue: (product: Product) => product.specifications.weight || '—' },
    { label: 'Гарантия', getValue: (product: Product) => product.warranty },
  ]

  return (
    <div className="container compare-page">
      <div className="page-heading"><div><span>Сравните параметры</span><h1>Сравнение товаров</h1></div><button className="button secondary" onClick={clearCompare}><Trash2 size={17} />Очистить всё</button></div>
      <label className="toggle-row"><input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)} /><span></span>Показывать только различия</label>
      <div className="compare-scroll">
        <table className="compare-table">
          <thead><tr><th>Товар</th>{selected.map((product) => product && <th key={product.id}><button className="remove-compare" onClick={() => removeFromCompare(product.id)}>×</button><img src={product.image} alt={product.title} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = categoryPlaceholder(product.category) }} /><Link to={`/product/${product.id}`}>{product.title}</Link><Link className="compare-link" to={`/product/${product.id}`}>К товару <ArrowRight size={14} /></Link></th>)}</tr></thead>
          <tbody>
            {specRows.map(({ label, getValue }) => {
              const values = selected.map((product) => getValue(product))
              if (differencesOnly && new Set(values).size === 1) return null
              const different = new Set(values).size > 1
              return <tr key={label} className={different ? 'different' : ''}><th>{label}</th>{values.map((value, index) => <td key={index}>{value}</td>)}</tr>
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function GitIcon() {
  return <div className="empty-icon">⇄</div>
}
