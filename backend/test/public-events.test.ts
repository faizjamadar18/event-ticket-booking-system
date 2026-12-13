import request from 'supertest'
import { beforeAll, it } from 'vitest'
import { app } from '../src/app.js'
import { Event } from '../src/models/event.js'
import { backfillEventSlugs } from '../src/eventSlugs.js'
import { useTestDatabase } from './database.js'

useTestDatabase()

const concert = {
  name: 'Harbour Sessions', category: 'Concert', venue: 'Pier Hall, Toronto',
  startsAt: '2090-06-21T23:30:00.000Z', endsAt: '2090-06-22T01:00:00.000Z',
  timeZone: 'America/Toronto', description: 'Live music by the lake.',
  image: '/images/hero/concert.jpg', ticketPrice: 25, seatsAvailable: 3,
}
const matinee = {
  ...concert, name: 'Harbour Matinee', seatsAvailable: 0,
  startsAt: '2090-06-21T17:00:00.000Z', endsAt: '2090-06-21T18:30:00.000Z',
}
let concertId: string
let matineeId: string
let pastId: string

beforeAll(async () => {
  const evening = await Event.create({
    ...concert, eventCode: 'EVENING',
    bookings: [{ user: 'guest@example.com', tickets: 1, totalPrice: 25, bookedAt: new Date(), status: 'confirmed' }],
  })
  const afternoon = await Event.create({ ...matinee, eventCode: 'MATINEE' })
  const past = await Event.create({
    ...concert, name: 'Past Show', eventCode: 'PAST', startsAt: '2001-06-21T23:30:00Z', endsAt: '2001-06-22T01:00:00Z',
  })
  concertId = evening._id.toHexString()
  matineeId = afternoon._id.toHexString()
  pastId = past._id.toHexString()
  // These legacy records would already exist when the server connects.
  await backfillEventSlugs()
})

it('resolves an existing event by its old ID and its canonical slug before browsing the list', async () => {
  const expected = { ...concert, id: concertId, slug: 'harbour-sessions' }
  await request(app).get('/api/public/events/' + concertId).expect(200, expected)
  await request(app).get('/api/public/events/' + expected.slug).expect(200, expected)
})

it('lists upcoming events in start order for visitors, including sold-out events, with only display fields', async () => {
  const expected = [
    { ...matinee, id: matineeId, slug: 'harbour-matinee' },
    { ...concert, id: concertId, slug: 'harbour-sessions' },
  ]
  await request(app).get('/api/public/events').expect(200, expected)
  await request(app).get('/api/public/events?scope=all').expect(200, expected)
})

it('returns JSON 404 responses for past or missing public event IDs and slugs', async () => {
  for (const id of [pastId, 'past-show', '000000000000000000000000', 'invalid']) {
    await request(app).get('/api/public/events/' + id).expect(404).expect('Content-Type', /json/)
  }
})
