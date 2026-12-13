import { randomBytes, scryptSync } from 'node:crypto'
import mongoose from 'mongoose'
import { connectDatabase } from '../src/database.js'
import { withUniqueSlug } from '../src/eventSlugs.js'
import { Event } from '../src/models/event.js'
import { User, emailPattern } from '../src/models/user.js'

// Each run seeds next month's calendar. Stable codes preserve existing bookings on reruns.
const calendar = [
  {
    code: 'JAZZ', name: 'Courtyard Jazz Quartet', category: 'Concert', venue: 'The Courtyard, Pune',
    day: 3, hour: 14, minutes: 90, ticketPrice: 450, seatsAvailable: 60, image: '/images/hero/concert.jpg',
    description: 'A local quartet plays two open-air sets of jazz standards and original compositions. Doors open 30 minutes before the first set.',
  },
  {
    code: 'PRINT', name: 'Linocut Printmaking Studio', category: 'Arts & Culture', venue: 'Paper House, Mumbai',
    day: 6, hour: 5, minutes: 180, ticketPrice: 750, seatsAvailable: 2, image: '/images/hero/talk.jpg',
    description: 'Sketch a design, carve a linoleum block and print your own set of postcards. All tools, paper and inks are included.',
  },
  {
    code: 'RUN', name: 'Riverfront Community 5K', category: 'Sports', venue: 'Riverfront Park, Ahmedabad',
    day: 9, hour: 1, minutes: 90, ticketPrice: 0, seatsAvailable: 100, image: '/images/hero/race.jpg',
    description: 'Meet at the park entrance for a guided warm-up and a flat 5 km route along the Sabarmati. Walkers and first-time runners are welcome.',
  },
  {
    code: 'STAGE', name: 'An Evening of One-Act Plays', category: 'Theatre', venue: 'Black Box Theatre, Bengaluru',
    day: 14, hour: 13, minutes: 120, ticketPrice: 350, seatsAvailable: 0, image: '/images/hero/performance.jpg',
    description: 'Three short plays explore the lives of neighbours in a Bengaluru apartment block. Stay for a conversation with the cast after the show.',
  },
  {
    code: 'CONF', name: 'Software Craft Conference', category: 'Conference', venue: 'Civic Auditorium, Hyderabad',
    day: 19, hour: 4, minutes: 480, ticketPrice: 1200, seatsAvailable: 80, image: '/images/hero/conference.jpg',
    description: 'Join practising engineers for talks on testing and software design followed by afternoon pair programming sessions. Bring a laptop.',
  },
  {
    code: 'WALK', name: 'Old City Architecture Walk', category: 'Arts & Culture', venue: 'Teen Darwaza, Ahmedabad',
    day: 23, hour: 2, minutes: 120, ticketPrice: 200, seatsAvailable: 16, image: '/images/hero/festival.jpg',
    description: 'Start at Teen Darwaza and follow a local architect through the old city to see carved timber homes, bird feeders and hidden courtyards.',
  },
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
  for (const { code, day, hour, minutes, ...details } of calendar) {
    const startsAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, day, hour))
    const eventCode = `DEMO-${code}-${startsAt.toISOString().slice(0, 7)}`
    const timeZone = 'Asia/Kolkata'
    const endsAt = new Date(startsAt.getTime() + minutes * 60_000)
    const existing = await withUniqueSlug(details.name, slug =>
      Event.findOneAndUpdate({ eventCode }, {
        $setOnInsert: { ...details, slug, startsAt, endsAt, timeZone },
      }, { upsert: true, returnDocument: 'before' }).exec()
    )
    if (!existing) {
      added++
      continue
    }

    // Complete older demos without resetting edited start times, prices or seat counts.
    existing.endsAt ??= new Date(existing.startsAt.getTime() + minutes * 60_000)
    existing.timeZone ??= timeZone
    existing.image ??= details.image
    existing.description ??= details.description
    if (existing.isModified()) await existing.save()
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
