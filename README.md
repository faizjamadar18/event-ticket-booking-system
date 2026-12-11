# Event Ticket Booking System

A Luma-inspired event discovery and ticket booking project for the Incubyte TDD kata. The planned experience lets attendees find upcoming events, book tickets and manage bookings. Admins manage events and seat availability.

## Repository setup

| Directory | Purpose |
| --- | --- |
| `backend/` | Node.js and TypeScript REST API with Express, Mongoose and MongoDB Atlas |
| `frontend/` | React single-page app with HTML5, CSS3 and Tailwind |
| `docs/` | Original assessment, FAQ and [implementation requirements](docs/assessment.md) |
| `prompts/` | [Complete AI session records](prompts/README.md) |

## Local development

Install Node.js 24 and npm. From the repository root, run `npm ci` to install both workspaces from the shared lockfile.

1. Use a MongoDB Atlas cluster with a database user and network access for your development machine. For a fresh checkout, copy `backend/.env.example` to `backend/.env`. Replace the placeholders in `MONGODB_URI` with your Atlas database username, URL-encoded password and cluster hostname. Include the application database name in the URI. Keep this file private.
2. In one terminal, run `npm run dev -w backend`. The API connects to MongoDB before listening on port 3000 by default. Unregistered routes return 404.
3. In another terminal, run `npm run dev -w frontend`. Open the local URL Vite prints (normally http://localhost:5173).

Run `npm run build` from the root to compile the API and build the SPA. Run `npm start -w backend` to launch the compiled API. Vite writes the static frontend to `frontend/dist/`.

## Try authentication

Open the frontend and choose **Register**. A successful registration opens `/dashboard`. Refresh to check that the session persists, then log out and use **Login** with the same credentials. Visiting the dashboard while signed out redirects to login.

Vite proxies `/api` to port 3000. Set `API_PROXY_TARGET` in the frontend process environment if the backend listens elsewhere. For deployment, serve the frontend and API under the same HTTPS origin, route SPA paths to `index.html`, and set `NODE_ENV=production` for secure cookies. The HTTP-only session cookie expires after 24 hours. Logging in rotates the account's token and logging out revokes it.

## Tests

Run `npm test` from the root for both Vitest suites. For backend persistence tests, start a separate MongoDB service on loopback port 27017. Vitest skips environment files and sets a fresh local database URI for each backend test file. The registration suite removes its generated database after the run. The smoke tests can run without a MongoDB service. To focus on one file, pass its workspace-relative path:

```sh
npm test -w backend -- test/app.test.ts
npm test -w frontend -- src/App.test.tsx
```

The authentication test run passed all 7 backend and 5 frontend tests. A separate Chrome check against an isolated local database exercised registration, dashboard refresh, logout, direct navigation while signed out, and login. See [AGENTS.md](AGENTS.md) for the TDD workflow and build plan.

## My AI Usage

Codex migrated account and event persistence to Mongoose. The schemas in `backend/src/models/` use the existing collections and IDs. The API waits for the unique event-code index before listening. Two model tests cover schema validation alongside the existing HTTP tests.

Codex implemented and tested the authentication API, React pages and Vite proxy. The frontend tests used simulated API responses for redirects and errors. A browser check then exercised the same flow against Express and MongoDB with real session cookies. The complete flow is awaiting candidate review.

Codex standardized historical commit attribution while preserving each project snapshot and its TDD order. For future contributions, enable the shared message check with `git config --local core.hooksPath .githooks` and follow the commit examples in AGENTS.md.

OpenAI Codex read the assessment and FAQ, organized the repository, and drafted the requirements and contributor instructions. For this setup, AI helped translate the booking rules and submission requirements into a reference that future sessions can use. The original PDFs remain available to check that interpretation.

Codex also configured the npm workspaces and testing tools, wrote the smoke tests first, and wired up the Express and React entry points. Keeping database startup separate from the Express app made the HTTP smoke test runnable without a database service.

Codex updated the development instructions for Atlas, configured isolated test databases, and wrote the first registration test. Running it with an unusable application URI confirmed the test reached its HTTP assertion independently of Atlas.

Codex implemented the first successful registration case. The endpoint stores a salted scrypt password hash and uses the normalized email as the MongoDB document ID. The integration test exercised the change on its isolated database.
