import { useEffect, useState, type ReactNode } from 'react'
import { THEME_STORAGE_KEY, validateTheme, type Theme } from '../utils/theme'
import { ThemeContext } from './theme-context'

function readStoredTheme(): Theme {
  try {
    return validateTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch (error) {
    console.error('Не удалось прочитать тему из localStorage', error)
    return 'light'
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState(readStoredTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setTheme = (value: unknown) => {
    const nextTheme = validateTheme(value)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
      setThemeState(nextTheme)
    } catch (error) {
      console.error('Не удалось сохранить тему в localStorage', error)
      try {
        localStorage.removeItem(THEME_STORAGE_KEY)
      } catch (cleanupError) {
        console.error('Не удалось очистить сохранённую тему', cleanupError)
      }
      setThemeState('light')
      document.documentElement.dataset.theme = 'light'
    }
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}
