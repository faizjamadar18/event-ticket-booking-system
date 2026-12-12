import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ClosingMatrix } from './components/ClosingMatrix'
import { FilmRidgeGalleryHero } from './components/ui/film-ridge-gallery-hero'
import { EVENT_CATEGORIES } from './data/categories'
import { eventDateRange, usePublicEvents } from './publicEvents'
import './landing.css'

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
                {EVENT_CATEGORIES.map((category) => (
                  <Link
                    key={category.name}
                    className="gather-card gather-category-card"
                    to={`/${category.slug}`}
                  >
                    <div className="gather-card-surface">
                      <div className="gather-category-content">
                        <div className="gather-category-icon" style={{ color: category.landingIcon?.color }}>
                          {category.landingIcon?.glyph ?? <img src={category.iconImage} alt="" />}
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
