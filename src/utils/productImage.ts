import type { Category } from '../types'

export function categoryPlaceholder(category: Category) {
  const icon = {
    'Смартфоны': `<rect x="62" y="12" width="76" height="126" rx="12" fill="#fff" stroke="#2457d6" stroke-width="7"/><circle cx="100" cy="124" r="4" fill="#2457d6"/><rect x="78" y="28" width="44" height="82" rx="5" fill="#dfe8ff"/>`,
    'Ноутбуки': `<rect x="30" y="25" width="140" height="92" rx="8" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="42" y="37" width="116" height="68" rx="3" fill="#dfe8ff"/><path d="M18 126h164l-12 14H30z" fill="#2457d6"/>`,
    'Планшеты': `<rect x="43" y="16" width="114" height="118" rx="10" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="55" y="30" width="90" height="86" rx="4" fill="#dfe8ff"/><circle cx="100" cy="125" r="3" fill="#2457d6"/>`,
    'Наушники': `<path d="M45 86V74a55 55 0 0 1 110 0v12" fill="none" stroke="#2457d6" stroke-width="11" stroke-linecap="round"/><rect x="36" y="79" width="30" height="54" rx="12" fill="#2457d6"/><rect x="134" y="79" width="30" height="54" rx="12" fill="#2457d6"/>`,
    'Смарт-часы': `<rect x="78" y="4" width="44" height="30" rx="8" fill="#2457d6"/><rect x="78" y="116" width="44" height="30" rx="8" fill="#2457d6"/><rect x="55" y="28" width="90" height="94" rx="22" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="67" y="40" width="66" height="70" rx="12" fill="#dfe8ff"/>`,
  }[category]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" rx="12" fill="#f4f7fc"/>${icon}</svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}
