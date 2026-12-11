# Event Ticket Booking System requirements

The system requires a REST API backed by a persistent database and a responsive, visually appealing React single-page application built with HTML5, CSS3 and Tailwind.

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

## Data and invariants

- An event has a unique ID, unique event code, name, venue, category, date and time, ticket price and available seat count. Reject duplicate codes on create and update with a clear error.
- Accept only whole ticket counts from one through the available seat count. Reject invalid requests with a clear error and preserve availability. Booking closes when the event starts.
- Each successful booking reduces availability by its ticket count. Persist the user, event, count, total price at booking time (ticket price multiplied by count), booking timestamp and status (confirmed or cancelled).
- Only the owner may cancel a confirmed booking before the event starts. Cancellation marks the booking cancelled and restores its tickets exactly once.

## Frontend acceptance

- Provide registration and login forms, an upcoming-events homepage, and event search and filters.
- Each event lets the user choose a ticket count and use a **Book** button. Disable it for sold-out events and events that have started.
- Show the signed-in user's bookings on **My Bookings**. Provide a **Cancel** button for eligible bookings.
- Give admins controls to create, edit and delete events and add seats. Enforce permissions in the API as well.

## Engineering requirements

- Write original, maintainable code with clear names, a clear folder structure and meaningful comments. Apply SOLID design principles.
- Write tests before implementation and aim for high coverage of meaningful behaviors. Frequent, descriptive Git commits must show the red-green-refactor progression, especially for backend logic.
- Credit AI assistance on each applicable commit, preserve complete session records and document how AI affected the work in the README's **My AI Usage** section.
