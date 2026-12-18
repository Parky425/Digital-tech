import type { Category, Product } from '../types'

export interface ProductRecommendation {
  message: string
  products: Product[]
}

export interface ProductBundleRecommendation extends ProductRecommendation {
  totalPrice: number | null
}

const categoryRules: Array<[Category, RegExp]> = [
  ['Клавиатуры и мыши', /клавиатур|мышк|мыш[ьи]|keyboard|mouse/i],
  ['Мониторы', /монитор|диспле[йя]|экран для/i],
  ['Аксессуары', /аксессуар|зарядк|пауэрбанк|power\s?bank|кабел|адаптер|хаб\b/i],
  ['Наушники', /наушник|гарнитур|headphone|earbud/i],
  ['Смарт-часы', /смарт.?час|умн\w*\s+час|watch|часы/i],
  ['Смартфоны', /смартфон|телефон|айфон|iphone|мобильн\w*\s+тел/i],
  ['Планшеты', /планшет|tablet|ipad/i],
  ['Ноутбуки', /ноутбук|ноут\b|ультрабук|laptop|macbook/i],
]

const brandAliases: Array<[string, string[]]> = [
  ['Apple', ['iphone', 'айфон', 'ipad', 'macbook', 'airpods']],
  ['Samsung', ['galaxy']],
  ['Xiaomi', ['redmi', 'poco']],
  ['Google', ['pixel']],
  ['Lenovo', ['ideapad', 'thinkpad']],
  ['ASUS', ['zenbook', 'vivobook', 'rog', 'tuf']],
  ['Acer', ['aspire', 'nitro']],
  ['HP', ['pavilion', 'victus']],
]

function normalize(value: string) {
  return value.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е')
}

function getBudgetLimit(query: string): number | null {
  const match = query.match(/(?:до|дешевле|не\s+дороже|бюджет(?:ом)?|в\s+пределах)\s*(\d[\d\s.,]*)\s*(тыс(?:яч)?\.?|к|млн)?/i)
  if (!match) return null
  const amount = Number(match[1].replace(/\s/g, '').replace(',', '.'))
  if (!Number.isFinite(amount) || amount <= 0) return null
  const unit = normalize(match[2] || '')
  const multiplier = unit === 'к' || unit.startsWith('тыс') ? 1000 : unit === 'млн' ? 1_000_000 : 1
  const limit = Math.floor(amount * multiplier)
  return Number.isSafeInteger(limit) ? limit : null
}

function detectCategory(query: string): Category | null {
  return categoryRules.find(([, pattern]) => pattern.test(query))?.[0] ?? null
}

function productText(product: Product) {
  return normalize([
    product.title,
    product.brand,
    product.category,
    product.description,
    ...Object.values(product.specifications),
  ].join(' '))
}

function defaultPrice(product: Product) {
  const optionGroups = [
    product.configurations.memory,
    product.configurations.colors,
    product.configurations.ssd,
    product.configurations.ram,
    product.configurations.size,
  ]
  return product.price + optionGroups.reduce((sum, options) => sum + (options?.[0]?.price || 0), 0)
}

function matchesIntent(query: string, product: Product) {
  const text = productText(product)
  if (/(беспровод|без провод|bluetooth|wireless)/i.test(query)) {
    return /(беспровод|bluetooth|wireless|2\.4\s*ггц|lightspeed)/i.test(text)
  }
  if (/(игр|гейм|gaming)/i.test(query)) {
    return ['Ноутбуки', 'Мониторы', 'Клавиатуры и мыши', 'Наушники'].includes(product.category) &&
      /(игр|гейм|gaming|rtx|geforce|механическ|высок.*частот)/i.test(text)
  }
  if (/(учеб|учеб|учебы|школ|студент)/i.test(query)) {
    return ['Ноутбуки', 'Планшеты'].includes(product.category)
  }
  if (/(работ|офис|профес)/i.test(query)) {
    return ['Ноутбуки', 'Планшеты', 'Мониторы', 'Клавиатуры и мыши', 'Аксессуары'].includes(product.category)
  }
  return true
}

function getBrand(query: string, products: Product[]) {
  const brands = [...new Set(products.map((product) => product.brand))]
    .sort((left, right) => right.length - left.length)
  const brand = brands.find((candidate) => query.includes(normalize(candidate)))
  if (brand) return brand
  return brandAliases.find(([candidate, aliases]) =>
    brands.includes(candidate) && aliases.some((alias) => query.includes(alias))
  )?.[0] ?? null
}

