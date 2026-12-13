# Gather · Event Ticket Booking System

Gather is a responsive event booking app for the Incubyte TDD assessment. Attendees can find events, reserve tickets and cancel some or all of a booking. Organizers manage events and available seats.

[Live app](https://gatherxyz.vercel.app/) · [Demo attendee](https://gatherxyz.vercel.app/login?demo=user) · [Demo organizer](https://gatherxyz.vercel.app/login?demo=admin)

## Technology Stack

- **Frontend** — React, TypeScript, Vite and Tailwind CSS
- **Backend** — Node.js, TypeScript and Express
- **Database** — MongoDB Atlas with Mongoose
- **Testing** — Vitest, Supertest, React Testing Library and jsdom

## Local Setup

Use Node.js 24 and npm. Run the commands from the repository root.

1. Install both workspaces with `npm ci`.
2. Copy [backend/.env.example](backend/.env.example) to `backend/.env`. Set `MONGODB_URI` to your Atlas connection string, including the database name. Allow your IP in Atlas and use a database account with read/write access.
3. Start the API and frontend in separate terminals.

| Application | Command | Default address |
| --- | --- | --- |
| Express API | `npm run dev -w backend` | `http://localhost:3000` |
| React app | `npm run dev -w frontend` | [http://localhost:5173](http://localhost:5173) |

## Screenshots

### Find an event

| Landing page | Discover events | Search and filters |
| --- | --- | --- |
| [![Landing page](docs/screenshots/home.jpg)](docs/screenshots/home.jpg) | [![Discover events](docs/screenshots/discover.jpg)](docs/screenshots/discover.jpg) | [![Search and filters](docs/screenshots/filters.jpg)](docs/screenshots/filters.jpg) |

### Choose tickets

| Concert listings | Event details | Ticket selection |
| --- | --- | --- |
| [![Concert listings](docs/screenshots/category.jpg)](docs/screenshots/category.jpg) | [![Event details](docs/screenshots/event.jpg)](docs/screenshots/event.jpg) | [![Ticket selection](docs/screenshots/booking.jpg)](docs/screenshots/booking.jpg) |

### Manage bookings

| My bookings | Cancel tickets |
| --- | --- |
| [![My bookings](docs/screenshots/tickets.jpg)](docs/screenshots/tickets.jpg) | [![Cancel tickets](docs/screenshots/cancel.jpg)](docs/screenshots/cancel.jpg) |

### Organize events

| Manage events | Create an event | Edit details and seats |
| --- | --- | --- |
| [![Manage events](docs/screenshots/manage.jpg)](docs/screenshots/manage.jpg) | [![Create an event](docs/screenshots/create.jpg)](docs/screenshots/create.jpg) | [![Edit details and seats](docs/screenshots/edit.jpg)](docs/screenshots/edit.jpg) |

## Testing

All **200 tests passed** across both workspaces. The suites use Vitest, Supertest and React Testing Library to verify API behavior, booking rules and frontend interactions.

[Test report](docs/test-report.md) · [CI workflow](.github/workflows/ci.yml)

## My AI Usage

I used **OpenAI Codex** throughout the development of Gather, from project setup and frontend implementation to backend development, automated testing, debugging, refactoring and documentation.

### Development workflow

Incubyte’s [A Practical Approach to Test-Driven Development](https://blog.incubyte.co/blog/a-practical-approach-to-test-driven-development-beyond-red-green-refactor/) introduced me to the idea of integrating changes after Green and again after Refactor. I added a review before each commit and push. I also committed the failing tests separately so the assessment’s Red-Green-Refactor progression would be visible in Git history.

**Red → Review → Integrate → Green → Review → Integrate → Refactor → Review → Integrate**

- **Red** — I reviewed the failing tests to confirm they captured the intended behavior.
- **Green** — I asked Codex to implement the agreed behavior and run the full test suite.
- **Refactor** — I configured Codex through project-level instructions to automatically evaluate the implementation after Green integration and suggest only worthwhile improvements.
- **Review and Integrate** — After each phase, I reviewed the code changes, verified the expected behavior where applicable, and approved the changes for commit and push.

The detailed development workflow is documented in [AGENTS.md](AGENTS.md), while [docs/assessment.md](docs/assessment.md) outlines the assessment requirements. Together, they provide consistent project context across sessions and coding agents.

### Visual design and refinement

I worked with Codex through multiple rounds of visual feedback, refining typography, spacing, alignment, animations and responsive layouts. For example, I reviewed how the Gather wordmark aligned with navigation controls across different screen sizes and requested incremental adjustments until the interface felt consistent.

### How AI influenced my workflow

AI helped me identify problems that I hadn't considered, even when a feature appeared to be working correctly.

For example, I noticed that clicking on an event displayed its MongoDB ID in the URL. I asked Codex to replace it with a human-readable slug. Codex wrote tests to handle events with the same name and ensure that existing links continued to work. I reviewed and approved the tests before moving ahead with the implementation.

Once the feature was working, I thought it was complete. However, as part of the workflow I had configured, Codex automatically reviewed the implementation and pointed out that an event could end up sharing the same URL as a future page or category. I approved its suggestion to maintain a shared list of reserved URLs across the frontend and backend to prevent such conflicts.

This experience changed how I approached development. I started looking beyond whether a feature worked and paid more attention to how it might behave as the application evolved. AI helped me catch these gaps early and make more informed engineering decisions.

The [AI Conversation History](prompts/README.md) captures my interactions with Codex, while the [Implementation Plan](docs/plan.md) tracks the project's development milestones and progress.
