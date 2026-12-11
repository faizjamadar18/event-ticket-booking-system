import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Booking = {
  id: string
  event: { id: string; name: string; startsAt: string }
  tickets: number
  totalPrice: number
  bookedAt: string
  status: 'confirmed' | 'cancelled'
}

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function MyBookings() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/bookings/me', { signal: controller.signal, cache: 'no-store' })
        if (controller.signal.aborted) return
        if (response.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        if (!response.ok) throw new Error('Unable to load bookings')
        const rows: Booking[] = await response.json()
        if (!controller.signal.aborted) setBookings(rows)
      } catch {
        if (!controller.signal.aborted) setError('Unable to load your bookings. Refresh to try again.')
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
          <span>{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</span>
          <span>Total price {booking.totalPrice}</span>
        </div>
      </article>
    )}</div>
  </section>
}
