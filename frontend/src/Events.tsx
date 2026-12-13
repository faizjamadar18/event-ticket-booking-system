import { appRoutes } from '../../backend/src/shared/routes'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BookingDialog } from './BookingDialog'
import { CategoryGrid } from './Discovery'
import { loadBookings } from './MyBookings'
import { Link, useNavigate } from 'react-router-dom'
import { eventCategories, isEventCategory } from '../../backend/src/shared/eventCategories'
import { useEventStarted } from './useEventStarted'
import { EventSearch } from './EventSearch'
import { EventSchedule } from './EventSchedule'
import { EventVenue } from './EventVenue'
import { EventCardSummary, EventCardTop } from './EventCard'
import { EventImage } from './EventImage'
import type { PublicEvent } from './publicEvents'
import './event-editor.css'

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

function EventEditorDialog({ title, compact = false, close, children }: {
  title: string
  compact?: boolean
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(close)
  closeRef.current = close

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    try {
      if (typeof element.showModal === 'function') element.showModal()
      else element.open = true
    } catch {
      element.open = true
    }
    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    function cancel(event: Event) {
      event.preventDefault()
      closeRef.current()
    }
    element.addEventListener('cancel', cancel)
    return () => {
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
      element.removeEventListener('cancel', cancel)
    }
  }, [])

  return <dialog ref={dialog} aria-label={title}
    className={'event-editor-dialog' + (compact ? ' event-editor-dialog--compact' : '')}
    onMouseDown={event => {
      if (event.target !== event.currentTarget) return
      const rect = event.currentTarget.getBoundingClientRect()
      const outside = event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom
      if (outside) close()
    }}>
    {children}
  </dialog>
}

function CategorySelect({ initial }: { initial?: string }) {
  const [value, setValue] = useState(initial && isEventCategory(initial) ? initial : '')
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    function outside(event: MouseEvent) {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('click', outside)
    return () => document.removeEventListener('click', outside)
  }, [open])

  return <div ref={wrap} className="category-field category-picker"
    onKeyDown={event => { if (open && event.key === 'Escape') close() }}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
    <svg className="pill-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>
    </svg>
    <span className="sr-only" id="event-category-label">Category</span>
    <button ref={trigger} type="button" className="category-trigger"
      aria-labelledby="event-category-label event-category-value"
      aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span id="event-category-value" data-placeholder={value === ''}>{value || 'Select a category'}</span>
      <svg className="pill-chevron" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="m4 6 4 4 4-4"/>
      </svg>
    </button>
    <select name="category" required value={value} tabIndex={-1}
      className="category-native" aria-labelledby="event-category-label"
      onChange={event => setValue(event.target.value)}>
      <option value="" disabled>Select a category</option>
      {eventCategories.map(category => <option key={category} value={category}>{category}</option>)}
    </select>
    {open && <div className="category-menu" role="listbox" aria-labelledby="event-category-label">
      {eventCategories.map(category => <button type="button" role="option" key={category}
        aria-selected={value === category}
        onClick={() => { setValue(category); close() }}>{category}</button>)}
    </div>}
  </div>
}

