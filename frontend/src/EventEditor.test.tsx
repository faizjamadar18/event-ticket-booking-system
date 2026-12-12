import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CreateEvent, Events } from './Events'

const concert = {
  id: 'event-1', name: 'Winter concert', eventCode: 'MUSIC', category: 'Concert',
  startsAt: '2031-12-12T13:00:00.000Z', endsAt: '2031-12-12T15:00:00.000Z',
  timeZone: 'Asia/Kolkata', description: 'An evening of jazz', image: '/images/hero/concert.jpg',
  venue: 'Town Hall, Kolkata, India', ticketPrice: 25, seatsAvailable: 40,
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function openEditor(edit = false) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2031-12-10T10:00:00Z'))
  const save = vi.fn()
  const search = vi.fn((_url: string) => Response.json({
    features: [{ properties: { name: 'Town Hall', city: 'Kolkata', country: 'India' } }],
  }))
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST' || init?.method === 'PUT') {
      save(url, init.method, JSON.parse(String(init.body)))
      return Response.json(concert)
    }
    if (url.startsWith('/api/events')) return Response.json([concert])
    return search(url)
  })
  render(<MemoryRouter>{edit ? <Events manage /> : <CreateEvent />}</MemoryRouter>)
  if (edit) fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  return { save, search }
}

function clickButton(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

it('requires a category from the twelve supported choices with no default selection', async () => {
  await openEditor()
  const category = screen.getByRole('combobox', { name: 'Category' })
  expect(category).toBeRequired()
  expect(category).toHaveValue('')
  expect(category).toBeInvalid()
  const choices = within(category).getAllByRole<HTMLOptionElement>('option').filter(option => option.value)
  const categories = [
    'Concert', 'Conference', 'Sports', 'Theatre', 'Tech', 'AI', 'Food & Drink',
    'Arts & Culture', 'Fitness', 'Wellness', 'Games', 'Family',
  ]
  expect(choices.map(option => option.textContent)).toEqual(categories)
  expect(choices.map(option => option.value)).toEqual(categories)
})

it('preselects the saved category and submits the replacement when editing', async () => {
  const { save } = await openEditor(true)
  const category = screen.getByRole('combobox', { name: 'Category' })
  expect(category).toHaveValue(concert.category)
  clickButton(/^Category Concert$/)
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: 'Arts & Culture' }))
  clickButton(/^save$/i)
  await waitFor(() => expect(save).toHaveBeenCalledWith('/api/events/' + concert.id, 'PUT',
    expect.objectContaining({ category: 'Arts & Culture' })))
})

it('offers the eight landing hero photos in the image picker', async () => {
  await openEditor()
  clickButton(/image/i)
  const gallery = within(screen.getByRole('dialog'))
  const images = gallery.getAllByRole('img').map(image => image.getAttribute('src'))
  expect(images.sort()).toEqual(['audience', 'concert', 'conference', 'festival', 'live-show', 'performance', 'race', 'talk']
    .map(file => '/images/hero/' + file + '.jpg'))
})

it('saves the selected venue, photo and description with the local schedule converted to UTC', async () => {
  const { save, search } = await openEditor()
  for (const [label, value] of Object.entries({
    'Event name': concert.name, 'Event code': concert.eventCode,
    'Ticket price': '25', 'Available seats': '40', Description: concert.description,
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } })

  clickButton(/^Category Select a category$/)
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: concert.category }))
  const venue = screen.getByRole('combobox', { name: /venue/i })
  fireEvent.change(venue, { target: { value: 'Town Hall' } })
  const suggestion = await screen.findByRole('option', { name: /Town Hall.*Kolkata/i })
  expect(decodeURIComponent(search.mock.calls.at(-1)![0].replaceAll('+', ' '))).toContain('Town Hall')
  fireEvent.click(suggestion)
  clickButton(/image/i)
  const gallery = within(screen.getByRole('dialog'))
  const photo = gallery.getAllByRole('img').find(img => img.getAttribute('src') === concert.image)
  fireEvent.click(photo!)
  expect(screen.queryByRole('dialog')).toBeNull()
  clickButton(/^time zone/i)
  clickButton(/^(?!Time zone).*Kolkata/i)
  clickButton(/^start date/i)
  clickButton(/12 Dec 2031/i)
  clickButton(/^start time/i)
  clickButton(/^18:30$/)
  clickButton(/^end date/i)
  clickButton(/12 Dec 2031/i)
  clickButton(/^end time/i)
  clickButton(/^20:30$/)
  clickButton(/^create event$/i)
  const { id, ...fields } = concert
  await waitFor(() => expect(save).toHaveBeenCalledWith('/api/events', 'POST', expect.objectContaining(fields)))
})

it('retains the selected schedule, venue and image when editing only the description', async () => {
  const { save } = await openEditor(true)
  expect(screen.getByRole('button', { name: /^start time/i })).toHaveTextContent('18:30')
  expect(screen.getByRole('button', { name: /^end time/i })).toHaveTextContent('20:30')
  const description = screen.getByLabelText('Description')
  expect(description).toHaveValue(concert.description)
  fireEvent.change(description, { target: { value: 'An acoustic set' } })
  clickButton(/^save$/i)
  const { id, ...fields } = concert
  await waitFor(() => expect(save).toHaveBeenCalledWith('/api/events/' + id, 'PUT',
    expect.objectContaining({ ...fields, description: 'An acoustic set' })))
})

it('requires a new location selection when the admin changes the venue text', async () => {
  const { save } = await openEditor(true)
  fireEvent.change(screen.getByRole('combobox', { name: /venue/i }), { target: { value: 'Different venue' } })
  clickButton(/^save$/i)
  expect(save).not.toHaveBeenCalled()
})
