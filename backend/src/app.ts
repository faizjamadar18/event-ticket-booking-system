import express from 'express'
import { auth, requireAdmin, requireSession } from './auth.js'
import { searchLocations } from './locations.js'
import { bookings } from './bookings.js'
import { events, publicEvents } from './events.js'
import { apiPrefix } from './shared/routes.js'

export const app = express()
app.use(express.json())
app.use(`${apiPrefix}/auth`, auth)
app.get(`${apiPrefix}/locations`, requireSession, requireAdmin, searchLocations)
app.use(`${apiPrefix}/public/events`, publicEvents)
app.use(`${apiPrefix}/events`, events)
app.use(`${apiPrefix}/bookings`, bookings)
