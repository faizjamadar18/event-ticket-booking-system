import { Types } from 'mongoose'
import request from 'supertest'
import { beforeAll, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { Event } from '../src/models/event.js'
import { useTestDatabase } from './database.js'

useTestDatabase()

const alice = request.agent(app)
const bob = request.agent(app)
const aliceEmail = 'alice@example.com'
const bobEmail = 'bob@example.com'

beforeAll(async () => {
  for (const [browser, email] of [[alice, aliceEmail], [bob, bobEmail]] as const) {
    await browser.post('/api/auth/register').send({ email, password: 'test-password' }).expect(201)
  }
})

async function createEvent(seatsAvailable = 4, startsAt = new Date(Date.now() + 86_400_000)) {
  return Event.create({
    eventCode: new Types.ObjectId().toHexString(), name: 'Evening concert', category: 'Music',
    venue: 'City Hall', startsAt, ticketPrice: 12.75, seatsAvailable,
  })
}

function bookingUrl(id: Types.ObjectId | string) {
  return `/api/events/${id}/book`
}

// Read the persisted event, including its booking records, independently of the POST response.
async function ledger(id: Types.ObjectId) {
  const event = await Event.collection.findOne({ _id: id })
  if (!event) throw new Error('Expected the event to remain in the database')
  return { seats: event.seatsAvailable, bookings: event.bookings ?? [] }
}

it('requires a session and leaves the event untouched when signed out', async () => {
  const event = await createEvent()
  await request(app).post(bookingUrl(event._id)).send({ tickets: 1 }).expect(401)
  expect(await ledger(event._id)).toEqual({ seats: 4, bookings: [] })
})

it('books one ticket and persists the authenticated owner, event, price, time and confirmed status', async () => {
  const event = await createEvent()
  const before = Date.now()
  await alice.post(bookingUrl(event._id)).send({
    tickets: 1, user: bobEmail, totalPrice: 0, status: 'cancelled',
  }).expect(201)
  const after = Date.now()
  await Event.updateOne({ _id: event._id }, { $set: { ticketPrice: 20 } })
  const { seats, bookings } = await ledger(event._id)
  expect(seats).toBe(3)
  expect(bookings).toHaveLength(1)
  expect(bookings[0]).toMatchObject({
    user: aliceEmail, tickets: 1, totalPrice: 12.75, status: 'confirmed', bookedAt: expect.any(Date),
  })
  expect(bookings[0].bookedAt.getTime()).toBeGreaterThanOrEqual(before)
  expect(bookings[0].bookedAt.getTime()).toBeLessThanOrEqual(after)
  const listing = await bob.get('/api/events').expect(200)
  expect(listing.body.find((row: { id: string }) => row.id === event.id)).not.toHaveProperty('bookings')
})

it('books the exact remaining capacity and rejects a later request on the sold-out event', async () => {
  const event = await createEvent(3)
  await alice.post(bookingUrl(event._id)).send({ tickets: 3 }).expect(201)
  const soldOut = await ledger(event._id)
  expect(soldOut.seats).toBe(0)
  expect(soldOut.bookings).toHaveLength(1)
  expect(soldOut.bookings[0]).toMatchObject({ user: aliceEmail, tickets: 3, totalPrice: 38.25 })
  const rejected = await bob.post(bookingUrl(event._id)).send({ tickets: 1 }).expect(409)
  expect(rejected.body.error).toMatch(/seat|availab|sold out|capacity/i)
  expect(await ledger(event._id)).toEqual(soldOut)
})

it.each([
  ['missing', {}], ['zero', { tickets: 0 }], ['negative', { tickets: -1 }],
  ['fractional', { tickets: 1.5 }], ['numeric string', { tickets: '2' }],
  ['null', { tickets: null }], ['boolean', { tickets: true }],
])('rejects a %s ticket count without changing the event', async (_description, body) => {
  const event = await createEvent()
  const rejected = await alice.post(bookingUrl(event._id)).send(body).expect(400)
  expect(rejected.body.error).toMatch(/ticket/i)
  expect(await ledger(event._id)).toEqual({ seats: 4, bookings: [] })
})

it('rejects a request larger than the remaining capacity', async () => {
  const event = await createEvent(2)
  const rejected = await alice.post(bookingUrl(event._id)).send({ tickets: 3 }).expect(409)
  expect(rejected.body.error).toMatch(/seat|availab|capacity/i)
  expect(await ledger(event._id)).toEqual({ seats: 2, bookings: [] })
})

it.each([0, -60_000])('closes booking when the start time is %i ms from now', async offset => {
  const now = new Date()
  const event = await createEvent(2, new Date(+now + offset))
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(now)
    const rejected = await alice.post(bookingUrl(event._id)).send({ tickets: 1 }).expect(409)
    expect(rejected.body.error).toMatch(/start|past|begun|closed/i)
  } finally {
    vi.useRealTimers()
  }
  expect(await ledger(event._id)).toEqual({ seats: 2, bookings: [] })
})

