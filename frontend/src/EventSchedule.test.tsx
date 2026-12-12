import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { Events } from './Events'

const button = (name: RegExp | string) => screen.getByRole('button', { name })
const choose = (name: RegExp | string) => fireEvent.click(button(name))

async function openEditor(now = '2026-12-12T05:15:00Z') {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(now))
  vi.stubGlobal('fetch', async () => Response.json([]))
  render(<MemoryRouter><Events admin /></MemoryRouter>)
  choose('Manage events')
  choose('Create event')
  await screen.findByText('No events to manage yet.')
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('opens month calendars for both dates and lets an event cross into the next year', async () => {
  await openEditor()
  choose(/^Start date/i)
  expect(button('Fri 11 Dec 2026')).toBeDisabled()
  choose('Sat 12 Dec 2026')
  expect(button(/^Start date/i)).toHaveTextContent('Sat 12 Dec')
  choose(/^End date/i)
  expect(button('Fri 11 Dec 2026')).toBeDisabled()
  choose(/next month/i)
  choose('Fri 1 Jan 2027')
  expect(button(/^End date/i)).toHaveTextContent('Fri 1 Jan')
})

it('offers half-hour times in the selected city and requires End to be later than Start', async () => {
  await openEditor() // 10:45 in Kolkata
  choose(/^Time zone/i)
  choose(/^(?!Time zone).*Kolkata/i)
  choose(/^Start date/i)
  choose('Sat 12 Dec 2026')
  choose(/^Start time/i)
  expect(screen.getAllByRole('button', { name: /^\d{2}:(00|30)$/ })).toHaveLength(48)
  expect(button('10:30')).toBeDisabled()
  expect(button('11:00')).toBeEnabled()
  choose('11:30')
  choose(/^End date/i)
  choose('Sat 12 Dec 2026')
  choose(/^End time/i)
  expect(screen.getAllByRole('button', { name: /^\d{2}:(00|30)$/ })).toHaveLength(48)
  expect(button('11:00')).toBeDisabled()
  expect(button('11:30')).toBeDisabled()
  choose('12:00')
  expect(button(/^Start time/i)).toHaveTextContent('11:30')
  expect(button(/^End time/i)).toHaveTextContent('12:00')
})

it('lists the thirteen cities with their GMT offsets and displays the selected city', async () => {
  await openEditor()
  choose(/^Time zone/i)
  const offsets = {
    'Los Angeles': '-08:00', Chicago: '-06:00', Toronto: '-05:00', 'New York': '-05:00',
    'São Paulo': '-03:00', London: '+00:00', Madrid: '+01:00', Paris: '+01:00',
    Dubai: '+04:00', Kolkata: '+05:30', Singapore: '+08:00', Tokyo: '+09:00', Sydney: '+11:00',
  }
  const options = screen.getAllByRole('button', { name: /^(?!Time zone).*GMT/i })
  for (const [city, offset] of Object.entries(offsets)) {
    const option = options.find(item => item.textContent?.includes(city))
    expect(option?.textContent?.replace(/\s/g, '')).toContain('GMT' + offset)
  }
  choose(/^(?!Time zone).*Kolkata/i)
  expect(button(/^Time zone/i)).toHaveTextContent('Kolkata')
  expect(button(/^Time zone/i)).toHaveTextContent(/GMT\s*\+05:30/)
})

it('shows the summer offsets for cities observing daylight saving time', async () => {
  await openEditor('2027-07-15T12:00:00Z')
  choose(/^Time zone/i)
  expect(button(/^(?!Time zone).*New York/i)).toHaveTextContent(/GMT\s*-04:00/)
  expect(button(/^(?!Time zone).*Sydney/i)).toHaveTextContent(/GMT\s*\+10:00/)
})
