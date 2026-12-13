import { appRoutes } from '../../backend/src/shared/routes'
import { useEffect, useRef, useState } from 'react'
import { usePublicEvents, type PublicEvent } from './publicEvents'
import { Link, useNavigate } from 'react-router-dom'
import { useEventStarted } from './useEventStarted'
import { BookingDialog } from './BookingDialog'

type Booking = {
  id: string
  event: Pick<PublicEvent, 'id' | 'slug' | 'name' | 'startsAt'>
  tickets: number
  remainingTickets: number
  totalPrice: number
  bookedAt: string
  status: 'confirmed' | 'cancelled'
}

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' })
const timelineDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const timelineWeekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
const eventTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

export async function loadBookings(signal: AbortSignal): Promise<Booking[]> {
  const response = await fetch('/api/bookings/me', { signal, cache: 'no-store' })
  if (!response.ok) throw response
  const rows: Booking[] = await response.json()
  return rows.map(row => ({
    ...row, remainingTickets: row.remainingTickets ?? (row.status === 'cancelled' ? 0 : row.tickets),
  }))
}

type CancelTarget = {
  event: Booking['event']
  group: Booking[]
  count: number
  unitPrice: number
}

function EventCancelButton({ startsAt, onOpen }: { startsAt: string; onOpen: () => void }) {
  const started = useEventStarted(Date.parse(startsAt))
  if (started) return null
  return (
    <button type="button" className="booking-cancel-btn" onClick={onOpen}>
      Cancel
    </button>
  )
}

