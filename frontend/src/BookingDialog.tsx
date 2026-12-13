import { appRoutes } from '../../backend/src/shared/routes'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './booking-dialog.css'

export type BookingDialogEvent = {
  id: string
  name: string
  ticketPrice: number
  seatsAvailable: number
}

export function BookingDialog({
  event,
  close,
  action,
  mode = 'book',
}: {
  event: BookingDialogEvent
  close: () => void
  mode?: 'book' | 'cancel'
  action?: {
    busy: boolean
    error: string
    onBook: (tickets: number) => void
  }
}) {
  const [ticketCount, setTicketCount] = useState(1)
  const isCancel = mode === 'cancel'

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [close])

  const maxSeats = Math.max(1, event.seatsAvailable)
  const clampedCount = Math.min(ticketCount, maxSeats)
  const totalPrice = Number((clampedCount * event.ticketPrice).toFixed(2))
  const soldOut = !isCancel && event.seatsAvailable === 0

  return (
    <div
      className="gather-cal-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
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
            aria-label={isCancel ? 'Close cancel dialog' : 'Close booking dialog'}
            onClick={close}
          >
            ×
          </button>
        </div>

        <div className="gather-cal-price-row">
          <span className="gather-cal-price">
            {event.ticketPrice === 0 ? 'Free' : event.ticketPrice}
          </span>
          <span className="gather-cal-seats">
            {isCancel
              ? `${event.ticketPrice === 0 ? '' : 'per ticket '}· ${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'ticket' : 'tickets'} booked`
              : `${event.ticketPrice === 0 ? '' : 'per ticket '}· ${event.seatsAvailable} seats left`}
          </span>
        </div>

        <div className="gather-cal-qty-row">
          <div className="gather-cal-stepper" role="group" aria-label="Ticket quantity">
            <button
              type="button"
              className="gather-cal-stepper-btn"
              aria-label="Decrease ticket quantity"
              disabled={clampedCount <= 1 || action?.busy}
              onClick={() => setTicketCount((prev) => Math.max(1, prev - 1))}
            >
              −
            </button>
            <span className="gather-cal-stepper-val">{clampedCount}</span>
            <button
              type="button"
              className="gather-cal-stepper-btn"
              aria-label="Increase ticket quantity"
              disabled={clampedCount >= event.seatsAvailable || action?.busy}
              onClick={() =>
                setTicketCount((prev) => Math.min(event.seatsAvailable, prev + 1))
              }
            >
              +
            </button>
          </div>

          <span className="gather-cal-total">
            {isCancel
              ? event.ticketPrice === 0
                ? `${clampedCount} ${clampedCount === 1 ? 'ticket' : 'tickets'}`
                : `${totalPrice} refund`
              : event.ticketPrice === 0
                ? 'Free'
                : `${totalPrice} total`}
          </span>
        </div>

        {action?.error && (
          <p className="gather-cal-modal-error" role="alert">
            {action.error}
          </p>
        )}

        {action ? (
          <button
            type="button"
            className="gather-cal-book-btn"
            disabled={soldOut || action.busy}
            onClick={() => action.onBook(clampedCount)}
          >
            {isCancel
              ? action.busy
                ? 'Cancelling…'
                : 'Cancel booking'
              : action.busy
                ? 'Booking…'
                : soldOut
                  ? 'Sold out'
                  : 'Book'}
          </button>
        ) : (
          <Link className="gather-cal-book-btn" to={appRoutes.login}>
            Sign in to book
          </Link>
        )}
      </div>
    </div>
  )
}
