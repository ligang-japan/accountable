# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. Where the intent leaves a choice open, this spec makes it and says so. The intent wins if the two ever disagree.

## Concerns

These need a decision or at least a nod before building starts. Each has a recommendation, and the rest of the spec assumes it.

1. **Six stages, five brand colors.** The brand gives five colors in a fixed order, and the pipeline has six stages. *Recommendation:* the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean), Won is Midnight, Lost is a neutral grey (`#8FA3AA`). Raspberry is kept for "late" and "overdue" so it always means "look at this".
2. **Brand colors that fail contrast.** On white, Sea Green (1.9:1), Marigold (1.6:1) and Coral (2.4:1) can't carry text, as the brand says. Cerulean (4.0:1) and Raspberry (3.6:1) with white text also fall short of the 4.5:1 needed for small text. *Recommendation:* use the bright colors only for fills, bars and dots; use darkened text variants (below, all 4.7:1 or better on the page background); put white text on Cerulean or Raspberry only at 14px bold or larger.
3. **Fonts and "no internet".** Google Fonts are loaded from the internet, but the app must work offline. *Recommendation:* bundle the three fonts with the app through the `@fontsource` npm packages.
4. **"One command" still needs a first install.** `npm run dev` needs Node.js and uv on the machine, and the first run needs the internet to download packages. *Recommendation:* `STATUS.md` lists the two prerequisites plainly; `npm run dev` runs `npm install` and `uv sync` itself if they haven't been run, so a non-technical user types one command. After that, no internet is needed.
5. **What the funnel measures.** "How much value reaches each stage" can mean the value sitting in each stage now, or the value that got at least that far. *Recommendation:* the second, which is what a funnel normally shows: a deal counts at every stage up to the furthest open stage it reached, worked out from its stage-change history; Won deals count at every stage. Lost deals count up to the stage they were in before Lost. The sample data writes a stage-change history for each deal so this works from the first start.
6. **Stage-change entries are activities, but read-only.** The intent says activities can be edited and deleted, and that stage changes appear "by itself". *Recommendation:* stage-change entries are stored as activities of a fourth, system type (`stage_change`) that can't be edited or deleted by hand, and are deleted with their deal. They have no follow-up.
7. **An activity belongs to a contact or a deal, not both.** *Recommendation:* exactly one of the two is set. An activity on a deal shows in its main contact's timeline by looking it up at read time, so changing a deal's main contact moves those activities to the new contact's timeline.
8. **Editing a deal that lost its organization.** The organization is required when a deal is added, but deleting the organization leaves the deal with none. *Recommendation:* the edit form lets such a deal be saved with no organization, and shows "No organization" until one is picked. A deal that has an organization can't have it cleared.
9. **Won or Lost set in the edit form.** The intent says the close date becomes today when a deal moves to Won or Lost. *Recommendation:* this applies to the edit form as well as the board. If in the same edit the user also changes the close date by hand, their date is kept.
10. **Close date is optional.** The intent doesn't make it required. A deal with no close date is never late and doesn't appear in the month-by-month charts. Moving it to Won or Lost gives it one (today).
11. **"Today" and time zones.** The backend and browser run on the same computer, so the computer's local time is used throughout. Close dates and follow-up dates are plain dates; an activity's time is a local date and time. "Late" means an open deal whose close date is before today. "Overdue" means a follow-up not done whose date is before today; "due today" is its own group.
12. **Showing money with its currency.** The only currency is US dollars. *Recommendation:* amounts show as `$48,000`, whole dollars, and chart axes abbreviate as `$48k` / `$1.2M`. The `$` is the currency. Column headings and form labels say "Value (USD)".
13. **Tests need Google Chrome installed.** The tech stack says the end-to-end tests use the installed Chrome. That's fine on the salesperson's machine, but `npm test` will fail on a computer without Chrome; `STATUS.md` should say so.
14. **Sample data dates.** For every screen to look alive whenever it's first started, sample dates are generated relative to the day the data is created (seeded), not fixed. A fixed random seed keeps names and amounts the same each time.

## Requirements

Numbered so tests and reviews can refer to them. "Must" is required for the MVP.

### R1 Running the app

