# Plan: building the Accountable MVP

This plan turns `docs/spec.md` into a build. Requirement numbers (R1.1, R3.4 …) and concern numbers refer to the spec; success criteria (SC1–SC8) refer to `docs/intent.md`. If this plan and the spec disagree, the spec wins, and the intent wins over both.

## Files that change

Nearly everything is new. Only `.gitignore` and `docs/STATUS.md` already exist. `README.md` is the course's guide and is not touched.

### Root

| File | Change |
| --- | --- |
| `package.json` | New. npm workspace (`frontend`), scripts `dev`, `test`, `seed`, plus `test:backend`, `test:frontend`, `test:e2e`. Dev dependencies: `concurrently`, `@playwright/test`. |
| `package-lock.json` | New, generated. |
| `pyproject.toml`, `uv.lock` | New. Python 3.12; FastAPI, Uvicorn, SQLAlchemy 2, Pydantic 2; dev group pytest, httpx. |
| `scripts/dev.mjs` | New. Cross-platform Node script behind `npm run dev`: checks Node and uv, runs `npm install` / `uv sync` if needed (concern 4), then starts both servers with `concurrently` and prints the address. |
| `scripts/seed.mjs` | New. Runs `uv run python -m backend.app.seed`, so `npm run seed` works the same on every OS. |
| `playwright.config.ts` | New. `channel: 'chrome'`, spare ports, `webServer` that seeds a temp database and starts both servers, fail on console errors. |
| `.gitignore` | Edit. Add `backend/data/`, `node_modules/`, `.venv/`, `frontend/dist/`, `test-results/`, `playwright-report/`. |
| `docs/STATUS.md` | Edit after each phase; at the end: prerequisites (Node 24+, uv, Google Chrome for tests), the three commands, and the walkthrough record (SC8). |
| `docs/plan.md` | This file. |

### Backend (`backend/`)

| File | Change |
| --- | --- |
| `app/__init__.py` | New. |
| `app/main.py` | New. FastAPI app, `/api` prefix, startup creates and seeds the database if the file is new (R1.3), `/api/health`. |
| `app/config.py` | New. Database path from `ACCOUNTABLE_DB` env var, default `backend/data/accountable.db`. |
| `app/db.py` | New. Engine (foreign keys on, WAL), metadata, the four tables, check constraint, indexes. |
| `app/constants.py` | New. Stages, open/closed sets, usual probabilities (R3.1), activity types, contact statuses. |
| `app/schemas.py` | New. Pydantic create/update/response models with trimming and per-field errors (R2). |
| `app/dates.py` | New. `today()` helper that honours the `today` query parameter, local time throughout (concern 11). |
| `app/services/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | New. CRUD, delete-impact counts and deletes in one transaction (R4), list aggregates. |
| `app/services/stage_rules.py` | New. Stage change: probability, close date, stage-change activity, all in one transaction (R3.3–R3.9). |
| `app/services/positions.py` | New. Card ordering: midpoints, ends, renumber when the gap is under 1e-6. |
| `app/services/timelines.py` | New. Organization, contact and deal timelines (R6.1–R6.3). |
| `app/services/dashboard.py` | New. Every dashboard figure (R8), including the funnel from stage history (concern 5) and the greeting fact. |
| `app/routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `follow_ups.py`, `dashboard.py` | New. Thin routers over the services; the API table in the spec. |
| `app/seed.py` | New. Fixed random seed, dates relative to seed day (concern 14), stage histories, counts from the spec; `python -m` entry point that wipes and reseeds (R1.4). |
| `tests/conftest.py` | New. Temp database per test, TestClient, small hand-made fixtures, fixed `today`. |
| `tests/test_*.py` | New. See Proof. |

### Frontend (`frontend/`)

