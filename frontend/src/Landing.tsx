import { appRoutes } from '../../backend/src/shared/routes'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClosingMatrix } from './components/ClosingMatrix'
import { ShimmerBlock, ShimmerText } from './components/Shimmer'
import { FilmRidgeGalleryHero } from './components/ui/film-ridge-gallery-hero'
import { findCategoryBySlug } from './data/categories'
import { CategoryGrid, GatherFooter } from './Discovery'
import { GatherCard } from './GatherCard'
import { EventCardSummary, EventCardTop } from './EventCard'
import { usePublicEvents } from './publicEvents'
import { useSignedIn } from './useSignedIn'
import { GatherWordmark } from './GatherEmblem'
import './landing.css'

export function Landing() {
  const { events, error } = usePublicEvents(8)
  const [showLoading, setShowLoading] = useState(false)
  useEffect(() => {
    if (events || error) return
    const timer = window.setTimeout(() => setShowLoading(true), 250)
    return () => window.clearTimeout(timer)
  }, [events, error])
  const closingRef = useRef<HTMLDivElement>(null)
  const signedIn = useSignedIn()
  const registerTo = signedIn ? appRoutes.dashboard : appRoutes.register

  const accountLink = signedIn ? { to: appRoutes.dashboard, children: 'Dashboard' } : { to: appRoutes.login, children: 'Sign in' }

  return (
    <div id="top" className="gather-landing gather-home">
      <a href="#main-content" className="gather-skip-link">
        Skip to Content
      </a>

      <header className="gather-topnav">
        <Link className="gather-brand-logo" to={appRoutes.home} aria-label="Gather Home"><GatherWordmark /></Link>

        {signedIn !== null && <Link className="gather-signin-btn" {...accountLink} />}
      </header>

      <main id="main-content">
        <FilmRidgeGalleryHero registerTo={registerTo} />

        <div id="discover" className="gather-discover">
          <div className="gather-container">
            <section id="events" className="gather-section-block" aria-labelledby="major-events-heading">
              <h2 id="major-events-heading" className="gather-section-title">
                Upcoming Major Events
              </h2>

              <div className="gather-major-wrapper">
                {error && <p role="alert">{error}</p>}
                {!error && !events && (
                  <>
                    <span className="gather-sr-only" role="status">Loading events…</span>
                    <div className="gather-major-grid" aria-busy="true" aria-hidden="true">
                      {Array.from({ length: 8 }, (_, slot) => showLoading ? (
                        <div className="gather-major-shimmer-card" key={slot}>
                          <ShimmerBlock width="3rem" height="3rem" radius="0.625rem" />
                          <ShimmerText width="48%" fontSize="0.8125rem" lineHeight={1.35} />
                          <ShimmerText width="82%" fontSize="1.03125rem" lineHeight={1.32} />
                          <ShimmerText width="64%" fontSize="0.8125rem" lineHeight={1.35} />
                        </div>
                      ) : <div className="gather-major-reserved" key={slot} />)}
                    </div>
                  </>
                )}
                {events?.length === 0 && <p role="status">No upcoming events yet.</p>}
                {events && events.length > 0 && (
                  <div className="gather-major-grid">
                    {events.map(event => (
                      <GatherCard
                        key={event.id}
                        tintColor={findCategoryBySlug(event.category)?.tintColor}
                        accentImage={event.image}
                        className="gather-major-card"
                        surfaceClassName="gather-major-content"
                        to={`/${event.slug}`}
                      >
                        <EventCardTop event={event} />
                        <EventCardSummary event={event} headingLevel={3} />
                      </GatherCard>
                    ))}
                  </div>
                )}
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

              <CategoryGrid />
            </section>
          </div>
        </div>
      </main>

      <div ref={closingRef} className="gather-closing-band">
        <ClosingMatrix wrapperRef={closingRef} />

        <section className="gather-footer-cta" aria-labelledby="gather-cta-heading">
          <h2 id="gather-cta-heading">Your next unforgettable memory awaits.</h2>

          <div className="gather-cta-buttons">
            <Link className="gather-cta-outline" to={registerTo}>
              Register
            </Link>
            <a className="gather-cta-light" href="#discover">
              Discover Events
            </a>
          </div>
        </section>

        <GatherFooter accountLink={signedIn !== null && <Link {...accountLink} />} />
      </div>
    </div>
  )
}
