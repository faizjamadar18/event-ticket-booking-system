import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

function visit(path: string, getBookings: () => Response, api: {
  getEvents?: () => Response
  cancel?: (url: string, body: unknown) => Response | Promise<Response>
} = {}) {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST' && api.cancel) {
      return api.cancel(url, init.body ? JSON.parse(String(init.body)) : undefined)
    }
    if (init?.method && init.method !== 'GET') throw new Error('Expected a GET request')
    if (url === '/api/auth/me') return Response.json({ email: 'guest@example.com', role: 'user' })
    if (url === '/api/events') return api.getEvents?.() ?? Response.json([])
    if (url === '/api/bookings/me') return getBookings()
    throw new Error('Unexpected request: ' + url)
  })
  render(<App />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('opens My Bookings from the dashboard and shows confirmed and cancelled bookings', async () => {
  visit('/dashboard', () => Response.json([
    {
      id: 'booking-1', event: { id: 'event-1', name: 'Jazz Quartet', startsAt: '2031-01-10T12:00:00Z' },
      tickets: 2, totalPrice: 25.5, bookedAt: '2030-12-10T12:00:00Z', status: 'confirmed',
    },
    {
      id: 'booking-2', event: { id: 'event-2', name: 'River Walk', startsAt: '2025-06-10T12:00:00Z' },
      tickets: 1, totalPrice: 0, bookedAt: '2025-05-10T12:00:00Z', status: 'cancelled',
    },
  ]))

  fireEvent.click(await screen.findByRole('link', { name: /my bookings/i }))
  expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeVisible()
  expect(await screen.findByText('Jazz Quartet')).toBeVisible()
  expect(screen.getByText(/confirmed/i)).toBeVisible()
  expect(screen.getByText(/25\.5/)).toBeVisible()
  expect(screen.getByText(/\b2 tickets\b|tickets\D*2\b/i)).toBeVisible()
  expect(screen.getByText('River Walk')).toBeVisible()
  expect(screen.getByText(/cancelled/i)).toBeVisible()
})

it('shows an empty history when a signed-in user opens My Bookings directly', async () => {
  const getBookings = vi.fn(() => Response.json([]))
  visit('/my-bookings', getBookings)
  expect(await screen.findByText(/no bookings|haven.t booked|no tickets/i)).toBeVisible()
  expect(getBookings).toHaveBeenCalled()
})

it('shows a load error when the booking history request fails', async () => {
  const getBookings = vi.fn(() => Response.json({ error: 'Unable to load bookings' }, { status: 503 }))
  visit('/my-bookings', getBookings)
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(getBookings).toHaveBeenCalled()
})

it('returns to login when the booking history request rejects an expired session', async () => {
  visit('/my-bookings', () => new Response(null, { status: 401 }))
  expect(await screen.findByLabelText('Password')).toBeVisible()
  expect(window.location.pathname).toBe('/login')
})

function reservation(id: string, name: string, startsIn = 86_400_000, status = 'confirmed') {
  return {
    id, event: { id: 'event-' + id, name, startsAt: new Date(Date.now() + startsIn).toISOString() },
    bookedAt: new Date(Date.now() - 86_400_000).toISOString(), totalPrice: 25.5, tickets: 2, status,
  }
}

const cancelButton = { name: /^cancel$/i }
const cancellationQuantity = { name: /ticket|quantity/i }

it('offers Cancel only on future confirmed bookings and removes it at the start time', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2031-04-16T12:00:00Z'))
  const bookings = [
    reservation('one', 'Jazz Quartet', 1000),
    reservation('two', 'River Walk', -1000),
    reservation('three', 'Drawing Club', 60_000, 'cancelled'),
  ]
  await act(async () => { visit('/my-bookings', () => Response.json(bookings)) })
  const jazz = within(screen.getByRole('article', { name: 'Jazz Quartet' }))
  expect(jazz.getByRole('button', cancelButton)).toBeEnabled()
  for (const name of ['River Walk', 'Drawing Club']) {
    expect(within(screen.getByRole('article', { name })).queryByRole('button', cancelButton)).toBeNull()
  }
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  expect(jazz.queryByRole('button', cancelButton)).toBeNull()
})

