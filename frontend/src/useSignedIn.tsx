import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { appRoutes } from '../../backend/src/shared/routes'

type Session =
  | { status: 'checking' | 'guest' | 'error'; viewer: null }
  | { status: 'authenticated'; viewer: { email: string; role: 'admin' | 'user' } }

const SessionContext = createContext<(Session & {
  refresh: () => Promise<void>
  clear: () => void
}) | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'checking', viewer: null })
  const pending = useRef<AbortController | null>(null)

  const clear = useCallback(() => {
    pending.current?.abort()
    setSession({ status: 'guest', viewer: null })
  }, [])

  const refresh = useCallback(async () => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    setSession({ status: 'checking', viewer: null })
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store', signal })
      const viewer = response.ok ? await response.json() : null
      if (signal.aborted) return
      if (viewer) setSession({ status: 'authenticated', viewer })
      else setSession({ status: response.status === 401 ? 'guest' : 'error', viewer: null })
    } catch {
      if (!signal.aborted) setSession({ status: 'error', viewer: null })
    }
  }, [])

  useEffect(() => {
    void refresh()
    return () => pending.current?.abort()
  }, [refresh])

  return <SessionContext.Provider value={{ ...session, clear, refresh }}>
    {children}
  </SessionContext.Provider>
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession requires a SessionProvider')
  return session
}

export function useSignedIn() {
  const { status } = useSession()
  return status === 'checking' || status === 'error' ? null : status === 'authenticated'
}

export function useSessionExpired() {
  const clear = useContext(SessionContext)?.clear
  const navigate = useNavigate()
  return useCallback(() => {
    clear?.()
    navigate(appRoutes.login, { replace: true })
  }, [clear, navigate])
}
