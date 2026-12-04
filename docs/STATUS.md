# Status

The MVP is built. Every phase in `docs/changes/mvp/plan.md` is done and `npm test` passes. Success criterion 8 still needs your own walkthrough (see the end of this page).

## How to run Accountable

### Before the first run

Install these once:

- **Node.js 24 or later**: https://nodejs.org
- **uv**, which runs the Python backend: https://docs.astral.sh/uv/getting-started/installation/
- **Google Chrome**, only for `npm test`. The end-to-end tests use the Chrome installed on your computer, so `npm test` fails on a computer without it (concern 13).

The first `npm run dev` needs the internet to download packages. After that, Accountable needs no internet connection.

### The commands

Run them from the project folder.

| Command | What it does |
| --- | --- |
| `npm run dev` | Installs anything missing, starts the backend (`127.0.0.1:8000`) and the frontend, and prints the address to open: **http://127.0.0.1:5173**. Press Ctrl+C to stop. |
| `npm run seed` | Deletes all data and writes the sample data again. Works whether or not the app is running. |
| `npm test` | Runs the backend tests (pytest), the frontend tests (Vitest) and the end-to-end tests (Playwright, in Chrome), and fails if any fails. It uses its own database and ports, so it never touches your data and can run while `npm run dev` is running. |
| `npm run check` | Runs every check: formatting, lint, types, a secret scan (needs gitleaks: `brew install gitleaks` on Mac) and all the tests with coverage. `npm run check:quick` does the same without the end-to-end tests; `npm run format` fixes the formatting. |

Your data lives in `backend/data/accountable.db`, which git ignores. If the file is missing when the backend starts, it is created with the sample data.

## Done

