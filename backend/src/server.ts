import { MongoClient } from 'mongodb'
import { app } from './app.js'

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('Set MONGODB_URI in backend/.env')

const client = new MongoClient(uri)
try {
  await client.connect()
  app.locals.db = client.db()
  const server = app.listen(Number(process.env.PORT ?? 3000), () => {
    console.log('API listening on port', process.env.PORT ?? 3000)
  })
  const stop = () => server.close(() => { void client.close() })
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  server.once('error', async (error) => {
    console.error(error.message)
    await client.close()
    process.exitCode = 1
  })
} catch (error) {
  await client.close()
  throw error
}
