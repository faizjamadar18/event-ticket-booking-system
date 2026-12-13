import { mongo } from 'mongoose'
import { Event } from './models/event.js'
import { normalizeSlug, reservedEventSlugs } from './shared/routes.js'

export async function withUniqueSlug<T>(name: string, save: (slug: string) => Promise<T>): Promise<T> {
  const stem = normalizeSlug(name) || 'event'
  const base = reservedEventSlugs.has(stem) || /^[a-f0-9]{24}$/.test(stem) ? stem + '-event' : stem
  // Let the unique index arbitrate concurrent creates. Duplicate event codes must still fail.
  for (let n = 1; ; n++) {
    try {
      return await save(n === 1 ? base : base + '-' + n)
    } catch (error) {
      if (!(error instanceof mongo.MongoServerError && error.code === 11000 && error.keyPattern?.slug)) throw error
    }
  }
}

export async function backfillEventSlugs(): Promise<void> {
  const missing = { slug: { $exists: false } }
  const events = Event.find(missing).select('name').sort({ _id: 1 }).lean().cursor()
  for await (const event of events) {
    await withUniqueSlug(event.name, async slug =>
      Event.updateOne({ _id: event._id, ...missing }, { $set: { slug } })
    )
  }
}
