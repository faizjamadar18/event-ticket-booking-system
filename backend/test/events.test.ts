import { Event } from '../src/models/event.js'
import { User } from '../src/models/user.js'
import { useTestDatabase } from './database.js'
import request from 'supertest'
import { beforeAll, beforeEach, expect, it } from 'vitest'
import { app } from '../src/app.js'

useTestDatabase()

const admin = request.agent(app)
const guest = request.agent(app)
const jazz = {
  eventCode: 'JAZZ-1', name: 'Courtyard Jazz', venue: 'North Hall', category: 'Music',
  startsAt: '2090-06-01T19:30:00.000Z', ticketPrice: 25, seatsAvailable: 40,
}

beforeAll(async () => {
  await admin.post('/api/auth/register').send({ email: 'host@example.com', password: 'test-host' }).expect(201)
  await User.updateOne(
    { _id: 'host@example.com' }, { $set: { role: 'admin' } },
  )
  await guest.post('/api/auth/register').send({ email: 'guest@example.com', password: 'test-guest' }).expect(201)
})

beforeEach(async () => { await Event.deleteMany({}) })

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
  expect(events.body).toContainEqual({ ...jazz, id: created.body.id })
  await admin.put(url).send({ ...jazz, name: 'Evening Jazz' }).expect(200)
  const seats = await admin.post(url + '/add-seats').send({ seats: 3 }).expect(200)
  expect(seats.body).toMatchObject({ name: 'Evening Jazz', seatsAvailable: 43 })
  await admin.delete(url).expect(204)
  await admin.delete(url).expect(404)
})

it('filters upcoming events by literal text, inclusive dates and prices', async () => {
  for (const event of [
    jazz,
    { ...jazz, eventCode: 'LATE', name: 'Late Night', startsAt: '2091-01-01T00:00:00Z', ticketPrice: 0 },
    { ...jazz, eventCode: 'OLD', startsAt: '2001-01-01T00:00:00Z' },
  ]) await admin.post('/api/events').send(event).expect(201)
  expect((await guest.get('/api/events')).body.map((e: {eventCode:string}) => e.eventCode)).toEqual(['JAZZ-1', 'LATE'])
  expect((await admin.get('/api/events?scope=all')).body).toHaveLength(3)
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