function DiscoverBookButton({ event, refreshing, onOpen }: { event: EventData; refreshing: boolean; onOpen: () => void }) {
  const started = useEventStarted(Date.parse(event.startsAt))
  const soldOut = event.seatsAvailable === 0
  return (
    <button
      type="button"
      className="discover-book-btn"
      disabled={started || soldOut || refreshing}
      onClick={onOpen}
    >
      {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
    </button>
  )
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
      if (response.status === 401) { navigate(appRoutes.login, { replace: true }); return }
      await readResponse(response)
      saved()
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save changes') }
    finally { setBusy(false) }
  }

  const submitControls = <>
    {error && <p role="alert">{error}</p>}
    <div className="controls">
      <button className={action.kind === 'create' ? 'create-submit-btn' : 'pill'} disabled={busy}>
        {action.kind === 'delete' ? 'Confirm delete' : action.kind === 'create' ? 'Create Event' : 'Save'}
      </button>
      {action.kind !== 'create' && <button type="button" onClick={cancel} disabled={busy}>Cancel</button>}
    </div>
  </>

  return <section className="event-editor" aria-label={title}>
    {action.kind !== 'create' && <h2>{title}</h2>}
    <form className="event-fields" onSubmit={submit}>
      {(action.kind === 'edit' || action.kind === 'create') ? <>
        <div className="editor-details">
          <EventImage initialImage={current?.image} />
          <div className="editor-info">
            <div className="editor-top-pills">
              <label className="code-field">
                <svg className="pill-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>
                </svg>
                <span className="sr-only">Event code</span>
                <input name="eventCode" placeholder="Event code" defaultValue={current?.eventCode} required />
              </label>
              <CategorySelect initial={current?.category} />
            </div>
            <label className="name-field"><span className="sr-only">Event name</span>
              <input name="name" placeholder="Event Name" defaultValue={current?.name} required />
            </label>
            <EventSchedule current={current} />
            <EventVenue initialVenue={current?.venue} />
            <label className="description-field">
              <svg className="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M5 6h14M5 10h14M5 14h10M5 18h6"/>
              </svg>
              <span className="sr-only">Description</span>
              <textarea name="description" placeholder="Add Description" rows={current ? 3 : 1} defaultValue={current?.description} required />
            </label>
            <h3 className="options-heading">Event Options</h3>
            <div className="options-group">
              <label className="option-row">
                <span className="option-label">
                  <svg className="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M13 5v14"/>
                  </svg>
                  <span>Ticket price</span>
                </span>
                <span className="option-value">
                  <input placeholder="0" type="number" min="0" step="any" name="ticketPrice" defaultValue={current?.ticketPrice} required />
                  <svg className="pencil-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                  </svg>
                </span>
              </label>
              <label className="option-row">
                <span className="option-label">
                  <svg className="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M5 4h14M12 20V9M7 14l5-5 5 5"/>
                  </svg>
                  <span>Available seats</span>
                </span>
                <span className="option-value">
                  <input placeholder="Capacity" type="number" min="0" step="1" name="seatsAvailable" defaultValue={current?.seatsAvailable} required />
                  <svg className="pencil-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
                  </svg>
                </span>
              </label>
            </div>
            {submitControls}
          </div>
        </div>
      </> : <>
        {action.kind === 'delete' && <div className="delete-confirmation">
          <p>Delete “{current?.name}”?</p>
          <small>This event will be removed permanently. This action cannot be undone.</small>
        </div>}
        {action.kind === 'seats' && <label>Seats to add to {current?.name}<input name="seats" type="number" min="1" step="1" required /></label>}
        {submitControls}
      </>}
    </form>
  </section>
}

export function CreateEvent() {
  const navigate = useNavigate()
  return <div className="create-page">
    <h1 className="sr-only">Create event</h1>
    <EventEditor action={{ kind: 'create' }} cancel={() => navigate(appRoutes.manage)}
      saved={() => navigate(appRoutes.manage, { replace: true })} />
  </div>
}

