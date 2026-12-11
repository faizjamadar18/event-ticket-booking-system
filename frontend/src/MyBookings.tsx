import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEventStarted } from './useEventStarted'

type Booking = {
  id: string
  event: { id: string; name: string; startsAt: string }
  tickets: number
  remainingTickets: number
  totalPrice: number
  bookedAt: string
  status: 'confirmed' | 'cancelled'
}

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

async function loadBookings(signal: AbortSignal): Promise<Booking[]> {
  const response = await fetch('/api/bookings/me', { signal, cache: 'no-store' })
  if (!response.ok) throw response
  const rows: Booking[] = await response.json()
  return rows.map(row => ({
    ...row, remainingTickets: row.remainingTickets ?? (row.status === 'cancelled' ? 0 : row.tickets),
  }))
}

function CancelBooking({ booking, onUpdate }: { booking: Booking; onUpdate: (updated: Booking) => void }) {
  const navigate = useNavigate()
  const startsAt = Date.parse(booking.event.startsAt)
  const started = useEventStarted(startsAt)
  const [busy, setBusy] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const tickets = Number(quantity)
  const valid = Number.isSafeInteger(tickets) && tickets >= 1 && tickets <= booking.remainingTickets
  async function cancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current || needsRefresh || !valid || Date.now() >= startsAt) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/bookings/${booking.id}/cancel`, {
        method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets }),
      })
      if (controller.signal.aborted) return
      if (response.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (!response.ok) {
        const details = await response.json().catch(() => ({}))
        if (!controller.signal.aborted) setError(details.error || 'Unable to cancel your booking.')
        if (response.status !== 409) return
      }
      // Another session may have cancelled tickets from this booking at the same time.
      const history = await loadBookings(controller.signal)
      if (!controller.signal.aborted) {
        const updated = history.find(row => row.id === booking.id)
        if (!updated) throw new Error('Booking missing from history')
        onUpdate(updated)
        setQuantity('1')
      }
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof Response && cause.status === 401) navigate('/login', { replace: true })
      else {
        setNeedsRefresh(true)
        setError('Refresh this page to check your remaining tickets before cancelling again.')
      }
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return <>
    {!started && <form className="controls ticket-form" onSubmit={cancel}>
      <label>Tickets to cancel<input type="number" min="1" max={booking.remainingTickets} step="1" required
        value={quantity} disabled={busy || needsRefresh} onChange={event => setQuantity(event.target.value)} /></label>
      <button type="submit" disabled={busy || needsRefresh || !valid}>{busy ? 'Cancelling…' : 'Cancel'}</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </>
}

export function MyBookings() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const rows = await loadBookings(controller.signal)
        if (!controller.signal.aborted) setBookings(rows)
      } catch (cause) {
        if (controller.signal.aborted) return
        if (cause instanceof Response && cause.status === 401) navigate('/login', { replace: true })
        else setError('Unable to load your bookings. Refresh to try again.')
      }
    }
    void load()
    return () => controller.abort()
  }, [navigate])

  return <section className="events">
    <div className="events-title"><h1>My Bookings</h1></div>
    {error && <p role="alert">{error}</p>}
    {!error && bookings === null && <p role="status">Loading bookings…</p>}
    {bookings?.length === 0 && <p className="empty">No bookings yet.</p>}
    <div className="event-list">{bookings?.map(booking =>
      <article key={booking.id} aria-label={booking.event.name}>
        <div>Starts <time dateTime={booking.event.startsAt}>{dateTime.format(new Date(booking.event.startsAt))}</time></div>
        <div>
          <h2>{booking.event.name}</h2>
          <p>Booked <time dateTime={booking.bookedAt}>{dateTime.format(new Date(booking.bookedAt))}</time></p>
        </div>
        <div className="event-meta">
          <span className="category capitalize">{booking.status}</span>
          <span>{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} booked</span>
          {booking.remainingTickets < booking.tickets && <span>{booking.remainingTickets} active {booking.remainingTickets === 1 ? 'ticket' : 'tickets'}</span>}
          <span>Original total {booking.totalPrice}</span>
        </div>
        {booking.status === 'confirmed' && <CancelBooking booking={booking} onUpdate={updated => {
          setBookings(rows => rows?.map(row => row.id === updated.id ? updated : row) ?? null)
        }} />}
      </article>
    )}</div>
  </section>
}
