import mongoose from 'mongoose'
import { app } from './app.js'
import { connectDatabase } from './database.js'

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('Set MONGODB_URI in backend/.env')

try {
  await connectDatabase(uri)
  const server = app.listen(Number(process.env.PORT ?? 3000), () => {
    console.log('API listening on port', process.env.PORT ?? 3000)
  })
  const stop = () => server.close(() => { void mongoose.disconnect() })
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  server.once('error', async (error) => {
    console.error(error.message)
    await mongoose.disconnect()
    process.exitCode = 1
  })
} catch (error) {
  await mongoose.disconnect()
  throw error
}
