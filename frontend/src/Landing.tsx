import { useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ClosingMatrix } from './components/ClosingMatrix'
import { FilmRidgeGalleryHero } from './components/ui/film-ridge-gallery-hero'
import { eventDateRange, usePublicEvents } from './publicEvents'
import './landing.css'

interface CategoryItem {
  name: string
  color: string
  glyph: ReactNode
}

function GatherEmblem({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
    </svg>
  )
}

const CATEGORIES: CategoryItem[] = [
  {
    name: 'Family',
    color: '#b975da',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M8.5 18.2L20 9L31.5 18.2V29.5C31.5 30.8 30.5 31.8 29.2 31.8H10.8C9.5 31.8 8.5 30.8 8.5 29.5V18.2Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M20 26.8C20 26.8 15.2 23.6 15.2 20.3C15.2 18.7 16.5 17.5 17.9 17.5C18.8 17.5 19.6 18 20 18.7C20.4 18 21.2 17.5 22.1 17.5C23.5 17.5 24.8 18.7 24.8 20.3C24.8 23.6 20 26.8 20 26.8Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Books',
    color: '#eab308',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M20 13.5C17 11.4 12.6 11 9 12.2V29C12.6 27.8 17 28.2 20 30.2C23 28.2 27.4 27.8 31 29V12.2C27.4 11 23 11.4 20 13.5Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M20 13.5V30.2M12.5 16.8H16.5M12.5 21H16.5M23.5 16.8H27.5M23.5 21H27.5" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Games',
    color: '#d97706',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M20 8.2L31.2 14.2V25.8L20 31.8L8.8 25.8V14.2L20 8.2Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M8.8 14.2L20 20.2L31.2 14.2M20 20.2V31.8" stroke="currentColor" strokeWidth="1.55" />
        <circle cx="20" cy="14.2" r="1.35" fill="currentColor" />
        <circle cx="14.4" cy="21" r="1.3" fill="currentColor" />
        <circle cx="25.6" cy="24.8" r="1.3" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Tech',
    color: '#6b8bf5',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <rect
          x="9.5"
          y="11"
          width="21"
          height="14.5"
          rx="2.4"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path d="M7 29.2H33" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 16L13.5 18.2L16 20.4M24 16L26.5 18.2L24 20.4M21.2 15L18.8 21.4" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Food & Drink',
    color: '#e59238',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M9 20C9 26.5 13.6 30.8 20 30.8C26.4 30.8 31 26.5 31 20H9Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M15.2 10.2L20 20M22.5 9.2L23 20M11.5 16.5H28.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M15.5 30.8H24.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'AI',
    color: '#ea5f9e',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <rect
          x="12"
          y="12"
          width="16"
          height="16"
          rx="3.4"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <rect x="16.8" y="16.8" width="6.4" height="6.4" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M16.5 8V12M23.5 8V12M16.5 28V32M23.5 28V32M8 16.5H12M8 23.5H12M28 16.5H32M28 23.5H32"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'Running',
    color: '#84a83b',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="20" r="11.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="23" cy="14" r="1.55" fill="currentColor" />
        <path
          d="M15.2 19L19.4 17.6L21.8 21.4L26 20.6M20 19.4L17 26M21.8 21.4L23.5 27.4"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Arts & Culture',
    color: '#b4ae34',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M20 8.8C13.8 8.8 8.8 13.6 8.8 19.5C8.8 25.4 13.5 30.2 19.4 30.2C21.2 30.2 22.4 29.1 22.4 27.4C22.4 26.6 22 26 21.6 25.4C21.3 24.8 21.6 23.9 22.5 23.9H25.4C28.6 23.9 31.2 21.4 31.2 18.2C31.2 13 26.2 8.8 20 8.8Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="14.6" cy="17.8" r="1.5" fill="currentColor" />
        <circle cx="19.5" cy="14.2" r="1.5" fill="currentColor" />
        <circle cx="24.8" cy="17.2" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Climate',
    color: '#4da346',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="20" r="11.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M13 13.5C15.5 15 16 17.8 14.4 20.5C13.2 22.8 14.8 26 16.5 27.8M23.5 11.2C22.6 14 24.6 16.2 26.8 17C28.5 17.6 29.5 19.4 28.8 22.6C28.2 25.2 26 26.8 23.8 26.4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'Fitness',
    color: '#5da3c9',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M17.2 11.5C21.2 8.6 27 9.4 29.5 13.2C32 17 30.6 22.6 26.5 25.4C22.4 28.2 16.5 27.4 14 23.6C11.5 19.8 13.2 14.4 17.2 11.5Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path d="M15.2 25L10.5 31" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="27.8" cy="27.8" r="2.7" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity="0.2" />
      </svg>
    ),
  },
  {
    name: 'Wellness',
    color: '#5eb8ca',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <path
          d="M20 9.8C22.6 14 23.2 18.8 20 26C16.8 18.8 17.4 14 20 9.8Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M20 26.2C13.5 24.8 10 19.8 10.8 14.6C14.8 15.5 18 19 20 26.2ZM20 26.2C26.5 24.8 30 19.8 29.2 14.6C25.2 15.5 22 19 20 26.2Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        <path d="M13 29.4C17 28.2 23 28.2 27 29.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Crypto',
    color: '#9880ea',
    glyph: (
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="20" r="11.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M17.2 14.8V25.2M17.2 14.8H21C22.5 14.8 23.6 15.8 23.6 17.3C23.6 18.7 22.5 19.8 21 19.8H17.2M17.2 19.8H21.5C23.2 19.8 24.4 20.9 24.4 22.5C24.4 24.1 23.2 25.2 21.5 25.2H17.2M19 12.8V14.8M21.8 12.8V14.8M19 25.2V27.2M21.8 25.2V27.2"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
]

export function Landing() {
  const { events, error } = usePublicEvents()
  const closingRef = useRef<HTMLDivElement>(null)
  const shareUrl = encodeURIComponent(
    typeof window !== 'undefined' ? `${window.location.origin}/` : '/'
  )

  return (
    <div id="top" className="gather-landing">
      <a href="#main-content" className="gather-skip-link">
        Skip to Content
      </a>

      <header className="gather-topnav">
        <Link className="gather-brand-logo" to="/" aria-label="Gather Home">
          <GatherEmblem size={20} />
        </Link>

        <Link className="gather-signin-btn" to="/login">
          Sign in
        </Link>
      </header>

      <main id="main-content">
        <FilmRidgeGalleryHero />

        <div id="discover" className="gather-discover">
          <div className="gather-container">
            <section id="events" className="gather-section-block" aria-labelledby="major-events-heading">
              <h2 id="major-events-heading" className="gather-section-title">
                Upcoming Major Events
              </h2>

              <div className="gather-major-wrapper">
                {error && <p role="alert">{error}</p>}
                {!error && !events && <p role="status">Loading events…</p>}
                {events?.length === 0 && <p role="status">No upcoming events yet.</p>}
                <div className="gather-major-grid">
                  {events?.map(event => (
                    <Link key={event.id} className="gather-card gather-major-card" to={`/${event.id}`}>
                      <div className="gather-card-surface gather-major-content">
                        <div className="gather-major-avatar" aria-hidden="true">
                          {event.image ? <img src={event.image} alt="" loading="lazy" /> : <GatherEmblem />}
                        </div>
                        <h3 className="gather-major-name">{event.name}</h3>
                        <p className="gather-major-meta">{eventDateRange(event)}<br />{event.venue}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            <section
              id="categories"
              className="gather-section-block"
              aria-labelledby="categories-heading"
            >
              <h2 id="categories-heading" className="gather-section-title">
                Browse by Category
              </h2>

              <div className="gather-category-grid">
                {CATEGORIES.map((category) => (
                  <Link key={category.name} className="gather-card gather-category-card" to="/login">
                    <div className="gather-card-surface">
                      <div className="gather-category-content">
                        <div className="gather-category-icon" style={{ color: category.color }}>
                          {category.glyph}
                        </div>
                        <div className="gather-category-name">{category.name}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      <div ref={closingRef} className="gather-closing-band">
        <ClosingMatrix wrapperRef={closingRef} />

        <section className="gather-footer-cta" aria-labelledby="gather-cta-heading">
          <h2 id="gather-cta-heading">Your next unforgettable memory awaits.</h2>

          <div className="gather-cta-buttons">
            <Link className="gather-cta-outline" to="/register">
              Register
            </Link>
            <a className="gather-cta-light" href="#discover">
              Discover Events
            </a>
          </div>
        </section>

        <footer className="gather-footer">
        <div className="gather-footer-inner">
          <div className="gather-footer-content">
            <div className="gather-footer-left">
              <Link className="gather-footer-wordmark" to="/" aria-label="Gather Home">
                <span>gather</span>
                <GatherEmblem size={14} />
              </Link>

              <div className="gather-footer-links">
                <a href="#discover">Discover</a>
                <a href="#events">Events</a>
                <a href="#categories">Categories</a>
              </div>
            </div>

            <div className="gather-footer-icons">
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

          <div className="gather-footer-secondary">
            <Link to="/login">Sign in</Link>
            <Link to="/dashboard">Host</Link>
            <Link to="/my-bookings">Bookings</Link>
            <a href="#top">Back to top</a>
          </div>
        </div>
      </footer>
      </div>
    </div>
  )
}
