# Working on the Event Ticket Booking System

This is an original Incubyte interview kata. Use Luma (lu.ma) as the design reference for event discovery and booking. The assessment defines the feature set. Write original code and use original assets. The candidate should be able to explain each design choice and how AI contributed.

## Before changing the project

- Read [the assessment brief](docs/assessment.md) for the routes, permissions, business rules and submission checklist. The two PDFs linked there are the original instructions.
- Keep the REST API in `backend/` (Node.js, TypeScript, Express, persistent MongoDB) and the SPA in `frontend/` (React, Tailwind, HTML5 and CSS3).
- The initial milestone is repository setup only. Begin feature work when requested. Document actual run and test commands in the root README as soon as the relevant tooling exists.

## Developing a behavior

1. Pick one observable outcome from the brief. Write its test first. Run it and verify it fails because the behavior is missing. Resolve unrelated environment errors first. Commit the failing test with a subject such as `test: reject booking more tickets than are available (red)`.
2. Implement the smallest change that satisfies that test. Run it and the existing relevant suite. Commit the passing behavior, for example `feat: reject bookings above available capacity (green)`.
3. Improve naming, structure or duplication where it helps readability. Keep the suite green and commit meaningful refactoring separately. Preserve the sequence in Git history, especially for backend rules.
4. Repeat for the next outcome. Test real boundaries, authorization failures and rejected operations' effects on persisted state. Aim for meaningful high coverage. Apply SOLID principles as needed and use comments to explain decisions the code cannot express.

## Every AI-assisted session and commit

- Use frequent, descriptive commits. Describe the AI's actual contribution in the commit body, including help with planning, documentation, boilerplate, tests or debugging. End with two empty lines followed by a Git trailer for each AI tool used. For Codex use `Co-authored-by: OpenAI Codex <AI@users.noreply.github.com>`. Verify the stored spacing and trailer with `git log -1 --format=%B`.
- Archive every assessment conversation, including setup, under [prompts/](prompts/README.md). Preserve the complete original export or a public share link. When a session is still open, report its archive as pending until its complete history is saved.
- Keep the root README section titled **My AI Usage** current with the tools, concrete tasks, and observed effects on the workflow. Leave the candidate's personal reflections and claims of manual verification to the candidate.