export function MyBookings() {
  const navigate = useNavigate()
  const [past, setPast] = useState(false)
  const { events } = usePublicEvents()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState('')
  const [cancelTarget, setCancelTarget] = useState<CancelTarget | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const cancelRequest = useRef<AbortController | null>(null)
  useEffect(() => () => cancelRequest.current?.abort(), [])

  function closeCancelDialog() {
    cancelRequest.current?.abort()
    cancelRequest.current = null
    setCancelTarget(null)
    setCancelBusy(false)
    setCancelError('')
  }

  async function handleCancelTickets(ticketsToCancel: number) {
    if (!cancelTarget || cancelRequest.current) return
    const startsAt = Date.parse(cancelTarget.event.startsAt)
    if (Date.now() >= startsAt) {
      setCancelError('This event has already started.')
      return
    }
    if (!Number.isSafeInteger(ticketsToCancel) || ticketsToCancel < 1 || ticketsToCancel > cancelTarget.count) return

    const controller = new AbortController()
    cancelRequest.current = controller
    setCancelBusy(true)
    setCancelError('')

    try {
      let remaining = ticketsToCancel
      for (const row of cancelTarget.group) {
        if (remaining <= 0) break
        if (row.remainingTickets <= 0) continue
        const chunk = Math.min(remaining, row.remainingTickets)
        const response = await fetch(`/api/bookings/${row.id}/cancel`, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tickets: chunk }),
        })
        if (controller.signal.aborted) return
        if (response.status === 401) {
          navigate(appRoutes.login, { replace: true })
          return
        }
        if (!response.ok) {
          const details = await response.json().catch(() => ({}))
          if (response.status === 409 || remaining < ticketsToCancel) {
            const history = await loadBookings(controller.signal).catch(() => null)
            if (history && !controller.signal.aborted) {
              setBookings(history)
              const activeGroup = history.filter(
                item => item.event.id === cancelTarget.event.id && item.remainingTickets > 0,
              )
              const activeCount = activeGroup.reduce((sum, item) => sum + item.remainingTickets, 0)
              if (activeCount === 0) {
                setCancelTarget(null)
                return
              }
              setCancelTarget({ ...cancelTarget, group: activeGroup, count: activeCount })
            }
          }
          if (!controller.signal.aborted) {
            setCancelError(details.error || 'Unable to cancel your booking.')
          }
          return
        }
        remaining -= chunk
      }

      const history = await loadBookings(controller.signal)
      if (!controller.signal.aborted) {
        setBookings(history)
        setCancelTarget(null)
      }
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof Response && cause.status === 401) navigate(appRoutes.login, { replace: true })
      else setCancelError('Refresh this page to check your remaining tickets before cancelling again.')
    } finally {
      cancelRequest.current = null
      if (!controller.signal.aborted) setCancelBusy(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const rows = await loadBookings(controller.signal)
        if (!controller.signal.aborted) setBookings(rows)
      } catch (cause) {
        if (controller.signal.aborted) return
        if (cause instanceof Response && cause.status === 401) navigate(appRoutes.login, { replace: true })
        else setError('Unable to load your bookings. Refresh to try again.')
      }
    }
    void load()
    return () => controller.abort()
  }, [navigate])

  const upcoming = new Map(events?.map(event => [event.id, event]))
  const groups = new Map<string, Booking[]>()
  const now = Date.now()
  for (const booking of bookings ?? []) {
    if (!booking.remainingTickets) continue
    if ((Date.parse(booking.event.startsAt) <= now) !== past) continue
    const group = groups.get(booking.event.id) ?? []
    group.push(booking)
    groups.set(booking.event.id, group)
  }
  const ordered = [...groups.values()].sort(([a], [b]) =>
    (Date.parse(a.event.startsAt) - Date.parse(b.event.startsAt)) * (past ? -1 : 1))
  const byDay = new Map<string, Booking[][]>()
  for (const group of ordered) {
    const key = dayKeyFormat.format(new Date(group[0].event.startsAt))
    const list = byDay.get(key) ?? []
    list.push(group)
    byDay.set(key, list)
  }

  return <section className="events">
    <div className="events-title">
      <h1>Events</h1>
      <div className="period-switch" role="group" aria-label="Event period">
        <button aria-pressed={!past} onClick={() => setPast(false)}>Upcoming</button>
        <button aria-pressed={past} onClick={() => setPast(true)}>Past</button>
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
    {!error && bookings === null && <p role="status">Loading bookings…</p>}
    {bookings && !ordered.length && <div className="empty">
      <p>{past ? 'No past events yet.' : 'No upcoming bookings.'}</p>
      {!past && <Link className="pill" to={appRoutes.discover}>Discover events</Link>}
    </div>}
    <div className="booked-list">{[...byDay.entries()].map(([dayKey, dayGroups]) => {
      const firstDate = new Date(dayGroups[0][0].event.startsAt)
      return <div className="timeline-section" key={dayKey}>
        <div className="timeline-line" aria-hidden="true" />
        <div className="timeline-title">
          <div className="timeline-title-sticky">
            <div className="timeline-dot-wrap" aria-hidden="true">
              <div className="timeline-dot" />
            </div>
            <div className="timeline-title-content">
              <time className="timeline-date" dateTime={firstDate.toISOString()}>{timelineDate.format(firstDate)}</time>
              <span className="timeline-weekday">{timelineWeekday.format(firstDate)}</span>
            </div>
          </div>
        </div>
        <div className="timeline-events">{dayGroups.map(group => {
          const { event } = group[0]
          const details = upcoming.get(event.id)
          const count = group.reduce((sum, booking) => sum + booking.remainingTickets, 0)
          const unitPrice = details?.ticketPrice ??
            (group[0]?.tickets > 0 ? Number((group[0].totalPrice / group[0].tickets).toFixed(2)) : 0)
          return <article key={event.id} aria-label={event.name}>
            <div className="booking-overview">
              <div className="booking-copy">
                <time className="booking-time" dateTime={event.startsAt}>{eventTime.format(new Date(event.startsAt))}</time>
                <h2><Link to={`/${event.slug}`}>{event.name}</Link></h2>
                {details && <div className="booking-meta-rows">
                  <p>
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M3 4h9l9 9-8 8-10-10z"/><circle cx="8" cy="9" r="1"/>
                    </svg>
                    {details.category}
                  </p>
                  <p>
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
                      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
                    </svg>
                    {details.venue}
                  </p>
                </div>}
                <div className="booking-status-row">
                  <span className="attendance">{past ? 'Past' : 'Going'}</span>
                  <span>{count} {count === 1 ? 'ticket' : 'tickets'}</span>
                </div>
              </div>
              {(details?.image || !past) && <div className="booking-media">
                {details?.image && <Link className="booking-thumb" to={`/${event.slug}`} aria-hidden="true" tabIndex={-1}>
                  <img width="104" height="104" src={details.image} alt="" loading="lazy" />
                </Link>}
                {!past && <EventCancelButton
                  startsAt={event.startsAt}
                  onOpen={() => {
                    setCancelError('')
                    setCancelTarget({ event, group, count, unitPrice })
                  }}
                />}
              </div>}
            </div>
          </article>
        })}</div>
      </div>
    })}</div>
    {cancelTarget && (
      <BookingDialog
        key={cancelTarget.event.id}
        mode="cancel"
        event={{
          id: cancelTarget.event.id,
          name: cancelTarget.event.name,
          ticketPrice: cancelTarget.unitPrice,
          seatsAvailable: cancelTarget.count,
        }}
        close={closeCancelDialog}
        action={{
          busy: cancelBusy,
          error: cancelError,
          onBook: handleCancelTickets,
        }}
      />
    )}
  </section>
}
