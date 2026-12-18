import { products } from '../data/products'
import { promoCodes } from '../data/promos'
import type { BonusProgramState, CartItem, CustomerDetails, Order, Product, Review, SelectedConfiguration, Wallet, WalletTransaction } from '../types'
import { MAX_WALLET_BALANCE_KOPECKS } from '../utils/wallet'
import { parseBonusProgram } from '../utils/bonusProgram'
import { MAX_CART_QUANTITY, emptyWallet } from './storeConstants'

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
  bonusProgram: BonusProgramState
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validProductIds(value: unknown, limit = Number.POSITIVE_INFINITY) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id): id is number =>
    Number.isSafeInteger(id) && products.some((product) => product.id === id)
  ))].slice(0, limit)
}

export function configurationKey(productId: number, config: SelectedConfiguration) {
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
    ...(Number.isSafeInteger(value.bonusPoints) && Number(value.bonusPoints) >= 0 ? { bonusPoints: Number(value.bonusPoints) } : {}),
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
    bonusProgram: parseBonusProgram(saved.bonusProgram),
  }
}
