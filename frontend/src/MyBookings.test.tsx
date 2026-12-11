import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

function visit(path: string, getBookings: () => Response) {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method && init.method !== 'GET') throw new Error('Expected a GET request')
    if (url === '/api/auth/me') return Response.json({ email: 'guest@example.com', role: 'user' })
    if (url === '/api/events') return Response.json([])
    if (url === '/api/bookings/me') return getBookings()
    throw new Error('Unexpected request: ' + url)
  })
  render(<App />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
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
