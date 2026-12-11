import { expect, it } from 'vitest'
import { Event } from '../src/models/event.js'
import { User } from '../src/models/user.js'

it('validates account fields before persisting a user', async () => {
  const user = new User({ _id: 'invalid', role: 'organizer' })
  await expect(user.validate()).rejects.toMatchObject({
    errors: { _id: expect.anything(), role: expect.anything(), passwordHash: expect.anything() },
  })
})

it('validates event fields before persisting an event', async () => {
  const event = new Event({ eventCode: '  ', ticketPrice: -1, seatsAvailable: 1.5 })
  await expect(event.validate()).rejects.toMatchObject({
    errors: {
      eventCode: expect.anything(), name: expect.anything(), venue: expect.anything(),
      category: expect.anything(), startsAt: expect.anything(),
      ticketPrice: expect.anything(), seatsAvailable: expect.anything(),
    },
  })
})
