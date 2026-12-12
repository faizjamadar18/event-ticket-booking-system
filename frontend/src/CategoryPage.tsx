import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ShimmerBlock, ShimmerText } from './components/Shimmer'
import type { EventCategoryMeta } from './data/categories'
import { eventDateRange, usePublicEvents } from './publicEvents'
import { useSignedIn } from './useSignedIn'
import './category-page.css'

function GatherMark({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
    </svg>
  )
}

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

function CategoryCover({ category }: { category: EventCategoryMeta }) {
  const keywords = category.coverKeywords
  const alt = `${category.name} category visual`
  if (!keywords) return <img className="gather-cat-cover-square" src={category.heroImage} alt={alt} />

  return (
    <div className="gather-cat-cover-square gather-cat-poster">
      <img className="gather-cat-poster-photo" src={category.heroImage} alt={alt} />
      <img className="gather-cat-poster-icon" src={category.iconImage} alt="" />
      <span className="gather-cat-poster-topics" aria-hidden="true">{keywords}</span>
      <div className="gather-cat-poster-caption" aria-hidden="true">
        <span>Discover</span>
        <span><strong>{category.name}</strong> Events</span>
      </div>
    </div>
  )
}

function CategoryNav({ clock, signedIn }: { clock: string; signedIn: boolean | null }) {
  return (
    <header className="gather-cat-nav">
      <Link className="gather-cat-nav-brand" to="/" aria-label="Gather Home">
        <GatherMark size={20} />
      </Link>

      <div className="gather-cat-nav-right">
        {clock && <span className="gather-cat-nav-clock">{clock}</span>}
        <Link className="gather-cat-nav-link" to="/">
          Discover Events
        </Link>
        {signedIn === true ? (
          <Link className="gather-cat-nav-signin" to="/dashboard">
            Dashboard
          </Link>
        ) : signedIn === false ? (
          <Link className="gather-cat-nav-signin" to="/login">
            Sign in
          </Link>
        ) : null}
      </div>
    </header>
  )
}

