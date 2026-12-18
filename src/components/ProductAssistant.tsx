import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, MessageCircle, Send, Sparkles, Trash2, X } from 'lucide-react'
import { useStore } from '../context/useStore'
import { configurationPrice, getDefaultConfiguration } from '../context/storeHelpers'
import type { Product } from '../types'
import { recommendBundle, recommendProducts } from '../utils/productAssistant'
import './ProductAssistant.css'

interface ChatMessage {
  id: number
  role: 'assistant' | 'user'
  text: string
  products?: Product[]
}

const quickPrompts = [
  'Ноутбук для учёбы до 100 000',
  'Наушники до 50 000',
  'Смартфон в наличии',
  'Беспроводные наушники',
  'Комплект до 100 000 ₽',
]

export function ProductAssistant() {
  const { products, addToCart } = useStore()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, role: 'assistant', text: 'Помогу выбрать технику по категории, бюджету, бренду и назначению. Что ищете?' },
  ])
  const nextId = useRef(1)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, open])

  const sendMessage = (prompt: string) => {
    const text = prompt.trim()
    if (!text) return
    const result = /комплект|собрать\s+набор|набор/i.test(text)
      ? recommendBundle(text, products)
      : recommendProducts(text, products)
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: 'user', text },
      { id: nextId.current++, role: 'assistant', text: result.message, products: result.products },
    ])
    setDraft('')
  }

  const clearChat = () => {
    setMessages([{ id: 0, role: 'assistant', text: 'Помогу выбрать технику по категории, бюджету, бренду и назначению. Что ищете?' }])
    nextId.current = 1
    setDraft('')
  }

  return (
    <div className="product-assistant">
      {open && (
        <section className="assistant-panel" role="dialog" aria-label="AI-помощник по подбору техники">
          <header className="assistant-header">
            <div className="assistant-avatar"><Bot size={19} /></div>
            <div><strong>AI-помощник</strong><span>Подбор по каталогу магазина</span></div>
            <button type="button" className="assistant-clear" onClick={clearChat} aria-label="Очистить чат"><Trash2 size={16} /></button>
            <button type="button" className="assistant-close" onClick={() => setOpen(false)} aria-label="Закрыть чат"><X size={19} /></button>
          </header>
          <div className="assistant-messages" aria-live="polite">
            {messages.map((message) => (
              <article className={`assistant-message ${message.role}`} key={message.id}>
                <p>{message.text}</p>
                {message.products?.map((product) => (
                  <div className="assistant-product" key={product.id}>
                    <div className="assistant-product-heading">
                      <Link to={`/product/${product.id}`} onClick={() => setOpen(false)}>{product.title}</Link>
                      <span className={product.available ? 'assistant-stock available' : 'assistant-stock unavailable'}>
                        {product.available ? 'В наличии' : 'Нет в наличии'}
                      </span>
                    </div>
                    <small>{product.brand} · {product.category}</small>
                    <strong>{product.price.toLocaleString('ru-RU')} ₽</strong>
                    <div className="assistant-product-actions">
                      <Link to={`/product/${product.id}`} onClick={() => setOpen(false)}>Подробнее</Link>
                      <button
                        type="button"
                        disabled={!product.available}
                        onClick={() => addToCart(product, getDefaultConfiguration(product), configurationPrice(product, getDefaultConfiguration(product)))}
                      >
                        {product.available ? 'В корзину' : 'Нет в наличии'}
                      </button>
                    </div>
                  </div>
                ))}
              </article>
            ))}
            <div ref={messagesEndRef} />
          </div>
          {messages.length === 1 && (
            <div className="assistant-prompts" aria-label="Примеры запросов">
              {quickPrompts.map((prompt) => (
                <button type="button" key={prompt} onClick={() => sendMessage(prompt)}>{prompt}</button>
              ))}
            </div>
          )}
          <form className="assistant-form" onSubmit={(event) => { event.preventDefault(); sendMessage(draft) }}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Например, ноутбук для игр до 120 000"
              aria-label="Запрос для подбора товара"
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Отправить запрос"><Send size={17} /></button>
          </form>
          <div className="assistant-note"><Sparkles size={12} /> Работает локально по каталогу</div>
        </section>
      )}
      <button
        type="button"
        className="assistant-toggle"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? 'Закрыть помощника' : 'Открыть помощника по подбору товаров'}
        aria-expanded={open}
      >
        {open ? <X size={23} /> : <MessageCircle size={23} />}
      </button>
    </div>
  )
}
