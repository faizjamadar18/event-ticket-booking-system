import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

const jazz = {
  id: '648ac708ef11223344556677', name: 'Jazz on the Pier',
  category: 'Concert', venue: 'Pier 17, New York', description: 'A waterfront sunset set.',
  image: '/images/hero/concert.jpg', ticketPrice: 375, seatsAvailable: 2,
  startsAt: '2032-05-13T00:00:00.000Z', endsAt: '2032-05-13T02:00:00.000Z',
  timeZone: 'America/New_York',
}
const events = [{ ...jazz, id: '648ac708ef11223344556678', name: 'Morning Trio' }, jazz]
const localDate = /May 12|12 May/i

function visit(path: string, rows = events, status = 200) {
  window.history.replaceState(null, '', path)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/auth/me') return new Response(null, { status: 401 })
    if (url === '/api/public/events') return Response.json(rows, { status })
    if (url.startsWith('/api/public/events/')) {
      const event = rows.find(row => url === '/api/public/events/' + row.id)
      if (status !== 200) return new Response(null, { status })
      return event ? Response.json(event) : Response.json({ error: 'Event not found' }, { status: 404 })
    }
    throw new Error(`Unexpected request to ${url}`)
  }))
  render(<App />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows backend cards with event-local dates and opens the selected event', async () => {
  visit('/')
  const card = await screen.findByRole('link', { name: /Jazz on the Pier/ })
  expect(card).toHaveTextContent(localDate)
  expect(card).toHaveTextContent('New York')
  expect(card).toHaveAttribute('href', '/' + jazz.id)
  expect(card.querySelector('img')).toHaveAttribute('src', jazz.image)
  expect(screen.getByRole('link', { name: /Morning Trio/ })).toBeVisible()
  expect(screen.queryByText('Horizon Sydney')).toBeNull()
  fireEvent.click(card)
  expect(await screen.findByRole('heading', { level: 1, name: jazz.name })).toBeVisible()
})

it('loads a direct event link with live details, price and ticket limits', async () => {
  visit('/' + jazz.id)
  expect(await screen.findByText(jazz.description)).toBeVisible()
  expect(screen.getByText(jazz.category)).toBeVisible()
  const facts = screen.getByRole('main')
  expect(facts).toHaveTextContent(localDate)
  expect(facts).toHaveTextContent('Pier 17')
  fireEvent.click(screen.getByRole('button', { name: 'Book' }))
  const dialog = screen.getByRole('dialog')
  expect(dialog).toHaveTextContent(/375.*2 seats left/)
  const increase = screen.getByRole('button', { name: 'Increase ticket quantity' })
  fireEvent.click(increase)
  expect(increase).toBeDisabled()
  expect(dialog).toHaveTextContent('750 total')
})

it('prevents ticket selection for a sold-out event', async () => {
  visit('/' + jazz.id, [{ ...jazz, seatsAvailable: 0 }])
  expect(await screen.findByRole('button', { name: /sold out/i })).toBeDisabled()
})

it('shows an empty upcoming list without sample cards', async () => {
  visit('/', [])
  expect(await screen.findByText(/no upcoming events/i)).toBeVisible()
  expect(screen.queryByText('Horizon Sydney')).toBeNull()
})

it('shows an unavailable event instead of an unrelated booking when the id is missing', async () => {
  visit('/648ac708ef11223344556679')
  expect(await screen.findByText(/event (not found|is unavailable|is no longer available)/i)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Book' })).toBeNull()
})

it.each(['/', '/' + jazz.id])('reports a failed event request on %s without sample data', async path => {
  visit(path, [], 503)
  expect(await screen.findByRole('alert')).toHaveTextContent(/event/i)
  expect(screen.queryByText('Horizon Sydney')).toBeNull()
})
