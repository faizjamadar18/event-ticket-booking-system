import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

const workshop = {
  id: 'event-1', eventCode: 'PRINT', name: 'Print club', venue: 'Paper House',
  category: 'Workshop', startsAt: '2031-04-16T12:00:00.000Z', ticketPrice: 25, seatsAvailable: 8,
}

function visitDashboard(role: 'user' | 'admin', respond: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  window.history.replaceState(null, '', '/dashboard/discover')
  let expired = false
  const api = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/auth/me') return expired ? new Response(null, { status: 401 }) : Response.json({ email: 'guest@example.com', role })
    if (url === '/api/bookings/me') return Response.json([])
    const response = await respond(url, init)
    if (response.status === 401) expired = true
    return response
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

it.each(['user', 'admin'] as const)('links the %s event card using the assigned slug', async role => {
  visitDashboard(role, () => Response.json([{ ...workshop, slug: 'print-club-2' }]))
  if (role === 'admin') {
    fireEvent.click(await screen.findByRole('link', { name: /Manage events/ }))
    await screen.findByRole('button', { name: 'Edit' })
  }
  const card = await screen.findByRole('article', { name: workshop.name })
  expect(within(card).getByRole('link', { name: workshop.name })).toHaveAttribute('href', '/print-club-2')
})

it('shows upcoming events with their venue, price and availability to a signed-in attendee', async () => {
  visitDashboard('user', url => {
    expect(url).toBe('/api/events')
    return Response.json([workshop])
  })
  const card = await screen.findByRole('article', { name: 'Print club' })
  expect(within(card).getByText('Paper House')).toBeVisible()
  const dialog = openBooking(card)
  expect(dialog).toHaveTextContent('25per ticket · 8 seats left')
  expect(screen.queryByRole('link', { name: /Manage events/ })).toBeNull()
})

it('applies attendee filters and clears them to restore discovery', async () => {
  const api = visitDashboard('user', url => Response.json(url === '/api/events' ? [workshop] : []))
  await screen.findByRole('article')
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
  fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'West' } })
  fireEvent.click(screen.getByRole('button', {name:'Apply filters'}))
  expect(await screen.findByText('No events match your filters.')).toBeVisible()
  expect(api.mock.calls.some(([url]) => url === '/api/events/search?venue=West')).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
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
  fireEvent.click(await screen.findByRole('link', {name:/Manage events/}))
  fireEvent.click(await screen.findByRole('button', {name:'Delete'}))
  expect(deleted).toBe(false)
  fireEvent.click(screen.getByRole('button', {name:'Confirm delete'}))
  expect(await screen.findByText('No events to manage yet.')).toBeVisible()
})

const bookingPath = '/api/events/event-1/book'
const upcomingWorkshop = () => ({ ...workshop, startsAt: new Date(Date.now() + 86_400_000).toISOString() })
const bookButton = (card: HTMLElement) => within(card).getByRole('button', { name: /^book$/i })
function openBooking(card: HTMLElement) {
  fireEvent.click(bookButton(card))
  return screen.getByRole('dialog')
}
const stepper = () => within(screen.getByRole('group', { name: 'Ticket quantity' }))
const increase = () => stepper().getByRole('button', { name: 'Increase ticket quantity' })
const decrease = () => stepper().getByRole('button', { name: 'Decrease ticket quantity' })

it('books the selected quantity on the correct event and removes it from discovery', async () => {
  const event = upcomingWorkshop()
  const other = { ...event, id: 'event-2', name: 'Drawing club' }
  let booked = false
  const api = visitDashboard('user', (url, init) => {
    if (url === bookingPath && init?.method === 'POST') {
      booked = true
      return Response.json({ id: 'reservation-1' }, { status: 201 })
    }
    return Response.json(booked ? [other] : [other, event])
  })
  const card = await screen.findByRole('article', { name: event.name })
  const dialog = openBooking(card)
  expect(stepper().getByText('1')).toBeVisible()
  for (let i = 1; i < 8; i++) fireEvent.click(increase())
  expect(dialog).toHaveTextContent('200 total')
  fireEvent.click(bookButton(dialog))
  expect(await screen.findByText(/Booked 8 tickets for Print club/)).toBeVisible()
  expect(api).toHaveBeenCalledWith(bookingPath, expect.objectContaining({
    method: 'POST', body: JSON.stringify({ tickets: 8 }),
  }))
  expect(screen.queryByRole('article', { name: event.name })).toBeNull()
  const remaining = screen.getByRole('article', { name: other.name })
  await waitFor(() => expect(bookButton(remaining)).toBeEnabled())
  openBooking(remaining)
  expect(stepper().getByText('1')).toBeVisible()
})

