import express from 'express'
import { auth } from './auth.js'

export const app = express()
app.use(express.json())
app.use('/api/auth', auth)
