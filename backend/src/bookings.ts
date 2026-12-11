import { Router } from 'express'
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
