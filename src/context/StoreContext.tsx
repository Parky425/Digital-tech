import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { products } from '../data/products'
import { promoCodes } from '../data/promos'
import type { CartItem, Order, PaymentMethod, Product, Review, SelectedConfiguration, Wallet, WalletTransaction, WalletTransactionType } from '../types'

interface StoreValue {
  products: Product[]
  cart: CartItem[]
  compare: number[]
  promoCode: string | null
  orders: Order[]
  toast: string
  favorites: number[]
  recentIds: number[]
  reviews: Record<number, Review[]>
  wallet: Wallet
  getBalance: () => number
  getTransactions: () => WalletTransaction[]
  topUp: (amountRub: number) => { ok: boolean; message: string }
  payWithWallet: (amountKopecks: number, description: string) => { ok: boolean; message: string }
  refundOrder: (orderId: string) => { ok: boolean; message: string }
  addToCart: (product: Product, configuration: SelectedConfiguration, unitPrice: number) => void
  removeFromCart: (key: string) => void
  updateQuantity: (key: string, quantity: number) => void
  clearCart: () => void
  addToCompare: (id: number) => void
  removeFromCompare: (id: number) => void
  clearCompare: () => void
  applyPromoCode: (code: string) => { ok: boolean; message: string }
  removePromoCode: () => void
  discount: number
  subtotal: number
  total: number
  createOrder: (data: { delivery: Order['delivery']; payment: PaymentMethod }) => Order | null
  notify: (message: string) => void
  toggleFavorite: (id: number) => void
  markViewed: (id: number) => void
  addReview: (productId: number, review: Omit<Review, 'id' | 'date'>) => void
  repeatOrder: (order: Order) => void
  clearOrders: () => void
}

const StoreContext = createContext<StoreValue | null>(null)
const STORAGE_KEY = 'digitaltech-store-v1'
export const MAX_CART_QUANTITY = 20
export const MAX_WALLET_BALANCE_KOPECKS = 100_000_000
export const MIN_TOP_UP_KOPECKS = 10_000
export const MAX_TOP_UP_KOPECKS = 10_000_000

const emptyWallet: Wallet = { balanceKopecks: 0, transactions: [] }

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function parseWallet(value: unknown): Wallet {
  if (!value || typeof value !== 'object') return { ...emptyWallet, transactions: [] }
  const candidate = value as Partial<Wallet>
  const balance = candidate.balanceKopecks
  const balanceKopecks = Number.isSafeInteger(balance) && Number(balance) >= 0 && Number(balance) <= MAX_WALLET_BALANCE_KOPECKS
    ? Number(balance)
    : 0
  const transactions = Array.isArray(candidate.transactions)
    ? candidate.transactions.filter((item): item is WalletTransaction => {
        if (!item || typeof item !== 'object') return false
        const transaction = item as WalletTransaction
        return typeof transaction.id === 'string' &&
          typeof transaction.date === 'string' &&
          Number.isFinite(Date.parse(transaction.date)) &&
          ['Пополнение', 'Покупка', 'Возврат средств'].includes(transaction.type) &&
          Number.isSafeInteger(transaction.amountKopecks) && transaction.amountKopecks > 0 &&
          Number.isSafeInteger(transaction.balanceBeforeKopecks) && transaction.balanceBeforeKopecks >= 0 && transaction.balanceBeforeKopecks <= MAX_WALLET_BALANCE_KOPECKS &&
          Number.isSafeInteger(transaction.balanceAfterKopecks) && transaction.balanceAfterKopecks >= 0 && transaction.balanceAfterKopecks <= MAX_WALLET_BALANCE_KOPECKS &&
          typeof transaction.description === 'string'
      })
    : []
  return { balanceKopecks, transactions }
}

function configurationKey(productId: number, config: SelectedConfiguration) {
  return `${productId}:${Object.entries(config).sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value).join('|')}`
}

export function configurationPrice(product: Product, config: SelectedConfiguration) {
  let price = product.price
  const groups = [
    ['memory', product.configurations.memory],
    ['color', product.configurations.colors],
    ['ssd', product.configurations.ssd],
    ['ram', product.configurations.ram],
    ['size', product.configurations.size],
  ] as const
  groups.forEach(([key, options]) => {
    const selected = config[key as keyof SelectedConfiguration]
    const option = options?.find((item) => item.value === selected)
    if (option) price += option.price
  })
  return price
}

