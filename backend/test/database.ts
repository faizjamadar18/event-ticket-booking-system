import mongoose from 'mongoose'
import { afterAll, beforeAll } from 'vitest'
import { connectDatabase } from '../src/database.js'

export function useTestDatabase() {
  const uri = process.env.MONGODB_URI ?? ''
  if (!/^mongodb:\/\/127\.0\.0\.1:27017\/event_test_[0-9a-f-]{36}$/.test(uri)) {
    throw new Error('Persistence tests require an isolated local database')
  }

  beforeAll(() => connectDatabase(uri, { serverSelectionTimeoutMS: 3000 }))
  afterAll(async () => {
    try {
      if (mongoose.connection.name === new URL(uri).pathname.slice(1) && mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase()
      }
    } finally {
      await mongoose.disconnect()
    }
  })
}
