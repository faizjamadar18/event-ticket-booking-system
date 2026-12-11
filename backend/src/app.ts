import express from 'express'
import { auth } from './auth.js'
import { events } from './events.js'

export const app = express()
app.use(express.json())
app.use('/api/auth', auth)
app.use('/api/events', events)
