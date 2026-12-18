import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { products } from '../data/products'
import { promoCodes } from '../data/promos'
import { calculatePromoDiscount, validatePromoCode } from '../utils/promotions'
import { applyWalletTransaction, MAX_WALLET_BALANCE_KOPECKS } from '../utils/wallet'
import type { CartItem, CustomerDetails, Order, PaymentMethod, Product, Review, SelectedConfiguration, Wallet, WalletTransaction, WalletTransactionType } from '../types'

interface StoreValue {
  products: Product[]
  cart: CartItem[]
  compare: number[]
  promoCode: string | null
  orders: Order[]
  toast: string
  favorites: number[]
  restockSubscriptions: number[]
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
  createOrder: (data: { delivery: Order['delivery']; payment: PaymentMethod; customer: CustomerDetails }) => Order | null
  notify: (message: string) => void
  toggleFavorite: (id: number) => void
  addAvailableFavoritesToCart: () => void
  subscribeToRestock: (id: number) => void
  unsubscribeFromRestock: (id: number) => void
  markViewed: (id: number) => void
  addReview: (productId: number, review: Omit<Review, 'id' | 'date'>) => void
  repeatOrder: (order: Order) => void
  clearOrders: () => void
  resetDemoData: () => void
  importDemoData: (value: unknown) => { ok: boolean; message: string }
}

const StoreContext = createContext<StoreValue | null>(null)
const STORAGE_KEY = 'digitaltech-store-v1'
export const MAX_CART_QUANTITY = 20
export { MAX_WALLET_BALANCE_KOPECKS }
export const MIN_TOP_UP_KOPECKS = 10_000
export const MAX_TOP_UP_KOPECKS = 10_000_000

const emptyWallet: Wallet = { balanceKopecks: 0, transactions: [] }

interface SavedStore {
  cart: CartItem[]
  compare: number[]
  promoCode: string | null
  orders: Order[]
  favorites: number[]
  restockSubscriptions: number[]
  recentIds: number[]
  reviews: Record<number, Review[]>
  wallet: Wallet
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readStorage(key: string): { value: unknown; error: unknown | null } {
  try {
    const value = localStorage.getItem(key)
    return { value: value ? JSON.parse(value) as unknown : {}, error: null }
  } catch (error) {
    console.error('Не удалось прочитать данные магазина из localStorage', error)
    return { value: {}, error }
  }
}

function validProductIds(value: unknown, limit = Number.POSITIVE_INFINITY) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is number =>
    Number.isSafeInteger(id) && products.some((product) => product.id === id)
  ))].slice(0, limit)
}

function parseConfiguration(value: unknown, product: Product): SelectedConfiguration | null {
  if (!isRecord(value)) return null
  const config: SelectedConfiguration = {}
  const groups = [
    ['memory', product.configurations.memory],
    ['color', product.configurations.colors],
    ['ssd', product.configurations.ssd],
    ['ram', product.configurations.ram],
    ['size', product.configurations.size],
    ['version', product.configurations.version],
  ] as const
  for (const [key, options] of groups) {
    const selected = value[key]
    if (selected === undefined) continue
    if (typeof selected !== 'string' || !options?.some((option) => option.value === selected)) return null
    config[key] = selected
  }
  if (Object.keys(value).some((key) => !groups.some(([group]) => group === key))) return null
  return config
}

function parseCartItem(value: unknown): CartItem | null {
  if (!isRecord(value) || !Number.isSafeInteger(value.productId) || !Number.isSafeInteger(value.quantity)) return null
  const product = products.find((item) => item.id === value.productId)
  if (!product || Number(value.quantity) < 1) return null
  const configuration = parseConfiguration(value.configuration, product)
  if (!configuration) return null
  const unitPrice = configurationPrice(product, configuration)
  return {
    key: configurationKey(product.id, configuration),
    productId: product.id,
    quantity: Math.min(Number(value.quantity), MAX_CART_QUANTITY),
    configuration,
    unitPrice,
    sku: `DT-${product.id}-${Object.values(configuration).join('-').replace(/\s+/g, '')}`,
  }
}

