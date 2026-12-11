import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

type EventData = {
  id: string; eventCode: string; name: string; category: string; venue: string
  startsAt: string; ticketPrice: number; seatsAvailable: number
}
async function readResponse(response: Response) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Could not complete the request. Please try again.')
  }
}

function Filters({ apply }: { apply: (query: string) => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const query = new URLSearchParams()
    for (const [key, raw] of new FormData(e.currentTarget)) {
      let value = String(raw).trim()
      if (!value) continue
      if (key === 'dateFrom' || key === 'dateTo') {
        value = new Date(value + (key === 'dateFrom' ? 'T00:00:00' : 'T23:59:59.999')).toISOString()
      }
      query.set(key, value)
    }
    apply(query.toString())
  }
  return <form className="event-fields filters" onSubmit={submit} onReset={() => apply('')}>
    <label>Event name<input name="name" type="search" /></label>
    <label>Venue<input name="venue" /></label>
    <label>Category<input name="category" /></label>
    <label>From date<input type="date" name="dateFrom" /></label>
    <label>Through date<input type="date" name="dateTo" /></label>
    <label>Minimum price<input type="number" min="0" step="any" name="minPrice" /></label>
    <label>Maximum price<input type="number" min="0" step="any" name="maxPrice" /></label>
    <div className="controls"><button className="pill">Apply filters</button><button type="reset">Clear filters</button></div>
  </form>
}

export function Events() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [revision, setRevision] = useState(0)
  const [rows, setRows] = useState<EventData[] | null>(null)
  const [error, setError] = useState('')
  const url = query ? '/api/events/search?' + query : '/api/events'
  useEffect(() => {
    let active = true
    setRows(null)
    setError('')
    async function load() {
      try {
        const response = await fetch(url)
        if (!active) return
        if (response.status === 401) { navigate('/login', { replace: true }); return }
        await readResponse(response)
        const data: EventData[] = await response.json()
        if (active) setRows(data)
      } catch (err) { if (active) setError(err instanceof Error ? err.message : 'Unable to load events') }
    }
    void load()
    return () => { active = false }
  }, [url, revision, navigate])
  return <div className="events">
    <div className="events-title"><h1>Upcoming events</h1></div>
    <Filters apply={setQuery} />
    {error ? <p role="alert">{error} <button onClick={() => setRevision(r => r + 1)}>Retry</button></p>
      : !rows ? <p role="status">Loading events…</p>
      : !rows.length ? <p className="empty">{query ? 'No events match your filters.' : 'No upcoming events yet.'}</p>
      : <div className="event-list">{rows.map(event => <article key={event.id} aria-label={event.name}>
        <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
        <div><span className="category">{event.category}</span><h2>{event.name}</h2><p>{event.venue}</p></div>
        <div className="event-meta"><span>Ticket price {event.ticketPrice}</span><span>{event.seatsAvailable} seats available</span></div>
      </article>)}</div>}
  </div>
}
