import { Schema, model } from 'mongoose'

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const userSchema = new Schema({
  _id: { type: String, required: true, trim: true, lowercase: true, match: emailPattern },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  sessionHash: String,
  expiresAt: Date,
}, { collection: 'users', versionKey: false })

export const User = model('User', userSchema)
