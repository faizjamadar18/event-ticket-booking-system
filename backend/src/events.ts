import { Router, type Request, type ErrorRequestHandler } from 'express'
import { Types, type QueryFilter } from 'mongoose'
import { requireSession, requireAdmin } from './auth.js'
import { isDuplicateKey } from './database.js'
import { Event, type EventFields } from './models/event.js'
import { isEventCategory } from './shared/eventCategories.js'
import { withUniqueSlug } from './eventSlugs.js'

function publicEvent<T extends { _id: Types.ObjectId; bookings?: unknown }>({ _id, bookings: _bookings, ...fields }: T) {
  return { id: _id.toHexString(), ...fields }
}
class InvalidInput extends Error {}

const eventTimeZones = new Set([
  'America/Los_Angeles', 'America/Chicago', 'America/Toronto', 'America/New_York',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Madrid', 'Europe/Paris',
  'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney',
])
const heroImages = new Set([
  'conference', 'race', 'live-show', 'festival', 'concert', 'performance', 'audience', 'talk',
].map(name => `/images/hero/${name}.jpg`))

function requiredText(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new InvalidInput(`Enter a valid ${field}`)
  return value.trim()
}

function dateValue(value: unknown, field: string, dayBoundary?: 'start' | 'end') {
  const text = requiredText(value, field)
  const day = /^\d{4}-\d\d-\d\d$/.test(text)
  const instant = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(text)
  if (!instant && !(day && dayBoundary)) throw new InvalidInput(`Invalid ${field}`)
  const calendar = new Date(text.slice(0, 10) + 'T00:00:00Z')
  const time = new Date(day ? text + (dayBoundary === 'end' ? 'T23:59:59.999Z' : 'T00:00:00Z') : text)
  if (!Number.isFinite(+time) || !Number.isFinite(+calendar) || calendar.toISOString().slice(0, 10) !== text.slice(0, 10)) {
    throw new InvalidInput(`Invalid ${field}`)
  }
  return time
}

function fields(body: Partial<EventFields> = {}): EventFields {
  const { ticketPrice, seatsAvailable } = body
  if (typeof ticketPrice !== 'number' || !Number.isFinite(ticketPrice) || ticketPrice < 0) {
    throw new InvalidInput('Ticket price must be a nonnegative number')
  }
  if (typeof seatsAvailable !== 'number' || !Number.isSafeInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new InvalidInput('Available seats must be a nonnegative whole number')
  }
  const category = requiredText(body.category, 'category')
  if (!isEventCategory(category)) throw new InvalidInput('Choose a supported event category')
  const timeZone = requiredText(body.timeZone, 'time zone')
  if (!eventTimeZones.has(timeZone)) throw new InvalidInput('Choose a supported time zone')
  const startsAt = dateValue(body.startsAt, 'start time')
  const endsAt = dateValue(body.endsAt, 'end time')
  if (+startsAt <= Date.now()) throw new InvalidInput('Start time must be in the future')
  if (endsAt <= startsAt) throw new InvalidInput('End time must be after start time')
  // Every supported offset is a multiple of 30 minutes, including during daylight saving.
  const halfHour = 30 * 60_000
  if (+startsAt % halfHour !== 0 || +endsAt % halfHour !== 0) {
    throw new InvalidInput('Choose start and end times in 30-minute intervals')
  }
  const image = requiredText(body.image, 'image')
  if (!heroImages.has(image)) throw new InvalidInput('Choose an image from the event gallery')
  return {
    eventCode: requiredText(body.eventCode, 'event code').toUpperCase(),
    name: requiredText(body.name, 'name'), venue: requiredText(body.venue, 'venue'),
    category, description: requiredText(body.description, 'description'),
    startsAt, endsAt, timeZone, image,
    ticketPrice, seatsAvailable,
  }
}
function price(value: unknown) {
  const amount = Number(requiredText(value, 'price'))
  if (!Number.isFinite(amount) || amount < 0) throw new InvalidInput('Invalid price range')
  return amount
}

