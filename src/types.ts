export type Category =
  | 'Смартфоны'
  | 'Ноутбуки'
  | 'Планшеты'
  | 'Наушники'
  | 'Смарт-часы'
  | 'Мониторы'
  | 'Клавиатуры и мыши'
  | 'Аксессуары'

export interface ConfigurationOption {
  label: string
  value: string
  price: number
}

export interface ProductConfiguration {
  memory?: ConfigurationOption[]
  colors?: ConfigurationOption[]
  ssd?: ConfigurationOption[]
  ram?: ConfigurationOption[]
  size?: ConfigurationOption[]
  version?: ConfigurationOption[]
}

export interface Product {
  id: number
  title: string
  brand: string
  category: Category
  description: string
  price: number
  oldPrice?: number
  isHit: boolean
  isPromo: boolean
  rating: number
  reviews: number
  image: string
  available: boolean
  warranty: string
  specifications: Record<string, string>
  configurations: ProductConfiguration
}

export interface SelectedConfiguration {
  memory?: string
  color?: string
  ssd?: string
  ram?: string
  size?: string
  version?: string
}

export interface CartItem {
  key: string
  productId: number
  quantity: number
  configuration: SelectedConfiguration
  unitPrice: number
  sku: string
}

export interface Order {
  id: string
  date: string
  status: 'Оформлен' | 'Подтверждён' | 'Доставлен' | 'Возвращён'
  items: CartItem[]
  total: number
  subtotal: number
  discount: number
  promoCode: string | null
  delivery: 'Курьерская доставка' | 'Самовывоз'
  payment: PaymentMethod | 'Банковская карта'
  customer?: CustomerDetails
  refunded?: boolean
  bonusPoints?: number
}

export type SiteDecorationId =
  | 'snowfall'
  | 'garland'
  | 'gold-accents'
  | 'neon-cards'
  | 'logo-sticker'
  | 'purchase-confetti'

export interface SiteDecoration {
  id: SiteDecorationId
  name: string
  description: string
  icon: string
  price: number
}

export interface BonusTransaction {
  id: string
  date: string
  type: 'Начисление' | 'Списание'
  points: number
  description: string
}

export interface BonusProgramState {
  points: number
  transactions: BonusTransaction[]
  purchasedDecor: SiteDecorationId[]
  enabledDecor: SiteDecorationId[]
}

export interface Review {
  id: string
  author: string
  rating: number
  text: string
  date: string
}

export interface CustomerDetails {
  name: string
  phone: string
  email: string
  address?: string
}

export type PaymentMethod =
  | 'Оплата виртуальным кошельком'
  | 'Карта при получении'
  | 'Банковская карта (демонстрационный режим)'
  | 'Оплата при получении'

export type WalletTransactionType = 'Пополнение' | 'Покупка' | 'Возврат средств'

export interface WalletTransaction {
  id: string
  date: string
  type: WalletTransactionType
  amountKopecks: number
  balanceBeforeKopecks: number
  balanceAfterKopecks: number
  description: string
}

export interface Wallet {
  balanceKopecks: number
  transactions: WalletTransaction[]
}
