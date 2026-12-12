import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { Router, type CookieOptions, type NextFunction, type Request, type Response } from 'express'
import { isDuplicateKey } from './database.js'
import { User, emailPattern } from './models/user.js'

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

async function requireGuest(req: Request, res: Response, next: NextFunction) {
  const filter = sessionFilter(req)
  if (filter && await User.exists(filter)) {
    res.status(409).json({ error: 'Log out before signing in or creating another account.' })
    return
  }
  next()
}

auth.post('/register', requireGuest, async (req, res) => {
  const input = credentials(req, res)
  if (!input) return
  if (!emailPattern.test(input.email)) {
    res.status(400).json({ error: 'Enter a valid email address' })
    return
  }
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(input.password, salt, 64)
  const session = newSession()
  try {
    await User.create({
      _id: input.email, role: 'user', passwordHash: `scrypt:${salt}:${key.toString('hex')}`, ...session.record,
    })
  } catch (error) {
    if (!isDuplicateKey(error)) throw error
    res.status(409).json({ error: 'An account with this email already exists' })
    return
  }
  res.cookie('session', session.token, { ...cookie, maxAge: lifetime }).status(201).end()
})

auth.post('/login', requireGuest, async (req, res) => {
  const input = credentials(req, res)
  if (!input) return
  const account = await User.findOne({ _id: input.email })
  const [, salt, hash] = account?.passwordHash.split(':') ?? []
  const key = await deriveKey(input.password, salt ?? 'missing-account', 64)
  const expected = Buffer.from(hash ?? '', 'hex')
  if (!account || key.length !== expected.length || !timingSafeEqual(key, expected)) {
    res.status(401).json({ error: 'Invalid email or password' })
    return
  }
  const session = newSession()
  await User.updateOne({ _id: account._id }, { $set: session.record })
  res.cookie('session', session.token, { ...cookie, maxAge: lifetime }).status(200).end()
})

export async function requireSession(req: Request, res: Response, next: NextFunction) {
  res.set('Cache-Control', 'no-store')
  const filter = sessionFilter(req)
  const account = filter && await User.findOne(filter, { _id: 1, role: 1 })
  if (!account) {
    res.status(401).json({ error: 'Please log in' })
    return
  }
  res.locals.user = { email: account._id, role: account.role === 'admin' ? 'admin' : 'user' }
  next()
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  if (res.locals.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access is required' })
    return
  }
  next()
}

auth.get('/me', requireSession, (_req, res) => {
  res.json(res.locals.user)
})

auth.post('/logout', async (req, res) => {
  const filter = sessionFilter(req)
  if (filter) await User.updateOne(filter, { $unset: { sessionHash: '', expiresAt: '' } })
  res.clearCookie('session', cookie).status(204).end()
})
