import { useEffect, useState } from 'react'

export function useEventStarted(startsAt: number) {
  const [started, setStarted] = useState(() => Date.now() >= startsAt)

  useEffect(() => {
    let timer: number
    function checkStart() {
      const remaining = startsAt - Date.now()
      setStarted(remaining <= 0)
      // Browser timers accept delays up to a signed 32-bit integer.
      if (remaining > 0) timer = window.setTimeout(checkStart, Math.min(remaining, 2_147_483_647))
    }
    checkStart()
    return () => window.clearTimeout(timer)
  }, [startsAt])

  return started
}
