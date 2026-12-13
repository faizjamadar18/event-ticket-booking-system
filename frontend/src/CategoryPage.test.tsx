import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'

const jazz = {
  id: '648ac708ef11223344556677', slug: 'jazz-on-the-pier-2', name: 'Jazz on the Pier', category: 'Concert',
  venue: 'Pier 17, New York', startsAt: '2032-05-13T00:00:00Z', timeZone: 'America/New_York',
  description: 'A waterfront sunset set.', image: '/images/hero/concert.jpg',
  ticketPrice: 375, seatsAvailable: 5,
}
const events = [
  jazz,
  { ...jazz, id: '648ac708ef11223344556678', slug: 'supper-club', name: 'Supper Club', category: 'Food & Drink' },
  { ...jazz, id: '648ac708ef11223344556679', slug: 'noon-quartet', name: 'Noon Quartet', seatsAvailable: 0 },
]

function visit(path: string, status = 200) {
  window.history.replaceState(null, '', path)
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === '/api/auth/me') return new Response(null, { status: 401 })
    if (url !== '/api/public/events') throw new Error('Unexpected request: ' + url)
    return Response.json(events, { status })
  }))
  render(<App />)
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

it('lists and counts only matching public events including sold-out concerts', async () => {
  visit('/concert')
  const card = await screen.findByRole('link', { name: /Jazz on the Pier/ })
  expect(card).toHaveAttribute('href', '/' + jazz.slug)
  expect(card).toHaveTextContent(jazz.venue)
  expect(card).toHaveTextContent(/May 12|12 May/)
  expect(card).toHaveTextContent(jazz.description)
  expect(card.querySelector('img')).toHaveAttribute('src', jazz.image)
  expect(screen.getByRole('link', { name: /Noon Quartet/ })).toHaveTextContent(/sold out/i)
  expect(screen.queryByText('Supper Club')).toBeNull()
  expect(screen.getByRole('region', { name: 'Concert' })).toHaveTextContent(/2 Events/)
})

it('shows a singular count for Food & Drink', async () => {
  visit('/food')
  expect(await screen.findByText('Supper Club')).toBeVisible()
  expect(screen.getByRole('region', { name: 'Food & Drink' })).toHaveTextContent(/1 Event(?!s)/)
  expect(screen.queryByText(jazz.name)).toBeNull()
})

it('shows zero and an empty state when no upcoming events match', async () => {
  visit('/family')
  expect(await screen.findByText(/no upcoming events/i)).toBeVisible()
  expect(screen.getByRole('region', { name: 'Family' })).toHaveTextContent(/0 Events/)
  expect(screen.queryByText(jazz.name)).toBeNull()
})

it('does not report zero events when the public list fails to load', async () => {
  visit('/food', 503)
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.getByRole('region', { name: 'Food & Drink' })).not.toHaveTextContent(/0 Events/)
  expect(screen.queryByText(/no upcoming events/i)).toBeNull()
})