it.each(['unknown', 'malformed'])('rejects a booking with a %s event ID without changing another event', async kind => {
  const event = await createEvent()
  const id = kind === 'unknown' ? new Types.ObjectId() : 'not-an-id'
  const rejected = await alice.post(bookingUrl(id)).send({ tickets: 1 }).expect(404)
  expect(rejected.body.error).toMatch(/event/i)
  expect(await ledger(event._id)).toEqual({ seats: 4, bookings: [] })
})

it.each([
  { capacity: 4, expected: [201, 201] },
  { capacity: 3, expected: [201, 409] },
])('keeps both bookings and seats consistent when two users each request two of $capacity seats', async ({ capacity, expected }) => {
  const event = await createEvent(capacity)
  const responses = await Promise.all([alice, bob].map(browser =>
    browser.post(bookingUrl(event._id)).send({ tickets: 2 }),
  ))
  expect(responses.map(r => r.status).sort()).toEqual(expected)
  const owners = [aliceEmail, bobEmail].filter((_, i) => responses[i].status === 201)
  const { seats, bookings } = await ledger(event._id)
  expect(seats).toBe(capacity - 2 * owners.length)
  expect(bookings).toHaveLength(owners.length)
  for (const user of owners) {
    expect(bookings).toContainEqual(expect.objectContaining({ user, tickets: 2, totalPrice: 25.50, status: 'confirmed' }))
  }
})

async function reserveForAlice() {
  const event = await createEvent()
  const booked = await alice.post(bookingUrl(event._id)).send({ tickets: 2 }).expect(201)
  return { event, cancelUrl: `/api/bookings/${booked.body.id}/cancel` }
}

it('lets the owner cancel a confirmed booking and restores only its tickets', async () => {
  const { event, cancelUrl } = await reserveForAlice()
  await bob.post(bookingUrl(event._id)).send({ tickets: 1 }).expect(201)
  const before = await ledger(event._id)
  const result = await alice.post(cancelUrl)
  expect(result.ok).toBe(true)
  expect(await ledger(event._id)).toEqual({
    seats: 3,
    bookings: [{ ...before.bookings[0], status: 'cancelled' }, before.bookings[1]],
  })
})

it('requires a session to cancel a booking', async () => {
  const { event, cancelUrl } = await reserveForAlice()
  const before = await ledger(event._id)
  await request(app).post(cancelUrl).expect(401)
  expect(await ledger(event._id)).toEqual(before)
})

it('rejects another attendee cancelling the owner’s booking even if both booked the event', async () => {
  const { event, cancelUrl } = await reserveForAlice()
  await bob.post(bookingUrl(event._id)).send({ tickets: 1 }).expect(201)
  const before = await ledger(event._id)
  const rejected = await bob.post(cancelUrl).send({ user: aliceEmail })
  expect([403, 404]).toContain(rejected.status)
  expect(rejected.body.error).toEqual(expect.any(String))
  expect(await ledger(event._id)).toEqual(before)
})

it.each([0, -60_000])('rejects cancellation when the event starts %i ms from now', async offset => {
  const { event, cancelUrl } = await reserveForAlice()
  const now = new Date()
  await Event.updateOne({ _id: event._id }, { $set: { startsAt: new Date(+now + offset) } })
  const before = await ledger(event._id)
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(now)
    await alice.post(cancelUrl).expect(409)
  } finally {
    vi.useRealTimers()
  }
  expect(await ledger(event._id)).toEqual(before)
})