function CategoryFooter({ shareUrl }: { shareUrl: string }) {
  return (
    <footer className="gather-cat-footer-wrap">
      <div className="gather-cat-container">
        <div className="gather-cat-footer-content">
          <div className="gather-cat-footer-left">
            <Link className="gather-cat-footer-logo" to="/" aria-label="Gather Home">
              <span>gather</span>
              <GatherMark size={14} />
            </Link>

            <div className="gather-cat-footer-links">
              <Link to="/#discover">Discover</Link>
              <Link to="/#events">Events</Link>
              <Link to="/#categories">Categories</Link>
              <Link to="/dashboard">Host</Link>
              <Link to="/my-bookings">Bookings</Link>
            </div>
          </div>

          <div className="gather-cat-footer-icons">
            <a
              aria-label="Share Gather on X"
              href={`https://twitter.com/intent/tweet?text=Gather&url=${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg aria-hidden="true" viewBox="0 0 120 120">
                <path
                  fill="currentColor"
                  d="m108.783 107.652-38.24-55.748.066.053L105.087 12H93.565L65.478 44.522 43.174 12H12.957l35.7 52.048-.005-.005L11 107.653h11.522L53.748 71.47l24.817 36.182zM38.609 20.696l53.652 78.26h-9.13l-53.696-78.26z"
                />
              </svg>
            </a>
            <a
              aria-label="Share Gather on LinkedIn"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16">
                <path
                  fill="currentColor"
                  d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z"
                />
              </svg>
            </a>
            <a aria-label="Email support" href="mailto:hello@gatherevents.app">
              <svg aria-hidden="true" viewBox="0 0 16 16">
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M7 2.5h2c1.436 0 2.4.002 3.134.077.71.072 1.038.2 1.255.344a2.5 2.5 0 0 1 .69.69c.145.217.272.545.344 1.255.075.734.077 1.698.077 3.134s-.002 2.4-.077 3.134c-.072.71-.2 1.038-.344 1.255a2.5 2.5 0 0 1-.69.69c-.217.145-.545.272-1.255.344-.735.075-1.698.077-3.134.077H7c-1.436 0-2.4-.002-3.134-.077-.71-.072-1.038-.2-1.255-.344a2.5 2.5 0 0 1-.69-.69c-.145-.217-.272-.545-.344-1.255C1.502 10.4 1.5 9.436 1.5 8s.002-2.4.077-3.134c.072-.71.2-1.038.344-1.255a2.5 2.5 0 0 1 .69-.69c.217-.145.545-.272 1.255-.344C4.6 2.502 5.564 2.5 7 2.5M0 8c0-2.809 0-4.213.674-5.222a4 4 0 0 1 1.104-1.104C2.787 1 4.19 1 7 1h2c2.809 0 4.213 0 5.222.674a4 4 0 0 1 1.104 1.104C16 3.787 16 5.19 16 8s0 4.213-.674 5.222a4 4 0 0 1-1.104 1.104C13.213 15 11.81 15 9 15H7c-2.809 0-4.213 0-5.222-.674a4 4 0 0 1-1.104-1.104C0 12.213 0 10.81 0 8m5.458-2.594a.75.75 0 0 0-.916 1.188l2.282 1.757.004.004a1.96 1.96 0 0 0 2.363 0l.007-.006 2.262-1.757a.75.75 0 1 0-.92-1.184L8.282 7.16a.46.46 0 0 1-.546 0z"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

function CategoryPageSkeleton({ clock, shareUrl, signedIn }: { clock: string; shareUrl: string; signedIn: boolean | null }) {
  return (
    <div id="top" className="gather-cat-page" aria-busy="true">
      <span className="gather-sr-only" role="status">
        Loading events…
      </span>
      <CategoryNav clock={clock} signedIn={signedIn} />

      <section className="gather-cat-hero" aria-hidden="true">
        <div className="gather-cat-container gather-cat-hero-inner">
          <div className="gather-cat-hero-content">
            <div className="gather-cat-mobile-icon">
              <ShimmerBlock width="3rem" height="3rem" shape="circle" />
            </div>

            <ShimmerText width="10rem" fontSize="2.75rem" lineHeight={1.2} className="gather-cat-title-shimmer" />

            <div className="gather-cat-meta">
              <div className="gather-cat-meta-row">
                <ShimmerBlock width="16px" height="16px" shape="circle" />
                <ShimmerText width="6rem" fontSize="0.9375rem" lineHeight={1.35} />
              </div>
            </div>

            <hr className="gather-cat-divider" />

            <ShimmerText width="74%" fontSize="1rem" lineHeight={1.5} />
            <ShimmerText width="48%" fontSize="1rem" lineHeight={1.5} />
          </div>

          <div className="gather-cat-hero-right">
            <div className="gather-cat-cover-square gather-shimmer gather-shimmer-card" />
          </div>
        </div>
      </section>

      <main className="gather-cat-main" aria-hidden="true">
        <div className="gather-cat-container">
          <section className="gather-cat-events-section">
            <ShimmerText width="7rem" fontSize="1.25rem" lineHeight={1.2} className="gather-cat-section-title" />

            <div className="gather-cat-events-grid">
              {[0, 1, 2, 3, 4, 5].map((slot) => (
                <div className="gather-cat-event-card is-skeleton" key={slot}>
                  <div className="gather-cat-card-top">
                    <ShimmerBlock width="48px" height="48px" radius="10px" />
                    <ShimmerBlock width="62px" height="28px" shape="circle" />
                  </div>
                  <div className="gather-cat-card-info">
                    <ShimmerText width="68%" fontSize="1.0625rem" lineHeight={1.3} className="gather-cat-card-title" />
                    <ShimmerText width="92%" fontSize="0.875rem" lineHeight={1.45} />
                    <ShimmerText width="46%" fontSize="0.875rem" lineHeight={1.45} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <CategoryFooter shareUrl={shareUrl} />
    </div>
  )
}

export function CategoryPage({ category }: { category: EventCategoryMeta }) {
  const { events, error } = usePublicEvents()
  const navClock = formatNavClock()
  const signedIn = useSignedIn()
  const shareUrl = encodeURIComponent(
    typeof window !== 'undefined' ? `${window.location.href}` : '/'
  )

  if (!error && !events) {
    return <CategoryPageSkeleton clock={navClock} shareUrl={shareUrl} signedIn={signedIn} />
  }

  const categoryEvents = (events ?? []).filter(
    (item) => item.category.toLowerCase() === category.name.toLowerCase()
  )

  const themeVars = {
    '--cat-tint': category.tintColor,
  } as CSSProperties

  return (
    <div id="top" className="gather-cat-page" style={themeVars}>
      <CategoryNav clock={navClock} signedIn={signedIn} />

      <section className="gather-cat-hero" aria-labelledby="category-hero-title">
        <div className="gather-cat-container gather-cat-hero-inner">
          <div className="gather-cat-hero-content">
            <div className="gather-cat-mobile-icon" aria-hidden="true">
              <div className="gather-cat-mobile-icon-bg" />
              <img src={category.iconImage} alt="" />
            </div>

            <h1 id="category-hero-title" className="gather-cat-title">
              {category.name}
            </h1>

            <div className="gather-cat-meta">
              <div className="gather-cat-meta-row">
                <svg
                  className="gather-cat-meta-icon"
                  aria-hidden="true"
                  fill="none"
                  viewBox="0 0 16 16"
                >
                  <path
                    fill="currentColor"
                    d="M11.5.75a.75.75 0 0 1 .75.75v.925c.684.134 1.275.38 1.766.856l.078.078c.566.584.81 1.312.923 2.17.11.836.108 1.9.108 3.221 0 1.32.002 2.385-.108 3.222-.114.857-.357 1.585-.923 2.169l-.078.078c-.585.566-1.312.81-2.17.923-.836.11-1.9.108-3.221.108h-1.25c-1.32 0-2.385.002-3.222-.108-.857-.114-1.585-.357-2.169-.923l-.078-.078c-.566-.585-.81-1.312-.923-2.17-.11-.836-.108-1.9-.108-3.221 0-1.32-.002-2.385.108-3.222.114-.857.357-1.585.923-2.169l.078-.078c.49-.475 1.082-.722 1.766-.856V1.5a.75.75 0 0 1 1.5 0v.776a57 57 0 0 1 2.125-.026h1.25c.8 0 1.507.002 2.125.026V1.5a.75.75 0 0 1 .75-.75m-9.122 7q-.003.459-.003 1c0 1.362.001 2.31.096 3.025.091.695.259 1.06.511 1.32l.047.048c.26.252.626.42 1.32.511.716.095 1.664.096 3.026.096h1.25c1.362 0 2.31-.001 3.025-.096.695-.091 1.06-.259 1.32-.511l.048-.047c.252-.26.42-.626.511-1.32.095-.716.096-1.664.096-3.026q0-.541-.003-1zm4.997-4c-1.362 0-2.31.001-3.025.096-.695.091-1.06.259-1.32.511l-.048.047c-.252.26-.42.626-.511 1.32a9 9 0 0 0-.05.526h11.158a9 9 0 0 0-.05-.525c-.091-.695-.259-1.06-.511-1.32l-.047-.048c-.26-.252-.626-.42-1.32-.511-.716-.095-1.664-.096-3.026-.096z"
                  />
                </svg>
                {events ? (
                  <span>
                    <span className="gather-cat-meta-count">{categoryEvents.length}</span>{' '}
                    {categoryEvents.length === 1 ? 'Event' : 'Events'}
                  </span>
                ) : <span>{error ? 'Count unavailable' : 'Loading…'}</span>}
              </div>
            </div>

            <hr className="gather-cat-divider" />

            <p className="gather-cat-desc">{category.description}</p>
          </div>

          <div className="gather-cat-hero-right">
            <CategoryCover category={category} />
          </div>
        </div>
      </section>

      <main className="gather-cat-main">
        <div className="gather-cat-container">
          <section className="gather-cat-events-section" aria-labelledby="category-events-heading">
            <h2 id="category-events-heading" className="gather-cat-section-title">
              Events
            </h2>

            {error && (
              <div className="gather-cat-empty">
                <p role="alert">{error}</p>
              </div>
            )}

            {!error && events && categoryEvents.length === 0 && (
              <div className="gather-cat-empty">
                <p role="status">No upcoming events in {category.name} yet.</p>
                <Link className="gather-cat-empty-link" to="/#events">
                  Browse Upcoming Events
                </Link>
              </div>
            )}

            {!error && categoryEvents.length > 0 && (
              <div className="gather-cat-events-grid">
                {categoryEvents.map((event) => {
                  const soldOut = event.seatsAvailable === 0
                  const dateLabel = eventDateRange(event)

                  return (
                    <Link
                      key={event.id}
                      className="gather-cat-event-card"
                      to={`/${event.id}`}
                    >
                      <div className="gather-cat-card-top">
                        <div className="gather-cat-card-thumb" aria-hidden="true">
                          {event.image ? (
                            <img src={event.image} alt="" loading="lazy" />
                          ) : (
                            <GatherMark size={20} />
                          )}
                        </div>

                        <span
                          className={`gather-cat-card-pill${soldOut ? ' is-sold-out' : ''}`}
                        >
                          {soldOut ? 'Sold out' : 'Book'}
                        </span>
                      </div>

                      <div className="gather-cat-card-info">
                        <h3 className="gather-cat-card-title">{event.name}</h3>
                        <p className="gather-cat-card-desc">
                          <span className="gather-cat-card-loc">
                            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
                              <path
                                d="M8 14s4.5-3.8 4.5-7.4a4.5 4.5 0 1 0-9 0C3.5 10.2 8 14 8 14Z"
                                stroke="currentColor"
                                strokeWidth="1.4"
                              />
                              <circle cx="8" cy="6.6" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                            </svg>
                            {event.venue} · {dateLabel}
                          </span>
                          {event.description ? ` — ${event.description}` : ''}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <CategoryFooter shareUrl={shareUrl} />
    </div>
  )
}
