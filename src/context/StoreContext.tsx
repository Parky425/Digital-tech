import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { products } from '../data/products'
import { promoCodes } from '../data/promos'
import { calculatePromoDiscount, validatePromoCode } from '../utils/promotions'
import { applyWalletTransaction } from '../utils/wallet'
import { awardCashback, emptyBonusProgram, ORDER_SUCCESS_EVENT, purchaseDecoration as buyDecoration, toggleDecoration as changeDecoration } from '../utils/bonusProgram'
import type { BonusProgramState, CartItem, CustomerDetails, Order, PaymentMethod, Product, Review, SelectedConfiguration, SiteDecorationId, Wallet, WalletTransactionType } from '../types'
import { StoreContext } from './store-context'
import { emptyWallet, MAX_CART_QUANTITY, MAX_TOP_UP_KOPECKS, MAX_WALLET_BALANCE_KOPECKS, MIN_TOP_UP_KOPECKS } from './storeConstants'
import { configurationKey, configurationPrice, getDefaultConfiguration, isRecord, parseSavedStore } from './storeHelpers'

const STORAGE_KEY = 'digitaltech-store-v1'

function readStorage(key: string): { value: unknown; error: unknown | null } {
  try {
    const value = localStorage.getItem(key)
    return { value: value ? JSON.parse(value) as unknown : {}, error: null }
  } catch (error) {
    console.error('Не удалось прочитать данные магазина из localStorage', error)
    return { value: {}, error }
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
  const [bonusProgram, setBonusProgram] = useState<BonusProgramState>(saved.bonusProgram)
  const walletRef = useRef(wallet)
  const bonusProgramRef = useRef(bonusProgram)
  const checkoutLockRef = useRef(false)
  const refundingOrderIdsRef = useRef(new Set<string>())
  const storageWriteErrorNotifiedRef = useRef(false)
  const [toast, setToast] = useState(storageRead.error ? 'Не удалось прочитать сохранённые данные магазина' : '')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, compare, promoCode, orders, favorites, restockSubscriptions, recentIds, reviews, wallet, bonusProgram }))
      storageWriteErrorNotifiedRef.current = false
    } catch (error) {
      console.error('Не удалось сохранить данные магазина в localStorage', error)
      if (!storageWriteErrorNotifiedRef.current) {
        storageWriteErrorNotifiedRef.current = true
        window.setTimeout(() => setToast('Не удалось сохранить изменения в этом браузере'), 0)
      }
    }
    if (!cart.length) checkoutLockRef.current = false
  }, [cart, compare, promoCode, orders, favorites, restockSubscriptions, recentIds, reviews, wallet, bonusProgram])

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

  const purchaseDecoration = (id: SiteDecorationId) => {
    const result = buyDecoration(
      bonusProgramRef.current,
      id,
      `BONUS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      new Date().toISOString(),
    )
    if (result.program !== bonusProgramRef.current) {
      bonusProgramRef.current = result.program
      setBonusProgram(result.program)
    }
    notify(result.message)
    return { ok: result.ok, message: result.message }
  }

  const toggleDecoration = (id: SiteDecorationId) => {
    const nextProgram = changeDecoration(bonusProgramRef.current, id)
    if (nextProgram === bonusProgramRef.current) return
    bonusProgramRef.current = nextProgram
    setBonusProgram(nextProgram)
  }

  const markViewed = useCallback((id: number) => {
    setRecentIds((current) => [id, ...current.filter((item) => item !== id)].slice(0, 8))
  }, [])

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
    bonusProgramRef.current = emptyBonusProgram()
    setBonusProgram(bonusProgramRef.current)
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
    const awarded = awardCashback(bonusProgramRef.current, total, orderId, now.toISOString())
    bonusProgramRef.current = awarded.program
    setBonusProgram(awarded.program)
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
      bonusPoints: awarded.points,
    }
    setOrders((current) => [order, ...current])
    setCart([])
    setPromoCode(null)
    notify(`Заказ оформлен. Начислено ${awarded.points} бонусных баллов`)
    window.dispatchEvent(new Event(ORDER_SUCCESS_EVENT))
    return order
  }

  return (
    <StoreContext.Provider value={{ products, cart, compare, promoCode, orders, toast, favorites, restockSubscriptions, recentIds, reviews, wallet, bonusProgram, getBalance, getTransactions, topUp, payWithWallet, refundOrder, addToCart, removeFromCart, updateQuantity, clearCart, addToCompare, removeFromCompare, clearCompare, applyPromoCode, removePromoCode, discount, subtotal, total, createOrder, notify, toggleFavorite, addAvailableFavoritesToCart, subscribeToRestock, unsubscribeFromRestock, markViewed, addReview, repeatOrder, clearOrders, resetDemoData, importDemoData, purchaseDecoration, toggleDecoration }}>
      {children}
    </StoreContext.Provider>
  )
}
