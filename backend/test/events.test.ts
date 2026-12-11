import { Event } from '../src/models/event.js'
import { useTestDatabase } from './database.js'
import request from 'supertest'
import { beforeAll, beforeEach, expect, it } from 'vitest'
import { app } from '../src/app.js'

useTestDatabase()

const guest = request.agent(app)
const jazz = {
  eventCode: 'JAZZ-1', name: 'Courtyard Jazz', venue: 'North Hall', category: 'Music',
  startsAt: '2090-06-01T19:30:00.000Z', ticketPrice: 25, seatsAvailable: 40,
}

beforeAll(async () => {
  await guest.post('/api/auth/register').send({ email: 'guest@example.com', password: 'test-guest' }).expect(201)
})

beforeEach(async () => { await Event.deleteMany({}) })

it('requires a valid session to browse upcoming events', async () => {
  await request(app).get('/api/events').expect(401)
  await guest.get('/api/events').expect(200, [])
})

it('filters upcoming events by literal text, inclusive dates and prices', async () => {
  for (const event of [
    jazz,
    { ...jazz, eventCode: 'LATE', name: 'Late Night', startsAt: '2091-01-01T00:00:00Z', ticketPrice: 0 },
    { ...jazz, eventCode: 'OLD', startsAt: '2001-01-01T00:00:00Z' },
  ]) await Event.create(event)
  expect((await guest.get('/api/events')).body.map((e: {eventCode:string}) => e.eventCode)).toEqual(['JAZZ-1', 'LATE'])
  const search = '/api/events/search'
  const filters = { name:'YARD', category:'music', venue:'north', dateFrom:jazz.startsAt, dateTo:jazz.startsAt, minPrice:25, maxPrice:25 }
  expect((await guest.get(search).query(filters).expect(200)).body).toHaveLength(1)
  for (const filter of [{ name: '.*' }, { category: 'sports' }, { venue: 'South' }, { minPrice: 26 }, { dateFrom: '2092-01-01' }, { dateTo: '2089-01-01' }]) {
    await guest.get(search).query(filter).expect(200, [])
  }
  expect((await guest.get(search).query({ maxPrice: 0 })).body[0].eventCode).toBe('LATE')
  await guest.get(search).query({ minPrice: 10, maxPrice: 5 }).expect(400)
  await guest.get(search).query({ dateFrom: 'invalid' }).expect(400)
})