function getSearchTerms(query: string, brand: string | null) {
  let search = query
  for (const [, pattern] of categoryRules) {
    search = search.replace(new RegExp(pattern.source, 'gi'), ' ')
  }
  search = search
    .replace(/(?:до|дешевле|не\s+дороже|бюджет(?:ом)?|в\s+пределах)\s*\d[\d\s.,]*\s*(?:тыс(?:яч)?\.?|к|млн)?/gi, ' ')
    .replace(/учеб\w*|школ\w*|студент\w*|работ\w*|офис\w*|профес\w*|игр\w*|гейм\w*|gaming|беспровод\w*|без\s+провод\w*|bluetooth|wireless|в\s+наличии|только\s+доступные|доступные\s+товары/gi, ' ')
    .replace(/подбери|посоветуй|порекомендуй|ищу|хочу|нужен|нужна|нужно|купить|найти|товар|техника|для|мне/gi, ' ')
  if (brand) search = search.replace(new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ')
  const stopWords = new Set(['до', 'и', 'в', 'на', 'по', 'с', 'к', 'руб', 'рубль', 'рубля', 'рублей', 'бюджет'])
  return search.match(/[a-zа-яё0-9]+/gi)?.map(normalize)
    .filter((term) => term.length > 1 && !stopWords.has(term) && !/^\d+(?:к|тыс|тысяч|млн)?$/.test(term)) ?? []
}

export function recommendProducts(query: string, products: Product[], limit = 3): ProductRecommendation {
  const normalizedQuery = normalize(query)
  const category = detectCategory(normalizedQuery)
  const budgetLimit = getBudgetLimit(normalizedQuery)
  const brand = getBrand(normalizedQuery, products)
  const availableOnly = /(в наличии|есть в наличии|только доступные|доступные товары)/i.test(normalizedQuery)
  const searchTerms = getSearchTerms(normalizedQuery, brand)

  const matches = products
    .filter((product) =>
      (!category || product.category === category) &&
      (!budgetLimit || product.price <= budgetLimit) &&
      (!brand || normalize(product.brand) === normalize(brand)) &&
      (!availableOnly || product.available) &&
      searchTerms.every((term) => productText(product).includes(term)) &&
      matchesIntent(normalizedQuery, product)
    )
    .sort((left, right) =>
      Number(right.available) - Number(left.available) ||
      right.rating - left.rating ||
      left.price - right.price
    )
    .slice(0, Math.max(1, limit))

  if (!matches.length) {
    return {
      message: 'Не нашёл подходящих товаров. Попробуйте увеличить бюджет или выбрать другую категорию.',
      products: [],
    }
  }

  const criteria = [
    category ? `категория «${category.toLocaleLowerCase('ru-RU')}»` : '',
    budgetLimit ? `бюджет до ${budgetLimit.toLocaleString('ru-RU')} ₽` : '',
    brand ? `бренд ${brand}` : '',
    availableOnly ? 'только товары в наличии' : '',
  ].filter(Boolean)

  return {
    message: `Подобрал ${matches.length} ${matches.length === 1 ? 'вариант' : 'варианта'}${criteria.length ? `: ${criteria.join(', ')}` : ' по вашему запросу'}.`,
    products: matches,
  }
}

export function recommendBundle(query: string, products: Product[]): ProductBundleRecommendation {
  const budget = getBudgetLimit(normalize(query))
  if (!budget) {
    return { message: 'Укажите бюджет, например: «Собрать комплект до 100 000 ₽».', products: [], totalPrice: null }
  }
  const primaryCategories: Category[] = ['Смартфоны', 'Ноутбуки', 'Планшеты']
  const devices = products.filter((product) => product.available && primaryCategories.includes(product.category))
  const accessories = products.filter((product) => product.available && product.category === 'Аксессуары')
  const bundles = devices.flatMap((device) => accessories.map((accessory) => ({
    device,
    accessory,
    total: defaultPrice(device) + defaultPrice(accessory),
  }))).filter((bundle) => bundle.total <= budget)
    .sort((left, right) =>
      right.device.rating + right.accessory.rating - left.device.rating - left.accessory.rating ||
      right.total - left.total
    )
  const best = bundles[0]
  if (!best) {
    return {
      message: `Не нашёл комплект из основного устройства и аксессуара в наличии до ${budget.toLocaleString('ru-RU')} ₽. Попробуйте увеличить бюджет.`,
      products: [],
      totalPrice: null,
    }
  }
  return {
    message: `Подобрал комплект из основного устройства и аксессуара: ${best.total.toLocaleString('ru-RU')} ₽ из бюджета ${budget.toLocaleString('ru-RU')} ₽.`,
    products: [best.device, best.accessory],
    totalPrice: best.total,
  }
}