- R1.1 `npm run dev` starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on `127.0.0.1:5173`) together, and prints the address to open. It installs missing packages first (concern 4).
- R1.2 Opening the address lands on the Dashboard.
- R1.3 Data lives in a SQLite file at `backend/data/accountable.db`, ignored by git. If the file doesn't exist when the backend starts, it is created and filled with sample data.
- R1.4 `npm run seed` deletes all data and writes the sample data again. It works whether or not the app is running.
- R1.5 Every change is written to the database immediately, so it survives a refresh and a restart.
- R1.6 The app makes no network requests outside the computer when in use.

### R2 Records

**Organization:** `name` (required), `website`, `industry`, `notes`.

**Contact:** `name` (required), `email` (must look like an email if given), `phone`, `job_title`, `organization_id` (optional), `status` (required: Lead, Qualified or Customer; defaults to Lead).

**Deal:** `name` (required), `organization_id` (required on add, see concern 8), `contact_id` (main contact, optional), `stage` (required: New, Qualified, Proposal, Negotiation, Won, Lost), `value` (required, whole US dollars, 0 or more), `probability` (0–100, whole percent), `close_date` (optional), `position` (order within its column).

**Activity:** `type` (Note, Call, Email; or the system type `stage_change`), exactly one of `contact_id` or `deal_id`, `description` (required), `occurred_at` (required, defaults to now), `follow_up_date` (optional), `done` (defaults to false).

- R2.1 Every record has `id`, `created_at` and `updated_at`.
- R2.2 Text fields are trimmed; a required field that is blank after trimming is rejected.
- R2.3 The backend validates every rule above and returns a clear message per field; the frontend checks the same rules before sending and shows the message under the field.

### R3 Deal stage rules

- R3.1 Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- R3.2 A new deal takes its stage's usual probability unless one is entered.
- R3.3 When a deal's stage changes, by any route, its probability becomes the new stage's usual probability. A probability set by hand is kept until the stage changes.
- R3.4 When a deal's stage changes, an activity of type `stage_change` is written on the deal with the description "Moved from {old} to {new}", at the current time.
- R3.5 When a deal moves to Won or Lost, its close date becomes today, unless the same edit sets the close date by hand (concern 9). The close date can be edited afterwards.
- R3.6 When a Won or Lost deal moves back to an open stage, its close date is kept.
- R3.7 A deal is **late** when its stage is open (New to Negotiation) and its close date is before today.
- R3.8 **Expected revenue** of a deal is value × probability. Totals and expected revenue on the board and dashboard count only open deals.
- R3.9 All of R3.3–R3.5 happen in the backend in one transaction, so every route behaves the same.

### R4 Deleting

- R4.1 Every delete asks first, in a dialog that names the record and says, with counts, what happens to linked records. For example: "Delete Northwind Ltd? Its 3 contacts and 5 deals will be kept and left with no organization."
- R4.2 Deleting an organization keeps its contacts and deals and clears their organization.
- R4.3 Deleting a contact keeps their deals and clears their main contact, and deletes activities logged on the contact.
- R4.4 Deleting a deal deletes activities logged on it, including its stage-change entries.
- R4.5 Deleting an activity asks first too. Stage-change entries have no edit or delete.

### R5 Tables (Organizations, Contacts, Deals)

- R5.1 Each table has a search box that filters rows as you type, matching any text column, case-insensitive.
- R5.2 Clicking a column heading sorts by it; clicking again reverses; the sorted column shows an arrow.
- R5.3 An "Add" button opens a form in a side panel. Each row has Edit (same form) and Delete.
- R5.4 Clicking a row's name opens the record's page.
- R5.5 Columns:
  - Organizations: Name, Industry, Website, Contacts (count), Open deals (count), Open value.
  - Contacts: Name, Status, Organization, Job title, Email, Phone. A status filter (All, Lead, Qualified, Customer) with counts sits beside the search box.
  - Deals: Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date. Late deals show a Raspberry "Late" tag beside the close date.
- R5.6 Linked records with nothing set show "No organization" or "No contact" in muted text.
- R5.7 An empty table, or a search with no matches, says so and offers to clear the search.
- R5.8 All rows are loaded at once; with MVP data sizes, search and sort happen in the browser.

### R6 Record pages

- R6.1 **Organization:** its details (editable), its contacts, its deals, and a timeline combining activities on its contacts and its deals, plus its deals' stage changes, newest first.
- R6.2 **Contact:** its details and organization (a link, or "No organization"), its deals as main contact, and a timeline of activities on the contact plus activities on deals where they are the main contact, newest first.
- R6.3 **Deal:** its details, stage, probability, expected revenue, organization, main contact, a Late tag when late, and its timeline.
- R6.4 Contact and deal pages have "Log activity": type, description, date and time (defaults to now), optional follow-up date. Timeline entries can be edited, deleted and, if they have a follow-up, marked done.
- R6.5 Each timeline entry shows an icon for its type, the description, when it happened (e.g. "Today 14:20", "3 Mar 2026"), what it is linked to when shown on another record's page, and any follow-up date with its state (due, overdue, done).
- R6.6 Each record page has Edit and Delete, as in the table.

