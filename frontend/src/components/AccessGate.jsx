import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LOCKED_EVENT, setToken } from '../lib/access'
import { api } from '../lib/api'
import UnlockPage from '../pages/UnlockPage'
import { DumbbellLoader } from './DumbbellLoader'

const AccessContext = createContext({ required: false, lock: () => {} })

/** { required, lock }: whether this FitZone has a password, and a way to lock this device again. */
export const useAccess = () => useContext(AccessContext)

/**
 * Shows the app, or the password screen when the server has FITZONE_PASSWORD set and this device has no
 * valid token yet. On your own computer the server needs no password and the app opens straight away.
 */
export function AccessGate({ children }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState('checking') // checking | open | locked
  const [required, setRequired] = useState(false)

  useEffect(() => {
    let cancelled = false
    api.access().then(
      (status) => {
        if (cancelled) return
        setRequired(status.required)
        setState(status.required && !status.granted ? 'locked' : 'open')
      },
      // Server unreachable: open the app anyway, its pages explain the problem and offer a retry.
      () => !cancelled && setState('open'),
    )
    const onLocked = () => {
      setRequired(true)
      setState('locked')
    }
    window.addEventListener(LOCKED_EVENT, onLocked)
    return () => {
      cancelled = true
      window.removeEventListener(LOCKED_EVENT, onLocked)
    }
  }, [])

  const unlocked = useCallback(
    (token) => {
      setToken(token)
      setState('open')
      queryClient.invalidateQueries() // anything that failed while locked loads again
    },
    [queryClient],
  )

  const lock = useCallback(() => {
    setToken(null)
    queryClient.clear() // forget this device's cached data too
    setState('locked')
  }, [queryClient])

  const value = useMemo(() => ({ required, lock }), [required, lock])

  if (state === 'checking') return <DumbbellLoader fullScreen label="Opening FitZone" />
  if (state === 'locked') return <UnlockPage onUnlocked={unlocked} />
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>
}