it.each([1, 2, 3, 4, 8])('limits ticket quantity to whole numbers from one through %i available seats', async seatsAvailable => {
  const api = visitDashboard('user', () => Response.json([{ ...upcomingWorkshop(), seatsAvailable }]))
  openBooking(await screen.findByRole('article'))
  expect(decrease()).toBeDisabled()
  fireEvent.click(decrease())
  for (let count = 1; count < seatsAvailable; count++) {
    expect(stepper().getByText(String(count))).toBeVisible()
    fireEvent.click(increase())
  }
  expect(increase()).toBeDisabled()
  fireEvent.click(increase())
  expect(stepper().getByText(String(seatsAvailable))).toBeVisible()
  fireEvent.click(decrease())
  expect(stepper().getByText(String(Math.max(1, seatsAvailable - 1)))).toBeVisible()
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
  const button = within(card).getByRole('button', { name: seatsAvailable ? 'Started' : 'Sold out' })
  expect(button).toBeDisabled()
  fireEvent.click(button)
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
  expect(within(card).getByRole('button', { name: 'Started' })).toBeDisabled()
})

it('submits only once while pending and displays a capacity rejection from the API', async () => {
  let finish!: (response: Response) => void
  const pending = new Promise<Response>(resolve => { finish = resolve })
  const api = visitDashboard('user', url => url === bookingPath ? pending : Response.json([upcomingWorkshop()]))
  const card = await screen.findByRole('article')
  const button = bookButton(openBooking(card))
  fireEvent.click(button)
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(api.mock.calls.filter(([url]) => url === bookingPath)).toHaveLength(1)
  finish(Response.json({ error: 'Not enough seats available' }, { status: 409 }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available')
  expect(screen.getByRole('dialog')).toHaveTextContent('8 seats left')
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
  const dialog = openBooking(await screen.findByRole('article'))
  await act(async () => { fireEvent.click(bookButton(dialog)) })
  if (status === 409) {
    const button = within(dialog).getByRole('button', { name: /^book/i })
    expect(button).toBeDisabled()
    fireEvent.click(button)
  } else {
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('article')).toBeNull()
  }
  expect(bookingAttempts).toBe(1)
  await act(async () => { finishRefresh(Response.json([{ ...event, seatsAvailable: 0 }])) })
  const card = screen.getByRole('article')
  expect(within(card).getByRole('button', { name: 'Sold out' })).toBeDisabled()
  if (status === 409) expect(within(dialog).getByRole('button', { name: 'Sold out' })).toBeDisabled()
})

it('keeps the booking confirmation visible when refreshing seats fails and retries only the listing', async () => {
  const event = upcomingWorkshop()
  let listingRequests = 0
  const api = visitDashboard('user', url => {
    if (url === bookingPath) return Response.json({ id: 'reservation-1' }, { status: 201 })
    listingRequests++
    if (listingRequests === 2) return Response.json({ error: 'Availability unavailable' }, { status: 503 })
    return Response.json(listingRequests === 1 ? [event] : [{ ...event, id: 'event-2', name: 'Other event', seatsAvailable: 7 }])
  })
  fireEvent.click(bookButton(openBooking(await screen.findByRole('article'))))
  expect(await screen.findByRole('alert')).toHaveTextContent('Availability unavailable')
  expect(screen.getByText(/Booked 1 ticket for Print club/)).toBeVisible()
  expect(screen.queryByRole('article')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  const other = await screen.findByRole('article', { name: 'Other event' })
  expect(openBooking(other)).toHaveTextContent('7 seats left')
  expect(screen.getByText(/Booked 1 ticket for Print club/)).toBeVisible()
  expect(bookButton(screen.getByRole('article'))).toBeEnabled()
  expect(api.mock.calls.filter(([url]) => url === bookingPath)).toHaveLength(1)
})

it('returns to login if the session expires before booking', async () => {
  visitDashboard('user', url => url === bookingPath
    ? Response.json({ error: 'Please log in' }, { status: 401 })
    : Response.json([upcomingWorkshop()]))
  fireEvent.click(bookButton(openBooking(await screen.findByRole('article'))))
  expect(await screen.findByLabelText('Password')).toBeVisible()
  expect(window.location.pathname).toBe('/login')
})