### R7 Pipeline board

- R7.1 Six columns, one per stage, in order. Each card shows the deal name, organization, value, probability, close date, and a Late tag when late.
- R7.2 Dragging a card to another column changes its stage (R3 applies). Dragging within or across columns sets its place; the card stays exactly where dropped, including after a refresh.
- R7.3 The move shows at once (optimistic update) and is saved in the background; if saving fails, the card goes back and a message says the move wasn't saved.
- R7.4 The board header shows the total value and expected revenue of open deals; each column header shows its deal count, total value and expected revenue. These update as soon as a card moves.
- R7.5 Each column has "Add deal", which opens the deal form with that stage set.
- R7.6 Clicking a card opens the deal's page.
- R7.7 Drag and drop also works with the keyboard (pick up with Space, move with arrows, drop with Space).

### R8 Dashboard

- R8.1 Headline figures: revenue won this month, deals won this month, open pipeline value, expected revenue of the open pipeline, and overdue follow-ups. Each month figure shows the change from last month.
- R8.2 **Line chart:** revenue won per month, last 12 months ending with the current month, by close date.
- R8.3 **Bar chart:** deals won and lost per month over the same 12 months, as side-by-side bars.
- R8.4 **Pipeline visual:** a funnel of the four open stages and Won, showing the value that reached each stage (concern 5) and the conversion rate between stages.
- R8.5 **Open pipeline by stage:** a horizontal stacked bar of open value per stage, with expected revenue beside it.
- R8.6 **Recent activity:** the latest 10 activities and stage changes across everything, each linking to its record.
- R8.7 **Follow-ups:** follow-ups not done, grouped Overdue, Today, Next 7 days, with a "Done" checkbox on each. Later follow-ups are counted with a link to see them all.
- R8.8 Every figure is computed from the data on each load, so a deal marked Won or a new follow-up shows the next time the dashboard is opened, with no stale cache.
- R8.9 Months with no data show as zero, not as gaps.

### R9 Out of scope

As listed in the intent: sign-in, accounts, several users, dark mode, phone layout, AI, integrations, other currencies, extra reports, tags, custom fields, editable stages, import and export.

## Design

### Architecture

```
Browser (React SPA, Vite dev server :5173)
   │  fetch /api/*  (proxied by Vite to :8000)
   ▼
FastAPI (:8000)  ── routers → services (rules in R3, R4) → SQLAlchemy Core
   ▼
SQLite file  backend/data/accountable.db
```

- The frontend only talks to `/api`. Vite proxies it, so there are no CORS settings.
- Business rules live in the backend services: stage changes, probabilities, close dates, deletes, timelines and dashboard figures. The frontend shows what the API returns and only computes board totals itself for the instant update in R7.4.
- SQLite runs with foreign keys on and WAL mode. Deletes in R4 are done by the service in one transaction, not by cascades, so the confirmation counts and the behavior come from the same code.

### Repository layout

```
package.json            npm scripts; frontend/ is a workspace
pyproject.toml, uv.lock
backend/
  app/
    main.py             FastAPI app, startup creates and seeds the database if new
    db.py               engine, metadata, tables
    schemas.py          Pydantic request and response models
    routers/            organizations, contacts, deals, activities, pipeline, dashboard
    services/           rules, timelines, dashboard figures
    seed.py             sample data; run by `npm run seed`
  tests/                pytest
frontend/
  src/
    api/                typed fetch client and TanStack Query hooks
    components/         DataTable, RecordForm, ConfirmDialog, Timeline, StageTag, Money …
    pages/              Dashboard, Organizations, OrganizationPage, Contacts, …, Pipeline
    lib/                money and date formatting, stage constants
    styles/             tokens.css
e2e/                    Playwright Test
```

### Libraries

| Need | Library |
| --- | --- |
| Backend | FastAPI, Uvicorn, SQLAlchemy Core 2, Pydantic 2 |
| Backend tests | pytest, httpx (FastAPI TestClient) |
| Routing | React Router |
| Server data and cache | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, side panels, menus | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |
| Fonts, offline | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Running both servers | concurrently |
| Frontend tests | Vitest, Testing Library |
| End-to-end | `@playwright/test` with `channel: 'chrome'` |

