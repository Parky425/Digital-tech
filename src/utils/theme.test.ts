import { describe, expect, it } from 'vitest'
import { validateTheme } from './theme'

describe('theme validation', () => {
  it('accepts supported themes and falls back to light for invalid values', () => {
    expect(validateTheme('light')).toBe('light')
    expect(validateTheme('dark')).toBe('dark')
    expect(validateTheme('newyear')).toBe('newyear')
    expect(validateTheme('unknown')).toBe('light')
    expect(validateTheme(null)).toBe('light')
  })
})
