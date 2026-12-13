import { Router } from 'express'
import { Types } from 'mongoose'
import { requireSession } from './auth.js'
import { Event } from './models/event.js'

export const bookings = Router()
bookings.use(requireSession)

bookings.get('/me', async (_req, res) => {
  const ownedByCaller = { 'bookings.user': res.locals.user.email }
  const history = await Event.aggregate([
    { $match: ownedByCaller },
    { $unwind: '$bookings' },
    { $match: ownedByCaller },
    { $sort: { 'bookings.bookedAt': -1, 'bookings._id': -1 } },
    { $project: {
      _id: 0,
      id: '$bookings._id',
      event: { id: '$_id', slug: '$slug', name: '$name', startsAt: '$startsAt' },
      tickets: '$bookings.tickets',
      remainingTickets: { $cond: [
        { $eq: ['$bookings.status', 'cancelled'] }, 0,
        { $ifNull: ['$bookings.remainingTickets', '$bookings.tickets'] },
      ] },
      totalPrice: '$bookings.totalPrice',
      bookedAt: '$bookings.bookedAt',
      status: '$bookings.status',
    } },
  ])
  res.json(history)
})

async function cancelBookingTickets(id: Types.ObjectId, owner: string, requestedTickets: unknown) {
  const ownedBooking = { _id: id, user: owner }
  const match = { $elemMatch: ownedBooking }
  let previousRemaining: number | undefined
  while (true) {
    const event = await Event.findOne({ bookings: match }, { bookings: match }).lean()
    const booking = event?.bookings?.[0]
    if (!booking) return 'not-found'
    const remaining = booking.remainingTickets ?? booking.tickets
    const quantity = requestedTickets === undefined ? remaining : requestedTickets
    if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1) return 'invalid-quantity'
    if (booking.status !== 'confirmed' || remaining === previousRemaining || quantity > remaining) break

    const after = remaining - quantity
    const result = await Event.updateOne({
      _id: event._id,
      bookings: { $elemMatch: {
        ...ownedBooking, status: 'confirmed', remainingTickets: booking.remainingTickets ?? null,
      } },
      $expr: { $gt: ['$startsAt', '$$NOW'] },
      seatsAvailable: { $lte: Number.MAX_SAFE_INTEGER - quantity },
    }, {
      $inc: { seatsAvailable: quantity },
      $set: after > 0 ? { 'bookings.$.remainingTickets': after } : { 'bookings.$.status': 'cancelled' },
      ...(after === 0 && { $unset: { 'bookings.$.remainingTickets': 1 } }),
    })
    if (result.modifiedCount) return 'cancelled'
    // Retry only if another cancellation reduced this booking's active count.
    previousRemaining = remaining
  }
  return 'conflict'
}

bookings.post('/:id/cancel', async (req, res) => {
  const { id } = req.params
  // Only a bodyless request uses the original cancel-all behavior.
  const cancelAll = !req.get('transfer-encoding') && Number(req.get('content-length') ?? 0) === 0
  const requestedTickets = cancelAll ? undefined : (req.body?.tickets ?? null)
  const outcome = Types.ObjectId.isValid(id)
    ? await cancelBookingTickets(new Types.ObjectId(id), res.locals.user.email, requestedTickets)
    : 'not-found'

  switch (outcome) {
    case 'cancelled':
      res.status(204).end()
      return
    case 'not-found':
      res.status(404).json({ error: 'Booking not found' })
      return
    case 'invalid-quantity':
      res.status(400).json({ error: 'Tickets must be a positive whole number' })
      return
    case 'conflict':
      res.status(409).json({ error: 'This booking can no longer be cancelled for the requested quantity' })
  }
})