### Database tables

| Table | Columns |
| --- | --- |
| `organizations` | id, name, website, industry, notes, created_at, updated_at |
| `contacts` | id, name, email, phone, job_title, organization_id → organizations (nullable), status, created_at, updated_at |
| `deals` | id, name, organization_id → organizations (nullable), contact_id → contacts (nullable), stage, value (integer dollars), probability (integer 0–100), close_date (date, nullable), position (float), created_at, updated_at |
| `activities` | id, type, contact_id → contacts (nullable), deal_id → deals (nullable), description, occurred_at, follow_up_date (nullable), done, from_stage, to_stage (stage_change only), created_at, updated_at |

- A check constraint makes sure exactly one of `contact_id` and `deal_id` is set.
- Indexes on every foreign key, on `deals(stage, position)`, and on `activities(follow_up_date, done)`.
- **Card order:** `position` is a float. Dropping a card between two others gives it the midpoint of their positions; at the top or bottom, one less or one more than the end. If two positions get too close (gap under 1e-6), the column is renumbered 1, 2, 3 … in the same transaction. New deals go to the top of their column.

### API

All JSON, under `/api`. Errors use FastAPI's standard 422 body for validation, and 404 for missing records.

| Method and path | Purpose |
| --- | --- |
| `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}` | CRUD; list includes contact count, open deal count and open value |
| `GET /organizations/{id}/delete-impact` | counts for the confirmation dialog |
| `GET /organizations/{id}/timeline` | combined timeline, newest first |
| `GET/POST /contacts?status=`, `GET/PATCH/DELETE /contacts/{id}` | CRUD; list includes organization name |
| `GET /contacts/{id}/delete-impact`, `GET /contacts/{id}/timeline` | as above |
| `GET/POST /deals`, `GET/PATCH/DELETE /deals/{id}` | CRUD; responses include `expected_revenue` and `is_late` |
| `GET /deals/{id}/delete-impact`, `GET /deals/{id}/timeline` | as above |
| `POST /deals/{id}/move` | body `{stage, before_id?, after_id?}`; sets stage and position in one call |
| `POST /activities`, `PATCH/DELETE /activities/{id}` | log, edit, delete, mark done; refuses `stage_change` |
| `GET /follow-ups` | open follow-ups, grouped |
| `GET /dashboard?today=YYYY-MM-DD` | every dashboard figure in one response |
| `GET /health` | for the tests and the dev script |

`today` defaults to the server's local date; the tests pass it to get fixed results. `is_late` and the dashboard figures use it.

### Frontend structure

- Routes: `/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.
- TanStack Query holds server data. After any change, the related queries (lists, the record, timelines, dashboard, follow-ups) are invalidated so every screen shows fresh figures.
- One `DataTable` component wraps TanStack Table for all three tables: search, sort, row actions, empty states.
- One `RecordForm` per record type, opened in a right-hand side panel for both Add and Edit. Organization and contact pickers are searchable selects.
- One `ConfirmDialog` loads the delete-impact counts before showing its message.
- Pipeline uses dnd-kit's sortable lists, one per column, with a drag overlay so the card follows the pointer.

### Look and feel

Follows `.claude/skills/brand`. Light mode only, designed for screens 1280px wide and up, usable down to 1024px.

**Tokens**

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels and cards, rounded 12px, no outline, soft shadow `0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.06)` |
| `--ink` | `#073B4C` Midnight | text |
| `--ink-muted` | Midnight at 65% | secondary text |
| `--sea-green` / `--sea-green-text` | `#06D6A0` / `#037A5C` | primary fill / text |
| `--marigold` / `--marigold-text` | `#FFC145` / `#946200` | secondary fill / text |
| `--coral` / `--coral-text` | `#F78C6B` / `#B4471F` | tertiary fill / text |
| `--cerulean` / `--cerulean-text` | `#118AB2` / `#0E7A9E` | information |
| `--raspberry` / `--raspberry-text` | `#EF476F` / `#C9284F` | late, overdue, delete |
| `--neutral` | `#8FA3AA` | Lost stage, empty chart areas |

Fills carry Midnight text (Sea Green, Marigold, Coral) or white text at 14px bold and up (Cerulean, Raspberry). Text variants are 4.7:1 or better on the page background.