function parseOrderItem(value: unknown): CartItem | null {
  const parsed = parseCartItem(value)
  if (!parsed || !isRecord(value) ||
      typeof value.key !== 'string' ||
      typeof value.sku !== 'string' ||
      !Number.isSafeInteger(value.unitPrice) ||
      Number(value.unitPrice) < 0) return null
  return { ...parsed, key: value.key, sku: value.sku, unitPrice: Number(value.unitPrice) }
}

function parseOrder(value: unknown): Order | null {
  if (!isRecord(value) ||
      typeof value.id !== 'string' ||
      typeof value.date !== 'string' ||
      !Number.isFinite(Date.parse(value.date)) ||
      !['Оформлен', 'Подтверждён', 'Доставлен', 'Возвращён'].includes(String(value.status)) ||
      !['Курьерская доставка', 'Самовывоз'].includes(String(value.delivery)) ||
      !['Оплата виртуальным кошельком', 'Карта при получении', 'Банковская карта (демонстрационный режим)', 'Банковская карта', 'Оплата при получении'].includes(String(value.payment)) ||
      !Array.isArray(value.items) || value.items.length === 0 ||
      ![value.total, value.subtotal, value.discount].every((amount) => Number.isSafeInteger(amount) && Number(amount) >= 0) ||
      !(typeof value.promoCode === 'string' || value.promoCode === null) ||
      (value.refunded !== undefined && typeof value.refunded !== 'boolean')) return null

  const items = value.items.map(parseOrderItem)
  if (items.some((item) => item === null)) return null
  let customer: CustomerDetails | undefined
  if (value.customer !== undefined) {
    if (!isRecord(value.customer) ||
        typeof value.customer.name !== 'string' ||
        typeof value.customer.phone !== 'string' ||
        typeof value.customer.email !== 'string' ||
        (value.customer.address !== undefined && typeof value.customer.address !== 'string')) return null
    customer = {
      name: value.customer.name,
      phone: value.customer.phone,
      email: value.customer.email,
      ...(typeof value.customer.address === 'string' ? { address: value.customer.address } : {}),
    }
  }
  return {
    id: value.id,
    date: value.date,
    status: value.status as Order['status'],
    items: items as CartItem[],
    total: Number(value.total),
    subtotal: Number(value.subtotal),
    discount: Number(value.discount),
    promoCode: value.promoCode,
    delivery: value.delivery as Order['delivery'],
    payment: value.payment as Order['payment'],
    ...(customer ? { customer } : {}),
    ...(typeof value.refunded === 'boolean' ? { refunded: value.refunded } : {}),
  }
}

function parseReviews(value: unknown): Record<number, Review[]> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(Object.entries(value).flatMap(([productId, items]) => {
    const id = Number(productId)
    if (!Number.isSafeInteger(id) || !products.some((product) => product.id === id) || !Array.isArray(items)) return []
    const valid = items.filter((item): item is Review => isRecord(item) &&
      typeof item.id === 'string' &&
      typeof item.author === 'string' &&
      Number.isInteger(item.rating) && Number(item.rating) >= 1 && Number(item.rating) <= 5 &&
      typeof item.text === 'string' &&
      typeof item.date === 'string' && Number.isFinite(Date.parse(item.date))
    )
    return valid.length ? [[id, valid]] : []
  }))
}

