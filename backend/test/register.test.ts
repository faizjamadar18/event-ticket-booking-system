import { MongoClient } from 'mongodb'
import request from 'supertest'
import { afterAll, beforeAll, it } from 'vitest'
import { app } from '../src/app.js'

const uri = process.env.MONGODB_URI ?? ''
if (!/^mongodb:\/\/127\.0\.0\.1:27017\/event_test_[0-9a-f-]{36}$/.test(uri)) {
  throw new Error('Registration tests require an isolated local database')
}
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 })
const database = client.db()

beforeAll(async () => {
  await client.connect()
  await database.command({ ping: 1 })
  app.locals.db = database
})

afterAll(async () => {
  try {
    if (app.locals.db === database) await database.dropDatabase()
  } finally {
    delete app.locals.db
    await client.close()
  }
})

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