**Type**

- Instrument Sans for everything: page titles 28px semibold, section titles 18px semibold, body 14px, table text 14px, labels 12px medium.
- JetBrains Mono for money, percentages, dates in tables and counts, with tabular figures so columns line up.
- Instrument Serif only for the dashboard greeting line (e.g. "Saturday, 28 November") and empty-state lines.

**Layout**

- A fixed left sidebar on `--panel` with the wordmark "Accountable" and the five sections with Lucide icons; the current section has a Sea Green pill behind its icon. No borders between sidebar and page.
- Each page has a title row (title, search, primary action on the right) and content in panels on `--bg`, 24px gutters.
- Primary buttons: Sea Green with Midnight text. Secondary: white with Midnight text and a soft shadow. Delete: Raspberry with white bold text.
- Stage tags are small rounded pills in the stage color (concern 1); status tags use Cerulean for Lead, Marigold for Qualified, Sea Green for Customer.
- "Late" and "Overdue" are Raspberry pills. A late pipeline card also gets a Raspberry dot on its close date; no edge borders on cards.

**Dashboard layout** (12-column grid)

1. Row 1: five headline tiles (R8.1), each a large mono figure, a label and a small change indicator.
2. Row 2: revenue line chart (8 columns), Sea Green line with a light Sea Green area beneath (the one gradient on the page); funnel (4 columns), stage-colored bands narrowing down to Won.
3. Row 3: won-vs-lost bar chart (6 columns), Sea Green and neutral grey bars; open pipeline by stage (6 columns).
4. Row 4: follow-ups (6 columns), recent activity (6 columns).

Charts use Instrument Sans for labels, JetBrains Mono for axis figures, light gridlines in Midnight at 8%, and tooltips on white panels with exact amounts.

**Tone**

Plain labels: "Add deal", "Log activity", "Mark done", "Delete deal". No exclamation marks. Success messages are short: "Deal saved." Error messages say what to do: "Enter an email address like name@company.com."

### Sample data

Written by `backend/app/seed.py` with a fixed random seed; dates relative to the seed day (concern 14).

- 15 organizations in B2B software buyer industries: manufacturing, logistics, healthcare, financial services, retail, education, legal, construction.
- 40 contacts: about 14 Leads, 12 Qualified, 14 Customers. Most belong to an organization, 3 don't.
- 40 deals, $5,000–$150,000, named like "Northwind – Fleet tracking rollout":
  - about 14 Won and 6 Lost, closed across the past 12 months, more in recent months so the line rises;
  - about 20 open across all four open stages, closing over the next 4 months, 4 of them already late;
  - 2 deals with a probability set by hand;
  - each with a stage-change history leading to its current stage.
- Over 100 activities: notes, calls and emails across contacts and deals over the past 12 months, plus the stage-change entries. About 15 have follow-ups: 4 overdue, 2 due today, 5 in the next 7 days, the rest later, and a few already done.

### Testing

`npm test` runs all three suites and fails if any fails. Tests use their own database file in a temporary folder, set by an environment variable, so they never touch your data.

- **pytest:** stage rules (R3), delete effects and counts (R4), validation (R2), timelines (R6), card ordering and renumbering, dashboard figures against a small hand-made dataset with a fixed `today`, the seed meeting the sample data counts.
- **Vitest:** money and date formatting, board totals recalculated after a move, form validation, the table's search and sort.
- **Playwright:** starts the app on spare ports with a fresh seeded test database, then walks through each success criterion in the intent: add, search, sort, edit, delete each record type and check linked records; filter contacts; drag a card across and within columns and refresh; add a deal in a column; log an activity and follow-up and see it on the record, the organization, the main contact and the dashboard; mark a deal Won and check the close date and dashboard. Every test fails on any browser console error.

Passing tests isn't the finish line. Before the MVP is called done, someone uses it end to end in Chrome as a salesperson would, checks every screen by eye, and records the result in `docs/STATUS.md` (success criterion 8).

### Build order

1. Scaffolding: root `package.json`, workspace, `pyproject.toml`, `npm run dev`, health check, Vite proxy, fonts and tokens, sidebar shell.
2. Database, seed and `npm run seed`.
3. Organizations, Contacts and Deals: API, tables, forms, delete dialogs.
4. Activities, timelines and record pages.
5. Pipeline board.
6. Dashboard.
7. End-to-end tests, the walkthrough in a real browser, and `STATUS.md`.
