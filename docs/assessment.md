# Assessment brief

Sources are the [Event Ticket Booking System assessment](<Event Ticket Booking System Incubyte Assessment.pdf>) and [pre-placement FAQ](<Incubyte pre-placement talk FAQ.pdf>). The FAQ gives the deadline as **13 December at 10 PM** without specifying a time zone. Use the invitation email to resolve timing questions.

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
- Only the owner may cancel, and only before the start. Mark the booking cancelled and restore its tickets exactly once. Keep seat changes consistent with booking records, including when requests overlap.

## Frontend acceptance

- Provide registration and login forms, an upcoming-events homepage, and event search and filters.
- Each event lets the user choose a ticket count and book. Disable booking for sold-out events and events that have started.
- Show the signed-in user's bookings on My Bookings. Offer cancellation for eligible bookings.
- Give admins controls to create, edit and delete events and add seats. Enforce permissions in the API as well.
- Make the SPA responsive and visually appealing, with Luma as the project's design reference.

## Submission checklist

- Use a fresh repository whose first commit is dated after receipt of the assessment. Preserve the original commit history and the TDD progression.
- Complete the root README with the project explanation, local setup and run instructions for both applications, screenshots of the working UI, and **My AI Usage**. Prepare to discuss AI use and design trade-offs in the interview.
- Include a test report showing actual suite results and the complete session records specified in [prompts/](../prompts/README.md).
- Submit a public GitHub repository link or a Git bundle. For a bundle, commit all deliverables, run `git bundle create <your-full-name>.bundle --all` and `git bundle verify <your-full-name>.bundle` with the candidate's name substituted, then upload through the submission channel.
- A live deployment and CI/CD pipeline are optional enhancements.
