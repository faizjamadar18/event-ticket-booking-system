import { randomBytes, scryptSync } from 'node:crypto'
import mongoose from 'mongoose'
import { connectDatabase } from '../src/database.js'
import { Event } from '../src/models/event.js'
import { User, emailPattern } from '../src/models/user.js'

// Each run seeds next month's calendar. Stable codes preserve existing bookings on reruns.
const calendar = [
  { code: 'JAZZ', name: 'Courtyard Jazz Quartet', category: 'Concert', venue: 'The Courtyard, Pune', day: 3, hour: 14, ticketPrice: 450, seatsAvailable: 60 },
  { code: 'PRINT', name: 'Linocut Printmaking Studio', category: 'Workshop', venue: 'Paper House, Mumbai', day: 6, hour: 5, ticketPrice: 750, seatsAvailable: 2 },
  { code: 'RUN', name: 'Riverfront Community 5K', category: 'Sports', venue: 'Riverfront Park, Ahmedabad', day: 9, hour: 1, ticketPrice: 0, seatsAvailable: 100 },
  { code: 'STAGE', name: 'An Evening of One-Act Plays', category: 'Theatre', venue: 'Black Box Theatre, Bengaluru', day: 14, hour: 13, ticketPrice: 350, seatsAvailable: 0 },
  { code: 'CONF', name: 'Software Craft Conference', category: 'Conference', venue: 'Civic Auditorium, Hyderabad', day: 19, hour: 4, ticketPrice: 1200, seatsAvailable: 80 },
  { code: 'WALK', name: 'Old City Architecture Walk', category: 'Walking tour', venue: 'Teen Darwaza, Ahmedabad', day: 23, hour: 2, ticketPrice: 200, seatsAvailable: 16 },
]

class SeedConfigurationError extends Error {}

async function seed() {
  const uri = process.env.MONGODB_URI
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'organizer@example.test').trim().toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!uri || !password || !emailPattern.test(email)) {
    throw new SeedConfigurationError('Set MONGODB_URI, a valid seed admin email, and SEED_ADMIN_PASSWORD before seeding.')
  }
  await connectDatabase(uri)
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  const admin = await User.findOneAndUpdate({ _id: email }, {
    $setOnInsert: { role: 'admin', passwordHash: `scrypt:${salt}:${hash}` },
  }, { upsert: true, returnDocument: 'after' })
  if (admin.role !== 'admin') throw new SeedConfigurationError('Seed email belongs to an attendee. Choose another SEED_ADMIN_EMAIL.')

  const now = new Date()
  let added = 0
  for (const { code, day, hour, ...details } of calendar) {
    const startsAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, day, hour))
    const eventCode = `DEMO-${code}-${startsAt.toISOString().slice(0, 7)}`
    const result = await Event.updateOne({ eventCode }, { $setOnInsert: { ...details, startsAt } }, { upsert: true })
    added += result.upsertedCount
  }
  console.log(`Admin: ${email}. Added ${added} of ${calendar.length} demo events.`)
}

try {
  await seed()
} catch (error) {
  const message = error instanceof SeedConfigurationError
    ? error.message : 'Seeding failed. Check database connectivity and write permissions.'
  console.error(message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