export function getDefaultConfiguration(product: Product): SelectedConfiguration {
  return {
    ...(product.configurations.memory?.[0] ? { memory: product.configurations.memory[0].value } : {}),
    ...(product.configurations.colors?.[0] ? { color: product.configurations.colors[0].value } : {}),
    ...(product.configurations.ssd?.[0] ? { ssd: product.configurations.ssd[0].value } : {}),
    ...(product.configurations.ram?.[0] ? { ram: product.configurations.ram[0].value } : {}),
    ...(product.configurations.size?.[0] ? { size: product.configurations.size[0].value } : {}),
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const saved = readStorage<{ cart?: CartItem[]; compare?: number[]; promoCode?: string | null; orders?: Order[]; favorites?: number[]; recentIds?: number[]; reviews?: Record<number, Review[]>; wallet?: unknown }>(STORAGE_KEY, {})
  const [cart, setCart] = useState<CartItem[]>(() => {
    if (!Array.isArray(saved.cart)) return []
    let remaining = MAX_CART_QUANTITY
    return saved.cart.reduce<CartItem[]>((items, item) => {
      if (remaining <= 0 || !Number.isFinite(item.quantity) || item.quantity < 1) return items
      const quantity = Math.min(Math.floor(item.quantity), remaining)
      items.push({ ...item, quantity })
      remaining -= quantity
      return items
    }, [])
  })
  const [compare, setCompare] = useState<number[]>(Array.isArray(saved.compare) ? saved.compare : [])
  const [promoCode, setPromoCode] = useState<string | null>(typeof saved.promoCode === 'string' ? saved.promoCode : null)
  const [orders, setOrders] = useState<Order[]>(Array.isArray(saved.orders) ? saved.orders : [])
  const [favorites, setFavorites] = useState<number[]>(Array.isArray(saved.favorites) ? saved.favorites : [])
  const [recentIds, setRecentIds] = useState<number[]>(Array.isArray(saved.recentIds) ? saved.recentIds : [])
  const [reviews, setReviews] = useState<Record<number, Review[]>>(saved.reviews && typeof saved.reviews === 'object' ? saved.reviews : {})
  const [wallet, setWallet] = useState<Wallet>(() => parseWallet(saved.wallet))
  const walletRef = useRef(wallet)
  const checkoutLockRef = useRef(false)
  const refundingOrderIdsRef = useRef(new Set<string>())
  const [toast, setToast] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, compare, promoCode, orders, favorites, recentIds, reviews, wallet }))
    if (!cart.length) checkoutLockRef.current = false
  }, [cart, compare, promoCode, orders, favorites, recentIds, reviews, wallet])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const recordWalletTransaction = (type: WalletTransactionType, amountKopecks: number, description: string, direction: 1 | -1) => {
    const current = walletRef.current
    const nextBalance = current.balanceKopecks + direction * amountKopecks
    if (!Number.isSafeInteger(amountKopecks) || amountKopecks <= 0 || nextBalance < 0 || nextBalance > MAX_WALLET_BALANCE_KOPECKS) {
      return { ok: false, message: 'Операция превышает допустимый лимит кошелька' }
    }
    const transaction: WalletTransaction = {
      id: `WT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: new Date().toISOString(),
      type,
      amountKopecks,
      balanceBeforeKopecks: current.balanceKopecks,
      balanceAfterKopecks: nextBalance,
      description,
    }
    const nextWallet = { balanceKopecks: nextBalance, transactions: [transaction, ...current.transactions] }
    walletRef.current = nextWallet
    setWallet(nextWallet)
    return { ok: true, message: type === 'Пополнение' ? 'Баланс успешно пополнен' : type === 'Покупка' ? 'Оплата кошельком прошла успешно' : 'Средства возвращены на кошелёк' }
  }

  const getBalance = () => walletRef.current.balanceKopecks
  const getTransactions = () => walletRef.current.transactions

  const topUp = (amountRub: number) => {
    if (!Number.isSafeInteger(amountRub) || amountRub <= 0) return { ok: false, message: 'Укажите целую сумму в рублях больше нуля' }
    const amountKopecks = amountRub * 100
    if (amountKopecks < MIN_TOP_UP_KOPECKS) return { ok: false, message: 'Минимальное пополнение — 100 ₽' }
    if (amountKopecks > MAX_TOP_UP_KOPECKS) return { ok: false, message: 'За одну операцию можно пополнить не более 100 000 ₽' }
    if (walletRef.current.balanceKopecks + amountKopecks > MAX_WALLET_BALANCE_KOPECKS) {
      return { ok: false, message: 'Пополнение превысит максимальный баланс 1 000 000 ₽' }
    }
    const result = recordWalletTransaction('Пополнение', amountKopecks, 'Пополнение виртуального кошелька', 1)
    if (result.ok) notify(result.message)
    return result
  }

  const payWithWallet = (amountKopecks: number, description: string) => {
    if (!Number.isSafeInteger(amountKopecks) || amountKopecks <= 0) return { ok: false, message: 'Некорректная сумма оплаты' }
    if (walletRef.current.balanceKopecks < amountKopecks) return { ok: false, message: 'Недостаточно средств в виртуальном кошельке' }
    const result = recordWalletTransaction('Покупка', amountKopecks, description, -1)
    if (result.ok) notify(result.message)
    return result
  }

  const refundOrder = (orderId: string) => {
    const order = orders.find((item) => item.id === orderId)
    if (!order) return { ok: false, message: 'Заказ не найден' }
    if (order.refunded || order.status === 'Возвращён' || refundingOrderIdsRef.current.has(orderId)) return { ok: false, message: 'По этому заказу возврат уже выполнен' }
    const amountKopecks = Math.round(order.total * 100)
    if (walletRef.current.balanceKopecks + amountKopecks > MAX_WALLET_BALANCE_KOPECKS) {
      return { ok: false, message: 'Возврат превысит максимальный баланс 1 000 000 ₽' }
    }
    refundingOrderIdsRef.current.add(orderId)
    const result = recordWalletTransaction('Возврат средств', amountKopecks, `Возврат по заказу ${order.id}`, 1)
    if (!result.ok) {
      refundingOrderIdsRef.current.delete(orderId)
      return result
    }
    setOrders((current) => current.map((item) => item.id === orderId ? { ...item, refunded: true, status: 'Возвращён' } : item))
    notify(result.message)
    return result
  }

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const discountBase = promoCode ? promoCodes[promoCode] : null
  const rawDiscount = discountBase?.type === 'percent' ? Math.round(subtotal * discountBase.value / 100) : discountBase?.value || 0
  const discount = Math.min(rawDiscount, subtotal)
  const total = subtotal - discount

  const addToCart = (product: Product, configuration: SelectedConfiguration, unitPrice: number) => {
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0)
    if (totalQuantity >= MAX_CART_QUANTITY) {
      notify(`В корзине можно разместить не более ${MAX_CART_QUANTITY} товаров`)
      return
    }
    const key = configurationKey(product.id, configuration)
    setCart((current) => {
      const existing = current.find((item) => item.key === key)
      if (existing) return current.map((item) => item.key === key ? { ...item, quantity: item.quantity + 1 } : item)
      return [...current, { key, productId: product.id, quantity: 1, configuration, unitPrice, sku: `DT-${product.id}-${Object.values(configuration).join('-').replace(/\s+/g, '')}` }]
    })
    notify('Товар добавлен в корзину')
  }

  const removeFromCart = (key: string) => setCart((current) => current.filter((item) => item.key !== key))
  const updateQuantity = (key: string, quantity: number) => {
    const item = cart.find((entry) => entry.key === key)
    if (!item) return
    const nextQuantity = Math.max(1, Math.floor(quantity))
    const otherQuantity = cart.reduce((sum, entry) => sum + (entry.key === key ? 0 : entry.quantity), 0)
    if (otherQuantity + nextQuantity > MAX_CART_QUANTITY) {
      notify(`В корзине можно разместить не более ${MAX_CART_QUANTITY} товаров`)
      return
    }
    setCart((current) => current.map((entry) => entry.key === key ? { ...entry, quantity: nextQuantity } : entry))
  }
  const clearCart = () => setCart([])
  const addToCompare = (id: number) => {
    setCompare((current) => {
      if (current.includes(id)) {
        notify('Товар уже в сравнении')
        return current
      }
      if (current.length >= 4) {
        notify('Можно сравнить не более 4 товаров')
        return current
      }
      notify('Товар добавлен к сравнению')
      return [...current, id]
    })
  }
  const removeFromCompare = (id: number) => setCompare((current) => current.filter((item) => item !== id))
  const clearCompare = () => setCompare([])

  const applyPromoCode = (code: string) => {
    const normalized = code.trim().toUpperCase()
    if (!promoCodes[normalized]) return { ok: false, message: 'Промокод не найден' }
    setPromoCode(normalized)
    return { ok: true, message: `Промокод ${normalized} применён` }
  }
  const removePromoCode = () => setPromoCode(null)

  const toggleFavorite = (id: number) => {
    setFavorites((current) => {
      const exists = current.includes(id)
      notify(exists ? 'Удалено из избранного' : 'Добавлено в избранное')
      return exists ? current.filter((item) => item !== id) : [...current, id]
    })
  }

  const markViewed = (id: number) => {
    setRecentIds((current) => [id, ...current.filter((item) => item !== id)].slice(0, 8))
  }

  const addReview = (productId: number, review: Omit<Review, 'id' | 'date'>) => {
    const item: Review = {
      ...review,
      id: `review-${Date.now()}`,
      date: new Date().toISOString(),
    }
    setReviews((current) => ({ ...current, [productId]: [item, ...(current[productId] || [])] }))
    notify('Отзыв опубликован')
  }

  const repeatOrder = (order: Order) => {
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0)
    let remaining = MAX_CART_QUANTITY - totalQuantity
    if (remaining <= 0) {
      notify(`В корзине уже достигнут лимит ${MAX_CART_QUANTITY} товаров`)
      return
    }
    const allowedItems = order.items.flatMap((item) => {
      if (remaining <= 0) return []
      const quantity = Math.min(item.quantity, remaining)
      remaining -= quantity
      return [{ ...item, quantity }]
    })
    const wasLimited = order.items.reduce((sum, item) => sum + item.quantity, 0) > allowedItems.reduce((sum, item) => sum + item.quantity, 0)
    setCart((current) => {
      const merged = [...current]
      allowedItems.forEach((item) => {
        const existing = merged.find((entry) => entry.key === item.key)
        if (existing) existing.quantity += item.quantity
        else merged.push(item)
      })
      return merged
    })
    notify(wasLimited ? `Добавлено только доступное количество до лимита ${MAX_CART_QUANTITY}` : 'Состав заказа добавлен в корзину')
  }

  const clearOrders = () => {
    refundingOrderIdsRef.current.clear()
    setOrders([])
  }

  const createOrder = (data: { delivery: Order['delivery']; payment: PaymentMethod }) => {
    if (!cart.length) return null
    if (checkoutLockRef.current) {
      notify('Оформление заказа уже выполняется')
      return null
    }
    checkoutLockRef.current = true
    const now = new Date()
    const dateCode = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const sequence = String(orders.length + 1).padStart(3, '0')
    const orderId = `DT-${dateCode}-${sequence}`
    if (data.payment === 'Оплата виртуальным кошельком') {
      const paymentResult = payWithWallet(Math.round(total * 100), `Оплата заказа ${orderId}`)
      if (!paymentResult.ok) {
        checkoutLockRef.current = false
        notify(paymentResult.message)
        return null
      }
    }
    const order: Order = {
      id: orderId,
      date: now.toISOString(),
      status: 'Оформлен',
      items: cart.map((item) => ({ ...item })),
      total,
      subtotal,
      discount,
      promoCode,
      delivery: data.delivery,
      payment: data.payment,
    }
    setOrders((current) => [order, ...current])
    setCart([])
    setPromoCode(null)
    return order
  }

  return (
    <StoreContext.Provider value={{ products, cart, compare, promoCode, orders, toast, favorites, recentIds, reviews, wallet, getBalance, getTransactions, topUp, payWithWallet, refundOrder, addToCart, removeFromCart, updateQuantity, clearCart, addToCompare, removeFromCompare, clearCompare, applyPromoCode, removePromoCode, discount, subtotal, total, createOrder, notify, toggleFavorite, markViewed, addReview, repeatOrder, clearOrders }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
