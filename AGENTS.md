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

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md` to improve the harness.

## Where to find things

- `docs/spec.md`: the product as it stands today (read first)
- `docs/changes/<branch name>/`: the current change's `intent.md` and `plan.md`
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far, and how to run the app
- `docs/REVIEW.md`: the review policy every change is checked against
- `docs/IMPROVE.md`: how to improve the harness at Deploy, before the merge
- `docs/STANDARDS.md`: the coding standards all code must follow
- `.claude/skills/brand/SKILL.md`: the look (fonts, colors, tone), for UI work

For UI work, check every color or size you set in the browser's computed style or a screenshot, not only in the stylesheet. Libraries can override it (Recharts copies some colors into inline styles and fills in its own defaults, such as a `#ccc` outline), and an earlier rule with the same specificity, like `.btn`, can win.

Update `docs/STATUS.md` when you finish a piece of work

## Testing

- `npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, in the installed Google Chrome). It exits non-zero if any test fails.
- Run `npm test` before saying a piece of work is done, and fix failures until it passes.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.

## Checks

- `npm run check` runs every check and fails if any fails: Prettier and ESLint on the frontend, ruff format and ruff check on the backend (complexity at most 15 per function on both), tsc and ty, gitleaks across the repo (the git-ignored `.env` is allowed), then all the tests with unit test coverage of at least 80%.
- `npm run check:quick` is the same without the end-to-end tests. `npm run format` fixes the formatting.
- Run `npm run check` before saying a piece of work is done, and fix failures until it passes. Fix what a check finds; don't weaken a rule without asking.
- CI (`.github/workflows/ci.yml`) runs `npm run check` on Linux. Work that passes on your computer but can't pass there (files made for one platform only, timing that holds only on a fast machine) isn't done: say what's missing and why.

## Hooks

- Git pre-commit (lefthook, `lefthook.yml`, installed by `npm install`): formats the staged files, then runs lint, types and gitleaks on the staged changes. It needs gitleaks installed.
- Claude Code (`.claude/settings.json`, scripts in `.claude/hooks/`): when you finish a turn, `npm run check:quick` runs and any failure comes back to you to fix, once per turn. Edits to `.env` files are blocked: the person edits those themselves.
