import { useEffect, useState } from 'react'

export function useSessionStatus() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'guest' | 'error'>('checking')

  useEffect(() => {
    const controller = new AbortController()
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
        if (controller.signal.aborted) return
        setStatus(response.ok ? 'authenticated' : response.status === 401 ? 'guest' : 'error')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }
    void checkSession()
    return () => controller.abort()
  }, [])

  return status
}

export function useSignedIn() {
  const status = useSessionStatus()
  return status === 'checking' || status === 'error' ? null : status === 'authenticated'
}
