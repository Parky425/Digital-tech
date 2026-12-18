import { describe, expect, it } from 'vitest'
import { getDefaultConfiguration, parseSavedStore } from './storeHelpers'
import { products } from '../data/products'
import { emptyBonusProgram } from '../utils/bonusProgram'

describe('saved store validation', () => {
  it('provides an empty bonus state for older saved stores', () => {
    expect(parseSavedStore({}).bonusProgram).toEqual(emptyBonusProgram())
  })

  it('drops invalid records and caps the restored cart quantity', () => {
    const product = products[0]
    const config = getDefaultConfiguration(product)

    const saved = parseSavedStore({
      cart: [
        { productId: product.id, quantity: 25, configuration: config, unitPrice: -1 },
        { productId: 9999, quantity: 1, configuration: {}, unitPrice: 100 },
      ],
      compare: [product.id, 9999, product.id],
      promoCode: 'NOT-A-CODE',
      favorites: ['1', product.id],
    })

    expect(saved.cart).toHaveLength(1)
    expect(saved.cart[0].quantity).toBe(20)
    expect(saved.cart[0].unitPrice).toBe(product.price)
    expect(saved.compare).toEqual([product.id])
    expect(saved.promoCode).toBeNull()
    expect(saved.favorites).toEqual([product.id])
  })

  it('preserves order snapshots and supports older orders without customer details', () => {
    const product = products[0]
    const order = {
      id: 'DT-20261218-001',
      date: '2026-12-18T00:00:00.000Z',
      status: 'Оформлен',
      items: [{
        key: `${product.id}:saved`,
        productId: product.id,
        quantity: 1,
        configuration: getDefaultConfiguration(product),
        unitPrice: product.price - 1000,
        sku: 'SAVED-SKU',
      }],
      total: product.price - 1000,
      subtotal: product.price - 1000,
      discount: 0,
      promoCode: null,
      delivery: 'Самовывоз',
      payment: 'Оплата при получении',
    }

    const saved = parseSavedStore({
      orders: [
        order,
        { ...order, id: 'DT-20261218-002', customer: { name: 'Иван Иванов', phone: '+79990000000', email: 'ivan@example.ru', address: 'Москва, Тверская, 1' } },
        { ...order, id: 123 },
      ],
    })

    expect(saved.orders).toHaveLength(2)
    expect(saved.orders[0].items[0].unitPrice).toBe(product.price - 1000)
    expect(saved.orders[0].items[0].sku).toBe('SAVED-SKU')
    expect(saved.orders[0].customer).toBeUndefined()
    expect(saved.orders[1].customer).toEqual({ name: 'Иван Иванов', phone: '+79990000000', email: 'ivan@example.ru', address: 'Москва, Тверская, 1' })
  })

  it('restores subscriptions only for valid unavailable products', () => {
    const unavailable = products.find((product) => !product.available)!
    const available = products.find((product) => product.available)!
    const saved = parseSavedStore({ restockSubscriptions: [unavailable.id, available.id, 9999, unavailable.id] })

    expect(saved.restockSubscriptions).toEqual([unavailable.id])
  })
})
