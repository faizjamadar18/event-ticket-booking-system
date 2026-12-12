import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEventStarted } from './useEventStarted'
import { EventSchedule } from './EventSchedule'
import { EventVenue } from './EventVenue'
import { EventImage } from './EventImage'
import type { PublicEvent } from './publicEvents'
import './event-editor.css'

const eventCategories = [
  'Concert', 'Conference', 'Sports', 'Theatre', 'Tech', 'AI', 'Food & Drink',
  'Arts & Culture', 'Fitness', 'Wellness', 'Games', 'Family',
]

type EventData = PublicEvent & { eventCode: string }
type Action =
  | { kind: 'create' }
  | { kind: 'edit' | 'delete' | 'seats'; event: EventData }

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

function TicketForm({ event, listingRevision, refresh }: {
  event: EventData; listingRevision: number; refresh: () => number
}) {
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState('1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [requiredRevision, setRequiredRevision] = useState(0)
  const startsAt = Date.parse(event.startsAt)
  const started = useEventStarted(startsAt)

  const tickets = Number(quantity)
  const unavailable = started || event.seatsAvailable === 0 || listingRevision < requiredRevision
  const valid = Number.isSafeInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable
  async function book(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || unavailable || !valid || Date.now() >= startsAt) return
    setBusy(true)
    setError('')
    setConfirmation('')
    try {
      const response = await fetch(`/api/events/${event.id}/book`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tickets }),
      })
      if (response.status === 401) { navigate('/login', { replace: true }); return }
      if (response.status === 409) setRequiredRevision(refresh())
      await readResponse(response)
      setConfirmation(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}.`)
      setQuantity('1')
      setRequiredRevision(refresh())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book tickets')
    } finally { setBusy(false) }
  }

  return <form className="controls ticket-form" onSubmit={book}>
    <label>Tickets<input type="number" min="1" max={event.seatsAvailable} step="1" required
      value={quantity} disabled={unavailable || busy} onChange={e => setQuantity(e.target.value)} /></label>
    <button className="pill" disabled={!valid || unavailable || busy}>{busy ? 'Booking…' : 'Book'}</button>
    {started ? <span>Event started</span> : event.seatsAvailable === 0 && <span>Sold out</span>}
    {error && <p role="alert">{error}</p>}
    {confirmation && <p role="status">{confirmation}</p>}
  </form>
}

function EventEditor({ action, cancel, saved }: { action: Action; cancel: () => void; saved: () => void }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const current = action.kind === 'create' ? undefined : action.event
  const title = { create: 'Create event', edit: 'Edit event', delete: 'Delete event', seats: 'Add seats' }[action.kind]

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const form = new FormData(e.currentTarget)
    let url = '/api/events' + (current ? '/' + current.id : '')
    const method = { create: 'POST', edit: 'PUT', delete: 'DELETE', seats: 'POST' }[action.kind]
    let payload
    try {
      if (action.kind === 'create' || action.kind === 'edit') {
        if (!form.get('startsAt') || Date.parse(String(form.get('startsAt'))) <= Date.now()) {
          throw new Error('Choose a future start date and time.')
        }
        if (!form.get('endsAt')) throw new Error('Choose an end date and time after the start.')
        if (!form.get('venue')) throw new Error('Select a venue from the search results.')
        if (!String(form.get('description') ?? '').trim()) throw new Error('Enter a description.')
        if (!form.get('image')) throw new Error('Choose an event image.')
        payload = { ...Object.fromEntries(form),
          ticketPrice: Number(form.get('ticketPrice')), seatsAvailable: Number(form.get('seatsAvailable')) }
      } else if (action.kind === 'seats') {
        url += '/add-seats'
        payload = { seats: Number(form.get('seats')) }
      }
      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (response.status === 401) { navigate('/login', { replace: true }); return }
      await readResponse(response)
      saved()
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save changes') }
    finally { setBusy(false) }
  }

  return <section className="event-editor" aria-label={title}>
    <h2>{title}</h2>
    <form className="event-fields" onSubmit={submit}>
      {(action.kind === 'edit' || action.kind === 'create') && <>
        <div className="editor-details">
          <EventImage initialImage={current?.image} />
          <div className="editor-info">
            <label>Event name<input name="name" defaultValue={current?.name} required /></label>
            <label>Event code<input name="eventCode" defaultValue={current?.eventCode} required /></label>
            <label>Category
              <select name="category" required defaultValue={current && eventCategories.includes(current.category) ? current.category : ''}>
                <option value="" disabled>Select a category</option>
                {eventCategories.map(category => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <EventSchedule current={current} />
            <EventVenue initialVenue={current?.venue} />
            <label>Description<textarea name="description" rows={4} defaultValue={current?.description} required /></label>
            <label>Ticket price<input type="number" min="0" step="any" name="ticketPrice" defaultValue={current?.ticketPrice} required /></label>
            <label>Available seats<input type="number" min="0" step="1" name="seatsAvailable" defaultValue={current?.seatsAvailable} required /></label>
          </div>
        </div>
      </>}
      {action.kind === 'delete' && <p>Delete “{current?.name}”?</p>}
      {action.kind === 'seats' && <label>Seats to add to {current?.name}<input name="seats" type="number" min="1" step="1" required /></label>}
      {error && <p role="alert">{error}</p>}
      <div className="controls"><button className="pill" disabled={busy}>{action.kind === 'delete' ? 'Confirm delete' : 'Save'}</button>
      <button type="button" onClick={cancel} disabled={busy}>Cancel</button></div>
    </form>
  </section>
}

export function Events({ admin }: { admin: boolean }) {
  const navigate = useNavigate()
  const [manage, setManage] = useState(false)
  const [action, setAction] = useState<Action | null>(null)
  const [query, setQuery] = useState('')
  const [revision, setRevision] = useState(0)
  const latestRevision = useRef(0)
  function refreshEvents() {
    const nextRevision = ++latestRevision.current
    setRevision(nextRevision)
    return nextRevision
  }
  const [listing, setListing] = useState<{ url: string; revision: number; rows: EventData[] } | null>(null)
  const [error, setError] = useState('')
  const url = manage ? '/api/events?scope=all' : query ? '/api/events/search?' + query : '/api/events'
  const currentListing = listing?.url === url ? listing : null
  useEffect(() => {
    let active = true
    setError('')
    async function load() {
      try {
        const response = await fetch(url)
        if (!active) return
        if (response.status === 401) { navigate('/login', { replace: true }); return }
        await readResponse(response)
        const data: EventData[] = await response.json()
        if (active) setListing({ url, revision, rows: data })
      } catch (err) { if (active) setError(err instanceof Error ? err.message : 'Unable to load events') }
    }
    void load()
    return () => { active = false }
  }, [url, revision, navigate])
  return <div className="events">
    <div className="events-title"><h1>{manage ? 'Manage events' : 'Upcoming events'}</h1>
      {admin && <div className="controls">
        <button onClick={() => { setAction(null); setManage(!manage); setQuery('') }}>{manage ? 'Browse events' : 'Manage events'}</button>
        {manage && !action && <button className="pill" onClick={() => setAction({ kind: 'create' })}>Create event</button>}
      </div>}
    </div>
    {!manage && <Filters apply={setQuery} />}
    {manage && action && <EventEditor key={action.kind + ('event' in action ? action.event.id : '')}
      action={action} cancel={() => setAction(null)} saved={() => { setAction(null); refreshEvents() }} />}
    {error && <p role="alert">{error} <button onClick={refreshEvents}>Retry</button></p>}
    {!currentListing ? !error && <p role="status">Loading events…</p>
      : !currentListing.rows.length ? <p className="empty">{manage ? 'No events to manage yet.' : query ? 'No events match your filters.' : 'No upcoming events yet.'}</p>
      : <div className="event-list">{currentListing.rows.map(event => <article key={event.id} aria-label={event.name}>
        <time dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
        <div><span className="category">{event.category}</span><h2>{event.name}</h2><p>{event.venue}</p>
          {manage && <small>Event code {event.eventCode}</small>}</div>
        <div className="event-meta"><span>Ticket price {event.ticketPrice}</span><span>{event.seatsAvailable} seats available</span></div>
        {!manage && <TicketForm event={event} listingRevision={currentListing.revision} refresh={refreshEvents} />}
        {manage && !action && <div className="controls"><button onClick={() => setAction({kind:'edit',event})}>Edit</button>
          <button onClick={() => setAction({kind:'seats',event})}>Add seats</button><button onClick={() => setAction({kind:'delete',event})}>Delete</button></div>}
      </article>)}</div>}
  </div>
}
