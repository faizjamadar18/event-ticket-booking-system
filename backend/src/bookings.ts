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
  const event = await Event.findOne({ bookings: match }, { bookings: match }).lean()
  const booking = event?.bookings?.[0]
  if (!booking) {
    res.status(404).json({ error: 'Booking not found' })
    return
  }

  // Recheck eligibility in the same write that restores the stored ticket count.
  const { tickets } = booking
  const result = await Event.updateOne({
    _id: event._id,
    bookings: { $elemMatch: { ...ownedBooking, status: 'confirmed', tickets } },
    $expr: { $gt: ['$startsAt', '$$NOW'] },
    seatsAvailable: { $lte: Number.MAX_SAFE_INTEGER - tickets },
  }, {
    $set: { 'bookings.$.status': 'cancelled' },
    $inc: { seatsAvailable: tickets },
  })
  if (!result.modifiedCount) {
    res.status(409).json({ error: 'This booking can no longer be cancelled' })
    return
  }
  res.status(204).end()
})
