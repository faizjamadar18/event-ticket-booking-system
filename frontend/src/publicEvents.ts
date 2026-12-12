import { useEffect, useState } from 'react'

export type PublicEvent = {
  id: string; name: string; category: string; venue: string
  startsAt: string; ticketPrice: number; seatsAvailable: number
  endsAt?: string; timeZone?: string; description?: string; image?: string
}

export function eventDateRange(event: PublicEvent) {
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', timeZone: event.timeZone,
  })
  const start = new Date(event.startsAt)
  return event.endsAt ? format.formatRange(start, new Date(event.endsAt)) : format.format(start)
}

function usePublicData<T>(url: string) {
  const [result, setResult] = useState<{ url: string; data: T | null; error: string | null }>()
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
        if (response.status === 404) {
          if (!controller.signal.aborted) setResult({ url, data: null, error: 'Event not found.' })
          return
        }
        if (!response.ok) throw new Error()
        const data: T = await response.json()
        if (!controller.signal.aborted) setResult({ url, data, error: null })
      } catch {
        if (!controller.signal.aborted) setResult({ url, data: null, error: 'Unable to load event data. Please try again.' })
      }
    }
    void load()
    return () => controller.abort()
  }, [url])
  return result?.url === url ? result : { data: null, error: null }
}

export function usePublicEvents() {
  const { data, error } = usePublicData<PublicEvent[]>('/api/public/events')
  return { events: data, error }
}

export function usePublicEvent(id: string | undefined) {
  const { data, error } = usePublicData<PublicEvent>('/api/public/events/' + encodeURIComponent(id ?? ''))
  return { event: data, error }
}
