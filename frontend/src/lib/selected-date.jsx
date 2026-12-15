import { createContext, useContext, useMemo, useState } from 'react'
import { todayISO } from './dates'

/**
 * The day being viewed. Shared by Home, Food, Workout and Expense so switching tabs keeps the date.
 * Defaults to today.
 */

const SelectedDateContext = createContext(null)

export function SelectedDateProvider({ children }) {
  const [date, setDate] = useState(todayISO)
  const value = useMemo(() => ({ date, setDate }), [date])
  return <SelectedDateContext value={value}>{children}</SelectedDateContext>
}

export function useSelectedDate() {
  const ctx = useContext(SelectedDateContext)
  if (!ctx) throw new Error('useSelectedDate must be used inside <SelectedDateProvider>')
  return ctx
}
