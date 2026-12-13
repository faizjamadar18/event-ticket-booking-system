import { Event } from '../src/models/event.js'
import { User } from '../src/models/user.js'
import { useTestDatabase } from './database.js'
import request from 'supertest'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'

useTestDatabase()

const admin = request.agent(app)
const guest = request.agent(app)
const jazz = {
  eventCode: 'JAZZ-1', name: 'Courtyard Jazz', venue: 'North Hall', category: 'Concert',
  startsAt: '2090-06-01T19:30:00.000Z', endsAt: '2090-06-01T21:00:00.000Z', timeZone: 'Europe/London',
  description: 'An evening of live jazz.', image: '/images/hero/concert.jpg', ticketPrice: 25, seatsAvailable: 40,
}

beforeAll(async () => {
  await admin.post('/api/auth/register').send({ email: 'host@example.com', password: 'test-host' }).expect(201)
  await User.updateOne(
    { _id: 'host@example.com' }, { $set: { role: 'admin' } },
  )
  await guest.post('/api/auth/register').send({ email: 'guest@example.com', password: 'test-guest' }).expect(201)
})

beforeEach(async () => { await Event.deleteMany({}) })

it('restricts venue lookups to admins and validates the query', async () => {
  await request(app).get('/api/locations?q=India').expect(401)
  await guest.get('/api/locations?q=India').expect(403)
  await admin.get('/api/locations?q=x').expect(400)
})

it('searches venues, falls back to cities on provider failure and reports outages', async () => {
  const place = { properties: { name: 'Town Hall' } }
  const lookup = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ features: [place] }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ results: [{ name: 'Mumbai', admin1: 'Maharashtra', country: 'India' }] }))
    .mockRejectedValue(new Error('offline'))
  try {
    await admin.get('/api/locations?q=Town%20Hall').expect(200, { features: [place] })
    await admin.get('/api/locations?q=Mumbai').expect(200, {
      features: [{ properties: { name: 'Mumbai', state: 'Maharashtra', country: 'India' } }],
      source: 'open-meteo',
    })
    await admin.get('/api/locations?q=India').expect(503)
  } finally {
    lookup.mockRestore()
  }
})

it('normalizes event names and keeps the original link after an ID-based edit', async () => {
  const created = await admin.post('/api/events').send({ ...jazz, name: 'Courtyard: JAZZ  Quartet!' }).expect(201)
  const { id } = created.body
  const slug = 'courtyard-jazz-quartet'
  expect(created.body.slug).toBe(slug)
  const edited = await admin.put('/api/events/' + id).send({ ...jazz, name: 'Evening Jazz' }).expect(200)
  expect(edited.body).toMatchObject({ id, slug })
  const search = await guest.get('/api/events/search').query({ name: 'Evening' }).expect(200)
  expect(search.body).toEqual([edited.body])
  const linked = await request(app).get('/api/public/events/' + slug).expect(200)
  expect(linked.body).toMatchObject({ id, slug, name: 'Evening Jazz' })
})

it('assigns distinct links for concurrent events with the same name', async () => {
  const results = await Promise.all(['A', 'B'].map(eventCode =>
    admin.post('/api/events').send({ ...jazz, eventCode }).expect(201)
  ))
  expect(results.map(result => result.body.slug).sort()).toEqual(['courtyard-jazz', 'courtyard-jazz-2'])
  for (const { body } of results) {
    const linked = await request(app).get('/api/public/events/' + body.slug).expect(200)
    expect(linked.body.id).toBe(body.id)
  }
})

it.each(['Dashboard', 'Login', 'Register', 'My Bookings', 'Food', 'Arts Culture', 'Tech', 'API',
  '0123456789abcdef01234567', '!!!'])('chooses a usable link for "%s" without shadowing routes or IDs', async name => {
  const { body } = await admin.post('/api/events').send({ ...jazz, name }).expect(201)
  expect(body.slug).toEqual(expect.stringMatching(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))
  expect(body.slug).not.toMatch(/^[a-f0-9]{24}$/)
  expect(body.slug).not.toBe(name.toLowerCase().replaceAll(' ', '-'))
  const linked = await request(app).get('/api/public/events/' + body.slug).expect(200)
  expect(linked.body.id).toBe(body.id)
})

it('requires a valid session to browse upcoming events', async () => {
  await request(app).get('/api/events').expect(401)
  await guest.get('/api/events').expect(200, [])
})

it('restricts management to admins and validates edits before changing an event', async () => {
  for (const browser of [guest, request(app)]) {
    const status = browser === guest ? 403 : 401
    await browser.post('/api/events').send(jazz).expect(status)
    await browser.put('/api/events/unknown').send(jazz).expect(status)
    await browser.delete('/api/events/unknown').expect(status)
    await browser.post('/api/events/unknown/add-seats').send({ seats: 2 }).expect(status)
    await browser.get('/api/events?scope=all').expect(status)
  }
  const created = await admin.post('/api/events').send(jazz).expect(201)
  const url = '/api/events/' + created.body.id
  await admin.post('/api/events').send({ ...jazz, eventCode: ' jazz-1 ' }).expect(409)
  await admin.post('/api/events').send({ ...jazz, eventCode: 'JAZZ-2' }).expect(201)
  await admin.put(url).send({ ...jazz, eventCode: 'JAZZ-2' }).expect(409)
  await admin.put(url).send({ ...jazz, ticketPrice: -1 }).expect(400)
  await admin.put(url).send({ ...jazz, startsAt: 'not a date' }).expect(400)
  await admin.post(url + '/add-seats').send({ seats: -1 }).expect(400)
  const events = await guest.get('/api/events').expect(200)
  expect(events.body).toContainEqual({ ...jazz, id: created.body.id, slug: created.body.slug })
  await admin.put(url).send({ ...jazz, name: 'Evening Jazz' }).expect(200)
  const seats = await admin.post(url + '/add-seats').send({ seats: 3 }).expect(200)
  expect(seats.body).toMatchObject({ name: 'Evening Jazz', seatsAvailable: 43 })
  await admin.delete(url).expect(204)
  await admin.delete(url).expect(404)
})