- 2026-11-28: Refined the MVP's intent (now `docs/changes/mvp/intent.md`) after an interview: delete behaviour, required fields, stage probabilities, close dates on Won/Lost, optional links, timelines, sample data size and dashboard range.
- 2026-11-28: Wrote `docs/spec.md`: requirements and design for the MVP, with open concerns listed at the top.
- 2026-11-29: Made three mockups of the dashboard and pipeline in `docs/mockups/` (A Ledger, B Midnight band, C Today first), each with a screenshot beside its HTML. They share `shared/data.js` (sample figures, chart helpers) and `shared/mockup.css` (brand tokens).
- 2026-11-29: Chose the design direction: mockup D (`docs/mockups/d-final-*`), which is mockup B with mockup C's pipeline board and a new top-down funnel. Updated `docs/spec.md` (Design direction, R7, R8, Look and feel).
- 2026-11-29: Wrote the MVP's plan (now `docs/changes/mvp/plan.md`): files that change, seven build phases, risks, and the unit, end-to-end and manual proof.
- 2026-11-29: **Phase 1, scaffolding.** npm workspace and `pyproject.toml`; FastAPI with `/api/health`; Vite + React + TypeScript with the `/api` proxy; `scripts/dev.mjs` (install-if-missing, both servers, prints the address); brand tokens, bundled fonts, top bar and the eight routes; `npm test` running all three suites.
- 2026-11-29: **Phase 2, database and sample data.** Four tables with the one-link check constraint and indexes; `ACCOUNTABLE_DB` override; create-and-seed on first start; `seed.py` with a fixed random seed and dates relative to the seed day (15 organizations, 40 contacts, 40 deals, 110 activities plus every deal's stage history, 4 late deals, 15 follow-ups); `npm run seed` that deletes rows in one transaction, so it is safe while the app runs.
- 2026-11-29: **Phase 3, organizations, contacts and deals.** Validation with a message per field in the backend (Pydantic) and the forms (Zod); one `stage_rules` module used by create, edit and move; delete impact and deletes in one transaction; `DataTable` (TanStack Table) with search, sort and empty states; side-panel forms; confirm dialog with counts; contact status filter; global search in the top bar.
- 2026-11-29: **Phase 4, activities, timelines and record pages.** Activities API (stage changes read-only); organization, contact and deal timelines; `/follow-ups` grouped Overdue / Today / Next 7 days / Later; record pages with linked records, Log activity, and edit, delete and mark done on timeline entries.
- 2026-11-29: **Phase 5, pipeline board.** `POST /deals/{id}/move` with float positions and renumbering; dnd-kit board with drag overlay, drops anywhere in a column, keyboard drag (Space, arrows, Space) with spoken announcements; optimistic update with rollback and a message; instant totals; "+" per column; compact Won and Lost columns with "Show all".
- 2026-11-29: **Phase 6, dashboard.** All figures from one `/api/dashboard` call, computed on each load; Midnight panel with greeting, 12-month total, this month's figures and the Revenue / Deals line chart; three tiles; hand-drawn top-down funnel from stage history; won-and-lost bars; follow-ups with mark done and "All follow-ups"; recent activity.
- 2026-11-29: **Phase 7, end-to-end tests, checks and walkthrough.** Playwright specs for every success criterion; contrast check and fixes; 1024px check and fixes; clean-copy run of `npm run dev`; walkthrough in Chrome (below).
- 2026-11-30: Added a Testing section to `AGENTS.md` (`npm test` runs all three suites and fails if any fails). Ran it: all passing.
- 2026-11-30: Fixed the review findings (`docs/REVIEW.md`): a probability typed with a stage change is kept even when it equals the old one; the API refuses requests for any host but this computer (DNS rebinding); `.mcp.json` pins `@playwright/mcp`; removed a stray `course/for_agents/temp.txt`; AGENTS.md points to the brand skill and the review policy.
- 2026-11-30: Reorganized the docs for future changes. `docs/spec.md` now describes the whole product as it stands (problem statement, every requirement as built, design) and is the authority; the MVP's intent and plan moved to `docs/changes/mvp/`. AGENTS.md says to read the spec first and only the current branch's `docs/changes/<branch name>/` folder. `docs/REVIEW.md` flags code the spec doesn't describe. No code changed.
- 2026-11-30: Compared the dashboard and pipeline with mockup D at 1440px in Chrome through Playwright and fixed what differed: dashboard content width (1360px, as in the mockup), Pipeline icon (Lucide `Kanban`, in the nav and the Open pipeline tile), roomier nav tabs on wide screens, a smaller pipeline header title and figures, Won/Lost rows without gaps, and a plain drop area with no dashed border. Seed figures differ from the mockup's made-up ones, which is expected. `npm test` passes.
- 2026-12-02: **Harness: checks and hooks.** Added the `check`, `check:quick` and `format` scripts and `.gitleaks.toml` that the previous step's configs were missing. Fixed what the checks found: the four forms' `autoFocus` (an ESLint accessibility error) became a `data-autofocus` mark that the side panel focuses on open, so each form still starts in the same field. Frontend unit coverage went from 38% to 94% with page-level Vitest tests against a fake API built from captured seed responses. Added a lefthook pre-commit hook (format staged files, then lint, types, gitleaks), a Claude Code Stop hook that runs `npm run check:quick` and sends a failure back once per turn, and a Claude Code hook that blocks edits to `.env` files. Each hook was tested; see the Hooks section of `AGENTS.md`.
- 2026-12-03: **Harness: CI.** `.github/workflows/ci.yml` runs one job, `check`, on every push to any branch: it installs gitleaks and scans the repo first, then sets up Node 26 and uv and runs `npm run check` with the runner's own Google Chrome. On failure it uploads the Playwright HTML report and traces (Playwright writes the HTML report only when `CI` is set). No secrets are used. Not yet run on GitHub.
- 2026-12-05: **Dark mode** (`docs/changes/dark-mode/plan.md`). Every color moved into `tokens.css` (light values unchanged, proven pixel for pixel by `e2e/light-mode.spec.ts`), then a dark block, `lib/theme.ts`, the inline script in `index.html`, and `ThemeToggle` between the search box and "Add deal". Charts take their colors from classes in `global.css`, because Recharts writes colors as attributes. `tokens.css` and `global.css` are now linked from `index.html` after the script, so dev mode never paints unstyled before the mode is set. New tests: `theme`, `ThemeToggle`, `tokens` (both modes, every contrast pair), `noStrayColors`, `e2e/theme`, `e2e/light-mode`, and `e2e/docs-screenshots` (SC3, run only with `DOC_SCREENSHOTS=1`). Screenshots in `docs/changes/dark-mode/`. **Still open:** the `-linux` light-mode references (see below).
- 2026-12-05: **Dark mode: review fixes and harness.** Fixed the review (`docs/changes/dark-mode/review-2026-12-05.md`): `color-scheme` follows the mode, so date pickers, select menus and scrollbars are dark too; the won-and-lost hover band's outline is a token (`#CCCCCC` in light as before, transparent in dark). Added `docs/IMPROVE.md` and followed it: a test that every light-mode reference exists for both macOS and Linux (it fails until the Linux set is made, as CI would), an AGENTS.md rule that work isn't done if it can't pass on CI, an AGENTS.md rule to check UI colors in the computed style, and a Contrast pass in `docs/REVIEW.md`.

## Tests

`npm run check` on 5 Dec 2026: **98 pytest and 212 Vitest (94.5% statements, 84.6% branches) passing; 63 of 64 Playwright tests passing.** The one failure is on purpose: `light-mode.spec` finds the 13 Linux references missing, as CI would, until they're made (see Dark mode below). The 4 docs-screenshot tests are skipped unless `DOC_SCREENSHOTS=1`, with formatting, lint, types and gitleaks clean. Checked that a failing test makes `npm test` exit with code 1.

| Suite | Files |
| --- | --- |
| Backend (`backend/tests/`) | `test_validation`, `test_stage_rules`, `test_deletes`, `test_activities`, `test_timelines`, `test_positions`, `test_dashboard`, `test_lists`, `test_seed`, `test_startup`, `test_health`, `test_hosts` |
| Frontend (next to the code) | `money`, `dates`, `boardTotals`, `validation`, `theme`, `client`, `hooks`, `DataTable`, `ConfirmDialog`, `Combobox`, `SidePanel`, `ThemeToggle`, `DealForm`, `Funnel`, `Timeline`, `tokens`, `noStrayColors`, and page tests (`App`, `Dashboard`, `Pipeline`, `lists`, `records`) against the fake API |
| End to end (`e2e/`) | `start`, `organizations`, `contacts`, `deals`, `persistence`, `pipeline`, `activities`, `dashboard`, `theme`, `light-mode`, `docs-screenshots`. Every test fails on any browser console error. |

## Success criteria

| | Criterion | Where it is proven |
| --- | --- | --- |
| ✅ | 1. Start with one command and land on the dashboard with sample data on every screen | `start.spec`; clean-copy run of `npm run dev` on Mac |
| ✅ | 2. Add, search, sort, edit and delete organizations, contacts and deals; changes survive a refresh and a restart; the reset command brings back the sample data | `organizations`, `contacts`, `deals`, `persistence` specs |
| ✅ | 3. Contacts filter by status; record pages show linked records; deletes do what the dialog says | record specs, `test_deletes` |
| ✅ | 4. Drag changes stage and probability; drops anywhere in a column survive a refresh; totals change at once; "+" adds at that stage; late deals stand out | `pipeline.spec`, `test_positions`, `boardTotals.test` |
| ✅ | 5. Activities and stage changes on every timeline they belong to, newest first; Won or Lost sets the close date to today; follow-ups on the dashboard until done | `activities.spec`, `test_timelines`, `test_activities` |
| ✅ | 6. Dashboard figures match the data and follow a deal marked won or a new follow-up | `dashboard.spec`, `test_dashboard` |
| ✅ | 7. Sharp, on brand, with a line chart, a bar chart and a visual of the pipeline | compared with mockup D by eye (below) |
| ⏳ | 8. Someone has used it end to end in a real browser, with no console errors | agent walkthrough below; **yours is still to do** |

## Walkthrough record (SC8)

**29 Nov 2026, by the coding agent, in Chrome through Playwright, at 1280px and 1024px, console checked after each screen: no errors or warnings.**

- Dashboard: compared with `docs/mockups/d-final-dashboard.png`. Same layout and look: Midnight panel with greeting, total, this month's figures and line chart; three tiles; funnel and won/lost bars side by side; follow-ups in three columns; recent activity in two. Fixed during the walkthrough: the Won value overflowed the funnel's spout (funnel widened), and seeded follow-ups due in the future had their logged time clamped to "now", so recent activity showed a run of identical times (seed now logs them before today).
- Pipeline: compared with `docs/mockups/d-final-pipeline.png`. Same layout. Fixed: cards overflowed narrow columns; cards and compact rows now show the deal's own name when it starts with its organization's (the organization is on the line below, as in the mockup).
- Organizations, Contacts, Deals tables; add and edit forms with messages under fields; delete dialogs with counts; record pages and timelines; global search; All follow-ups.
- 1024px: fixed a horizontal scroll from the top bar (tighter tabs, icons hidden below 1200px) and from the 8-column deals table (tighter cells). The board fits at 1024px with narrower columns.
- Offline: fonts come from the app's own bundle and `start.spec` checks that no request leaves `127.0.0.1`.
- Clean copy: copied the project without `node_modules`, `.venv` or the database and ran `npm run dev`. It installed both sets of packages, created and seeded the database and printed the address.

**Still to do (you):** the intent asks for a person to use it end to end as a salesperson would. Please run `npm run dev`, open http://127.0.0.1:5173 in Chrome with the console open, go through every section and action, and add a line here when it's done. Windows and Linux haven't been tried; the scripts are plain Node with `uv run`, use no shell-only syntax and pass `shell: true` on Windows, but that's a read-through, not a run.

## Choices made during the build

Where the spec left room, or where building showed something it didn't say:

- **Contrast.** Two of the spec's "text" colors fell below 4.5:1 in places they're used: Cerulean text on the page background (4.4:1) and Raspberry text on its pale tint (4.45:1). They are darkened slightly to `#0B6E8F` and `#BF2449`. Muted text is Midnight at 76% (the spec's 65% gave 4.1:1) and faint text at 70%. The small "Late" and "Overdue" pills use the deeper Raspberry behind white text, since white on the bright Raspberry is 3.6:1 at 12px. The 14px bold Delete button keeps the bright Raspberry, as the spec allows.
- **Probability in an edit that changes stage.** The form shows the new stage's usual probability. If the person types one in the same edit, theirs is kept, even if it equals the old one; the form only sends a probability with a stage change when it was typed. The same rule the spec gives for close dates (concern 9).
- **A blank probability** restores the stage's usual probability.
- **Deals added straight into Won or Lost** get today as their close date if none is given.
- **Contact timelines** show activities on the contact and on deals where they're the main contact, but not those deals' stage changes. The spec lists stage changes for organization timelines only. Easy to change in `services/timelines.py`.
- **Won and Lost columns** show the total value of every deal in them (the mockup said "last 12 months"; the spec text says "total value"). Their "5 most recent" are the top 5 of the column, which is where a newly dropped deal lands.
- **Deleting from a record page** never refetches the deleted record. React Router finishes the move to the list as a transition, and on a slow machine (CI) the old page could redraw first and request its record again, getting a 404. `src/api/hooks.test.tsx` covers it.
- **Global search** in the top bar finds organizations, contacts and deals by name and opens them.
- **Tests beside `npm run dev`.** Vite 8 refuses a second dev server in the same project, so the end-to-end server runs with `--bypass-lock` and its own Vite cache folder.

## Dark mode: light-mode references and walkthrough

**Updating the light-mode references** (`e2e/light-mode.spec.ts-snapshots/`), only after a Chrome update changes pixels with no code change: check out the commit that added them, run `npx playwright test e2e/light-mode.spec.ts --update-snapshots`, look at the diff, and bring the new PNGs forward. Never remake them to hide a real light-mode change.

**The `-linux` set is not made yet.** The `-darwin` set was taken from the unchanged code on 5 Dec 2026. The plan makes the Linux set in Docker (Playwright's image with Google Chrome), but on this Apple-silicon Mac Docker runs amd64 under qemu, where Chrome crashes on launch. Turning on "Use Rosetta for x86_64/amd64 emulation" in Docker Desktop should fix it; the Linux set must then be made from the pre-change UI (a worktree at the reference commit with the new `e2e/` files copied in). Until then the light-mode test fails on CI for lack of references.

**Walkthrough, 5 Dec 2026, by the coding agent, in Chrome through Playwright at 1280px**, with the captured API: every section, the three record pages, the delete dialog, the Add deal panel with an open picker, global search results, the revenue chart tooltip, and a card being dragged on the board, in dark mode. Found and fixed: the toggle's icon was squeezed to 8px (its padding rule lost to `.btn`'s). Everything else reads well; dialogs are black on a darkened page with a shadow, as the spec says. Both modes at 1024px are covered by `start.spec`. **Still to do (you):** the same in your own Chrome, both modes, with the console open.

## Later ideas

- Run the end-to-end tests in parallel, each worker with its own servers and database.
- `httpx` with Starlette's test client gives a deprecation warning suggesting `httpx2`; switch when convenient.
- Keyboard users can open a card with Enter; a visible hint on focus might help.
