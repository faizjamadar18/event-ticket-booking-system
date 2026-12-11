# Agent workflow

Use one TDD cycle per implementation request. The user's prompt sets the scope; [docs/assessment.md](docs/assessment.md) supplies the applicable rules.

1. **Red.** Before writing implementation code, write all tests needed for the request in the relevant test files. Cover the expected outcomes, boundaries and rejection cases that apply. Run them together with Vitest, confirm failures identify the missing behavior, and present the whole set for one red-phase approval.
2. **Green.** Implement the requested behavior until the full set passes, then run `npm test` from the repository root.
3. **Refactor.** When cleanup improves the code, preserve behavior and run the full suite again.

After each phase with changes, share the result and proposed commit message. Wait for approval before committing and pushing that phase. If revisions are requested, make them and present the updated message for approval.

Use imperative `type(scope): summary` subjects with optional scope. Mark test, implementation and refactor commits `(red)`, `(green)` and `(refactor)`. Keep the configured author. For AI-assisted commits, describe the assistance and leave two empty lines before the co-author trailers (one per tool). For Codex, use `Co-authored-by: Codex <codex@openai.com>`. Commit with `git commit --cleanup=verbatim -F <message-file>` and verify with `git log -1 --format=%B`.

Use the generated loopback database for persistence tests and limit cleanup to that database. Keep session records under [prompts/](prompts/README.md) and update **My AI Usage** in the README. At handoff, summarize the work and identify any plan item it completes. Tick only completed items in [docs/plan.md](docs/plan.md), then briefly explain what the next unchecked item involves.
