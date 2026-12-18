import { createContext } from 'react'
import type { Theme } from '../utils/theme'

export interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: unknown) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
