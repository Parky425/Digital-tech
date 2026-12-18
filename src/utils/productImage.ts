import type { Category } from '../types'

export function categoryPlaceholder(category: Category) {
  const icon = {
    'Смартфоны': `<rect x="62" y="12" width="76" height="126" rx="12" fill="#fff" stroke="#2457d6" stroke-width="7"/><circle cx="100" cy="124" r="4" fill="#2457d6"/><rect x="78" y="28" width="44" height="82" rx="5" fill="#dfe8ff"/>`,
    'Ноутбуки': `<rect x="30" y="25" width="140" height="92" rx="8" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="42" y="37" width="116" height="68" rx="3" fill="#dfe8ff"/><path d="M18 126h164l-12 14H30z" fill="#2457d6"/>`,
    'Планшеты': `<rect x="43" y="16" width="114" height="118" rx="10" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="55" y="30" width="90" height="86" rx="4" fill="#dfe8ff"/><circle cx="100" cy="125" r="3" fill="#2457d6"/>`,
    'Наушники': `<path d="M45 86V74a55 55 0 0 1 110 0v12" fill="none" stroke="#2457d6" stroke-width="11" stroke-linecap="round"/><rect x="36" y="79" width="30" height="54" rx="12" fill="#2457d6"/><rect x="134" y="79" width="30" height="54" rx="12" fill="#2457d6"/>`,
    'Смарт-часы': `<rect x="78" y="4" width="44" height="30" rx="8" fill="#2457d6"/><rect x="78" y="116" width="44" height="30" rx="8" fill="#2457d6"/><rect x="55" y="28" width="90" height="94" rx="22" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="67" y="40" width="66" height="70" rx="12" fill="#dfe8ff"/>`,
    'Мониторы': `<rect x="24" y="18" width="152" height="96" rx="8" fill="#fff" stroke="#2457d6" stroke-width="7"/><rect x="36" y="30" width="128" height="72" rx="3" fill="#dfe8ff"/><path d="M100 114v22m-28 0h56" stroke="#2457d6" stroke-width="8" stroke-linecap="round"/>`,
    'Клавиатуры и мыши': `<rect x="20" y="48" width="120" height="66" rx="9" fill="#fff" stroke="#2457d6" stroke-width="7"/><path d="M34 65h10m10 0h10m10 0h10m10 0h10m10 0h10M34 84h10m10 0h10m10 0h10m10 0h10m10 0h10M48 101h54" stroke="#2457d6" stroke-width="5" stroke-linecap="round"/><rect x="148" y="55" width="34" height="62" rx="17" fill="#dfe8ff" stroke="#2457d6" stroke-width="6"/><path d="M165 58v16" stroke="#2457d6" stroke-width="5"/>`,
    'Аксессуары': `<rect x="56" y="47" width="88" height="79" rx="16" fill="#fff" stroke="#2457d6" stroke-width="7"/><path d="M82 47V25m36 22V25" stroke="#2457d6" stroke-width="8" stroke-linecap="round"/><rect x="82" y="71" width="36" height="17" rx="5" fill="#dfe8ff" stroke="#2457d6" stroke-width="4"/><path d="M100 126v10c0 12 9 18 21 18h10" fill="none" stroke="#2457d6" stroke-width="7" stroke-linecap="round"/>`,
  }[category]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><rect width="200" height="150" rx="12" fill="#f4f7fc"/>${icon}</svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}