export function parseSavedStore(value: unknown): SavedStore {
  const saved = isRecord(value) ? value : {}
  const cart: CartItem[] = []
  let remaining = MAX_CART_QUANTITY
  if (Array.isArray(saved.cart)) {
    for (const rawItem of saved.cart) {
      if (remaining <= 0) break
      const item = parseCartItem(rawItem)
      if (!item) continue
      const quantity = Math.min(item.quantity, remaining)
      const existing = cart.find((entry) => entry.key === item.key)
      if (existing) existing.quantity += quantity
      else cart.push({ ...item, quantity })
      remaining -= quantity
    }
  }
  const savedPromoCode = typeof saved.promoCode === 'string' ? saved.promoCode : null
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const promoCode = savedPromoCode && Object.prototype.hasOwnProperty.call(promoCodes, savedPromoCode) &&
    promoCodes[savedPromoCode] &&
    (promoCodes[savedPromoCode].minSubtotal === undefined || cartSubtotal >= promoCodes[savedPromoCode].minSubtotal)
    ? savedPromoCode
    : null
  return {
    cart,
    compare: validProductIds(saved.compare, 4),
    promoCode,
    orders: Array.isArray(saved.orders) ? saved.orders.map(parseOrder).filter((order): order is Order => order !== null) : [],
    favorites: validProductIds(saved.favorites),
    restockSubscriptions: validProductIds(saved.restockSubscriptions)
      .filter((id) => !products.find((product) => product.id === id)?.available),
    recentIds: validProductIds(saved.recentIds, 8),
    reviews: parseReviews(saved.reviews),
    wallet: parseWallet(saved.wallet),
  }
}

