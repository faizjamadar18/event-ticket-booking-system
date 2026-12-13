import { appRoutes } from '../../backend/src/shared/routes'
import { Link } from 'react-router-dom'
import { EVENT_CATEGORIES } from './data/categories'
import { GatherCard } from './GatherCard'
import { GatherWordmark } from './GatherEmblem'

export function CategoryGrid({
  counts,
  variant = 'glow',
}: {
  counts?: ReadonlyMap<string, number>
  variant?: 'glow' | 'discover'
}) {
  return (
    <div className="gather-category-grid">
      {EVENT_CATEGORIES.map((category) => {
        const content = (
          <>
            <div className="gather-category-icon" style={{ color: category.landingIcon?.color }}>
              {category.landingIcon?.glyph ?? <img src={category.iconImage} alt="" />}
            </div>
            <div className="gather-category-name">
              {category.name}
              {counts && (
                <small>
                  {counts.get(category.name) ?? 0}{' '}
                  {counts.get(category.name) === 1 ? 'Event' : 'Events'}
                </small>
              )}
            </div>
          </>
        )

        if (variant === 'discover') {
          return (
            <Link
              key={category.name}
              className="gather-category-card discover-category-card"
              to={`/${category.slug}`}
            >
              <div className="gather-category-content">{content}</div>
            </Link>
          )
        }

        return (
          <GatherCard
            key={category.name}
            tintColor={category.tintColor}
            className="gather-category-card"
            surfaceClassName="gather-category-content"
            to={`/${category.slug}`}
          >
            {content}
          </GatherCard>
        )
      })}
    </div>
  )
}

export function GatherFooter({ dashboard = false, accountLink }: { dashboard?: boolean; accountLink?: React.ReactNode }) {
  return (
    <footer className={`gather-footer${dashboard ? '' : ' gather-footer-landing'}`}>
      <div className="gather-footer-inner">
        <div className="gather-footer-content">
          <div className="gather-footer-left">
            <Link className="gather-footer-wordmark" to={appRoutes.home} aria-label="Gather Home"><GatherWordmark /></Link>

            <div className="gather-footer-links">
              {dashboard ? <>
                <Link to={appRoutes.discover}>Discover</Link>
                <Link to={appRoutes.dashboard}>Events</Link>
                <Link to={appRoutes.discover + '#categories'}>Categories</Link>
                <Link to={appRoutes.myBookings}>Bookings</Link>
              </> : <>
                {accountLink}
                <Link to={appRoutes.dashboard}>Host</Link>
                <Link to={appRoutes.myBookings}>Bookings</Link>
              </>}
            </div>
          </div>

          <div className="gather-footer-right">
            <div className="gather-footer-icons">
              <a
                aria-label="GitHub profile"
                href="https://github.com/faizjamadar18"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16">
                  <path
                    fill="currentColor"
                    d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
                  />
                </svg>
              </a>
              <a
                aria-label="LinkedIn profile"
                href="https://www.linkedin.com/in/faizjamadar/"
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
              <a aria-label="Email Faiz Jamadar" href="mailto:faizjamadar18@gmail.com">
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
      </div>
    </footer>
  )
}
