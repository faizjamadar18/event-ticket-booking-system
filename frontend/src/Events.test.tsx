import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

const workshop = {
  id: 'event-1', eventCode: 'PRINT', name: 'Print club', venue: 'Paper House',
  category: 'Workshop', startsAt: '2031-04-16T12:00:00.000Z', ticketPrice: 25, seatsAvailable: 8,
}

function visitDashboard(role: 'user' | 'admin', respond: (url: string, init?: RequestInit) => Response | Promise<Response>) {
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
  vi.useRealTimers()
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

const bookingPath = '/api/events/event-1/book'
const upcomingWorkshop = () => ({ ...workshop, startsAt: new Date(Date.now() + 86_400_000).toISOString() })
const bookButton = (card: HTMLElement) => within(card).getByRole('button', { name: /^book$/i })
const quantity = (card: HTMLElement) => within(card).getByRole('spinbutton', { name: /ticket|quantity/i })

it('books the selected quantity on the correct event and shows the remaining availability', async () => {
  const event = upcomingWorkshop()
  const other = { ...event, id: 'event-2', name: 'Drawing club' }
  let booked = false
  const api = visitDashboard('user', (url, init) => {
    if (url === bookingPath && init?.method === 'POST') {
      booked = true
      return Response.json({ id: 'reservation-1' }, { status: 201 })
    }
    return Response.json([other, { ...event, seatsAvailable: booked ? 0 : 8 }])
  })
  const card = await screen.findByRole('article', { name: event.name })
  expect(quantity(card)).toHaveValue(1)
  fireEvent.change(quantity(card), { target: { value: '8' } })
  expect(quantity(screen.getByRole('article', { name: other.name }))).toHaveValue(1)
  fireEvent.click(bookButton(card))
  expect(await screen.findByText('0 seats available')).toBeVisible()
  expect(api).toHaveBeenCalledWith(bookingPath, expect.objectContaining({
    method: 'POST', body: JSON.stringify({ tickets: 8 }),
  }))
  expect(bookButton(screen.getByRole('article', { name: event.name }))).toBeDisabled()
  expect(bookButton(screen.getByRole('article', { name: other.name }))).toBeEnabled()
})

it.each(['', '0', '-1', '1.5', '9'])('prevents a booking with quantity "%s"', async value => {
  const api = visitDashboard('user', () => Response.json([upcomingWorkshop()]))
  const card = await screen.findByRole('article')
  fireEvent.change(quantity(card), { target: { value } })
  fireEvent.click(bookButton(card))
  expect(api.mock.calls.some(([url]) => url === bookingPath)).toBe(false)
})

it.each([
  { label: 'sold out', seatsAvailable: 0, startsIn: 60_000 },
  { label: 'already started', seatsAvailable: 4, startsIn: -60_000 },
])('disables Book for an event that is $label', async ({ seatsAvailable, startsIn }) => {
  const api = visitDashboard('user', () => Response.json([{
    ...workshop, seatsAvailable, startsAt: new Date(Date.now() + startsIn).toISOString(),
  }]))
  const card = await screen.findByRole('article')
  expect(bookButton(card)).toBeDisabled()
  fireEvent.click(bookButton(card))
  expect(api.mock.calls.some(([url]) => url === bookingPath)).toBe(false)
})

it('disables Book at the start time while the event card is open', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2031-04-16T11:59:59Z'))
  await act(async () => {
    visitDashboard('user', () => Response.json([workshop]))
  })
  const card = screen.getByRole('article')
  expect(bookButton(card)).toBeEnabled()
  await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  expect(bookButton(card)).toBeDisabled()
})

it('submits only once while pending and displays a capacity rejection from the API', async () => {
  let finish!: (response: Response) => void
  const pending = new Promise<Response>(resolve => { finish = resolve })
  const api = visitDashboard('user', url => url === bookingPath ? pending : Response.json([upcomingWorkshop()]))
  const card = await screen.findByRole('article')
  const button = bookButton(card)
  fireEvent.click(button)
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(api.mock.calls.filter(([url]) => url === bookingPath)).toHaveLength(1)
  finish(Response.json({ error: 'Not enough seats available' }, { status: 409 }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available')
  expect(screen.getByText('8 seats available')).toBeVisible()
})

it.each([201, 409])('prevents another booking while seats refresh after HTTP %i', async status => {
  const event = { ...upcomingWorkshop(), seatsAvailable: 1 }
  let bookingAttempts = 0
  let finishRefresh!: (response: Response) => void
  const refresh = new Promise<Response>(resolve => { finishRefresh = resolve })
  visitDashboard('user', url => {
    if (url === bookingPath) {
      bookingAttempts++
      return status === 201
        ? Response.json({ id: 'reservation-1' }, { status })
        : Response.json({ error: 'Not enough seats available' }, { status })
    }
    return bookingAttempts ? refresh : Response.json([event])
  })
  const card = await screen.findByRole('article')
  await act(async () => { fireEvent.click(bookButton(card)) })
  const button = within(card).getByRole('button')
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(bookingAttempts).toBe(1)
  finishRefresh(Response.json([{ ...event, seatsAvailable: 0 }]))
  expect(await screen.findByText('Sold out')).toBeVisible()
  expect(bookButton(card)).toBeDisabled()
})

it('keeps the booking confirmation visible when refreshing seats fails and retries only the listing', async () => {
  const event = upcomingWorkshop()
  let listingRequests = 0
  const api = visitDashboard('user', url => {
    if (url === bookingPath) return Response.json({ id: 'reservation-1' }, { status: 201 })
    listingRequests++
    if (listingRequests === 2) return Response.json({ error: 'Availability unavailable' }, { status: 503 })
    return Response.json([{ ...event, seatsAvailable: listingRequests === 1 ? 8 : 7 }])
  })
  fireEvent.click(bookButton(await screen.findByRole('article')))
  expect(await screen.findByRole('alert')).toHaveTextContent('Availability unavailable')
  expect(screen.getByText('Booked 1 ticket.')).toBeVisible()
  expect(within(screen.getByRole('article')).getByRole('button')).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('7 seats available')).toBeVisible()
  expect(screen.getByText('Booked 1 ticket.')).toBeVisible()
  expect(bookButton(screen.getByRole('article'))).toBeEnabled()
  expect(api.mock.calls.filter(([url]) => url === bookingPath)).toHaveLength(1)
})

it('returns to login if the session expires before booking', async () => {
  visitDashboard('user', url => url === bookingPath
    ? Response.json({ error: 'Please log in' }, { status: 401 })
    : Response.json([upcomingWorkshop()]))
  fireEvent.click(bookButton(await screen.findByRole('article')))
  expect(await screen.findByLabelText('Password')).toBeVisible()
  expect(window.location.pathname).toBe('/login')
})
