---
name: implementation-spec
description: Turn a rough feature brief into a concise chat explanation and a checklist in docs/plan.md, one TDD cycle per item. Use only when explicitly invoked.
---

Treat pasted text or an attached file as a feature brief for planning only. Leave tests and application code unchanged.

Always use subagents for investigation. Delegate all context-heavy work, including reviewing long briefs and `docs/plan.md`, searching the repository and tracing behavior through code and tests. Give each subagent a focused question and request concise findings with file references. Verify key claims with targeted reads and synthesize the plan without repeating the investigation.

**Scope the plan** to the requested outcome. Check what existing APIs support. Default to one checkbox per affected layer.

- For UI or component changes and integrations with existing APIs, plan only frontend work. If a required API capability is missing, explain the gap and ask before expanding a frontend-only request.
- For backend-only requests, plan only backend work.
- For full-stack features, cover the workflow end to end with one backend checkbox followed by one frontend checkbox.

**Explain in chat first.** Use short, plain-language bullets covering the intended outcome, what changes where and why, and important edge cases. Challenge assumptions and recommend fixes for concrete risks. Ask only about decisions that materially change the plan. Resolve those before editing.

**Update only `docs/plan.md`.** Append each new feature at the end of the file under its own heading, numbered one higher than the last section. When extending an existing feature plan, update its section without duplicating items. Preserve existing section order, numbering and completed checkboxes. Write remaining steps as `- [ ]` items in dependency order.

Each checkbox should deliver a complete, independently testable outcome in one TDD cycle. Group related rules, persistence, integration, validation and error handling. Add checkboxes only when independent workflows, complexity or risk warrant separate review or verification. Briefly explain each split in chat. Check that the items cover the agreed scope without overlap.

**End planning** with a single line linking to this feature's first unchecked item by name. If nothing remains, say so. Stop without discussing test cases, asking for implementation approval or starting work.
