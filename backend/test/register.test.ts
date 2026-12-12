import { useTestDatabase } from './database.js'
import { User } from '../src/models/user.js'
import request from 'supertest'
import { expect, it } from 'vitest'
import { app } from '../src/app.js'

useTestDatabase()

it('creates an account for a visitor with a valid email and password', async () => {
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'visitor@example.com', password: 'a-test-password-123' })
    .expect(201)
})

it('rejects registering the same normalized email twice', async () => {
  const register = (email: string) => request(app).post('/api/auth/register')
    .send({ email, password: 'initial-password' })
  await register('Repeat@example.com').expect(201)
  await register(' repeat@example.com ').expect(409)
})

it('rejects an invalid registration email', async () => {
  await request(app).post('/api/auth/register')
    .send({ email: 'invalid', password: 'test-password' }).expect(400)
})

it('authenticates a new account immediately and ends the session on logout', async () => {
  const browser = request.agent(app)
  await browser.post('/api/auth/register')
    .send({ email: 'new@example.com', password: 'my-password' }).expect(201)
  await browser.get('/api/auth/me').expect(200, { email: 'new@example.com', role: 'user' })
  await browser.post('/api/auth/logout').expect(204)
  await browser.get('/api/auth/me').expect(401)
})

it.each([
  ['login', 'user'], ['register', 'user'], ['login', 'admin'], ['register', 'admin'],
])('blocks %s for a signed-in %s until logout without changing accounts', async (route, role) => {
  const browser = request.agent(app)
  const current = { email: `current-${role}-${route}@example.com`, password: 'current-password' }
  const other = { email: `other-${role}-${route}@example.com`, password: 'other-password' }
  if (route === 'login') await request(app).post('/api/auth/register').send(other).expect(201)
  await browser.post('/api/auth/register').send(current).expect(201)
  if (role === 'admin') await User.updateOne({ _id: current.email }, { $set: { role } })

  const path = '/api/auth/' + route
  const response = await browser.post(path).send(other).expect(409)
  expect(response.headers['set-cookie']).toBeUndefined()
  await browser.get('/api/auth/me').expect(200, { email: current.email, role })
  if (route === 'register') expect(await User.exists({ _id: other.email })).toBeNull()

  await browser.post('/api/auth/logout').expect(204)
  await browser.post(path).send(other).expect(route === 'login' ? 200 : 201)
  await browser.get('/api/auth/me').expect(200, { email: other.email, role: 'user' })
})

it.each(['login', 'register'])('allows %s with an expired admin session cookie', async route => {
  const browser = request.agent(app)
  const account = { email: `expired-${route}@example.com`, password: 'original' }
  await browser.post('/api/auth/register').send(account).expect(201)
  await User.updateOne({ _id: account.email }, { $set: { role: 'admin', expiresAt: new Date(0) } })
  await browser.get('/api/auth/me').expect(401)

  const login = route === 'login'
  const credentials = login ? account : { email: 'fresh@example.com', password: 'new-password' }
  await browser.post('/api/auth/' + route).send(credentials).expect(login ? 200 : 201)
  await browser.get('/api/auth/me').expect(200, { email: credentials.email, role: login ? 'admin' : 'user' })
})

it('logs in an existing account with its original password after a duplicate attempt', async () => {
  const credentials = { email: 'existing@example.com', password: 'original' }
  await request(app).post('/api/auth/register').send(credentials).expect(201)
  await request(app).post('/api/auth/register')
    .send({ ...credentials, password: 'different' }).expect(409)
  const browser = request.agent(app)
  await browser.post('/api/auth/login').send({ ...credentials, email: ' Existing@example.com ' }).expect(200)
  await browser.get('/api/auth/me').expect(200, { email: credentials.email, role: 'user' })
})

it('uses the role assigned by the database for the active session', async () => {
  const browser = request.agent(app)
  const email = 'organizer@example.com'
  await browser.post('/api/auth/register')
    .send({ email, password: 'test-password', role: 'admin' }).expect(201)
  await browser.get('/api/auth/me').expect(200, { email, role: 'user' })

  await User.updateOne({ _id: email }, { $set: { role: 'admin' } })
  await browser.get('/api/auth/me').expect(200, { email, role: 'admin' })
  await User.updateOne({ _id: email }, { $unset: { role: '' } })
  await browser.get('/api/auth/me').expect(200, { email, role: 'user' })
})

it('rejects incorrect credentials and requests without a valid session', async () => {
  const browser = request.agent(app)
  await request(app).post('/api/auth/register')
    .send({ email: 'known@example.com', password: 'correct' }).expect(201)
  for (const email of ['known@example.com', 'missing@example.com']) {
    await browser.post('/api/auth/login').send({ email, password: 'wrong' })
      .expect(401, { error: 'Invalid email or password' })
  }
  await browser.get('/api/auth/me').expect(401)
  await browser.get('/api/auth/me').set('Cookie', 'session=invalid').expect(401)
})
