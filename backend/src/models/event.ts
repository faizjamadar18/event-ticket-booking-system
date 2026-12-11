import { Schema, model, type InferSchemaType } from 'mongoose'

const eventSchema = new Schema({
  eventCode: { type: String, required: true, trim: true, uppercase: true },
  name: { type: String, required: true, trim: true },
  venue: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  startsAt: { type: Date, required: true },
  ticketPrice: { type: Number, required: true, min: 0, validate: Number.isFinite },
  seatsAvailable: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
}, { collection: 'events', versionKey: false })

eventSchema.index({ eventCode: 1 }, { unique: true })

export type EventFields = InferSchemaType<typeof eventSchema>
export const Event = model('Event', eventSchema)
