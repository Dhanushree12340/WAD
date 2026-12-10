import { createContext, useContext } from 'react'

export const AutoCompareContext = createContext(null)

export function useAutoCompare() {
  const context = useContext(AutoCompareContext)
  if (!context) throw new Error('useAutoCompare must be used inside AutoCompareContext.')
  return context
}
