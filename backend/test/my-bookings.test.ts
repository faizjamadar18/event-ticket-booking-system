import { Types } from 'mongoose'
import request from 'supertest'
import { beforeAll, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { Event } from '../src/models/event.js'
import { backfillEventSlugs } from '../src/eventSlugs.js'
import { useTestDatabase } from './database.js'

useTestDatabase()

const path = '/api/bookings/me'
const owner = request.agent(app)
const ownerEmail = 'attendee@example.com'
const otherEmail = 'other@example.com'
const bookedAt = new Date('2024-05-20T12:00:00Z')
const pastStart = new Date('2024-06-01T12:00:00Z')
const futureStart = new Date(Date.now() + 86_400_000)

function booking(user: string, tickets: number, totalPrice: number, status: 'confirmed' | 'cancelled') {
  return { _id: new Types.ObjectId(), user, tickets, totalPrice, bookedAt, status }
}

const confirmed = booking(ownerEmail, 2, 25.50, 'confirmed')
const cancelled = booking(ownerEmail, 1, 12.75, 'cancelled')
const past = booking(ownerEmail, 3, 0, 'confirmed')
const workshopId = new Types.ObjectId()
const concertId = new Types.ObjectId()

beforeAll(async () => {
  await owner.post('/api/auth/register').send({ email: ownerEmail, password: 'test-password' }).expect(201)
  const common = { venue: 'City Hall', category: 'Arts', seatsAvailable: 10, ticketPrice: 50 }
  await Event.create([
    { ...common, _id: workshopId, eventCode: 'PRINT', name: 'Print workshop', startsAt: futureStart,
      bookings: [confirmed, booking(otherEmail, 1, 50, 'confirmed'), cancelled] },
    { ...common, _id: concertId, eventCode: 'MUSIC', name: 'Summer concert', startsAt: pastStart, bookings: [past] },
    { ...common, eventCode: 'FILM', name: 'Film night', startsAt: futureStart,
      bookings: [booking(otherEmail, 3, 150, 'confirmed')] },
  ])
  await backfillEventSlugs()
})

it('requires a signed-in session to list bookings', async () => {
  await request(app).get(path).expect(401)
})

it('returns an empty list for an attendee without bookings even when others have booked', async () => {
  const newcomer = request.agent(app)
  await newcomer.post('/api/auth/register').send({ email: 'new@example.com', password: 'test-password' }).expect(201)
  await newcomer.get(path).expect(200, [])
})

it('includes the event slug alongside its ID on both confirmed and cancelled bookings', async () => {
  const { body } = await owner.get(path).expect(200)
  for (const row of [confirmed, cancelled]) {
    expect(body).toContainEqual(expect.objectContaining({
      id: row._id.toHexString(),
      event: expect.objectContaining({ id: workshopId.toHexString(), slug: 'print-workshop' }),
    }))
  }
})

it('returns every booking belonging to the session owner with its stored price, time, status and event', async () => {
  const response = await owner.get(path).query({ user: otherEmail }).expect(200)
  const workshop = expect.objectContaining({ id: workshopId.toHexString(), name: 'Print workshop', startsAt: futureStart.toISOString() })
  const concert = expect.objectContaining({ id: concertId.toHexString(), name: 'Summer concert', startsAt: pastStart.toISOString() })
  expect(response.body).toHaveLength(3)
  expect(response.body).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: confirmed._id.toHexString(), event: workshop, tickets: 2, totalPrice: 25.50,
      bookedAt: bookedAt.toISOString(), status: 'confirmed' }),
    expect.objectContaining({ id: cancelled._id.toHexString(), event: workshop, tickets: 1, totalPrice: 12.75,
      bookedAt: bookedAt.toISOString(), status: 'cancelled' }),
    expect.objectContaining({ id: past._id.toHexString(), event: concert, tickets: 3, totalPrice: 0,
      bookedAt: bookedAt.toISOString(), status: 'confirmed' }),
  ]))
  expect(JSON.stringify(response.body)).not.toContain(otherEmail)
})
