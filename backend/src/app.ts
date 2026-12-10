import express from 'express'
import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { MongoServerError, type Db } from 'mongodb'

export const app = express()
app.use(express.json())

const deriveKey = promisify<string, string, number, Buffer>(scrypt)

app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Email and password are required' })
    return
  }

  const salt = randomBytes(16).toString('hex')
  const normalizedEmail = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    res.status(400).json({ error: 'Enter a valid email address' })
    return
  }
  const key = await deriveKey(password, salt, 64)
  const db: Db = req.app.locals.db
  try {
    await db.collection<{ _id: string; passwordHash: string }>('users').insertOne({
      _id: normalizedEmail,
      passwordHash: `scrypt:${salt}:${key.toString('hex')}`,
    })
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000)) throw error
    res.status(409).json({ error: 'An account with this email already exists' })
    return
  }
  res.status(201).end()
})
