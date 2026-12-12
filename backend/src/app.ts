import express from 'express'
import { auth } from './auth.js'
import { bookings } from './bookings.js'
import { events, publicEvents } from './events.js'

export const app = express()
app.use(express.json())
app.use('/api/auth', auth)
app.use('/api/public/events', publicEvents)
app.use('/api/events', events)
app.use('/api/bookings', bookings)
