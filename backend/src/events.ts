import { Router, type Request, type ErrorRequestHandler } from 'express'
import { Types, type QueryFilter } from 'mongoose'
import { requireSession } from './auth.js'
import { Event, type EventFields } from './models/event.js'

function publicEvent({ _id, ...fields }: EventFields & { _id: Types.ObjectId }) {
  return { id: _id.toHexString(), ...fields }
}
class InvalidInput extends Error {}

function requiredText(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new InvalidInput(`Enter a valid ${field}`)
  return value.trim()
}

function dateValue(value: unknown, field: string, dayEnd = false) {
  const text = requiredText(value, field)
  const day = /^\d{4}-\d\d-\d\d$/.test(text)
  const instant = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(text)
  if (!instant && !(day && field !== 'start time')) throw new InvalidInput(`Invalid ${field}`)
  const calendar = new Date(text.slice(0, 10) + 'T00:00:00Z')
  const time = new Date(day ? text + (dayEnd ? 'T23:59:59.999Z' : 'T00:00:00Z') : text)
  if (!Number.isFinite(+time) || !Number.isFinite(+calendar) || calendar.toISOString().slice(0, 10) !== text.slice(0, 10)) {
    throw new InvalidInput(`Invalid ${field}`)
  }
  return time
}

function price(value: unknown) {
  const amount = Number(requiredText(value, 'price'))
  if (!Number.isFinite(amount) || amount < 0) throw new InvalidInput('Invalid price range')
  return amount
}

function upcoming(query: Request['query']): QueryFilter<EventFields> {
  const lower = query.dateFrom === undefined ? undefined : dateValue(query.dateFrom, 'start date')
  const upper = query.dateTo === undefined ? undefined : dateValue(query.dateTo, 'end date', true)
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

export const events = Router()
events.use(requireSession)
events.get(['/', '/search'], async (req, res) => {
  const rows = await Event.find(upcoming(req.query)).sort({ startsAt: 1, _id: 1 }).lean()
  res.json(rows.map(publicEvent))
})

const eventErrors: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof InvalidInput) res.status(400).json({ error: err.message })
  else next(err)
}
events.use(eventErrors)
