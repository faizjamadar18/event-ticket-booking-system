# Event Ticket Booking System test report

All 200 tests passed on **13 December 2026**.

| Workspace | Test files | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Backend | 7 | 110 | 0 | 0 |
| Frontend | 8 | 90 | 0 | 0 |
| **Total** | **15** | **200** | **0** | **0** |

## Testing tools and environment

| Tool | Purpose |
| --- | --- |
| Node.js 24.22.2 | Runtime for both test suites |
| Vitest 4.1.12 | Test runner and assertion framework for both workspaces |
| Supertest | HTTP requests and response checks for API integration tests |
| MongoDB | Isolated local databases for persistence tests |
| React Testing Library | Component rendering and user interaction tests |
| jsdom | Browser-like DOM for frontend tests |
| `@vitest/coverage-v8` | Statement, branch, function and line coverage |

## What the suite verifies

- **Access** — Registration, login, protected routes and admin permissions.
- **Events** — Creating and editing events, rejecting duplicate codes, adding seats, deleting events and filtering listings.
- **Venue search** — Admin access, query validation, fallback to city results and error handling during provider outages.
- **Booking** — Ticket quantity limits, sold-out and past events, price calculation and seat counts when users compete for the last seats.
- **Cancellation** — Ownership and timing checks, partial cancellations and restoring seats only once when requests overlap.
- **User interactions** — Browsing categories, opening event details, completing forms and managing bookings.

## Code coverage

Coverage includes application TypeScript and TSX files under each workspace's `src/`, even those the tests never load. Test files are excluded.

| Workspace | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| Backend | 89.97% | 88.79% | 92.15% | 92.17% |
| Frontend | 68.91% | 61.16% | 79.27% | 71.50% |

The backend suite leaves server startup untested. Frontend gaps include animation logic, venue selection and search filters. Frontend visual behavior, responsive layouts and animations were validated through iterative manual testing and visual review across desktop and mobile viewports. Automated tests focused on functional behavior and user interactions. These results exclude manual checks and browser-based end-to-end testing.

## Reproduce the results

Use Node.js 24 with MongoDB running at `127.0.0.1:27017`. From the repository root, run the following commands.

```sh
npm ci
npm run coverage
```

The coverage command runs both suites with a 20-second timeout per test. Open `backend/coverage/index.html` and `frontend/coverage/index.html` for file-level results. Use `npm test` to run the suites without coverage.