function parseWallet(value: unknown): Wallet {
  if (!isRecord(value)) return { ...emptyWallet, transactions: [] }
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
  const [storageRead] = useState(() => readStorage(STORAGE_KEY))
  const [saved] = useState(() => parseSavedStore(storageRead.value))
  const [cart, setCart] = useState<CartItem[]>(saved.cart)
  const [compare, setCompare] = useState<number[]>(saved.compare)
  const [promoCode, setPromoCode] = useState<string | null>(saved.promoCode)
  const [orders, setOrders] = useState<Order[]>(saved.orders)
  const [favorites, setFavorites] = useState<number[]>(saved.favorites)
  const [restockSubscriptions, setRestockSubscriptions] = useState<number[]>(saved.restockSubscriptions)
  const [recentIds, setRecentIds] = useState<number[]>(saved.recentIds)
  const [reviews, setReviews] = useState<Record<number, Review[]>>(saved.reviews)
  const [wallet, setWallet] = useState<Wallet>(saved.wallet)
  const walletRef = useRef(wallet)
  const checkoutLockRef = useRef(false)
  const refundingOrderIdsRef = useRef(new Set<string>())
  const [toast, setToast] = useState(storageRead.error ? 'Не удалось прочитать сохранённые данные магазина' : '')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, compare, promoCode, orders, favorites, restockSubscriptions, recentIds, reviews, wallet }))
    } catch (error) {
      console.error('Не удалось сохранить данные магазина в localStorage', error)
      setToast('Не удалось сохранить изменения в этом браузере')
    }
    if (!cart.length) checkoutLockRef.current = false
  }, [cart, compare, promoCode, orders, favorites, restockSubscriptions, recentIds, reviews, wallet])

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  const recordWalletTransaction = (type: WalletTransactionType, amountKopecks: number, description: string, direction: 1 | -1) => {
    const current = walletRef.current
    const result = applyWalletTransaction(
      current,
      type,
      amountKopecks,
      description,
      direction,
      `WT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      new Date().toISOString(),
    )
    if (!result.ok) return result
    walletRef.current = result.wallet
    setWallet(result.wallet)
    return { ok: true, message: result.message }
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
  const discount = calculatePromoDiscount(promoCode, subtotal)
  const total = subtotal - discount

  const clearInvalidCartPromo = (nextCart: CartItem[]) => {
    const minimum = promoCode ? promoCodes[promoCode]?.minSubtotal : undefined
    const nextSubtotal = nextCart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    if (minimum === undefined || nextSubtotal >= minimum) return
    setPromoCode(null)
    notify(`Промокод ${promoCode} отменён: минимальная сумма заказа не набирается`)
  }

  const addToCart = (product: Product, configuration: SelectedConfiguration, unitPrice: number) => {
    if (!product.available) {
      notify('Этот товар сейчас недоступен')
      return
    }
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

  const removeFromCart = (key: string) => {
    const nextCart = cart.filter((item) => item.key !== key)
    clearInvalidCartPromo(nextCart)
    setCart(nextCart)
  }
  const updateQuantity = (key: string, quantity: number) => {
    const item = cart.find((entry) => entry.key === key)
    if (!item) return
    const nextQuantity = Math.max(1, Math.floor(quantity))
    const otherQuantity = cart.reduce((sum, entry) => sum + (entry.key === key ? 0 : entry.quantity), 0)
    if (otherQuantity + nextQuantity > MAX_CART_QUANTITY) {
      notify(`В корзине можно разместить не более ${MAX_CART_QUANTITY} товаров`)
      return
    }
    const nextCart = cart.map((entry) => entry.key === key ? { ...entry, quantity: nextQuantity } : entry)
    clearInvalidCartPromo(nextCart)
    setCart(nextCart)
  }
  const clearCart = () => {
    clearInvalidCartPromo([])
    setCart([])
  }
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
    const result = validatePromoCode(code, subtotal)
    if (!result.ok) return result
    setPromoCode(result.code)
    return { ok: true, message: result.message }
  }
  const removePromoCode = () => setPromoCode(null)

  const toggleFavorite = (id: number) => {
    setFavorites((current) => {
      const exists = current.includes(id)
      notify(exists ? 'Удалено из избранного' : 'Добавлено в избранное')
      return exists ? current.filter((item) => item !== id) : [...current, id]
    })
  }

  const addAvailableFavoritesToCart = () => {
    let remaining = MAX_CART_QUANTITY - cart.reduce((sum, item) => sum + item.quantity, 0)
    if (remaining <= 0) {
      notify(`В корзине уже достигнут лимит ${MAX_CART_QUANTITY} товаров`)
      return
    }
    const nextCart = cart.map((item) => ({ ...item }))
    let added = 0
    favorites.forEach((id) => {
      if (remaining <= 0) return
      const product = products.find((item) => item.id === id)
      if (!product?.available) return
      const configuration = getDefaultConfiguration(product)
      const key = configurationKey(product.id, configuration)
      const existing = nextCart.find((item) => item.key === key)
      if (existing) existing.quantity += 1
      else nextCart.push({
        key,
        productId: product.id,
        quantity: 1,
        configuration,
        unitPrice: configurationPrice(product, configuration),
        sku: `DT-${product.id}-${Object.values(configuration).join('-').replace(/\s+/g, '')}`,
      })
      remaining -= 1
      added += 1
    })
    if (!added) {
      notify('Нет доступных товаров в избранном')
      return
    }
    setCart(nextCart)
    notify(remaining === 0 ? `Добавлено ${added} товаров; достигнут лимит корзины` : `Добавлено ${added} доступных товаров в корзину`)
  }

  const subscribeToRestock = (id: number) => {
    const product = products.find((item) => item.id === id)
    if (!product || product.available) {
      notify('Подписка доступна только для отсутствующих товаров')
      return
    }
    setRestockSubscriptions((current) => current.includes(id) ? current : [...current, id])
    notify('Подписка на поступление сохранена')
  }

  const unsubscribeFromRestock = (id: number) => {
    setRestockSubscriptions((current) => current.filter((item) => item !== id))
    notify('Подписка отменена')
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
    const availableItems = order.items.filter((item) => products.find((product) => product.id === item.productId)?.available)
    if (!availableItems.length) {
      notify('Товары из этого заказа сейчас недоступны')
      return
    }
    const allowedItems = availableItems.flatMap((item) => {
      if (remaining <= 0) return []
      const quantity = Math.min(item.quantity, remaining)
      remaining -= quantity
      return [{ ...item, quantity }]
    })
    const wasLimited = availableItems.reduce((sum, item) => sum + item.quantity, 0) > allowedItems.reduce((sum, item) => sum + item.quantity, 0)
    const hasUnavailableItems = availableItems.length < order.items.length
    setCart((current) => {
      const merged = [...current]
      allowedItems.forEach((item) => {
        const existing = merged.find((entry) => entry.key === item.key)
        if (existing) existing.quantity += item.quantity
        else merged.push(item)
      })
      return merged
    })
    if (hasUnavailableItems) {
      notify(wasLimited
        ? `Недоступные товары пропущены; количество ограничено лимитом ${MAX_CART_QUANTITY}`
        : 'Недоступные товары из заказа пропущены')
    } else {
      notify(wasLimited ? `Добавлено только доступное количество до лимита ${MAX_CART_QUANTITY}` : 'Состав заказа добавлен в корзину')
    }
  }

  const clearOrders = () => {
    refundingOrderIdsRef.current.clear()
    setOrders([])
  }

  const resetDemoData = () => {
    setCart([])
    setCompare([])
    setPromoCode(null)
    setOrders([])
    setFavorites([])
    setRestockSubscriptions([])
    setRecentIds([])
    setReviews({})
    walletRef.current = { ...emptyWallet, transactions: [] }
    setWallet(walletRef.current)
    checkoutLockRef.current = false
    refundingOrderIdsRef.current.clear()
    notify('Демо-данные сброшены')
  }

  const importDemoData = (value: unknown) => {
    if (!isRecord(value) || value.format !== 'digitaltech-demo' || value.version !== 1 ||
        typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt)) || !Array.isArray(value.orders) ||
        value.orders.length > 1000 || !isRecord(value.wallet) ||
        !Array.isArray(value.wallet.transactions) || value.wallet.transactions.length > 5000) {
      return { ok: false, message: 'Файл не соответствует формату экспорта DIGITALTECH' }
    }
    const imported = parseSavedStore({ orders: value.orders, wallet: value.wallet })
    if (imported.orders.length !== value.orders.length ||
        imported.wallet.balanceKopecks !== value.wallet.balanceKopecks ||
        imported.wallet.transactions.length !== value.wallet.transactions.length) {
      return { ok: false, message: 'Файл содержит некорректные данные заказов или кошелька' }
    }
    setOrders(imported.orders)
    walletRef.current = imported.wallet
    setWallet(imported.wallet)
    notify('Заказы и кошелёк импортированы')
    return { ok: true, message: 'Заказы и кошелёк импортированы' }
  }

  const createOrder = (data: { delivery: Order['delivery']; payment: PaymentMethod; customer: CustomerDetails }) => {
    if (!cart.length) return null
    if (checkoutLockRef.current) {
      notify('Оформление заказа уже выполняется')
      return null
    }
    if (cart.some((item) => !products.find((product) => product.id === item.productId)?.available)) {
      notify('В корзине есть недоступные товары. Удалите их перед оформлением заказа')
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
      customer: data.customer,
    }
    setOrders((current) => [order, ...current])
    setCart([])
    setPromoCode(null)
    return order
  }

  return (
    <StoreContext.Provider value={{ products, cart, compare, promoCode, orders, toast, favorites, restockSubscriptions, recentIds, reviews, wallet, getBalance, getTransactions, topUp, payWithWallet, refundOrder, addToCart, removeFromCart, updateQuantity, clearCart, addToCompare, removeFromCompare, clearCompare, applyPromoCode, removePromoCode, discount, subtotal, total, createOrder, notify, toggleFavorite, addAvailableFavoritesToCart, subscribeToRestock, unsubscribeFromRestock, markViewed, addReview, repeatOrder, clearOrders, resetDemoData, importDemoData }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}
