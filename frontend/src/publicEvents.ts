import { useEffect, useMemo, useState } from 'react'

export type PublicEvent = {
  id: string; slug: string; name: string; category: string; venue: string
  startsAt: string; ticketPrice: number; seatsAvailable: number
  endsAt?: string; timeZone?: string; description?: string; image?: string
}

type Preload<T> = { request: Promise<T | null>; data?: T }

declare global {
  interface Window {
    landingEvents?: Preload<PublicEvent[]>
  }
}

export function eventDateRange(event: PublicEvent) {
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', timeZone: event.timeZone,
  })
  const start = new Date(event.startsAt)
  return event.endsAt ? format.formatRange(start, new Date(event.endsAt)) : format.format(start)
}

function usePublicData<T>(url: string, preload?: Preload<T>) {
  // Read an already completed request on the first render, before effects run.
  const [result, setResult] = useState<{ url: string; data: T | null; error: string | null }>(
    () => ({ url, data: preload?.data ?? null, error: null })
  )
  useEffect(() => {
    if (preload?.data) return
    const controller = new AbortController()
    async function load() {
      try {
        if (preload) {
          const data = await preload.request
          if (controller.signal.aborted) return
          if (data) {
            setResult({ url, data, error: null })
            return
          }
        }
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
  }, [url, preload])
  return result.url === url ? result : { data: null, error: null }
}

export function usePublicEvents(recent?: number) {
  // Snapshot readiness so a request finishing between render and effect is still consumed.
  const [preload] = useState(() =>
    recent !== undefined && window.landingEvents ? { ...window.landingEvents } : undefined
  )
  useEffect(() => {
    if (preload) delete window.landingEvents
  }, [preload])
  const { data, error } = usePublicData<PublicEvent[]>('/api/public/events', preload)
  const events = useMemo(() => {
    if (!data || recent === undefined) return data
    // An ObjectId sorts by creation time, so the newest events come first.
    return [...data].sort((a, b) => b.id.localeCompare(a.id)).slice(0, recent)
  }, [data, recent])
  return { events, error }
}

export function usePublicEvent(slugOrId: string | undefined) {
  const { data, error } = usePublicData<PublicEvent>('/api/public/events/' + encodeURIComponent(slugOrId ?? ''))
  return { event: data, error }
}