function upcoming(query: Request['query']): QueryFilter<EventFields> {
  const lower = query.dateFrom === undefined ? undefined : dateValue(query.dateFrom, 'start date', 'start')
  const upper = query.dateTo === undefined ? undefined : dateValue(query.dateTo, 'end date', 'end')
  if (lower && upper && lower > upper) throw new InvalidInput('Invalid date range')
  const filter: QueryFilter<EventFields> = { startsAt: {
    $gt: new Date(), ...(lower && { $gte: lower }), ...(upper && { $lte: upper }),
  } }
  for (const key of ['name', 'venue', 'category'] as const) {
    if (query[key] !== undefined) {
      const literal = requiredText(query[key], key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter[key] = { $regex: literal, $options: 'i' }
    }
  }
  const min = query.minPrice === undefined ? undefined : price(query.minPrice)
  const max = query.maxPrice === undefined ? undefined : price(query.maxPrice)
  if (min !== undefined && max !== undefined && min > max) throw new InvalidInput('Invalid price range')
  if (min !== undefined || max !== undefined) {
    filter.ticketPrice = { ...(min !== undefined && { $gte: min }), ...(max !== undefined && { $lte: max }) }
  }
  return filter
}

const displayFields = {
  slug: 1, name: 1, category: 1, venue: 1, startsAt: 1, endsAt: 1, timeZone: 1,
  description: 1, image: 1, ticketPrice: 1, seatsAvailable: 1,
}

export const publicEvents = Router()
publicEvents.get('/', async (_req, res) => {
  const rows = await Event.find(upcoming({}), displayFields).sort({ startsAt: 1, _id: 1 }).lean()
  res.json(rows.map(publicEvent))
})
publicEvents.get('/:key', async (req, res) => {
  const { key } = req.params
  const lookup = Types.ObjectId.isValid(key) ? { _id: key } : { slug: key }
  const event = await Event.findOne({ ...lookup, ...upcoming({}) }, displayFields).lean()
  if (!event) { res.status(404).json({ error: 'Event not found' }); return }
  res.json(publicEvent(event))
})

export const events = Router()
events.use(requireSession)
events.get(['/', '/search'], async (req, res) => {
  const all = req.path === '/' && req.query.scope === 'all'
  if (all && res.locals.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access is required' })
    return
  }
  const rows = await Event.find(all ? {} : upcoming(req.query)).sort({ startsAt: 1, _id: 1 }).lean()
  res.json(rows.map(publicEvent))
})

events.post('/:id/book', async (req, res) => {
  const tickets = req.body?.tickets
  if (!Number.isSafeInteger(tickets) || tickets < 1) throw new InvalidInput('Tickets must be a positive whole number')

  const eventId = res.locals.eventId
  const bookingId = new Types.ObjectId()
  const confirmedBooking = {
    _id: bookingId,
    user: { $literal: res.locals.user.email },
    tickets,
    totalPrice: { $toDouble: { $multiply: [{ $toDecimal: '$ticketPrice' }, tickets] } },
    bookedAt: '$$NOW',
    status: 'confirmed',
  }
  // Evaluate the start time, capacity and price on the same document version as the write.
  const result = await Event.updateOne(
    { _id: eventId, seatsAvailable: { $gte: tickets }, $expr: { $gt: ['$startsAt', '$$NOW'] } },
    [{ $set: {
      seatsAvailable: { $subtract: ['$seatsAvailable', tickets] },
      bookings: { $concatArrays: [{ $ifNull: ['$bookings', []] }, [confirmedBooking]] },
    } }],
    { updatePipeline: true },
  )
  if (result.modifiedCount === 1) {
    res.status(201).json({ id: bookingId.toHexString() })
    return
  }
  const event = await Event.findById(eventId).select('startsAt').lean()
  if (!event) { res.status(404).json({ error: 'Event not found' }); return }
  const error = event.startsAt <= new Date() ? 'The event has already started' : 'Not enough seats available'
  res.status(409).json({ error })
})

events.use(requireAdmin)
events.post('/', async (req, res) => {
  const data = fields(req.body ?? {})
  const event = await withUniqueSlug(data.name, slug => Event.create({ ...data, slug }))
  res.status(201).json(publicEvent(event.toObject()))
})
events.param('id', (_req, res, next, id: string) => {
  if (!Types.ObjectId.isValid(id)) { res.status(404).json({ error: 'Event not found' }); return }
  res.locals.eventId = new Types.ObjectId(id)
  next()
})
events.put('/:id', async (req, res) => {
  const updated = await Event.findOneAndUpdate({ _id: res.locals.eventId }, { $set: fields(req.body ?? {}) }, { returnDocument: 'after', runValidators: true }).lean()
  if (!updated) { res.status(404).json({ error: 'Event not found' }); return }
  res.json(publicEvent(updated))
})
events.post('/:id/add-seats', async (req, res) => {
  const seats = req.body?.seats
  if (!Number.isSafeInteger(seats) || seats < 1) throw new InvalidInput('Seats must be a positive whole number')
  const id = res.locals.eventId
  const updated = await Event.findOneAndUpdate(
    { _id: id, seatsAvailable: { $lte: Number.MAX_SAFE_INTEGER - seats } },
    { $inc: { seatsAvailable: seats } }, { returnDocument: 'after' },
  ).lean()
  if (!updated) {
    if (await Event.findOne({ _id: id })) throw new InvalidInput('Seat total is too large')
    res.status(404).json({ error: 'Event not found' })
    return
  }
  res.json(publicEvent(updated))
})
events.delete('/:id', async (req, res) => {
  const result = await Event.deleteOne({ _id: res.locals.eventId })
  if (!result.deletedCount) { res.status(404).json({ error: 'Event not found' }); return }
  res.status(204).end()
})
const eventErrors: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof InvalidInput) res.status(400).json({ error: err.message })
  else if (isDuplicateKey(err)) res.status(409).json({ error: 'Event code is already in use' })
  else next(err)
}
events.use(eventErrors)
