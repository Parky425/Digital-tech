import { describe, expect, it } from 'vitest'
import { readCatalogFilters, writeCatalogFilters } from './catalogFilters'

describe('catalog filter URL state', () => {
  it('round-trips all non-default filters', () => {
    const filters = {
      search: 'Galaxy S25',
      category: 'Смартфоны',
      brand: 'Samsung',
      promo: true,
      hit: true,
      maxPrice: 85000,
      sort: 'cheap' as const,
      favoritesOnly: true,
    }

    expect(readCatalogFilters(writeCatalogFilters(filters))).toEqual(filters)
  })

  it('ignores invalid URL values and falls back to defaults', () => {
    expect(readCatalogFilters(new URLSearchParams('maxPrice=not-a-number&sort=random&promo=yes'))).toEqual({
      search: '',
      category: '',
      brand: '',
      promo: false,
      hit: false,
      maxPrice: 130000,
      sort: 'popular',
      favoritesOnly: false,
    })
  })
})