export function Events({ manage }: { manage: boolean }) {
  const navigate = useNavigate()
  const [confirmation, setConfirmation] = useState('')
  const [action, setAction] = useState<Action | null>(null)
  const [catalogue, setCatalogue] = useState<EventData[]>([])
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
  const [bookingEvent, setBookingEvent] = useState<EventData | null>(null)
  const [bookingBusy, setBookingBusy] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const url = manage ? '/api/events?scope=all' : query ? '/api/events/search?' + query : '/api/events'
  const currentListing = listing?.url === url ? listing : null

  const refreshingSeats = currentListing?.revision !== revision

  async function bookTickets(tickets: number) {
    if (!bookingEvent || bookingBusy || refreshingSeats || Date.now() >= Date.parse(bookingEvent.startsAt)) return
    setBookingBusy(true)
    setBookingError('')
    try {
      const response = await fetch(`/api/events/${bookingEvent.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets }),
      })
      if (response.status === 401) { navigate(appRoutes.login, { replace: true }); return }
      if (response.status === 409) refreshEvents()
      await readResponse(response)
      const bookedId = bookingEvent.id
      setConfirmation(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${bookingEvent.name}.`)
      setCatalogue(previous => previous.filter(row => row.id !== bookedId))
      setListing(previous => previous && ({ ...previous, rows: previous.rows.filter(row => row.id !== bookedId) }))
      setBookingEvent(null)
      refreshEvents()
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to book tickets')
    } finally {
      setBookingBusy(false)
    }
  }
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    async function load() {
      try {
        const { signal } = controller
        const [response, history] = await Promise.all([
          fetch(url, { signal, cache: 'no-store' }),
          manage ? [] : loadBookings(signal),
        ])
        if (signal.aborted) return
        if (response.status === 401) { navigate(appRoutes.login, { replace: true }); return }
        await readResponse(response)
        const data: EventData[] = await response.json()
        const bookedIds = new Set(history.filter(row => row.remainingTickets > 0).map(row => row.event.id))
        const rows = data.filter(event => !bookedIds.has(event.id))
        if (signal.aborted) return
        if (!manage && !query) setCatalogue(rows)
        setListing({ url, revision, rows })
        setBookingEvent(open => open && (rows.find(row => row.id === open.id) ?? null))
      } catch (err) {
        if (controller.signal.aborted) return
        setBookingEvent(null)
        if (err instanceof Response && err.status === 401) navigate(appRoutes.login, { replace: true })
        else setError(err instanceof Error ? err.message : 'Unable to load events')
      }
    }
    void load()
    return () => controller.abort()
  }, [url, revision, navigate, manage, query])
  const counts = new Map<string, number>()
  for (const event of catalogue) counts.set(event.category, (counts.get(event.category) ?? 0) + 1)

  return <div className={manage ? 'events manage-events' : 'events discover-events'}>
    <div className="events-title">
      <div>
        <h1>{manage ? 'Manage events' : 'Discover Events'}</h1>
        {!manage && <p className="discover-subtitle">Explore upcoming events near you, browse by category, or reserve your spot.</p>}
      </div>
    </div>
    {!manage && <>
      <div className="discover-list">
        <h2>Upcoming events</h2>
        <EventSearch apply={setQuery} venues={[...new Set(catalogue.map(event => event.venue))].sort()} />
      </div>
      {confirmation && <p className="booking-notice" role="status">{confirmation} <Link to={appRoutes.dashboard}>View tickets</Link></p>}
    </>}
    {manage && action && <EventEditorDialog
      title={action.kind === 'create' ? 'Create event' : action.kind === 'edit' ? 'Edit event' : action.kind === 'delete' ? 'Delete event' : 'Add seats'}
      compact={action.kind !== 'edit'}
      close={() => setAction(null)}>
      <EventEditor key={action.kind + ('event' in action ? action.event.id : '')}
        action={action} cancel={() => setAction(null)} saved={() => { setAction(null); refreshEvents() }} />
    </EventEditorDialog>}
    {error && <p role="alert">{error} <button onClick={refreshEvents}>Retry</button></p>}
    {!currentListing ? !error && <p role="status">Loading events…</p>
      : !currentListing.rows.length ? <p className="empty">{manage ? 'No events to manage yet.' : query ? 'No events match your filters.' : 'No upcoming events yet.'}</p>
      : <div className="event-list">{currentListing.rows.map(event => <article key={event.id} aria-label={event.name}>
        {!manage && <Link className="event-card-overlay-link" to={`/${event.slug}`} aria-label={event.name} />}
        <EventCardTop event={event}
          action={!manage ? <DiscoverBookButton event={event} refreshing={refreshingSeats} onOpen={() => { setBookingError(''); setBookingEvent(event) }} /> : undefined} />
        <EventCardSummary event={event}
          title={manage ? <Link to={`/${event.slug}`}>{event.name}</Link> : undefined}
          footer={manage ? <small>Event code {event.eventCode}</small> : undefined} />
        {manage && <>
          <div className="event-meta">
            <span>{event.ticketPrice === 0 ? 'Free' : 'Ticket price ' + event.ticketPrice}</span>
            <span>{event.seatsAvailable} seats available</span>
          </div>
          {!action && <div className="controls"><button onClick={() => setAction({kind:'edit',event})}>Edit</button>
            <button onClick={() => setAction({kind:'delete',event})}>Delete</button></div>}
        </>}
      </article>)}</div>}
    {!manage && (
      <section id="categories" className="discover-categories">
        <h2>Browse by Category</h2>
        <CategoryGrid counts={counts} variant="discover" />
      </section>
    )}
    {!manage && bookingEvent && (
      <BookingDialog
        key={bookingEvent.id}
        event={bookingEvent}
        close={() => { if (!bookingBusy) setBookingEvent(null) }}
        action={{ busy: bookingBusy || refreshingSeats, error: bookingError, onBook: bookTickets }}
      />
    )}
  </div>
}
