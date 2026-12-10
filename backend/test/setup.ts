import { randomUUID } from 'node:crypto'

// Each test file gets a fresh database, even when an Atlas URI is set in the shell.
process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/event_test_${randomUUID()}`