it('persists the selected venue, description, hero image and zoned schedule across edits', async () => {
  const created = await admin.post('/api/events').send(jazz).expect(201)
  const { id } = created.body
  expect(created.body).toMatchObject(jazz)
  const edited = {
    ...jazz, venue: 'Victoria Memorial, Kolkata, India', description: 'Outdoor jazz at sunset.',
    image: '/images/hero/festival.jpg', timeZone: 'Asia/Kolkata',
    startsAt: '2090-06-03T23:30:00+05:30', endsAt: '2090-06-04T00:30:00+05:30',
  }
  const expected = { ...edited, id, startsAt: '2090-06-03T18:00:00.000Z', endsAt: '2090-06-03T19:00:00.000Z' }
  const updated = await admin.put('/api/events/' + id).send(edited).expect(200)
  expect(updated.body).toMatchObject(expected)
  expect((await guest.get('/api/events').expect(200)).body).toContainEqual({ ...expected, slug: created.body.slug })
})

const categories = [
  'Concert', 'Conference', 'Sports', 'Theatre', 'Tech', 'AI',
  'Food & Drink', 'Arts & Culture', 'Fitness', 'Wellness', 'Games', 'Family',
]

it.each(categories)('accepts %s on creation and saves a category change', async category => {
  const created = await admin.post('/api/events').send({ ...jazz, category }).expect(201)
  expect(created.body.category).toBe(category)
  const next = categories[(categories.indexOf(category) + 1) % categories.length]
  const edited = { ...jazz, category: next }
  await admin.put('/api/events/' + created.body.id).send(edited).expect(200)
  await guest.get('/api/events').expect(200, [{ ...created.body, ...edited }])
})

it.each([undefined, '   ', 'Workshop', 'concert'])('rejects category %j on creation without saving an event', async category => {
  await admin.post('/api/events').send({ ...jazz, category }).expect(400)
  await guest.get('/api/events').expect(200, [])
})

it.each(['startsAt', 'endsAt', 'timeZone', 'description', 'image', 'venue'])('requires %s on creation', async field => {
  const invalid = { ...jazz, [field]: undefined }
  await admin.post('/api/events').send(invalid).expect(400)
  await guest.get('/api/events').expect(200, [])
})

it.each([
  ['a past start', { startsAt: '2001-01-01T00:00:00Z' }],
  ['an impossible end date', { endsAt: '2090-06-31T20:00:00Z' }],
  ['an end without a time', { endsAt: '2090-06-02' }],
  ['an end at the start', { endsAt: jazz.startsAt }],
  ['an end before the start', { endsAt: '2090-06-01T19:00:00Z' }],
  ['an unsupported time zone', { timeZone: 'Europe/Berlin' }],
  ['a blank description', { description: '   ' }],
  ['a non-gallery image', { image: '/images/hero/other.jpg' }],
  ['a blank venue', { venue: '   ' }],
  ['a missing category', { category: undefined }],
  ['a blank category', { category: '   ' }],
  ['an unsupported category', { category: 'Workshop' }],
  ['a category with incorrect casing', { category: 'concert' }],
])('rejects %s without overwriting the event', async (_reason, changes) => {
  const created = await admin.post('/api/events').send(jazz).expect(201)
  await admin.put('/api/events/' + created.body.id).send({ ...jazz, ...changes }).expect(400)
  await guest.get('/api/events').expect(200, [created.body])
})

it('filters upcoming events by literal text, inclusive dates and prices', async () => {
  for (const event of [
    jazz,
    { ...jazz, eventCode: 'LATE', name: 'Late Night', startsAt: '2091-01-01T00:00:00Z', endsAt: '2091-01-01T01:00:00Z', ticketPrice: 0 },
  ]) await admin.post('/api/events').send(event).expect(201)
  const pastEvent = { ...jazz, eventCode: 'OLD', startsAt: '2001-01-01T00:00:00Z', endsAt: '2001-01-01T01:00:00Z' }
  await Event.create(pastEvent)
  expect((await guest.get('/api/events')).body.map((e: {eventCode:string}) => e.eventCode)).toEqual(['JAZZ-1', 'LATE'])
  expect((await admin.get('/api/events?scope=all')).body).toHaveLength(3)
  const search = '/api/events/search'
  const filters = { name:'YARD', category:'concert', venue:'north', dateFrom:jazz.startsAt, dateTo:jazz.startsAt, minPrice:25, maxPrice:25 }
  expect((await guest.get(search).query(filters).expect(200)).body).toHaveLength(1)
  for (const filter of [{ name: '.*' }, { category: 'sports' }, { venue: 'South' }, { minPrice: 26 }, { dateFrom: '2092-01-01' }, { dateTo: '2089-01-01' }]) {
    await guest.get(search).query(filter).expect(200, [])
  }
  expect((await guest.get(search).query({ maxPrice: 0 })).body[0].eventCode).toBe('LATE')
  await guest.get(search).query({ minPrice: 10, maxPrice: 5 }).expect(400)
  await guest.get(search).query({ dateFrom: 'invalid' }).expect(400)
})
