import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

type Place = {
  properties: {
    name?: string; housenumber?: string; street?: string; district?: string
    city?: string; state?: string; country?: string
  }
}

function locationLabel({ properties }: Place) {
  const { name, housenumber, street, district, city, state, country } = properties
  const address = [housenumber, street].filter(Boolean).join(' ')
  return [...new Set([name, address, district, city, state, country].filter(Boolean))].join(', ')
}

export function EventVenue({ initialVenue = '' }: { initialVenue?: string }) {
  const listId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(initialVenue)
  const [venue, setVenue] = useState(initialVenue)
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<string[]>([])
  const [active, setActive] = useState(-1)
  const [message, setMessage] = useState('')
  const searching = open && !venue && query.trim().length >= 2

  useEffect(() => {
    if (!searching) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query.trim() })
        const response = await fetch(`/api/locations?${params}`, { signal })
        if (!response.ok) throw new Error('Location search failed')
        const data: { features: Place[]; source?: string } = await response.json()
        if (signal.aborted) return
        const labels = [...new Set(data.features.map(locationLabel).filter(Boolean))]
        setActive(-1)
        setOptions(labels)
        if (data.source === 'open-meteo') {
          setMessage(labels.length ? 'City results only · Open-Meteo / GeoNames' : 'Venue search unavailable. Try a city name.')
        } else {
          setMessage(labels.length ? '' : 'No locations found. Try another name or address.')
        }
      } catch {
        if (signal.aborted) return
        setOptions([])
        setActive(-1)
        setMessage('Unable to search locations. Please try again.')
      }
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, searching])

  function select(label: string) {
    setQuery(label)
    setVenue(label)
    setOpen(false)
    input.current?.setCustomValidity('')
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'Enter' && searching && options[active]) {
      event.preventDefault()
      select(options[active])
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    setOpen(true)
    if (!options.length) return
    const next = event.key === 'ArrowDown'
      ? (active + 1) % options.length
      : active <= 0 ? options.length - 1 : active - 1
    setActive(next)
    document.getElementById(`${listId}-${next}`)?.scrollIntoView?.({ block: 'nearest' })
  }

  return <div className="venue-search">
    <label className="venue-card">
      <svg className="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
      </svg>
      <div className="venue-input-wrap">
        <span className="sr-only">Venue</span>
        <input ref={input} role="combobox" autoComplete="off" required value={query}
          placeholder="Add Event Location" aria-autocomplete="list"
          aria-expanded={searching} aria-controls={searching ? listId : undefined}
          aria-activedescendant={searching && active >= 0 ? `${listId}-${active}` : undefined}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={handleKey}
          onChange={event => {
            const text = event.target.value
            event.target.setCustomValidity(text ? 'Choose a location from the list.' : '')
            setQuery(text)
            setVenue('')
            setOptions([])
            setActive(-1)
            setMessage('Searching locations…')
            setOpen(true)
          }} />
      </div>
    </label>
    <input type="hidden" name="venue" value={venue} />
    {searching && <div className="venue-options">
      <div role="listbox" aria-label="Locations" id={listId}>
        {options.map((label, index) => <div role="option" key={label} id={`${listId}-${index}`}
          aria-selected={active === index} onMouseDown={event => event.preventDefault()}
          onClick={() => select(label)}>{label}</div>)}
      </div>
      {message && <p role="status">{message}</p>}
    </div>}
  </div>
}
