import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearAuth, getAuth, onUnauthorized, saveAuth } from './api'

/**
 * Single-user login. The JWT lives in local storage until it expires (7 days by default);
 * any 401 from the API logs the user out.
 */

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [auth, setAuth] = useState(getAuth)

  const logout = useCallback(() => {
    clearAuth()
    setAuth(null)
    queryClient.clear()
  }, [queryClient])

  const login = useCallback(async (username, password) => {
    const result = await api.login(username, password)
    saveAuth(result)
    setAuth(result)
    return result
  }, [])

  // The API told us the token is no longer valid.
  useEffect(
    () =>
      onUnauthorized(() => {
        setAuth(null)
        queryClient.clear()
      }),
    [queryClient],
  )

  // Log out when the token expires while the app is open.
  useEffect(() => {
    if (!auth?.expiresAt) return undefined
    const ms = new Date(auth.expiresAt).getTime() - Date.now()
    const timer = setTimeout(logout, Math.max(0, Math.min(ms, 2 ** 31 - 1)))
    return () => clearTimeout(timer)
  }, [auth, logout])

  const value = useMemo(() => ({ auth, login, logout }), [auth, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
