import mongoose, { type ConnectOptions } from 'mongoose'
import { Event } from './models/event.js'
import { User } from './models/user.js'

export async function connectDatabase(uri: string, options?: ConnectOptions) {
  await mongoose.connect(uri, options)
  await Promise.all([User.init(), Event.init()])
}

export function isDuplicateKey(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 11000
}
