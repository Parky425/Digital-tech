export const DEFAULT_MAX_PRICE = 130000

const sortOptions = ['popular', 'cheap', 'expensive', 'discount'] as const
export type CatalogSort = typeof sortOptions[number]

export interface CatalogFilters {
  search: string
  category: string
  brand: string
  promo: boolean
  hit: boolean
  maxPrice: number
  sort: CatalogSort
  favoritesOnly: boolean
}

export function isCatalogSort(value: string): value is CatalogSort {
  return sortOptions.includes(value as CatalogSort)
}

export function readCatalogFilters(params: URLSearchParams): CatalogFilters {
  const maxPrice = Number(params.get('maxPrice'))
  const isValidPrice = Number.isInteger(maxPrice) && maxPrice >= 20000 && maxPrice <= DEFAULT_MAX_PRICE && (maxPrice - 20000) % 5000 === 0
  const sort = params.get('sort')
  return {
    search: params.get('search') || '',
    category: params.get('category') || '',
    brand: params.get('brand') || '',
    promo: params.get('promo') === 'true',
    hit: params.get('hit') === 'true',
    maxPrice: isValidPrice ? maxPrice : DEFAULT_MAX_PRICE,
    sort: sort && isCatalogSort(sort) ? sort : 'popular',
    favoritesOnly: params.get('favorites') === 'true',
  }
}

export function writeCatalogFilters(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.brand) params.set('brand', filters.brand)
  if (filters.promo) params.set('promo', 'true')
  if (filters.hit) params.set('hit', 'true')
  if (filters.maxPrice !== DEFAULT_MAX_PRICE) params.set('maxPrice', String(filters.maxPrice))
  if (filters.sort !== 'popular') params.set('sort', filters.sort)
  if (filters.favoritesOnly) params.set('favorites', 'true')
  return params
}