it('cancels the selected booking once and shows its restored seats on Upcoming events', async () => {
  const jazz = reservation('one', 'Jazz Quartet')
  const walk = reservation('two', 'River Walk')
  let cancelled = false
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  const cancel = vi.fn(async () => {
    await pending
    cancelled = true
    return new Response(null, { status: 204 })
  })
  const getEvents = () => Response.json([{
    ...jazz.event, eventCode: 'JAZZ', category: 'Music', venue: 'City Hall',
    ticketPrice: 12.75, seatsAvailable: cancelled ? 2 : 0,
  }])
  visit('/dashboard', () => Response.json([walk, { ...jazz, status: cancelled ? 'cancelled' : 'confirmed' }]), { cancel, getEvents })
  const soldOut = within(await screen.findByRole('article', { name: jazz.event.name }))
  expect(soldOut.getByRole('button', { name: 'Book' })).toBeDisabled()
  expect(soldOut.getByText('0 seats available')).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'My Bookings' }))
  const card = await screen.findByRole('article', { name: jazz.event.name })
  const button = within(card).getByRole('button', cancelButton)
  fireEvent.change(within(card).getByRole('spinbutton', cancellationQuantity), { target: { value: '2' } })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(cancel.mock.calls).toEqual([['/api/bookings/one/cancel', { tickets: 2 }]])
  await act(async () => { release() })
  const updated = within(screen.getByRole('article', { name: jazz.event.name }))
  expect(await updated.findByText(/^cancelled$/i)).toBeVisible()
  expect(updated.queryByRole('button', cancelButton)).toBeNull()
  expect(within(screen.getByRole('article', { name: walk.event.name })).getByText(/^confirmed$/i)).toBeVisible()
  fireEvent.click(screen.getByRole('link', { name: 'Upcoming events' }))
  const available = within(await screen.findByRole('article', { name: jazz.event.name }))
  expect(available.getByText('2 seats available')).toBeVisible()
  expect(available.getByRole('button', { name: 'Book' })).toBeEnabled()
})

it('keeps the confirmed status and reports an error when the API rejects cancellation', async () => {
  const booking = reservation('one', 'Jazz Quartet')
  visit('/my-bookings', () => Response.json([booking]), {
    cancel: () => Response.json({ error: 'This booking can no longer be cancelled' }, { status: 409 }),
  })
  fireEvent.click(await screen.findByRole('button', cancelButton))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(within(screen.getByRole('article', { name: booking.event.name })).getByText(/^confirmed$/i)).toBeVisible()
})

it('keeps unselected tickets active on the same booking until the last ticket is cancelled', async () => {
  const booking = { ...reservation('one', 'Jazz Quartet'), tickets: 4, totalPrice: 51 }
  const other = reservation('two', 'River Walk')
  let remainingTickets = 4
  const cancel = vi.fn(() => {
    remainingTickets = remainingTickets === 4 ? 1 : 0
    return new Response(null, { status: 204 })
  })
  visit('/my-bookings', () => Response.json([
    { ...booking, remainingTickets, status: remainingTickets ? 'confirmed' : 'cancelled' }, other,
  ]), { cancel })

  const card = () => within(screen.getByRole('article', { name: booking.event.name }))
  await screen.findByRole('article', { name: booking.event.name })
  fireEvent.change(card().getByRole('spinbutton', cancellationQuantity), { target: { value: '3' } })
  await act(async () => { fireEvent.click(card().getByRole('button', cancelButton)) })
  expect(cancel).toHaveBeenNthCalledWith(1, '/api/bookings/one/cancel', { tickets: 3 })
  expect(card().getByText(/\b1 (active |remaining )?ticket\b|(?:active|remaining) tickets?\D*1\b/i)).toBeVisible()
  expect(card().getByText(/^confirmed$/i)).toBeVisible()
  expect(within(screen.getByRole('article', { name: other.event.name })).getByText(/2 tickets/i)).toBeVisible()
  const quantity = card().getByRole('spinbutton', cancellationQuantity)
  fireEvent.change(quantity, { target: { value: '2' } })
  fireEvent.click(card().getByRole('button', cancelButton))
  expect(cancel).toHaveBeenCalledTimes(1)
  fireEvent.change(quantity, { target: { value: '1' } })
  await act(async () => { fireEvent.click(card().getByRole('button', cancelButton)) })
  expect(cancel).toHaveBeenNthCalledWith(2, '/api/bookings/one/cancel', { tickets: 1 })
  expect(card().getByText(/^cancelled$/i)).toBeVisible()
  expect(card().queryByRole('button', cancelButton)).toBeNull()
})

it.each(['', '0', '-1', '1.5', '3'])('prevents submitting an invalid cancellation quantity "%s"', async value => {
  const booking = reservation('one', 'Jazz Quartet')
  const cancel = vi.fn(() => new Response(null, { status: 204 }))
  visit('/my-bookings', () => Response.json([booking]), { cancel })
  const card = within(await screen.findByRole('article', { name: booking.event.name }))
  fireEvent.change(card.getByRole('spinbutton', cancellationQuantity), { target: { value } })
  fireEvent.click(card.getByRole('button', cancelButton))
  expect(cancel).not.toHaveBeenCalled()
  expect(card.getByText(/^confirmed$/i)).toBeVisible()
})
