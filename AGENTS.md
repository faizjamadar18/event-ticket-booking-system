# Agent workflow

Use one TDD cycle per application-code implementation request. Non-production changes such as seed scripts, configuration, documentation and developer tooling can be made directly without tests or phase approvals. The user's prompt sets the scope; [docs/assessment.md](docs/assessment.md) supplies the applicable rules.

1. **Red.** Before writing implementation code, write all tests needed for the request in the relevant test files. Cover the expected outcomes, boundaries and rejection cases that apply. Run them together with Vitest, confirm failures identify the missing behavior, and present the whole set for one red-phase approval.
2. **Green.** Implement the requested behavior until the full set passes, then run `npm test` from the repository root.
3. **Refactor.** After the green commit, propose a refactor only when it offers a clear improvement. Explain what would change and why it is worthwhile. If the code is already clean, say so and move on. When refactoring, preserve behavior and rerun the full test suite.

After each application-code phase with changes, share the result and proposed commit message. If revisions are requested, make them and present the updated message for approval. For all changes, wait for approval before committing and pushing.

Before every handoff, run `npm run typecheck`, `npm test` and `npm run build` from the repository root. Type-check all project TypeScript files, including tests, seed scripts, configuration and developer tooling. Run the full test suite and both builds. Fix every error, including errors in non-production code, and rerun the checks. At a Red approval handoff, verify that the only failures are the intended failing assertions for the requested behavior.

Use imperative `type(scope): summary` subjects with optional scope. Mark test, implementation and refactor commits `(red)`, `(green)` and `(refactor)`. Keep the configured author. For AI-assisted commits, describe the assistance and leave two empty lines before the co-author trailers (one per tool). For Codex, use `Co-authored-by: Codex <codex@openai.com>`. Commit with `git commit --cleanup=verbatim -F <message-file>` and verify with `git log -1 --format=%B`.

Use the generated loopback database for persistence tests and limit cleanup to that database. Keep session records under [prompts/](prompts/README.md). At handoff, summarize the work and identify any plan item it completes. Tick only completed items in [docs/plan.md](docs/plan.md), then briefly explain what the next unchecked item involves.
