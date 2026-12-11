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
      event: { id: '$_id', name: '$name', startsAt: '$startsAt' },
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

bookings.post('/:id/cancel', async (req, res) => {
  const { id } = req.params
  if (!Types.ObjectId.isValid(id)) {
    res.status(404).json({ error: 'Booking not found' })
    return
  }

  const ownedBooking = { _id: new Types.ObjectId(id), user: res.locals.user.email }
  const match = { $elemMatch: ownedBooking }
  // Only a bodyless request uses the original cancel-all behavior.
  const cancelAll = !req.get('transfer-encoding') && Number(req.get('content-length') ?? 0) === 0
  let previousRemaining: number | undefined
  while (true) {
    const event = await Event.findOne({ bookings: match }, { bookings: match }).lean()
    const booking = event?.bookings?.[0]
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' })
      return
    }
    const remaining = booking.remainingTickets ?? booking.tickets
    const quantity = cancelAll ? remaining : req.body?.tickets
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      res.status(400).json({ error: 'Tickets must be a positive whole number' })
      return
    }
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
    if (result.modifiedCount) {
      res.status(204).end()
      return
    }
    // Retry only if another cancellation reduced this booking's active count.
    previousRemaining = remaining
  }
  res.status(409).json({ error: 'This booking can no longer be cancelled for the requested quantity' })
})
