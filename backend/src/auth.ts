import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { Router, type CookieOptions, type Request, type Response } from 'express'
import { MongoServerError, type Db } from 'mongodb'

type Account = { _id: string; passwordHash: string; sessionHash?: string; expiresAt?: Date }
const users = (req: Request) => (req.app.locals.db as Db).collection<Account>('users')
const deriveKey = promisify<string, string, number, Buffer>(scrypt)
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const cookie: CookieOptions = {
  httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api',
}
const lifetime = 24 * 60 * 60 * 1000

function newSession() {
  const token = randomBytes(32).toString('hex')
  return { token, record: { sessionHash: digest(token), expiresAt: new Date(Date.now() + lifetime) } }
}

function sessionFilter(req: Request) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/)?.[1]
  return token ? { sessionHash: digest(token), expiresAt: { $gt: new Date() } } : null
}

function credentials(req: Request, res: Response) {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Email and password are required' })
    return
  }
  return { email: email.trim().toLowerCase(), password }
}

export const auth = Router()
auth.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

auth.post('/register', async (req, res) => {
  const input = credentials(req, res)
  if (!input) return
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    res.status(400).json({ error: 'Enter a valid email address' })
    return
  }
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(input.password, salt, 64)
  const session = newSession()
  try {
    await users(req).insertOne({
      _id: input.email, passwordHash: `scrypt:${salt}:${key.toString('hex')}`, ...session.record,
    })
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000)) throw error
    res.status(409).json({ error: 'An account with this email already exists' })
    return
  }
  res.cookie('session', session.token, { ...cookie, maxAge: lifetime }).status(201).end()
})

auth.post('/login', async (req, res) => {
  const input = credentials(req, res)
  if (!input) return
  const account = await users(req).findOne({ _id: input.email })
  const [, salt, hash] = account?.passwordHash.split(':') ?? []
  const key = await deriveKey(input.password, salt ?? 'missing-account', 64)
  const expected = Buffer.from(hash ?? '', 'hex')
  if (!account || key.length !== expected.length || !timingSafeEqual(key, expected)) {
    res.status(401).json({ error: 'Invalid email or password' })
    return
  }
  const session = newSession()
  await users(req).updateOne({ _id: account._id }, { $set: session.record })
  res.cookie('session', session.token, { ...cookie, maxAge: lifetime }).status(200).end()
})

auth.get('/me', async (req, res) => {
  const filter = sessionFilter(req)
  const account = filter && await users(req).findOne(filter, { projection: { _id: 1 } })
  if (!account) {
    res.status(401).json({ error: 'Please log in' })
    return
  }
  res.json({ email: account._id })
})

auth.post('/logout', async (req, res) => {
  const filter = sessionFilter(req)
  if (filter) await users(req).updateOne(filter, { $unset: { sessionHash: '', expiresAt: '' } })
  res.clearCookie('session', cookie).status(204).end()
})
