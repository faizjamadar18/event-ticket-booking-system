import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { eventCategories } from '../../backend/src/shared/eventCategories'

const defaults = { venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' }
type Criteria = typeof defaults

function searchQuery(name: string, criteria: Criteria) {
  const params = new URLSearchParams()
  if (name.trim()) params.set('name', name.trim())
  for (const [key, value] of Object.entries(criteria)) {
    if (!value) continue
    if (key === 'dateFrom' || key === 'dateTo') {
      const time = key === 'dateFrom' ? 'T00:00:00' : 'T23:59:59.999'
      params.set(key, new Date(value + time).toISOString())
    } else {
      params.set(key, value)
    }
  }
  return params.toString()
}

export function EventSearch({ apply, venues }: { apply: (query: string) => void; venues: string[] }) {
  const [name, setName] = useState('')
  const [criteria, setCriteria] = useState(defaults)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const dropdown = useRef<HTMLFormElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useLayoutEffect(() => {
    const bar = root.current
    const panel = dropdown.current
    if (!open || !bar || !panel) return

    const place = () => {
      const rect = bar.getBoundingClientRect()
      const above = rect.top - 18
      const below = window.innerHeight - rect.bottom - 18
      const flip = below < panel.scrollHeight + 2 && above > below
      panel.classList.toggle('opens-above', flip)
      panel.style.maxHeight = Math.max(0, flip ? above : below) + 'px'
      panel.style.right = Math.min(0, rect.right - panel.offsetWidth - 12) + 'px'
    }

    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, { passive: true })
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
    }
  }, [open, error])

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function changeName(value: string) {
    setName(value)
    window.clearTimeout(timer.current)
    if (!value.trim()) apply(searchQuery('', criteria))
    else timer.current = window.setTimeout(() => apply(searchQuery(value, criteria)), 250)
  }

  function update(next: Criteria) {
    window.clearTimeout(timer.current)
    setCriteria(next)
    apply(searchQuery(name, next))
    setOpen(false)
    trigger.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const next = { ...defaults }
    for (const key of Object.keys(defaults) as (keyof Criteria)[]) {
      next[key] = String(data.get(key) ?? '').trim()
    }
    if (next.dateFrom && next.dateTo && next.dateFrom > next.dateTo) {
      setError('Choose an end date on or after the start date.')
    } else if (next.minPrice && next.maxPrice && Number(next.minPrice) > Number(next.maxPrice)) {
      setError('Maximum price must be at least the minimum price.')
    } else {
      update(next)
    }
  }

  const { venue, category, dateFrom, dateTo, minPrice, maxPrice } = criteria
  const filters = [
    { label: category, clear: { category: '' } },
    { label: venue, clear: { venue: '' } },
    { label: [dateFrom && 'From ' + dateFrom, dateTo && 'Through ' + dateTo].filter(Boolean).join(' · '), clear: { dateFrom: '', dateTo: '' } },
    { label: [minPrice && 'Min ' + minPrice, maxPrice && 'Max ' + maxPrice].filter(Boolean).join(' · '), clear: { minPrice: '', maxPrice: '' } },
  ].filter(filter => filter.label)

  return <>
    <div className="event-search" ref={root} role="search" aria-label="Find upcoming events"
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      }}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5" strokeLinecap="round"/>
      </svg>
      <input ref={search} type="search" name="name" aria-label="Event name" placeholder="Search events…"
        value={name} onFocus={() => setOpen(false)} onChange={event => changeName(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            window.clearTimeout(timer.current)
            apply(searchQuery(name, criteria))
          }
        }} />
      {name && <button type="button" className="search-clear" aria-label="Clear search"
        onClick={() => { changeName(''); search.current?.focus() }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>
      </button>}
      <button ref={trigger} className="search-filters" type="button" aria-label="Filters" title="Filters"
        aria-expanded={open} aria-controls={open ? 'event-filters' : undefined}
        onClick={() => { setError(''); setOpen(!open) }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
        </svg>
        {filters.length > 0 && <span>{filters.length}</span>}
      </button>
      {open && <form ref={dropdown} className="search-dropdown" id="event-filters" aria-label="Event filters" onSubmit={submit} onChange={() => setError('')}>
        <div className="filter-heading"><strong>Filters</strong>
          <button type="button" onClick={() => update(defaults)}>Clear filters</button>
        </div>
        <label>Category
          <select name="category" defaultValue={category}>
            <option value="">All categories</option>
            {eventCategories.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>Venue
          <input name="venue" list="event-venues" defaultValue={venue} placeholder="Any venue" autoComplete="off" />
          <datalist id="event-venues">{venues.map(item => <option key={item} value={item} />)}</datalist>
        </label>
        <label>From date<input type="date" name="dateFrom" defaultValue={dateFrom} /></label>
        <label>Through date<input type="date" name="dateTo" defaultValue={dateTo} /></label>
        <label>Minimum price<input type="number" min="0" step="any" name="minPrice" placeholder="0" defaultValue={minPrice} /></label>
        <label>Maximum price<input type="number" min="0" step="any" name="maxPrice" placeholder="No limit" defaultValue={maxPrice} /></label>
        {error && <p role="alert">{error}</p>}
        <button className="pill" type="submit">Apply filters</button>
      </form>}
    </div>
    {filters.length > 0 && <div className="active-filters">
      {filters.map(({ label, clear }) => <button type="button" key={Object.keys(clear)[0]} aria-label={'Remove ' + label}
        onClick={() => update({ ...criteria, ...clear })}>{label}<span aria-hidden="true">×</span></button>)}
    </div>}
  </>
}
