import request from 'supertest'
import { it } from 'vitest'
import { app } from '../src/app.js'

it('responds to an unknown route with HTTP 404', async () => {
  await request(app).get('/unknown-route').expect(404)
})
