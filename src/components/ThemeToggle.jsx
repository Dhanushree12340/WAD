import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'color-scheme'

function readStoredScheme() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'dark'
  } catch (error) {
    console.warn('Could not read the saved color scheme.', error)
    return 'dark'
  }
}

function applySchemePreference(preference) {
  const resolvedScheme = preference || 'dark'
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]')
  if (colorSchemeMeta) colorSchemeMeta.content = resolvedScheme

  document.documentElement.dataset.theme = resolvedScheme

  const themeColorMeta = document.querySelector('meta[name="theme-color"]')
  if (themeColorMeta) {
    themeColorMeta.content = resolvedScheme === 'dark' ? '#000000' : '#f8fafc'
  }
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(readStoredScheme)
  const activeScheme = preference

  useEffect(() => {
    applySchemePreference(activeScheme)
  }, [activeScheme])

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      setPreference(readStoredScheme())
    }
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  function toggleScheme() {
    const nextScheme = activeScheme === 'dark' ? 'light' : 'dark'

    try {
      window.localStorage.setItem(STORAGE_KEY, nextScheme)
    } catch (error) {
      console.warn('Could not persist the color scheme preference.', error)
    }

    applySchemePreference(nextScheme)
    setPreference(nextScheme)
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
