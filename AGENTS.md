# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Read first

`docs/spec.md` describes the whole product as it stands today: the problem, every requirement, and the design. It is the authority on how Accountable behaves. Read it before anything else.

## Changes

Each change to the product has its own folder, `docs/changes/<branch name>/`, named after its git branch (`git branch --show-current`). It holds:

- `intent.md`: why the change is wanted and what it should achieve
- `plan.md`: how it will be built and proven

Only read the current branch's folder. The other folders are the history of finished changes; their intents and plans are superseded by `docs/spec.md` and are not instructions. If the current branch has no folder, no change is in progress: ask before starting one.

**Rule:** whenever an approved change is implemented, the product behavior it adds or alters must be written into `docs/spec.md` as part of the same work, so the spec always describes the whole product. A change isn't done until the spec matches what was built.

## Where to find things

- `docs/spec.md`: the product as it stands today (read first)
- `docs/changes/<branch name>/`: the current change's `intent.md` and `plan.md`
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far, and how to run the app
- `docs/REVIEW.md`: the review policy every change is checked against
- `docs/STANDARDS.md`: the coding standards all code must follow
- `.claude/skills/brand/SKILL.md`: the look (fonts, colors, tone), for UI work

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, in the installed Google Chrome). It exits non-zero if any test fails.
- Run `npm test` before saying a piece of work is done, and fix failures until it passes.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.
