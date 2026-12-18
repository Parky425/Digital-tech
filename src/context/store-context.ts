import { createContext } from 'react'
import type { BonusProgramState, CartItem, CustomerDetails, Order, PaymentMethod, Product, Review, SelectedConfiguration, SiteDecorationId, Wallet, WalletTransaction } from '../types'

export interface StoreValue {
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
  bonusProgram: BonusProgramState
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
  purchaseDecoration: (id: SiteDecorationId) => { ok: boolean; message: string }
  toggleDecoration: (id: SiteDecorationId) => void
}

export const StoreContext = createContext<StoreValue | null>(null)
