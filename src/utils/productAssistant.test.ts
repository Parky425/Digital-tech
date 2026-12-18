import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { recommendBundle, recommendProducts } from './productAssistant'

describe('product assistant recommendations', () => {
  it('includes 30 additional products with unique identifiers', () => {
    expect(products).toHaveLength(42)
    expect(new Set(products.map((product) => product.id)).size).toBe(products.length)
    expect(products.filter((product) => product.id > 12)).toHaveLength(30)
  })

  it('filters by category and parsed budget', () => {
    const result = recommendProducts('Ноутбук дешевле 80 000', products)

    expect(result.products.length).toBeGreaterThan(0)
    expect(result.products.every((product) => product.category === 'Ноутбуки' && product.price < 80000)).toBe(true)
  })

  it('limits "in stock" requests to available products', () => {
    const result = recommendProducts('Смартфон в наличии', products)

    expect(result.products.length).toBeGreaterThan(0)
    expect(result.products.every((product) => product.category === 'Смартфоны' && product.available)).toBe(true)
  })

  it('recognizes compact budgets such as 200k', () => {
    const result = recommendProducts('Ноутбук для игр, бюджет 200к', products)

    expect(result.products.length).toBeGreaterThan(0)
    expect(result.products.every((product) => product.category === 'Ноутбуки' && product.price <= 200000)).toBe(true)
  })

  it('matches brand and wireless intent', () => {
    const result = recommendProducts('Беспроводные наушники Sony', products)

    expect(result.products.length).toBeGreaterThan(0)
    expect(result.products.every((product) =>
      product.category === 'Наушники' &&
      product.brand === 'Sony' &&
      /беспровод|bluetooth|wireless/i.test(`${product.description} ${Object.values(product.specifications).join(' ')}`)
    )).toBe(true)
  })

  it('uses product model names as search terms', () => {
    const result = recommendProducts('Pixel 9', products)

    expect(result.products).toHaveLength(1)
    expect(result.products[0].title).toBe('Pixel 9')
  })

  it('returns a helpful message when there are no matches', () => {
    const result = recommendProducts('монитор до 1 рубля', products)

    expect(result.products).toEqual([])
    expect(result.message).toContain('увеличить бюджет')
    expect(recommendProducts('кофемашина', products).products).toEqual([])
  })

  it('builds a bundle from an available device and accessory within budget', () => {
    const result = recommendBundle('Собрать комплект до 100 000 ₽', products)

    expect(result.products).toHaveLength(2)
    expect(result.products[0].available && result.products[1].available).toBe(true)
    expect(result.products.some((product) => product.category === 'Аксессуары')).toBe(true)
    expect(result.totalPrice).toBeLessThanOrEqual(100000)
  })
})
