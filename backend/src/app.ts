import express from 'express'
import { auth } from './auth.js'
import { bookings } from './bookings.js'
import { events, publicEvents } from './events.js'
import { apiPrefix } from './shared/routes.js'

export const app = express()
app.use(express.json())
app.use(`${apiPrefix}/auth`, auth)
app.use(`${apiPrefix}/public/events`, publicEvents)
app.use(`${apiPrefix}/events`, events)
app.use(`${apiPrefix}/bookings`, bookings)
