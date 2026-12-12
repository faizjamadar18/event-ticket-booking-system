# Event Ticket Booking System

Gather is a full-stack event discovery and ticket booking platform built for the Incubyte TDD kata. Attendees can discover upcoming events, book tickets and manage their bookings, while administrators manage events and seat availability.

## Repository setup

| Directory | Purpose |
| --- | --- |
| `backend/` | Node.js and TypeScript REST API with Express, Mongoose and MongoDB Atlas |
| `frontend/` | React single-page app with HTML5, CSS3 and Tailwind |
| `docs/` | [Feature requirements and API contract](docs/assessment.md) |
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

## Try event management and discovery

To populate the configured database for a booking walkthrough, set `SEED_ADMIN_PASSWORD` in the git-ignored `backend/.env.seed`. The default login email is `organizer@example.test`; override it with `SEED_ADMIN_EMAIL` if needed. Run `npm run seed -w backend` from the repository root. Sign in using those credentials. The seed adds six events for next month, including a free run, a two-seat workshop, and a sold-out theatre performance. Rerunning it preserves existing accounts, event edits, bookings and seat counts.

Sign in and open the dashboard to browse upcoming events in start-time order. Combine name, venue or category with a date or ticket-price range. Date filters include both selected days in the browser's local time zone.

Registration creates an attendee. To grant admin access to an intended organizer, register the account first. In Atlas Data Explorer, find that account in the application's `users` collection by its normalized email in `_id`, set the string field `role` to `admin`, and refresh the dashboard. Only a trusted database operator should make this change.

As an admin, choose **Manage events** to see past and upcoming events. Create a future event, edit its details, or increase availability with **Add seats**. Event codes are normalized to uppercase and must be unique. Switch to **Browse events** to try the attendee filters. Deletion requires confirmation.

## Tests

For the event integration tests, the suite registers users and assigns the admin role inside its generated loopback database. Atlas credentials are only needed to run the development API.

Run `npm test` from the root for both Vitest suites. For backend persistence tests, start a separate MongoDB service on loopback port 27017. Vitest skips environment files and sets a fresh local database URI for each backend test file. The registration suite removes its generated database after the run. The smoke tests can run without a MongoDB service. To focus on one file, pass its workspace-relative path:

```sh
npm test -w backend -- test/app.test.ts
npm test -w frontend -- src/App.test.tsx
```

The event-management test run passed all 11 backend and 8 frontend tests. A separate Chrome check used two sessions against an isolated local database. An admin created, edited, increased availability for and deleted an event. An attendee on a mobile-sized screen browsed the same event, applied and cleared a filter, and saw the empty list after deletion. See [AGENTS.md](AGENTS.md) for the TDD workflow and build plan.

## My AI Usage
