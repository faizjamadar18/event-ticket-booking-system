import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

const workshop = {
  id: 'event-1', eventCode: 'PRINT', name: 'Print club', venue: 'Paper House',
  category: 'Workshop', startsAt: '2031-04-16T12:00:00.000Z', ticketPrice: 25, seatsAvailable: 8,
}

function visitDashboard(role: 'user' | 'admin', respond: (url: string, init?: RequestInit) => Response) {
  window.history.replaceState(null, '', '/dashboard')
  const api = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/auth/me') return Response.json({ email: 'guest@example.com', role })
    return respond(url, init)
  })
  vi.stubGlobal('fetch', api)
  render(<App />)
  return api
}
afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

it('shows upcoming events with their venue, price and availability to a signed-in attendee', async () => {
  visitDashboard('user', url => {
    expect(url).toBe('/api/events')
    return Response.json([workshop])
  })
  const card = await screen.findByRole('article', { name: 'Print club' })
  expect(within(card).getByText('Paper House')).toBeVisible()
  expect(within(card).getByText('Ticket price 25')).toBeVisible()
  expect(within(card).getByText('8 seats available')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Manage events' })).toBeNull()
})

it('applies attendee filters and clears them to restore discovery', async () => {
  const api = visitDashboard('user', url => Response.json(url === '/api/events' ? [workshop] : []))
  await screen.findByRole('article')
  fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'West' } })
  fireEvent.click(screen.getByRole('button', {name:'Apply filters'}))
  expect(await screen.findByText('No events match your filters.')).toBeVisible()
  expect(api.mock.calls.some(([url]) => url === '/api/events/search?venue=West')).toBe(true)
  fireEvent.click(screen.getByRole('button', {name:'Clear filters'}))
  expect(await screen.findByRole('article')).toBeVisible()
})

it('offers management only after verifying the admin role and confirms deletion', async () => {
  let deleted = false
  visitDashboard('admin', (url, init) => {
    if (init?.method === 'DELETE') {
      expect(url).toBe('/api/events/event-1')
      deleted = true
      return new Response(null, {status:204})
    }
    return Response.json(deleted ? [] : [workshop])
  })
  fireEvent.click(await screen.findByRole('button', {name:'Manage events'}))
  fireEvent.click(await screen.findByRole('button', {name:'Delete'}))
  expect(deleted).toBe(false)
  fireEvent.click(screen.getByRole('button', {name:'Confirm delete'}))
  expect(await screen.findByText('No events to manage yet.')).toBeVisible()
})
