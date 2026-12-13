import { Schema, model, type InferSchemaType } from 'mongoose'

const bookingSchema = new Schema({
  user: { type: String, required: true },
  tickets: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  remainingTickets: { type: Number, min: 0, validate: Number.isSafeInteger },
  totalPrice: { type: Number, required: true, min: 0 },
  bookedAt: { type: Date, required: true },
  status: { type: String, enum: ['confirmed', 'cancelled'], required: true },
})

const eventSchema = new Schema({
  eventCode: { type: String, required: true, trim: true, uppercase: true },
  slug: String,
  name: { type: String, required: true, trim: true },
  venue: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  startsAt: { type: Date, required: true },
  // The event API requires these fields on create and edit. Older events can lack them.
  endsAt: Date,
  timeZone: String,
  description: String,
  image: String,
  ticketPrice: { type: Number, required: true, min: 0, validate: Number.isFinite },
  seatsAvailable: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  bookings: { type: [bookingSchema], select: false, default: undefined },
}, { collection: 'events', versionKey: false })

eventSchema.index({ eventCode: 1 }, { unique: true })
// Existing databases can contain multiple events awaiting their first slug.
eventSchema.index({ slug: 1 }, { unique: true, sparse: true })

export type EventFields = InferSchemaType<typeof eventSchema>
export const Event = model('Event', eventSchema)
