# Event Ticket Booking System implementation plan

Checked items track implementation progress. See the [assessment brief](assessment.md) for the API contract and feature requirements.

Throughout development, write meaningful tests first, make them pass, and refactor. Aim for high coverage, especially for backend business rules. Use descriptive commits that show the TDD sequence, credit AI assistance on each applicable commit, and keep the code original, readable and maintainable.

## 1. Establish the full-stack project

- [x] Initialize a dedicated Git repository for the kata.
- [x] Set up the Node.js, TypeScript and Express API with persistent MongoDB storage.
- [x] Set up the React single-page application with HTML5, CSS3 and Tailwind.
- [x] Set up continuous integration with GitHub Actions to automatically verify code quality, run tests and validate builds across both workspaces.

## 2. Authenticate users

- [x] Register and log in users through `POST /api/auth/register` and `POST /api/auth/login`.
- [x] Connect the registration and login forms to the API and issue a session token for protected requests.
- [x] Redirect authenticated users away from login and registration pages to prevent unintended account switching.

## 3. Manage and discover events

- [x] Store each event's unique ID, event code, name, venue, category, start date and time, ticket price and available seats. Reject duplicate codes on creation and update with a clear error.
- [x] Give admins API and UI controls to create, edit and delete events and add seats. Enforce admin access on `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` and `POST /api/events/:id/add-seats`.
- [x] Show signed-in users all upcoming events through `GET /api/events`. Connect dashboard filters to `GET /api/events/search` for name, venue, category, date range and price range.

## 4. Book tickets and view bookings

- [x] Implement protected `POST /api/events/:id/book`. Accept a whole ticket count from one through the available seats. Reject invalid counts and events that have started with a clear error, leaving availability unchanged.
- [x] On success, decrease available seats by the ticket count and save a confirmed booking with the user, event, count, booking time and total price calculated from the ticket price at booking time. Keep the record and seat count consistent across overlapping requests.
- [x] Add a ticket quantity selector and **Book** button to each event. Disable booking when the event is sold out or has started.
- [x] Implement protected `GET /api/bookings/me` and display the signed-in user's records on **My Bookings**.

## 5. Cancel a booking

- [x] Implement `POST /api/bookings/:id/cancel`. Only the owner can cancel a confirmed booking before the event starts.
- [x] Restore the selected number of seats and keep the remaining tickets confirmed under the same booking ID. Mark the booking cancelled when its final active ticket is cancelled.
- [x] Let the owner choose how many tickets to cancel on eligible bookings and show the updated active count, status and availability.

## 6. Extend the event form

- [x] Require and save start and end dates and times, a time zone, a description, a hero image and a venue selected through location search when creating or editing events. Use monthly calendars, 30-minute time slots and city names with GMT offsets. Disable past choices and require the end to follow the start.
- [x] Require a category dropdown when creating or editing an event. Limit the form and API to Concert, Conference, Sports, Theatre, Tech, AI, Food & Drink, Arts & Culture, Fitness, Wellness, Games and Family.

## 7. Refine the frontend experience

- [x] Deliver a consistent, responsive interface across authentication, event discovery, booking and admin workflows.
- [x] Integrate live event listings, category-based browsing and shareable event pages with optimized loading and navigation.

## 8. Deploy the application

- [x] Deploy the backend on Render and configure Vercel with API routing and client-side navigation support.
- [x] Verify the deployed application's authentication, event management and booking flows end to end.

## 9. Verify and submit

- [x] Check the complete application on desktop and mobile.
- [x] Run the final test suite and include its results in the [test report](test-report.md).
- [x] Document the project, local setup and run commands for both applications in the root README.
- [x] Add screenshots of the finished application and finalize **My AI Usage** with tools used, concrete examples and the candidate's reflection on their impact.
- [x] Archive every AI session under `prompts/` as an original export or public share link. If a tool cannot export or store history, include a complete verbatim copy and name the tool. Limit redactions to credentials, personal information and local paths.
- [x] Confirm the first commit postdates receipt of the assessment. Submit the public repository link or create, verify and submit a Git bundle containing all deliverables.
