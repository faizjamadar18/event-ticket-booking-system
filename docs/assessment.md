# Event Ticket Booking System requirements

## Technology requirements

- **Backend** — Build a REST API using Node.js/TypeScript with Express or NestJS, Python with Django or FastAPI, or Ruby with Rails.
- **Database** — Use persistent storage such as PostgreSQL, MongoDB or SQLite. An in-memory database alone is insufficient.
- **Frontend** — Build a responsive, visually appealing React single-page application with HTML5, CSS3 and Tailwind. Make the booking experience easy to use.

## API contract

All event and booking endpoints require token authentication. Registration and login are public.

| Method and path | Access | Outcome |
| --- | --- | --- |
| POST /api/auth/register | Public | Register a user |
| POST /api/auth/login | Public | Authenticate and issue a token |
| POST /api/events | Admin | Create an event |
| GET /api/events | Signed in | List all upcoming events |
| GET /api/events/search | Signed in | Search by name, venue, category, date range or price range |
| PUT /api/events/:id | Admin | Update event details |
| DELETE /api/events/:id | Admin | Delete an event |
| POST /api/events/:id/book | Signed in | Book the requested ticket count, e.g. `{"tickets":2}` |
| POST /api/events/:id/add-seats | Admin | Increase availability, e.g. `{"seats":50}` |
| GET /api/bookings/me | Signed in | List the caller's bookings |
| POST /api/bookings/:id/cancel | Booking owner | Cancel an eligible booking |

## Business rules

- An event has a unique ID, unique event code, name, venue, category, date and time, ticket price and available seat count. Reject duplicate codes on create and update with a clear error.
- Accept only whole ticket counts from one through the available seat count. Reject invalid requests with a clear error and preserve availability. Booking closes when the event starts.
- Each successful booking reduces availability by its ticket count. Persist the user, event, count, total price at booking time (ticket price multiplied by count), booking timestamp and status (confirmed or cancelled).
- Only the owner may cancel a confirmed booking before the event starts. Cancellation marks the booking cancelled and restores its tickets exactly once.

## Frontend requirements

- Provide registration and login forms. Display all upcoming events on a dashboard or homepage with search and filters.
- Each event lets the user choose a ticket count and use a **Book** button. Disable it for sold-out events and events that have started.
- Show the signed-in user's bookings on **My Bookings**. Provide a **Cancel** button for eligible bookings.
- Give admins controls to create, edit and delete events and add seats. Enforce permissions in the API as well.

## Engineering and submission requirements

- Write original, maintainable code with clear names, a consistent folder structure and meaningful comments. Follow SOLID principles.
- Use a fresh repository with a first commit dated after you received the assessment.
- Credit each AI tool as a co-author on the commits it assisted with. Preserve complete conversation records in `prompts/`.
- Include a project overview, local setup and run instructions for both applications, screenshots and a **My AI Usage** section in the root README.
- Submit the project and test report through a public GitHub repository or a verified Git bundle.
