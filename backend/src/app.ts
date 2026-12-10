import express from 'express'
import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import type { Db } from 'mongodb'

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
  const key = await deriveKey(password, salt, 64)
  const db: Db = req.app.locals.db
  await db.collection<{ _id: string; passwordHash: string }>('users').insertOne({
    _id: email.trim().toLowerCase(),
    passwordHash: `scrypt:${salt}:${key.toString('hex')}`,
  })
  res.status(201).end()
})