it('rejects repeat cancellation without restoring tickets twice', async () => {
  const { event, cancelUrl } = await reserveForAlice()
  expect((await alice.post(cancelUrl)).ok).toBe(true)
  const afterFirst = await ledger(event._id)
  await alice.post(cancelUrl).expect(409)
  expect(await ledger(event._id)).toEqual(afterFirst)
})

it('restores the booked quantity once when two cancellation requests overlap', async () => {
  const { event, cancelUrl } = await reserveForAlice()
  const results = await Promise.all([alice.post(cancelUrl), alice.post(cancelUrl)])
  expect(results.filter(result => result.ok)).toHaveLength(1)
  expect(results.map(result => result.status)).toContain(409)
  const after = await ledger(event._id)
  expect(after.seats).toBe(4)
  expect(after.bookings).toHaveLength(1)
  expect(after.bookings[0].status).toBe('cancelled')
})

it.each(['unknown', 'malformed'])('rejects cancellation with a %s booking ID', async kind => {
  const { event } = await reserveForAlice()
  const before = await ledger(event._id)
  const id = kind === 'unknown' ? new Types.ObjectId().toHexString() : 'not-an-id'
  const rejected = await alice.post(`/api/bookings/${id}/cancel`).expect(404)
  expect(rejected.body.error).toMatch(/booking/i)
  expect(await ledger(event._id)).toEqual(before)
})

async function historyForEvent(eventId: string) {
  const history = await alice.get('/api/bookings/me').expect(200)
  return history.body.filter((row: { event: { id: string } }) => row.event.id === eventId)
}

it('keeps uncancelled tickets on the original booking until the last ticket is cancelled', async () => {
  const event = await createEvent()
  const booked = await alice.post(bookingUrl(event._id)).send({ tickets: 4 }).expect(201)
  const url = `/api/bookings/${booked.body.id}/cancel`
  const [original] = await historyForEvent(event.id)

  expect((await alice.post(url).send({ tickets: 1 })).ok).toBe(true)
  expect((await ledger(event._id)).seats).toBe(1)
  expect(await historyForEvent(event.id)).toEqual([{
    ...original, id: booked.body.id, tickets: 4, totalPrice: 51, remainingTickets: 3, status: 'confirmed',
  }])

  const partiallyCancelled = await ledger(event._id)
  await alice.post(url).send({ tickets: 4 }).expect(409)
  expect(await ledger(event._id)).toEqual(partiallyCancelled)
  expect((await alice.post(url).send({ tickets: 3 })).ok).toBe(true)
  expect((await ledger(event._id)).seats).toBe(4)
  expect(await historyForEvent(event.id)).toEqual([{
    ...original, tickets: 4, totalPrice: 51, remainingTickets: 0, status: 'cancelled',
  }])
  await alice.post(url).send({ tickets: 1 }).expect(409)
  expect((await ledger(event._id)).seats).toBe(4)
})

it.each([0, -1, 1.5, '1', null])('rejects invalid cancellation quantity %j without releasing seats', async tickets => {
  const { event, cancelUrl } = await reserveForAlice()
  const before = await ledger(event._id)
  await alice.post(cancelUrl).send({ tickets }).expect(400)
  expect(await ledger(event._id)).toEqual(before)
})

it.each([
  { tickets: 1, successes: 2, remaining: 2 },
  { tickets: 3, successes: 1, remaining: 1 },
])('applies only available tickets when two requests each cancel $tickets of four', async ({ tickets, successes, remaining }) => {
  const event = await createEvent()
  const booked = await alice.post(bookingUrl(event._id)).send({ tickets: 4 }).expect(201)
  const cancel = () => alice.post(`/api/bookings/${booked.body.id}/cancel`).send({ tickets })
  const responses = await Promise.all([cancel(), cancel()])

  expect(responses.filter(response => response.ok)).toHaveLength(successes)
  expect(responses.filter(response => response.status === 409)).toHaveLength(2 - successes)
  expect((await ledger(event._id)).seats).toBe(4 - remaining)
  expect(await historyForEvent(event.id)).toEqual([expect.objectContaining({
    id: booked.body.id, remainingTickets: remaining, status: 'confirmed',
  })])
})
