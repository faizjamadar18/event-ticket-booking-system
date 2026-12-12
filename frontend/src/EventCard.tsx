import type { ReactNode } from 'react'
import { GatherEmblem } from './GatherEmblem'
import type { PublicEvent } from './publicEvents'

export function EventCardTop({ event, action }: { event: PublicEvent; action?: ReactNode }) {
  return <div className="event-card-top">
    <div className="gather-major-avatar" aria-hidden="true">
      {event.image ? <img src={event.image} width="48" height="48" alt="" loading="lazy" /> : <GatherEmblem />}
    </div>
    {action}
  </div>
}

export function EventCardSummary({ event, title, headingLevel = 2, footer }: {
  event: PublicEvent
  title?: ReactNode
  headingLevel?: 2 | 3
  footer?: ReactNode
}) {
  const Heading = ('h' + headingLevel) as 'h2' | 'h3'
  return <div className="event-summary">
    <time dateTime={event.startsAt}>
      {new Date(event.startsAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: event.timeZone })}
    </time>
    <Heading className="event-card-title">{title ?? event.name}</Heading>
    <p className="event-venue-row" title={event.venue}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>
      </svg>
      <span>{event.venue}</span>
    </p>
    {footer}
  </div>
}
