import { useEffect, useState } from 'react'

/** `null` while the session check is in flight, then whether the visitor is signed in. */
export function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
        if (!controller.signal.aborted) setSignedIn(response.ok)
      } catch {
        if (!controller.signal.aborted) setSignedIn(false)
      }
    }
    void checkSession()
    return () => controller.abort()
  }, [])

  return signedIn
}