| File | Change |
| --- | --- |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | New. Vite + React + TS; `/api` proxy to the backend port (from env so e2e can use spare ports); Vitest config. |
| `src/main.tsx`, `src/App.tsx` | New. Query client, router, the eight routes. |
| `src/styles/tokens.css`, `src/styles/global.css` | New. Brand tokens from the spec, `@fontsource` imports, base type scale. |
| `src/lib/money.ts`, `dates.ts`, `stages.ts` | New. `$48,000` / `$48k` / `$1.2M`; "Today 14:20" / "3 Mar 2026"; stage order, colors, probabilities. |
| `src/lib/boardTotals.ts` | New. Board and column totals for the instant update (R7.4). |
| `src/lib/validation.ts` | New. Zod schemas matching the backend rules (R2.3). |
| `src/api/client.ts`, `src/api/types.ts`, `src/api/hooks.ts` | New. Typed fetch, error mapping to fields, TanStack Query hooks and the invalidation map. |
| `src/components/TopBar.tsx` | New. Wordmark, five tabs, search, "Add deal". |
| `src/components/DataTable.tsx` | New. TanStack Table: search, sort arrows, row actions, empty states (R5). |
| `src/components/SidePanel.tsx`, `ConfirmDialog.tsx` | New. Radix dialog wrappers; confirm loads delete-impact (R4.1). |
| `src/components/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | New. React Hook Form + Zod; searchable pickers. |
| `src/components/Timeline.tsx`, `StageTag.tsx`, `StatusTag.tsx`, `LateTag.tsx`, `Money.tsx`, `ProbabilityRing.tsx`, `Toast.tsx` | New. |
| `src/components/charts/RevenueLine.tsx`, `WonLostBars.tsx`, `StageSplitBar.tsx`, `Funnel.tsx` | New. Recharts for line and bars; hand-drawn SVG funnel. |
| `src/pages/Dashboard.tsx`, `Organizations.tsx`, `OrganizationPage.tsx`, `Contacts.tsx`, `ContactPage.tsx`, `Deals.tsx`, `DealPage.tsx`, `Pipeline.tsx` | New. |
| `src/pages/pipeline/Column.tsx`, `ClosedColumn.tsx`, `DealCard.tsx` | New. dnd-kit sortable columns, drag overlay, keyboard sensor. |
| `src/**/*.test.ts(x)` | New. See Proof. |

### End to end (`e2e/`)

| File | Change |
| --- | --- |
| `e2e/fixtures.ts` | New. Fails any test on a console error or page error; reseeds before each spec file. |
| `e2e/*.spec.ts` | New. See Proof. |

## Order of work

Each phase ends with its tests passing, a commit, and a line in `docs/STATUS.md`. A phase doesn't start until the one before is green.

### Phase 1: Scaffolding

1. Root `package.json` with the workspace, `pyproject.toml`, `uv sync`.
2. FastAPI app with `/api/health`; Vite React app with the `/api` proxy.
3. `scripts/dev.mjs`: install-if-missing, start both, print the address (R1.1).
4. Tokens, bundled fonts, top bar and empty pages for all eight routes.
5. `npm test` wired to all three runners, each with one trivial test, including a Playwright test that opens `/` and sees the top bar.

*Done when* `npm run dev` on a clean clone opens the shell with fonts loaded offline, and `npm test` passes.

### Phase 2: Database and sample data

1. `db.py` tables, check constraint, indexes; `ACCOUNTABLE_DB` override.
2. Create-and-seed on first start (R1.3).
3. `seed.py` with every count and spread in the spec's Sample data section, including stage histories and hand-set probabilities.
4. `npm run seed` (R1.4), safe while the app is running: it deletes rows inside a transaction rather than deleting the file.

*Done when* the seed tests pass and a reseed while the dev server runs leaves it working.

### Phase 3: Organizations, contacts and deals

Backend first, then frontend, one record type at a time (organizations → contacts → deals).

1. Schemas and validation (R2), services, routers, delete-impact and deletes (R4.1–R4.4).
2. Stage rules for create and edit (R3.1–R3.3, R3.5–R3.9), including concerns 8 and 9. The stage-change activity (R3.4) is written here, even though timelines come later.
3. `DataTable`, side-panel forms, `ConfirmDialog`, the three list pages with the contact status filter (R5).
4. Money, date and stage formatting; Late tag.

*Done when* SC2 and the list half of SC3 work by hand and in tests.

### Phase 4: Activities, timelines and record pages

1. Activities API: create, edit, delete, mark done; refuse `stage_change` (R4.5, concern 6); exactly one of contact or deal (concern 7).
2. Timeline services for organization, contact and deal (R6.1–R6.3), including deal activities on the main contact's timeline.
3. `/follow-ups` grouped Overdue / Today / Next 7 days / Later.
4. Record pages with details, linked records, Log activity, and timeline entry actions (R6).

*Done when* SC3 and SC5 work.

### Phase 5: Pipeline board

1. `POST /deals/{id}/move` with positions and renumbering, through the same stage rules.
2. Board layout: four open columns, narrower Won and Lost with drop areas, compact rows and "Show all" (R7.1, R7.1a).
3. dnd-kit drag across and within columns, the card staying where dropped (R7.2), drag overlay, keyboard drag (R7.7).
4. Optimistic update with rollback and message (R7.3); instant totals from `boardTotals.ts` (R7.4).
5. "+" in each header opens the deal form at that stage (R7.5); card click opens the deal (R7.6).

*Done when* SC4 works, including a drop in the middle of a column surviving a refresh.

### Phase 6: Dashboard

1. `dashboard.py`: headline figures, 12-month series with zero months (R8.9), won/lost bars, funnel from history, open split, recent activity, follow-ups, greeting fact.
2. Midnight panel with line chart and Revenue / Deals toggle; three tiles; funnel and won/lost panels; follow-ups with mark done; recent activity (R8.1–R8.7).
3. Invalidate the dashboard query on every change (R8.8).
4. Compare against `docs/mockups/d-final-dashboard.png` by eye.

*Done when* SC6 works and the dashboard matches mockup D.

### Phase 7: End-to-end tests, walkthrough and status

1. Fill out the Playwright specs in Proof, one per success criterion.
2. Check brand contrast and the 1024px minimum width.
3. Run `npm run dev` from a clean clone on Mac, and if possible on Windows and Linux (or check the scripts for path and shell assumptions).
4. Full walkthrough in Chrome as a salesperson: every section, every action, every screen by eye, console open (SC8). Fix what it finds.
5. Final `docs/STATUS.md`: how to run, prerequisites, the Chrome note (concern 13), walkthrough record.

*Done when* `npm test` passes, the walkthrough is recorded, and every success criterion is ticked off in `STATUS.md`.

## Risks

| Risk | Why it matters | What we do |
| --- | --- | --- |
| Drag and drop edge cases | Dropping between cards, into empty or collapsed Won/Lost columns, and the optimistic update racing a refetch can put a card in the wrong place or make it jump back. | Server is the source of truth for `position`; the client sends `before_id`/`after_id`, not numbers. Cancel in-flight board queries before the optimistic update. E2E tests drop top, middle and bottom, within and across columns, and refresh. |
| Float positions drift | Repeated midpoint drops shrink gaps until floats collide. | Renumber the column when a gap is under 1e-6, in the same transaction; unit test with 60 repeated drops into the same gap. |
| Stage rules applied by more than one route | Edit form, board move and create could each set probability or close date differently. | One `stage_rules` function used by every route, in one transaction (R3.9); tests hit each route with the same cases. |
| Funnel from stage history | Wrong counting for Lost deals or deals that skipped stages gives a funnel that doesn't match the data. | Rule from concern 5 written as a pure function and tested on hand-made histories, including skipped and reversed stages. Seed always writes a history. |
| "Today", time zones and month edges | Late, overdue and month charts can flip near midnight or on the 1st, and seed dates are relative, so tests could pass one day and fail the next. | Local time throughout (concern 11); every date rule takes `today`; backend tests pass a fixed `today`; e2e tests assert on relationships (counts that change) rather than fixed figures from the seed. |
| One command on three operating systems | Shell syntax, path separators, `uv` not on PATH and Windows file locks on SQLite break `npm run dev` or `npm run seed`. | Node scripts instead of shell one-liners; `uv run` for Python; clear message if Node or uv is missing; reseed by deleting rows, not the file. |
| Offline use | Google Fonts, CDN scripts or a chart library fetching assets would break with no internet (R1.6). | Fonts from `@fontsource`; no CDN links; walkthrough includes a run with networking off and the network tab checked. |
| Tests touching real data | A misconfigured test could wipe `backend/data/accountable.db`. | `ACCOUNTABLE_DB` is required by the test setup and pointed at a temp folder; the seed refuses to run against the default path when `NODE_ENV=test` or under pytest without the variable set. |
| Chrome missing | `npm test` fails on a machine without Chrome (concern 13). | Documented in `STATUS.md`; Playwright prints a clear error. |
| Console errors failing e2e | React key warnings, Recharts size warnings or 404 favicons make every e2e test fail. | Console-error fixture from Phase 1, so they're caught as they appear, not all at the end. |
| Brand contrast and look | Bright brand colors fail contrast; a generic look misses SC7. | Text variants from the spec only; brand skill for UI work; screen-by-screen comparison with mockup D. |
| Scope creep | Out-of-scope items (R9) or extra polish delay the core. | Each phase has a "done when"; anything outside R1–R8 goes in `STATUS.md` as a later idea. |

## Proof

`npm test` runs pytest, Vitest and Playwright in turn and fails if any fails. The final proof is the walkthrough (SC8), which tests can't replace.

### Backend unit tests (pytest, `backend/tests/`)

- `test_validation.py` (R2): required fields blank after trimming are rejected per field; email format; status and stage enums; value ≥ 0 and whole; probability 0–100; deal requires an organization on create but can be saved without one once cleared (concern 8); a deal with an organization can't clear it.
- `test_stage_rules.py` (R3): new deal takes the usual probability unless one is given; a hand-set probability is kept on edits that don't change stage and replaced when the stage changes; each stage change writes "Moved from X to Y"; moving to Won or Lost sets close date to `today`, unless the same edit sets it by hand; moving back to open keeps the close date; the same results through PATCH and `/move`; late is open and close date before `today`, and never for no close date; expected revenue = value × probability, counted for open deals only.
- `test_deletes.py` (R4): delete-impact counts for each type; deleting an organization keeps its contacts and deals with no organization; deleting a contact keeps their deals with no main contact and deletes the contact's activities; deleting a deal deletes its activities and stage changes; each delete is all-or-nothing.
- `test_activities.py`: exactly one of contact or deal; `stage_change` can't be created, edited or deleted by hand; mark done; follow-up grouping into Overdue / Today / Next 7 days / Later around a fixed `today`.
- `test_timelines.py` (R6): newest first; organization timeline combines its contacts' and deals' activities and stage changes; a deal's activities show on its main contact's timeline, and move when the main contact changes.
- `test_positions.py`: drop at top, bottom, between two cards, into an empty column; new deals go to the top; renumbering after repeated drops keeps the order.
- `test_dashboard.py` (R8) against a small hand-made dataset and fixed `today`: 12 months ending with the current month; deals counted by close-date month; empty months are zero; revenue won this month and the change from last month; won/lost totals; open pipeline value, expected revenue and late count; funnel values for a deal that skipped stages, a Lost deal and a reopened deal; open value split by stage (R8.5); a deal with no close date is left out of the monthly charts and is never late (concern 10); greeting picks "best month" only when it is; recent activity is the latest 10, stage changes included (R8.6).
- `test_lists.py` (R5): organization list counts and open value; contact list filtered by status; deal list includes `is_late` and `expected_revenue`; each list returns every row, unpaginated (R5.8), with the fields its table's columns need (R5.5); every record has `id`, `created_at` and `updated_at`, and `updated_at` changes on edit (R2.1).
- `test_seed.py`: about 15 organizations, 40 contacts, 40 deals, 100+ activities; every status and stage present; values within $5,000–$150,000; 4 late deals; follow-ups overdue, due today and in the next 7 days; every deal has a history ending in its stage; same names and amounts on two runs; reseed replaces all data.
- `test_startup.py` (R1.3): a missing database file is created and seeded on startup; an existing one is left alone.

### Frontend unit tests (Vitest, next to the code in `frontend/src/`)

- `money.test.ts`: `$48,000`, `$0`, `$48k`, `$1.2M`, rounding.
- `dates.test.ts`: "Today 14:20", "Yesterday", "3 Mar 2026"; overdue and due-today states.
- `boardTotals.test.ts`: board and column totals and expected revenue before and after a card moves between open columns, into Won or Lost, and back.
- `validation.test.ts`: the Zod schemas reject and accept the same cases as the backend tests.
- `DataTable.test.tsx`: search across text columns, case-insensitive; sort asc and desc with the arrow; empty and no-match states with "Clear search".
- `ConfirmDialog.test.tsx`: shows the message with counts from delete-impact.
- `DealForm.test.tsx`: stage change in the form updates the shown probability; "No organization" for a deal that lost it.
- `Funnel.test.tsx`: five segments in order, widths proportional to value, "moved on" shares.
- `Timeline.test.tsx` (R6.5): type icon, description, time, linked record when shown elsewhere, follow-up state (due, overdue, done); no edit or delete on stage changes.

### End-to-end tests (Playwright, `e2e/`)

Each runs against a fresh seeded test database on spare ports and fails on any console error.

- `start.spec.ts` (SC1): `/` lands on the Dashboard; every section shows sample data; no requests leave localhost.
- `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` (SC2, SC3): add, search, sort, edit and delete from the table; validation messages under fields; the delete dialog's wording and counts; linked records afterwards show "No organization" / "No contact" or are gone; changes still there after a reload; the table shows the spec's columns (R5.5); clicking a name opens the record page (R5.4), where Edit and Delete work as in the table (R6.6). Contacts: filter by each status with counts.
- `persistence.spec.ts` (SC2, R1.4–R1.5): make a change, restart the backend, see the change; run the seed command, see the sample data back.
- `pipeline.spec.ts` (SC4): drag a card to another column, check stage and probability on the deals list; drop in the middle of a column and at the top of its own column, reload, same place; board and column totals change at once; "+" adds a deal at that stage; late cards tinted; Won and Lost show their 5 most recent deals as compact rows and "Show all" expands them (R7.1a); keyboard drag; a failed save rolls back (route intercept).
- `activities.spec.ts` (SC5): log an activity with a follow-up on a contact and on a deal; see it newest first on the record, the organization and the deal's main contact; stage-change entry appears after a move; edit, delete and mark done; marking a deal Won sets its close date to today.
- `dashboard.spec.ts` (SC6): mark a deal Won and see revenue won and deals won go up; add a follow-up due today and see it under Today; mark it done and see it leave; line chart toggle; the three charts render.

### Manual walkthrough (SC7, SC8)

Done in Chrome before the MVP is called done, recorded in `docs/STATUS.md`: every section and action above as a salesperson would, every screen checked by eye against mockup D and the brand, console and network tabs open with no errors and no outside requests, at 1280px and 1024px wide.

### Coverage

Every requirement and concern in `docs/spec.md`, the phase that delivers it, and the tests that prove it. To re-check after the spec changes, list the spec's IDs with `grep -oE '^- R[0-9]+\.[0-9]+a?' docs/spec.md` and confirm each one has a row here.

| ID | Phase | Proof |
| --- | --- | --- |
| R1.1 | 1 | clean-clone run (Phase 7), `start.spec` |
| R1.2 | 1 | `start.spec` |
| R1.3 | 2 | `test_startup` |
| R1.4 | 2 | `test_seed`, `persistence.spec` |
| R1.5 | 3 | `persistence.spec` |
| R1.6 | 1, 7 | `start.spec` (no outside requests), offline walkthrough |
| R2.1 | 2 | `test_lists` |
| R2.2 | 3 | `test_validation` |
| R2.3 | 3 | `test_validation`, `validation.test`, record specs |
| R3.1 | 3 | `test_stage_rules` |
| R3.2 | 3 | `test_stage_rules` |
| R3.3 | 3 | `test_stage_rules`, `DealForm.test`, `pipeline.spec` |
| R3.4 | 3 | `test_stage_rules`, `activities.spec` |
| R3.5 | 3 | `test_stage_rules`, `activities.spec` |
| R3.6 | 3 | `test_stage_rules` |
| R3.7 | 3 | `test_stage_rules`, `deals.spec`, `pipeline.spec` |
| R3.8 | 3, 5 | `test_stage_rules`, `boardTotals.test` |
| R3.9 | 3, 5 | `test_stage_rules` (same cases through PATCH and `/move`) |
| R4.1 | 3 | `test_deletes`, `ConfirmDialog.test`, record specs |
| R4.2 | 3 | `test_deletes`, `organizations.spec` |
| R4.3 | 3 | `test_deletes`, `contacts.spec` |
| R4.4 | 3 | `test_deletes`, `deals.spec` |
| R4.5 | 4 | `test_activities`, `Timeline.test`, `activities.spec` |
| R5.1 | 3 | `DataTable.test`, record specs |
| R5.2 | 3 | `DataTable.test`, record specs |
| R5.3 | 3 | record specs |
| R5.4 | 3 | record specs |
| R5.5 | 3 | `test_lists`, record specs |
| R5.6 | 3 | record specs |
| R5.7 | 3 | `DataTable.test` |
| R5.8 | 3 | `test_lists` |
| R6.1 | 4 | `test_timelines`, `activities.spec` |
| R6.2 | 4 | `test_timelines`, `activities.spec` |
| R6.3 | 4 | `test_timelines`, `activities.spec` |
| R6.4 | 4 | `test_activities`, `activities.spec` |
| R6.5 | 4 | `Timeline.test`, `dates.test` |
| R6.6 | 4 | record specs |
| R7.1 | 5 | `pipeline.spec`, walkthrough |
| R7.1a | 5 | `pipeline.spec` |
| R7.2 | 5 | `test_positions`, `pipeline.spec` |
| R7.3 | 5 | `pipeline.spec` (route intercept) |
| R7.4 | 5 | `boardTotals.test`, `pipeline.spec` |
| R7.5 | 5 | `pipeline.spec` |
| R7.6 | 5 | `pipeline.spec` |
| R7.7 | 5 | `pipeline.spec` |
| R8.1 | 6 | `test_dashboard`, `dashboard.spec` |
| R8.1a | 6 | `test_dashboard` |
| R8.2 | 6 | `test_dashboard`, `dashboard.spec` (toggle) |
| R8.3 | 6 | `test_dashboard`, `dashboard.spec` |
| R8.4 | 6 | `test_dashboard`, `Funnel.test` |
| R8.5 | 6 | `test_dashboard` |
| R8.6 | 6 | `test_dashboard` |
| R8.7 | 4, 6 | `test_activities` (grouping), `dashboard.spec` |
| R8.8 | 6 | `dashboard.spec` |
| R8.9 | 6 | `test_dashboard` |
| R9 | all | nothing out of scope is built; checked in review and the walkthrough |
| Concern 1 | 1 | walkthrough against mockup D |
| Concern 2 | 1, 7 | contrast check (Phase 7) |
| Concern 3 | 1 | `start.spec` (no outside requests), offline walkthrough |
| Concern 4 | 1 | clean-clone run (Phase 7) |
| Concern 5 | 6 | `test_dashboard` |
| Concern 6 | 4 | `test_activities` |
| Concern 7 | 2, 4 | `test_activities` |
| Concern 8 | 3 | `test_validation`, `DealForm.test` |
| Concern 9 | 3 | `test_stage_rules` |
| Concern 10 | 3, 6 | `test_stage_rules`, `test_dashboard` |
| Concern 11 | 3 | fixed `today` in `test_stage_rules`, `test_activities`, `test_dashboard` |
| Concern 12 | 3 | `money.test` |
| Concern 13 | 7 | `STATUS.md` note |
| Concern 14 | 2 | `test_seed` |
