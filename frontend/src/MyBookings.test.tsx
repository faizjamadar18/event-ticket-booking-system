import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

function visit(path: string, getBookings: () => Response, api: {
  getEvents?: () => Response
  cancel?: (url: string, body: unknown) => Response | Promise<Response>
} = {}) {
  window.history.replaceState(null, '', path)
  let expired = false
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST' && api.cancel) {
      return api.cancel(url, init.body ? JSON.parse(String(init.body)) : undefined)
    }
    if (init?.method && init.method !== 'GET') throw new Error('Expected a GET request')
    if (url === '/api/auth/me') return expired ? new Response(null, { status: 401 }) : Response.json({ email: 'guest@example.com', role: 'user' })
    if (url === '/api/events' || url === '/api/public/events') return api.getEvents?.() ?? Response.json([])
    if (url === '/api/bookings/me') {
      const response = getBookings()
      if (response.status === 401) expired = true
      return response
    }
    throw new Error('Unexpected request: ' + url)
  })
  render(<App />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('links both the booking title and thumbnail to the assigned event slug', async () => {
  const event = { id: 'event-1', slug: 'jazz-quartet-2', name: 'Jazz Quartet', startsAt: '2031-01-10T12:00:00Z' }
  visit('/my-bookings', () => Response.json([{
    id: 'booking-1', event, tickets: 2, totalPrice: 25.5, bookedAt: '2030-12-10T12:00:00Z', status: 'confirmed',
  }]), { getEvents: () => Response.json([{ ...event, image: '/images/hero/concert.jpg' }]) })
  const card = within(await screen.findByRole('article', { name: event.name }))
  const links = await card.findAllByRole('link', { hidden: true })
  expect(links.map(link => link.getAttribute('href'))).toEqual(['/jazz-quartet-2', '/jazz-quartet-2'])
})

it('shows confirmed tickets and their value on the Events dashboard', async () => {
  visit('/dashboard', () => Response.json([
    {
      id: 'booking-1', event: { id: 'event-1', name: 'Jazz Quartet', startsAt: '2031-01-10T12:00:00Z' },
      tickets: 2, totalPrice: 25.5, bookedAt: '2030-12-10T12:00:00Z', status: 'confirmed',
    },
  ]))

  expect(await screen.findByRole('heading', { name: 'Events' })).toBeVisible()
  expect(await screen.findByText('Jazz Quartet')).toBeVisible()
  expect(screen.getByText('Going')).toBeVisible()
  const dialog = openCancellation('Jazz Quartet')
  fireEvent.click(dialog.getByRole('button', increase))
  expect(dialog.getByText('25.5 refund')).toBeVisible()
  expect(screen.getByText('2 tickets')).toBeVisible()
})

it('shows an empty history when a signed-in user opens My Bookings directly', async () => {
  const getBookings = vi.fn(() => Response.json([]))
  visit('/my-bookings', getBookings)
  expect(await screen.findByText('No upcoming bookings.')).toBeVisible()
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
const increase = { name: 'Increase ticket quantity' }
const decrease = { name: 'Decrease ticket quantity' }
const confirm = { name: 'Cancel booking' }

function openCancellation(name: string) {
  const card = within(screen.getByRole('article', { name }))
  fireEvent.click(card.getByRole('button', cancelButton))
  return within(screen.getByRole('dialog', { name }))
}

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
  expect(screen.queryByRole('article', { name: 'Drawing Club' })).toBeNull()
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  expect(jazz.queryByRole('button', cancelButton)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Past' }))
  expect(screen.getByRole('article', { name: 'River Walk' })).toBeVisible()
  expect(screen.queryByRole('button', cancelButton)).toBeNull()
})

it('cancels the selected booking once and shows its restored seats in Discover', async () => {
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
  await screen.findByRole('article', { name: jazz.event.name })
  const dialog = openCancellation(jazz.event.name)
  const button = dialog.getByRole('button', confirm)
  fireEvent.click(dialog.getByRole('button', increase))
  fireEvent.click(button)
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(cancel.mock.calls).toEqual([['/api/bookings/one/cancel', { tickets: 2 }]])
  await act(async () => { release() })
  expect(screen.queryByRole('article', { name: jazz.event.name })).toBeNull()
  expect(within(screen.getByRole('article', { name: walk.event.name })).getByText('Going')).toBeVisible()
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Dashboard' })).getByRole('link', { name: 'Discover' }))
  const available = within(await screen.findByRole('article', { name: jazz.event.name }))
  fireEvent.click(available.getByRole('button', { name: 'Book' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent('2 seats left')
})

it('keeps the confirmed status and reports an error when the API rejects cancellation', async () => {
  const booking = reservation('one', 'Jazz Quartet')
  visit('/my-bookings', () => Response.json([booking]), {
    cancel: () => Response.json({ error: 'This booking can no longer be cancelled' }, { status: 409 }),
  })
  await screen.findByRole('article', { name: booking.event.name })
  fireEvent.click(openCancellation(booking.event.name).getByRole('button', confirm))
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(within(screen.getByRole('article', { name: booking.event.name })).getByText('Going')).toBeVisible()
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
  const dialog = openCancellation(booking.event.name)
  fireEvent.click(dialog.getByRole('button', increase))
  fireEvent.click(dialog.getByRole('button', increase))
  await act(async () => { fireEvent.click(dialog.getByRole('button', confirm)) })
  expect(cancel).toHaveBeenNthCalledWith(1, '/api/bookings/one/cancel', { tickets: 3 })
  expect(card().getByText('1 ticket')).toBeVisible()
  expect(card().getByText('Going')).toBeVisible()
  expect(within(screen.getByRole('article', { name: other.event.name })).getByText('2 tickets')).toBeVisible()
  const last = openCancellation(booking.event.name)
  expect(last.getByRole('button', increase)).toBeDisabled()
  await act(async () => { fireEvent.click(last.getByRole('button', confirm)) })
  expect(cancel).toHaveBeenNthCalledWith(2, '/api/bookings/one/cancel', { tickets: 1 })
  expect(screen.queryByRole('article', { name: booking.event.name })).toBeNull()
})

it.each([1, 2, 3, 4, 5])('limits cancellation to whole quantities between one and %i active tickets', async remainingTickets => {
  const booking = { ...reservation('one', 'Jazz Quartet'), tickets: 5, remainingTickets }
  const cancel = vi.fn(() => new Response(null, { status: 204 }))
  visit('/my-bookings', () => Response.json([booking]), { cancel })
  await screen.findByRole('article', { name: booking.event.name })
  const dialog = openCancellation(booking.event.name)
  const quantity = dialog.getByRole('group', { name: 'Ticket quantity' })
  const plus = dialog.getByRole('button', increase)
  const minus = dialog.getByRole('button', decrease)
  expect(minus).toBeDisabled()
  fireEvent.click(minus)
  expect(quantity).toHaveTextContent('1')
  for (let n = 2; n <= remainingTickets; n++) {
    fireEvent.click(plus)
    expect(quantity).toHaveTextContent(String(n))
  }
  expect(plus).toBeDisabled()
  fireEvent.click(plus)
  expect(quantity).toHaveTextContent(String(remainingTickets))
  fireEvent.click(dialog.getByRole('button', { name: 'Close cancel dialog' }))
  expect(cancel).not.toHaveBeenCalled()
  expect(screen.getByText('Going')).toBeVisible()
})
