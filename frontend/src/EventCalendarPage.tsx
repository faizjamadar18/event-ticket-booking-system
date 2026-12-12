import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CityEventMap,
  MiniMonthCalendar,
} from './components/CalendarSidebarWidgets'
import { eventArtwork } from './data/majorEvents'
import { eventDateRange, usePublicEvent, type PublicEvent } from './publicEvents'
import './event-calendar.css'

function formatNavClock(): string {
  try {
    const now = new Date()
    const time = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: false,
    }).format(now)
    const offsetMinutes = -now.getTimezoneOffset()
    const sign = offsetMinutes >= 0 ? '+' : '-'
    const absMin = Math.abs(offsetMinutes)
    const hrs = Math.floor(absMin / 60)
    const mins = absMin % 60
    const gmt = mins === 0 ? `GMT${sign}${hrs}` : `GMT${sign}${hrs}:${mins < 10 ? `0${mins}` : mins}`
    return `${time} ${gmt}`
  } catch {
    return ''
  }
}

function EventCalendarView({ event }: { event: PublicEvent }) {
  const [bookingModalOpen, setBookingModalOpen] = useState(false)
  const [ticketCount, setTicketCount] = useState(1)

  useEffect(() => {
    if (!bookingModalOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setBookingModalOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [bookingModalOpen])

  const { accent, badge, cityMap } = eventArtwork(event.id)
  const themeVars = {
    '--cal-nav-wash': accent.navWash,
    '--cal-banner-wash': accent.bannerWash,
    '--cal-brand-bg': accent.brandBg,
    '--cal-brand-hover': accent.brandBgHover,
    '--cal-brand-color': accent.brandText,
    '--cal-pastel-bg': accent.pastelBg,
    '--cal-pastel-ink': accent.pastelInk,
  } as CSSProperties

  const timeZone = event.timeZone
  const start = new Date(event.startsAt)
  const end = event.endsAt ? new Date(event.endsAt) : start
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone })
  const startDate = date.format(start)
  const [year, month, day] = startDate.split('-').map(Number)
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone, hour: 'numeric', minute: '2-digit', timeZoneName: 'shortOffset',
  })
  const navClock = formatNavClock()
  const [venue, ...parts] = event.venue.split(', ')
  const address = parts.join(', ')
  const pin = { ...cityMap.pin, venue, district: address || event.category }
  const soldOut = event.seatsAvailable === 0
  const totalPrice = Number((ticketCount * event.ticketPrice).toFixed(2))

  return (
    <div className="gather-cal-page" style={themeVars}>
      <header className="gather-cal-nav">
        <Link className="gather-cal-nav-brand" to="/" aria-label="Gather Home">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
            <circle cx="12" cy="12" r="3.4" fill="currentColor" />
          </svg>
        </Link>

        <div className="gather-cal-nav-right">
          {navClock && <span className="gather-cal-nav-clock">{navClock}</span>}
          <Link className="gather-cal-nav-link" to="/">
            Discover Events
          </Link>
          <Link className="gather-cal-nav-signin" to="/login">
            Sign in
          </Link>
        </div>
      </header>

      <section className="gather-cal-hero" aria-label={event.name}>
        <div className="gather-cal-fade" aria-hidden="true" />

        <div className="gather-cal-container">
          <div className="gather-cal-cover-spacer" aria-hidden="true" />

          <div className="gather-cal-logo-row">
            <div className="gather-cal-logo-frame">
              <div className="gather-cal-logo-inner" aria-hidden="true">
                {event.image ? <img src={event.image} alt="" /> : badge}
              </div>
            </div>

            <div className="gather-cal-header-actions">
              <button
                type="button"
                className="gather-cal-book-trigger"
                disabled={soldOut}
                aria-haspopup="dialog"
                aria-expanded={bookingModalOpen}
                onClick={() => setBookingModalOpen(true)}
              >
                {soldOut ? 'Sold out' : 'Book'}
              </button>
            </div>
          </div>

          <div className="gather-cal-header-info">
            <h1 className="gather-cal-title">{event.name}</h1>

            <div className="gather-cal-meta-row">
              <div className="gather-cal-meta-item">
                <svg className="gather-cal-meta-icon" aria-hidden="true" viewBox="0 0 16 16">
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12m0 1.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15m-.523-6.963A.75.75 0 0 1 7.25 8V4a.75.75 0 0 1 1.5 0v3.69l1.195 1.194a.75.75 0 0 1-1.061 1.06z"
                  />
                </svg>
                <span>
                  {parts.at(-1) || venue}
                  <span className="gather-cal-meta-tz"> — {time.format(new Date())}</span>
                </span>
              </div>

              <div className="gather-cal-meta-item">
                <svg className="gather-cal-meta-icon" aria-hidden="true" viewBox="0 0 16 16">
                  <path
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    d="M7.325 2.7c.312-.633.469-.95.717-.95.249 0 .405.317.718.95l1.3 2.635c.092.185.137.277.217.335s.182.073.386.103l2.908.422c.699.102 1.048.153 1.125.39.077.236-.176.482-.681.975L11.91 9.611c-.148.144-.221.216-.252.31-.03.094-.013.195.022.398l.497 2.897c.119.696.179 1.044-.022 1.19-.202.146-.514-.018-1.14-.347l-2.6-1.367c-.183-.096-.274-.144-.373-.144s-.19.048-.372.144l-2.601 1.367c-.625.33-.938.493-1.139.347s-.141-.494-.022-1.19l.497-2.897c.035-.203.052-.304.021-.398s-.104-.166-.251-.31L2.07 7.56c-.505-.493-.758-.74-.681-.976s.426-.287 1.125-.389l2.908-.422c.204-.03.306-.045.386-.103s.125-.15.216-.335z"
                  />
                </svg>
                <Link className="gather-cal-featured-link" to="/#categories">
                  <span>
                    Featured in{' '}
                    <span className="gather-cal-featured-name">{event.category}</span>
                  </span>
                  <svg className="gather-cal-featured-arrow" aria-hidden="true" viewBox="0 0 16 16">
                    <path
                      fill="currentColor"
                      d="M3.25 7.25a.75.75 0 0 0 0 1.5h7.689L7.47 12.22a.75.75 0 0 0 1.06 1.06l4.75-4.75a.75.75 0 0 0 0-1.06L8.53 2.72a.75.75 0 0 0-1.06 1.06l3.469 3.47Z"
                    />
                  </svg>
                </Link>
              </div>
            </div>

            {event.description && <p className="gather-cal-desc">{event.description}</p>}
          </div>
        </div>
      </section>

      <main className="gather-cal-container">
        <div className="gather-cal-shell">
          <div className="gather-cal-main">
            <div className="gather-cal-facts">
              <div className="gather-cal-fact-row">
                <div className="gather-cal-fact-tile" aria-hidden="true">
                  <div className="gather-cal-fact-cal-top">{start.toLocaleString('en-US', { timeZone, month: 'short' }).toUpperCase()}</div>
                  <div className="gather-cal-fact-cal-day">{day}</div>
                </div>
                <div className="gather-cal-fact-text">
                  <span className="gather-cal-fact-primary">{eventDateRange(event)}</span>
                  <span className="gather-cal-fact-secondary">{time.formatRange(start, end)}</span>
                </div>
              </div>

              <div className="gather-cal-fact-row">
                <div className="gather-cal-fact-tile" aria-hidden="true">
                  <svg className="gather-cal-fact-pin" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M8 14s4.5-3.8 4.5-7.4a4.5 4.5 0 1 0-9 0C3.5 10.2 8 14 8 14Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <circle cx="8" cy="6.6" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </div>
                <div className="gather-cal-fact-text">
                  <span className="gather-cal-fact-primary">
                    {venue}
                  </span>
                  {address && <span className="gather-cal-fact-secondary">{address}</span>}
                </div>
              </div>
            </div>

            <CityEventMap cityMap={{ ...cityMap, pin }} city={address || venue} />
          </div>

          <aside className="gather-cal-sidebar" aria-label="Schedule calendar">
            <MiniMonthCalendar
              year={year}
              month={month - 1}
              startDate={startDate}
              endDate={date.format(end)}
            />
          </aside>
        </div>
      </main>

      {bookingModalOpen && (
        <div
          className="gather-cal-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setBookingModalOpen(false)
            }
          }}
        >
          <div
            className="gather-cal-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-dialog-heading"
          >
            <div className="gather-cal-modal-header">
              <h2 id="booking-dialog-heading" className="gather-cal-modal-title">
                {event.name}
              </h2>
              <button
                type="button"
                className="gather-cal-modal-close"
                aria-label="Close booking dialog"
                onClick={() => setBookingModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="gather-cal-price-row">
              <span className="gather-cal-price">
                {event.ticketPrice}
              </span>
              <span className="gather-cal-seats">
                per ticket · {event.seatsAvailable} seats left
              </span>
            </div>

            <div className="gather-cal-qty-row">
              <div className="gather-cal-stepper" role="group" aria-label="Ticket quantity">
                <button
                  type="button"
                  className="gather-cal-stepper-btn"
                  aria-label="Decrease ticket quantity"
                  disabled={ticketCount <= 1}
                  onClick={() => setTicketCount((prev) => Math.max(1, prev - 1))}
                >
                  −
                </button>
                <span className="gather-cal-stepper-val">{ticketCount}</span>
                <button
                  type="button"
                  className="gather-cal-stepper-btn"
                  aria-label="Increase ticket quantity"
                  disabled={ticketCount >= event.seatsAvailable}
                  onClick={() =>
                    setTicketCount((prev) => Math.min(event.seatsAvailable, prev + 1))
                  }
                >
                  +
                </button>
              </div>

              <span className="gather-cal-total">
                {totalPrice} total
              </span>
            </div>

            <Link className="gather-cal-book-btn" to="/login">
              Sign in to book
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export function EventCalendarPage() {
  const { slug } = useParams<{ slug: string }>()
  const { event, error } = usePublicEvent(slug)
  if (!event) {
    return (
      <main className="gather-cal-page">
        <div className="gather-cal-container">
          <p role={error ? 'alert' : 'status'}>{error || 'Loading event…'}</p>
          <Link className="gather-cal-nav-link" to="/">Discover Events</Link>
        </div>
      </main>
    )
  }

  return <EventCalendarView key={event.id} event={event} />
}
