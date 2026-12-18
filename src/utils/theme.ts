export const themeOptions = ['light', 'dark', 'newyear'] as const

export type Theme = typeof themeOptions[number]

export const THEME_STORAGE_KEY = 'digitaltech-theme-v1'

export function validateTheme(value: unknown): Theme {
  return typeof value === 'string' && themeOptions.some((theme) => theme === value)
    ? value as Theme
    : 'light'
}
