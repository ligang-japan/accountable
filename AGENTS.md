# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `.claude/skills/brand/SKILL.md`: the look (fonts, colors, tone), for UI work
- `docs/REVIEW.md`: the review policy every change is checked against

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, in the installed Google Chrome). It exits non-zero if any test fails.
- Run `npm test` before saying a piece of work is done, and fix failures until it passes.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.
