/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Product } from '../types'
import { products } from './products'

function expectedForm(product: Product): string {
  if (product.category === 'Смартфоны') return 'phone'
  if (product.category === 'Ноутбуки') return 'laptop'
  if (product.category === 'Планшеты') return 'tablet'
  if (product.category === 'Наушники') return /AirPods|WF-1000XM5/.test(product.title) ? 'tws' : 'over-ear'
  if (product.category === 'Смарт-часы') return /Watch Series 10/.test(product.title) ? 'watch-square' : /Forerunner/.test(product.title) ? 'watch-sport' : 'watch-round'
  if (product.category === 'Мониторы') return 'monitor'
  if (product.category === 'Клавиатуры и мыши') return /DeathAdder|G305/.test(product.title) ? 'mouse' : 'keyboard'
  if (product.category === 'Аксессуары') return /Power Bank/.test(product.title) ? 'powerbank' : /Hub/.test(product.title) ? 'hub' : /MagSafe/.test(product.title) ? 'magsafe' : 'charger'
  throw new Error(`Unknown product category: ${product.category}`)
}

function escapeXml(text: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  }
  return text.replace(/[&<>"']/g, (character) => entities[character])
}

describe('product image assets', () => {
  it('uses a unique, existing local SVG with the matching form factor for every product', () => {
    const imagePaths = products.map((product) => product.image)

    expect(new Set(imagePaths).size).toBe(products.length)

    for (const product of products) {
      expect(product.image).toMatch(/^\/images\/products\/[a-z0-9-]+\.svg$/)

      const filePath = resolve(process.cwd(), 'public', product.image.replace(/^\/+/, ''))
      expect(existsSync(filePath), `${product.title}: missing ${product.image}`).toBe(true)

      const svg = readFileSync(filePath, 'utf8')
      expect(svg).toContain(`<title>${escapeXml(product.title)}</title>`)
      expect(svg).toContain(`data-product-id="${product.id}"`)
      expect(svg).toContain(`data-form="${expectedForm(product)}"`)
      expect(svg).not.toMatch(/(?:href|src)=["']https?:/i)
    }
  })
})
