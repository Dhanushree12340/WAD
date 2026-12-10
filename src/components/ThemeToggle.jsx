import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'color-scheme'
const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)'

function getSystemScheme() {
  return window.matchMedia(COLOR_SCHEME_QUERY).matches ? 'dark' : 'light'
}

function readStoredScheme() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : null
  } catch (error) {
    console.warn('Could not read the saved color scheme.', error)
    return null
  }
}

function applySchemePreference(preference) {
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]')
  if (colorSchemeMeta) colorSchemeMeta.content = preference || 'light dark'

  if (preference) document.documentElement.dataset.theme = preference
  else delete document.documentElement.dataset.theme

  const themeColorMeta = document.querySelector('meta[name="theme-color"]')
  if (themeColorMeta) {
    const resolvedScheme = preference || getSystemScheme()
    themeColorMeta.content = resolvedScheme === 'dark' ? '#0b1220' : '#f8fafc'
  }
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(readStoredScheme)
  const [systemScheme, setSystemScheme] = useState(getSystemScheme)
  const activeScheme = preference || systemScheme

  useEffect(() => {
    applySchemePreference(preference)
  }, [preference, systemScheme])

  useEffect(() => {
    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleSystemChange = (event) => setSystemScheme(event.matches ? 'dark' : 'light')
    mediaQuery.addEventListener('change', handleSystemChange)
    return () => mediaQuery.removeEventListener('change', handleSystemChange)
  }, [])

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      setPreference(event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null)
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  function toggleScheme() {
    const nextScheme = activeScheme === 'dark' ? 'light' : 'dark'
    const nextPreference = nextScheme === getSystemScheme() ? null : nextScheme

    try {
      if (nextPreference) window.localStorage.setItem(STORAGE_KEY, nextPreference)
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch (error) {
      console.warn('Could not persist the color scheme preference.', error)
    }

    applySchemePreference(nextPreference)
    setPreference(nextPreference)
  }

  const nextSchemeLabel = activeScheme === 'dark' ? 'light' : 'dark'
  const ThemeIcon = activeScheme === 'dark' ? Sun : Moon

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleScheme}
      aria-label={`Switch to ${nextSchemeLabel} theme`}
      title={`Switch to ${nextSchemeLabel} theme`}
    >
      <ThemeIcon size={17} aria-hidden="true" />
    </button>
  )
}
