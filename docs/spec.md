# Spec: Accountable

This is the description of Accountable as it stands today: what problem it solves, what it does, and how it is built. It is the authority on how the product behaves. Code that this spec doesn't describe is either missing from the spec or shouldn't be there.

Each change to the product has its own folder, `docs/changes/<branch name>/`, with an `intent.md` (why and what) and a `plan.md` (how). Whenever an approved change is implemented, the behavior it adds or alters is written into this spec as part of the same work, so it always describes the whole product.

**Numbering.** Requirements (R1.1, R3.3 …) and decisions (1–14) keep their numbers, because code and tests cite them ("R3.3", "concern 11"). New ones are added at the end of their section; numbers are never reused or changed.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance. Revenue and deals won month by month, the open pipeline and its expected revenue, a sales funnel, won and lost value, follow-ups due and overdue, and recent activity.
- **Organizations**: the companies we do business with, each with its contacts, deals and a combined timeline.
- **Contacts**: the people we deal with (leads, qualified contacts and customers), filtered by status, each with their organization, deals and timeline.
- **Deals**: the potential sales, with stage, value, probability and close date. Late deals stand out.
- **Pipeline**: the deals as cards on a board, one column per stage, moved by drag and drop.

**Users.** One salesperson, using Accountable on their own computer every day. No other systems are involved.

**Constraints.**

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- The look follows Accountable's brand (`.claude/skills/brand/SKILL.md`), which takes priority over general design guidance.

## Decisions

Choices that shape the rules below. Code cites them as "concern N".

1. **Six stages, five brand colors.** The four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean), Won is Midnight, Lost is a neutral grey (`#8FA3AA`). Raspberry is kept for "late" and "overdue" so it always means "look at this".
2. **Brand colors that fail contrast.** Sea Green, Marigold and Coral can't carry text on white, and white text on Cerulean or Raspberry falls short at small sizes. The bright colors are used only for fills, bars and dots; text uses darker variants (see Look and feel), all 4.5:1 or better where they are used; white text sits on Cerulean or Raspberry only at 14px bold or larger, or on the deeper text variant.
3. **Fonts work offline.** The three fonts are bundled with the app through the `@fontsource` npm packages.
4. **One command, after prerequisites.** `npm run dev` needs Node.js and uv installed, and its first run needs the internet to download packages. It installs them itself if they're missing. After that, no internet is needed.
5. **What the funnel measures.** The value that got at least as far as each stage: a deal counts at every stage up to the furthest open stage it reached, worked out from its stage-change history; Won deals count at every stage; Lost deals count up to the stage they were in before Lost.
6. **Stage-change entries are read-only activities.** They are stored as activities of a fourth, system type (`stage_change`) that can't be created, edited or deleted by hand, are deleted with their deal, and have no follow-up.
7. **An activity belongs to a contact or a deal, never both.** An activity on a deal shows in its main contact's timeline by looking it up at read time, so changing a deal's main contact moves those activities to the new contact's timeline.
8. **A deal that lost its organization.** The organization is required when a deal is added, but deleting the organization leaves the deal with none. Such a deal can be saved with no organization and shows "No organization" until one is picked. A deal that has an organization can't have it cleared.
9. **Won or Lost set by hand.** Moving a deal to Won or Lost sets its close date to today by any route, the edit form included. If the same edit also changes the close date, that date is kept.
10. **Close date is optional.** A deal with no close date is never late and doesn't appear in the month-by-month charts. Moving it to Won or Lost gives it one (today).
11. **"Today" is local time.** Backend and browser run on the same computer, so its local time is used throughout. Close dates and follow-up dates are plain dates; an activity's time is a local date and time.
12. **Money is US dollars.** Amounts show as `$48,000`, whole dollars; chart axes and compact rows abbreviate as `$48k` / `$1.2M`. Column headings and form labels say "Value (USD)".
13. **Tests need Google Chrome.** The end-to-end tests use the installed Chrome, so `npm test` fails on a computer without it. `docs/STATUS.md` says so.
14. **Sample data dates are relative.** Sample dates are generated relative to the day the data is seeded, so every screen looks alive whenever it first starts. A fixed random seed keeps names and amounts the same each time.
15. **The mode is a browser preference.** Light or dark is chosen by hand and kept in the browser's localStorage, not in the database. It is a display setting, not business data: R1.5 doesn't apply to it, `npm run seed` doesn't reset it, and another browser or a private window starts in light mode. The device's own dark mode setting is ignored.
16. **Dark mode uses the brand's dark surfaces.** A `#04232E` page with black panels and cards, Sea Mist text, and lighter text variants of the brand colors (the brand's "lighten them on dark ones"). Fills keep their light-mode colors, so stage and status colors mean the same in both modes. Two exceptions: the Midnight panel stays Midnight, so it still reads as the headline panel; and Won, whose Midnight fill would all but vanish on black, uses a lifted Midnight (`#1B6A84`) in dark mode.
17. **Light mode is frozen.** Adding dark mode must not move a light-mode pixel apart from the toggle. Light-mode screenshots of every section taken before the change are the reference, and an end-to-end test compares against them.

## Requirements

### R1 Running the app

- R1.1 `npm run dev` starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on `127.0.0.1:5173`) together, installs missing packages first (decision 4), and prints the address to open once both answer.
- R1.2 Opening the address lands on the Dashboard.
- R1.3 Data lives in a SQLite file at `backend/data/accountable.db`, ignored by git. If the file doesn't exist when the backend starts, it is created and filled with sample data.
- R1.4 `npm run seed` deletes all data and writes the sample data again, in one transaction, so it works whether or not the app is running. It refuses to run against your own database from a test run.
- R1.5 Every change is written to the database immediately, so it survives a refresh and a restart.
- R1.6 The app makes no network requests outside the computer when in use.
- R1.7 The backend answers only requests addressed to `127.0.0.1` or `localhost` (and `testserver`, the host of FastAPI's test client), so a web page can't reach it through DNS rebinding.

### R2 Records

**Organization:** `name` (required), `website`, `industry`, `notes`.

**Contact:** `name` (required), `email` (must look like an email if given), `phone`, `job_title`, `organization_id` (optional), `status` (required: Lead, Qualified or Customer; defaults to Lead). A lead is a contact with the Lead status; there is no separate list of leads.

**Deal:** `name` (required), `organization_id` (required on add, see decision 8), `contact_id` (main contact, optional), `stage` (required: New, Qualified, Proposal, Negotiation, Won, Lost), `value` (required, whole US dollars, 0 or more), `probability` (0–100, whole percent), `close_date` (optional; the expected close date while open, the actual one once Won or Lost), `position` (order within its column).

**Activity:** `type` (Note, Call, Email; or the system type `stage_change`), exactly one of `contact_id` or `deal_id`, `description` (required), `occurred_at` (required, defaults to now), `follow_up_date` (optional), `done` (defaults to false).

- R2.1 Every record has `id`, `created_at` and `updated_at`.
- R2.2 Text fields are trimmed; a required field that is blank after trimming is rejected.
- R2.3 The backend validates every rule above and returns a clear message per field; the frontend checks the same rules before sending and shows the message under the field.

### R3 Deal stage rules

- R3.1 Usual probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- R3.2 A new deal takes its stage's usual probability unless one is entered. A deal added straight into Won or Lost with no close date gets today.
- R3.3 When a deal's stage changes, its probability becomes the new stage's usual probability, unless the same edit gives a probability: then that one is kept, whatever its value. The edit form sends a probability with a stage change only when the person typed one after choosing the new stage; board moves never send one. A probability set by hand is kept on edits that don't change the stage. Clearing the probability, with no stage change, restores the stage's usual one.
- R3.4 When a deal's stage changes, an activity of type `stage_change` is written on the deal with the description "Moved from {old} to {new}", at the current time.
- R3.5 When a deal moves to Won or Lost, its close date becomes today, unless the same edit sets the close date by hand (decision 9). The close date can be edited afterwards.
- R3.6 When a Won or Lost deal moves back to an open stage, its close date is kept as its expected close date, so it may show as late.
- R3.7 A deal is **late** when its stage is open (New to Negotiation) and its close date is before today.
- R3.8 **Expected revenue** of a deal is value × probability. Totals and expected revenue on the board and dashboard count only open deals.
- R3.9 All of R3.3–R3.5 happen in the backend in one transaction, through one set of rules, so every route behaves the same.

### R4 Deleting

- R4.1 Every delete asks first, in a dialog that names the record and says, with counts loaded fresh from the backend, what happens to linked records. For example: "Delete Northwind Ltd? Its 3 contacts and 5 deals will be kept and left with no organization."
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
- R5.8 All rows are loaded at once; search and sort happen in the browser.
- R5.9 A search box in the top bar ("Search everything") finds organizations, contacts and deals by name and opens the one picked.

### R6 Record pages

- R6.1 **Organization:** its details, its contacts, its deals, and a timeline combining activities on its contacts and its deals, plus its deals' stage changes, newest first.
- R6.2 **Contact:** its details and organization (a link, or "No organization"), its deals as main contact, and a timeline of activities on the contact plus activities on deals where they are the main contact, newest first. Those deals' stage changes are not included; they show on the deal and its organization.
- R6.3 **Deal:** its details, stage, probability, expected revenue, organization, main contact, a Late tag when late, and its timeline.
- R6.4 Contact and deal pages have "Log activity": type, description, date and time (defaults to now), optional follow-up date. Timeline entries can be edited, deleted and, if they have a follow-up, marked done or reopened.
- R6.5 Each timeline entry shows an icon for its type, the description, when it happened ("Today 14:20", "Yesterday 16:30", "3 Mar 2026"), what it is linked to when shown on another record's page, and any follow-up date with its state (due, due today, overdue, done).
- R6.6 Each record page has Edit and Delete, as in the table.
- R6.7 An unknown address shows "Page not found".

### R7 Pipeline board

- R7.1 Six columns, one per stage, in order. Each card in an open stage shows the deal name, organization, value, close date, and its probability as a small ring in the stage color. A late card has a Raspberry-tinted background and a "Late" tag beside its close date. When a deal's name has the form "Northwind – Fleet rollout" and its organization's name starts with the part before the dash, the card shows only "Fleet rollout", since the organization is on the line below.
- R7.1a Won and Lost are narrower columns. Each shows its total value (every deal in the column), a "Drop a deal here to mark it won/lost" area, and its first 5 deals as compact rows (name, organization, short value, close date). A deal dropped on the column or its drop area goes to the top, so the first 5 are the most recently closed. "Show all" expands the column to every deal. A deal can be dropped anywhere in them and keeps its place, as in R7.2.
- R7.2 Dragging a card to another column changes its stage (R3 applies). Dragging within or across columns sets its place; the card stays exactly where dropped, including after a refresh. The browser names the cards above and below the drop; the backend works out the position.
- R7.3 The move shows at once (optimistic update) and is saved in the background; if saving fails, the card goes back and a message says the move wasn't saved.
- R7.4 The page opens with a Midnight panel showing the open value, expected revenue, number of open deals and number running late, above a bar split by the open value in each stage. Each open column header shows its deal count, total value, expected revenue and a thin bar of expected against total value. All of these update as soon as a card moves.
- R7.5 Each column header has a "+" button (labelled "Add deal" for screen readers) that opens the deal form with that stage set.
- R7.6 Clicking a card opens the deal's page.
- R7.7 Drag and drop also works with the keyboard (pick up with Space, move with arrows, drop with Space, cancel with Escape), with spoken announcements.

### R8 Dashboard

- R8.1 **Headline figures.** The Midnight panel at the top shows revenue won over the last 12 months, revenue won this month and deals won this month; each month figure shows the change from last month. Below it, three tiles show the open pipeline value (with deal count and number late), the expected revenue of the open pipeline, and overdue follow-ups (with counts due today and in the next 7 days).
- R8.1a **Greeting.** The Midnight panel opens with a short line in Instrument Serif: "Good morning", "Good afternoon" or "Good evening", plus one plain fact. If this month has the most revenue won of the 12, it says so ("November is your best month this year."). Otherwise it gives the date.
- R8.2 **Line chart**, in the Midnight panel: revenue won per month, last 12 months ending with the current month, by close date. A Revenue / Deals toggle switches it to the number of deals won per month.
- R8.3 **Bar chart:** value won and value lost per month over the same 12 months, as side-by-side bars (Sea Green and grey), with the 12-month totals in the legend.
- R8.4 **Pipeline visual: a top-down funnel.** Five stage-colored segments (New, Qualified, Proposal, Negotiation, Won) stacked from wide to narrow, each as wide as the value that reached that stage (decision 5). The sides are gently curved, the top is drawn as an open rim, and the Won segment tapers to a spout. Each segment shows its value inside and its stage name to the left; between segments, a chip on the right shows the share that moved on ("90% moved on"). The panel heading also gives the share of entered value that was won.
- R8.5 **Open pipeline by stage:** inside the open pipeline tile, a bar split by the open value in each stage, labelled with each stage and its value.
- R8.6 **Recent activity:** the latest 10 activities and stage changes across everything, as a two-column timeline, each linking to its record. Stage changes have a Midnight marker.
- R8.7 **Follow-ups:** follow-ups not done, in three columns: Overdue (tinted Raspberry), Today and Next 7 days, with a checkbox on each to mark it done. Next 7 days shows up to 4; "All follow-ups" opens a side panel with every one, including a Later group.
- R8.8 Every figure is computed from the data on each load, and every change refreshes it, so a deal marked Won or a new follow-up shows at once, with no stale cache.
- R8.9 Months with no data show as zero, not as gaps.

### R9 Not in the product

Sign-in, user accounts or several users; following the device's dark mode setting; a phone layout; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data. Making Accountable available beyond the computer it runs on is not in the product yet either.

### R10 Light and dark mode

- R10.1 Every page has a mode toggle in the top bar, between "Search everything" and "Add deal": a secondary icon button showing a Lucide Moon in light mode and a Sun in dark mode. Its accessible name is "Dark mode", with `aria-pressed` true in dark mode; its tooltip (the browser's own, from `title`) says "Switch to dark mode" or "Switch to light mode". It works with the mouse and the keyboard (Enter or Space).
- R10.2 Light mode is the default. Pressing the toggle switches every section at once, with no reload, and saves the choice in localStorage (key `accountable.theme`, `light` or `dark`; decision 15). Any other value, or no value, means light.
- R10.3 The app opens in the saved mode, after a reload and after a restart, with no flash of the other mode: the mode is applied before the page first paints.
- R10.4 If localStorage can't be read or written, the app opens in light mode and the toggle still switches for the current visit.
- R10.5 Everything follows the mode: pages, the top bar, tables, forms and pickers, side panels, dialogs, toasts, tooltips, the pipeline board and its drag overlay, the charts and the funnel.
- R10.6 Light mode looks exactly as it did before dark mode was added, apart from the toggle (decision 17).
- R10.7 Text in dark mode meets the same contrast rule as light mode: 4.5:1 or better against what it sits on, or white at 14px bold and up on Cerulean or Raspberry fills (decision 2).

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

- The frontend only talks to `/api`. Vite proxies it, so there are no CORS settings. The backend checks the Host header (R1.7).
- Business rules live in the backend services: stage changes, probabilities, close dates, positions, deletes, timelines and dashboard figures. The frontend shows what the API returns and only computes board totals itself, for the instant update in R7.4.
- Each request runs in one transaction. SQLite runs with foreign keys on and WAL mode. Deletes in R4 are done by the service, not by cascades, so the confirmation counts and the behavior come from the same code.

### Repository layout

```
package.json            npm scripts; frontend/ is a workspace
pyproject.toml, uv.lock
scripts/                dev.mjs (npm run dev), seed.mjs (npm run seed)
backend/
  app/
    main.py             FastAPI app, Host check, startup creates and seeds the database if new
    config.py           database path (ACCOUNTABLE_DB overrides it)
    db.py               engine, tables
    constants.py        stages, usual probabilities, types, statuses
    dates.py            local now and today; the `today` query parameter
    schemas.py          Pydantic request models: trimming, a message per field
    routers/            organizations, contacts, deals (incl. move), activities, follow_ups, dashboard
    services/           one per record type, plus stage_rules, positions, timelines, dashboard
    seed.py             sample data; `python -m backend.app.seed`
  tests/                pytest
frontend/src/
  api/                  typed fetch client, types, TanStack Query hooks
  components/           TopBar, GlobalSearch, ThemeToggle, DataTable, SidePanel, ConfirmDialog, Timeline,
                        Tags, ProbabilityRing, Combobox, Toast, forms/, charts/
  pages/                Dashboard, Organizations, OrganizationPage, Contacts, ContactPage,
                        Deals, DealPage, Pipeline (+ pipeline/ columns and cards)
  lib/                  money, dates, stages, validation, board totals, delete messages, theme
  styles/               tokens.css (both modes), global.css
e2e/                    Playwright Test
docs/                   spec.md, TECH_STACK.md, STATUS.md, REVIEW.md, mockups/, changes/<branch>/
```

### Libraries

| Need | Library |
| --- | --- |
| Backend | FastAPI, Uvicorn, SQLAlchemy Core 2, Pydantic 2 |
| Backend tests | pytest, httpx (FastAPI TestClient) |
| Routing | React Router |
| Server data and cache | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts (line and bars); the funnel is the app's own SVG |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs and side panels | Radix UI Dialog |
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
- **Card order:** `position` is a float. A card dropped between two others gets the midpoint of their positions; at the top or bottom, one less or one more than the end card. If two positions get too close (gap under 1e-6), the column is renumbered 1, 2, 3 … in the same transaction. New deals, and deals whose stage changes through the edit form, go to the top of their column.

### API

All JSON, under `/api`. Validation errors use FastAPI's standard 422 body with a message per field; missing records give 404; trying to change a stage-change entry gives 409.

| Method and path | Purpose |
| --- | --- |
| `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}` | CRUD; list includes contact count, open deal count and open value |
| `GET /organizations/{id}/delete-impact` | counts for the confirmation dialog |
| `GET /organizations/{id}/timeline` | combined timeline, newest first |
| `GET/POST /contacts?status=&organization_id=`, `GET/PATCH/DELETE /contacts/{id}` | CRUD; list includes organization name |
| `GET /contacts/{id}/delete-impact`, `GET /contacts/{id}/timeline` | as above |
| `GET/POST /deals?organization_id=&contact_id=`, `GET/PATCH/DELETE /deals/{id}` | CRUD; responses include organization and contact names, `expected_revenue` and `is_late` |
| `GET /deals/{id}/delete-impact`, `GET /deals/{id}/timeline` | as above |
| `POST /deals/{id}/move` | body `{stage, before_id?, after_id?}`; sets stage and position in one call |
| `POST /activities`, `PATCH/DELETE /activities/{id}` | log, edit, delete, mark done; refuses `stage_change` |
| `GET /follow-ups` | open follow-ups, grouped: overdue, today, next_7_days, later |
| `GET /dashboard` | every dashboard figure in one response |
| `GET /health` | for the tests and the dev script |

Routes that depend on today take an optional `today=YYYY-MM-DD` query parameter, defaulting to the server's local date; the tests pass it to get fixed results.

### Frontend structure

- Routes: `/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`; anything else shows "Page not found".
- TanStack Query holds server data. After any change, every query is refreshed (lists, records, timelines, dashboard, follow-ups) so every screen shows fresh figures. A deleted record's own queries are never refetched (its page may still be on screen while the app moves to the list), and are dropped once no page uses them. A record page that gets a 404 says the record doesn't exist, even if an older copy is cached.
- One `DataTable` component wraps TanStack Table for all three tables: search, sort, row actions, empty states.
- One form per record type (`components/forms/`), opened in a right-hand side panel for both Add and Edit. Organization and contact pickers are searchable comboboxes; the deal form's contact picker lists the chosen organization's contacts.
- One `ConfirmDialog` loads the delete-impact counts before showing its message.
- The pipeline uses dnd-kit's sortable lists, one per column, with a drag overlay so the card follows the pointer.
- The mode is `data-theme="dark"` on `<html>`; light mode has no attribute. A few lines of inline script in `index.html` read localStorage and set it before the page paints (R10.3). `tokens.css` and `global.css` are linked from `index.html` right after that script, not imported from `main.tsx`, so they block the first paint in development too, where Vite would otherwise add them from JavaScript after an unstyled first paint. `lib/theme` reads and saves the choice, and `ThemeToggle` in the top bar flips it. Components never ask which mode is on: they use tokens, and the tokens change with the attribute.

### Look and feel

Follows `.claude/skills/brand`. Two modes, light (the default) and dark (R10), designed for screens 1280px wide and up, usable down to 1024px. The visual reference for light mode is mockup D: `docs/mockups/d-final-dashboard.png` and `d-final-pipeline.png`, with their HTML beside them; for dark mode, the screenshots in `docs/changes/dark-mode/`. Where they and this text differ, the text wins.

**Tokens** (`frontend/src/styles/tokens.css`)

Every color in the app is a token in `tokens.css`: CSS, inline SVG, the funnel and the Recharts charts all use them, and no other file holds a color value, apart from the favicon's own two colors in `index.html` (it isn't part of the page). Recharts writes colors as SVG attributes, which can't hold `var()`, so the charts get their colors from classes in `global.css` (`.revenue-line`, `.won-lost`); the hand-drawn funnel and the probability ring use `var()` in inline styles. Light values sit on `:root`; dark values sit on `:root[data-theme='dark']` in the same file and override only colors, plus `color-scheme` (light or dark), so the browser's own controls (date pickers, select menus, scrollbars) follow the mode too. Sizes, radii and fonts are the same in both modes.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F0F4F5` | `#04232E` | page background |
| `--panel` | `#FFFFFF` | `#000000` | panels, cards, top bar, side panels, dialogs; rounded 12px, no outline |
| `--panel-raised` | `#FFFFFF` | `#0A2A35` | secondary buttons, pickers and search results, chart tooltips, the drag overlay |
| `--shadow` | `0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.06)` | `0 1px 2px rgba(0,0,0,.4), 0 4px 16px rgba(0,0,0,.4)` | soft panel shadow |
| `--scrim` | Midnight at 32% | black at 60% | behind dialogs and side panels |
| `--ink` | `#073B4C` Midnight | `#CDD8DB` Sea Mist | text |
| `--ink-muted` / `--ink-faint` | Midnight at 76% / 70% | Sea Mist at 76% / 70% | secondary text |
| `--line` | Midnight at 8% | Sea Mist at 12% | dividers, gridlines |
| `--midnight` | `#073B4C` | `#073B4C` | the Midnight panel, toasts |
| `--won` | `#073B4C` | `#1B6A84` | Won stage fill (decision 16) |
| `--sea-green` / `--sea-green-text` | `#06D6A0` / `#037A5C` | `#06D6A0` / `#06D6A0` | primary fill / text |
| `--marigold` / `--marigold-text` | `#FFC145` / `#946200` | `#FFC145` / `#FFC145` | secondary fill / text |
| `--coral` / `--coral-text` | `#F78C6B` / `#B4471F` | `#F78C6B` / `#F78C6B` | tertiary fill / text |
| `--cerulean` / `--cerulean-text` | `#118AB2` / `#0B6E8F` | `#118AB2` / `#5FC3E4` | information |
| `--raspberry` / `--raspberry-text` | `#EF476F` / `#BF2449` | `#EF476F` / `#F7839F` | late, overdue, delete |
| `--raspberry-deep` | `#BF2449` | `#BF2449` | behind white text: "Late" and "Overdue" pills, error toasts |
| `--raspberry-on-dark` | `#F7839F` | `#F7839F` | Raspberry for small text on the Midnight panel |
| `--neutral` | `#8FA3AA` | `#8FA3AA` | Lost stage, empty chart areas |
| `--white` | `#FFFFFF` | `#FFFFFF` | text on fills and on the Midnight panel |
| `--won-soft` / `--won-text` | `#DCE4E7` / `#073B4C` | `#051318` / `#8CCBE0` | Won tag |
| `--lost-text` | `#53666D` | `#AEBCC1` | Lost tag text |
| `--sea-green-hover` / `--raspberry-hover` | `#05C492` / `#E03A62` | the same | primary and Delete buttons on hover |
| `--button-hover` | `#F8FAFB` | `#12333F` | secondary buttons on hover |
| `--table-tint` | `#FAFBFC` | `#061A21` | table header, table row on hover |
| `--card-hover` | `#E8EEF0` | `#0A3140` | pipeline card on hover |
| `--closed-column` | white at 55% | black at 55% | Won and Lost columns |
| `--closed-row-hover` | white at 80% | `#0A2A35` at 80% | Won and Lost rows on hover |
| `--drop-area` | `#F0F4F5` at 90% | `#04232E` at 90% | the drop area in Won and Lost |
| `--drop-over` | Sea Green at 7% | Sea Green at 7% | a column while a card is over it |
| `--checkbox-edge` | Midnight at 30% | Sea Mist at 40% | follow-up checkboxes |
| `--chart-cursor` | Midnight at 4% | Sea Mist at 6% | the won-and-lost chart's hover band |
| `--chart-cursor-edge` | `#CCCCCC` | transparent | the hover band's outline (Recharts' own, kept so light mode doesn't change) |
| `--funnel-guide` | Midnight at 18% | Sea Mist at 25% | the funnel's dashed lines to "moved on" |
| `--on-midnight-*` | Sea Mist at 10, 12, 14, 20, 30, 70, 75 and 80% | the same | tracks, gridlines, rules, pressed states, axis figures and labels on the Midnight panel |
| `--shadow-top-bar`, `--shadow-popover`, `--shadow-side-panel`, `--shadow-dialog`, `--shadow-toast`, `--shadow-drag`, `--shadow-tooltip` | Midnight at 5–25% | black at 40–60% | the top bar, pickers, side panels, dialogs, toasts, the drag overlay, chart tooltips |

Each color also has a `-soft` tint for backgrounds: pale in light mode, and in dark mode the fill at 18% over black (Sea Green `#01271D`, Marigold `#2E230C`, Coral `#2C1913`, Cerulean `#031920`, Raspberry `#2B0D14`, Neutral `#1A1D1F`). Fills carry Midnight text (Sea Green, Marigold, Coral) or white text at 14px bold and up (Cerulean, Raspberry, Won), in both modes. The small "Late" and "Overdue" pills use `--raspberry-deep` behind white text. Text variants are 4.5:1 or better where they are used, in both modes; in dark mode the lowest is faint text on `--panel-raised` at about 5.8:1 (muted text there is about 6.6:1). `styles/tokens.test.ts` checks every text and background pair in both modes.

**Type**

- Instrument Sans for everything: page titles 28px semibold, section titles 18px semibold, body 14px, table text 14px, labels 12px medium.
- JetBrains Mono for money, percentages, dates in tables and counts, with tabular figures so columns line up.
- Instrument Serif only for the dashboard greeting (R8.1a), the one-line hint beside the Pipeline title ("Drag a deal to move it on."), and empty-state lines.

**Layout**

- A top bar on `--panel` (white in light mode, black in dark), 64px high: the wordmark "Accountable" with a Midnight "A" tile, the five sections as tabs with Lucide icons (the current one is a Sea Green pill with Midnight text; Pipeline uses the Kanban icon), the "Search everything" box, the mode toggle (R10.1), and a primary "Add deal" button on the right. No line under the bar, only a faint shadow. Below 1200px wide, the tabs drop their icons and the margins tighten to 24px.
- Content sits on `--bg` with 40px side margins and 20px gutters between panels. On wide screens the dashboard content is at most 1360px wide, centred.
- **One Midnight panel per page**, at the top, rounded 16px: the revenue panel on the dashboard and the summary panel on the pipeline. Text on it is white or Sea Mist; Sea Green is used as is. Other pages start with a plain title row (title, search, primary action). In light mode this is the only dark surface; in dark mode it stays Midnight, a little lighter than the page and the black panels (decision 16).
- Primary buttons: Sea Green with Midnight text. Secondary: `--panel-raised` with `--ink` text and a soft shadow. Delete: Raspberry with white bold text. The same in both modes.
- Toasts are Midnight with white text in both modes; error toasts are `--raspberry-deep` with white text.
- Stage tags are small rounded pills in the stage color (decision 1); status tags use Cerulean for Lead, Marigold for Qualified, Sea Green for Customer.
- "Late" and "Overdue" are Raspberry pills. A late pipeline card has a pale Raspberry background and Raspberry text on its close date; no edge borders on cards.

**Dashboard layout**

1. Midnight panel: greeting, 12-month revenue total and this month's figures on the left (about 300px); the revenue line chart on the right, a Sea Green line with a Sea Green area fading out beneath (the one gradient on the page), dots and the Revenue / Deals toggle.
2. Three tiles in the proportions 1.7 : 1 : 1: open pipeline with its stage split, expected revenue, then overdue follow-ups. Each has a rounded square icon on the left; the overdue icon is solid Raspberry.
3. Two equal panels: the top-down funnel, and the won-and-lost value bar chart.
4. Follow-ups, full width, three columns.
5. Recent activity, full width, two-column timeline.

**Pipeline layout**

1. Midnight panel: title (28px), hint, the four totals on the right, and the open-value split bar under them. Below 1200px the hint is hidden.
2. The board: four open columns of equal width, then Won and Lost at about 0.8 of that width. Open columns are `--panel` panels with cards on the `--bg` tint inside; Won and Lost are translucent `--panel` with no shadow, so they read as closed, with a plain drop area and compact rows separated by thin lines. At 1024px the columns narrow and the board still fits.

Charts use Instrument Sans for labels, JetBrains Mono for axis figures, gridlines in `--line` (Sea Mist at 12% on the Midnight panel, in both modes), and tooltips on `--panel-raised` with exact amounts. Chart and funnel colors come from the tokens, so they follow the mode like everything else; the revenue line chart sits on the Midnight panel and looks the same in both modes.

**Tone**

Plain labels: "Add deal", "Log activity", "Mark done", "Delete deal". No exclamation marks. Success messages are short: "Deal saved." Error messages say what to do: "Enter an email address like name@company.com."

### Sample data

Written by `backend/app/seed.py` for a business that sells B2B software, with a fixed random seed and dates relative to the seed day (decision 14).

- 15 organizations across manufacturing, logistics, healthcare, financial services, retail, education, legal and construction.
- 40 contacts: about 14 Leads, 12 Qualified, 14 Customers. Most belong to an organization, 3 don't.
- 40 deals, $5,000–$150,000, named like "Northwind – Fleet tracking rollout":
  - about 14 Won and 6 Lost, closed across the past 12 months, more in recent months so the line rises;
  - about 20 open across all four open stages, closing over the next 4 months, 4 of them already late;
  - 2 deals with a probability set by hand;
  - each with a stage-change history leading to its current stage.
- Card order: open columns by close date; Won and Lost most recently closed first.
- Over 100 activities: notes, calls and emails across contacts and deals over the past 12 months, plus the stage-change entries. About 15 have follow-ups: 4 overdue, 2 due today, 5 in the next 7 days, the rest later, and a few already done.

### Testing

`npm test` runs all three suites in turn and fails if any fails. Tests never touch your data: pytest gives each test its own database file, and the end-to-end tests run on spare ports (API 8799, web 5199) with a seeded database in a temporary folder, so they can run while `npm run dev` is running.

`npm run check` wraps the tests in the project's checks: formatting, lint and a complexity limit of 15, types, a gitleaks scan, then every suite with unit test coverage of at least 80% for the backend and for the frontend. `npm run check:quick` leaves out the end-to-end tests. A lefthook pre-commit hook formats staged files and runs lint, types and gitleaks; Claude Code hooks run `npm run check:quick` at the end of each turn and block edits to `.env`.

- **pytest** (`backend/tests/`): validation (R2), stage rules through PATCH and `/move` (R3), delete effects and counts (R4), activities and follow-up groups, timelines (R6), card ordering and renumbering, lists (R5), dashboard figures against a small hand-made dataset with a fixed `today` (R8), the seed's counts and spreads, startup create-and-seed (R1.3), the Host check (R1.7).
- **Vitest** (next to the code in `frontend/src/`): reading and saving the mode, including a missing, unknown or unreadable value (R10.2, R10.4); the toggle's name, pressed state and icon; money and date formatting, board totals after a move, form validation, the deal form's probability, the table's search, sort and empty states, the delete dialog's message, the funnel, timeline entries, the API client's errors, the combobox, and each page rendered whole against a fake API that answers with responses captured from the seeded backend (`frontend/src/test-fixtures/api.json`), with the clock fixed at that seed day.
- **Playwright** (`e2e/`): starts both servers itself, then walks through the product: add, search, sort, edit and delete each record type and check linked records; filter contacts; drag a card across and within columns, by mouse and keyboard, and refresh; a failed move rolls back; add a deal in a column; log an activity and follow-up and see it on every timeline it belongs to and on the dashboard; mark a deal Won and check the close date and dashboard; restart the backend and reseed; every page at 1024px; no requests leave the computer; the mode toggle switches every section and the choice survives a reload, with no flash of light mode (R10); every section in light mode matches its reference screenshot (R10.6). `e2e/docs-screenshots.spec.ts` writes the dashboard and pipeline screenshots in `docs/changes/dark-mode/`; it runs only with `DOC_SCREENSHOTS=1`, so it isn't part of `npm test`. Every test fails on any browser console error. The spec files are labelled with the success criteria of the change that added them (SC1–SC8 are from `docs/changes/mvp/intent.md`; dark-mode SC2 and SC4 are from `docs/changes/dark-mode/intent.md`).

**Light-mode screenshots (R10.6).** The reference screenshots in `e2e/light-mode.spec.ts-snapshots/` were taken from the code before dark mode was added, at 1280×900 in the UTC time zone, one set per platform the check runs on (`-darwin` for macOS, `-linux` for CI). There is one full-page screenshot per section and record page (`/organizations/9`, `/contacts/9`, `/deals/4`), and one of the window for each of three open states: the delete dialog on a deal, the Add deal side panel, and the toast after saving a deal. So that dates and figures don't change from day to day, that test answers `/api` with the captured responses in `frontend/src/test-fixtures/api.json` and fixes the browser clock at their seed day, 2 Dec 2026 10:00, as the Vitest page tests do. Adding the toggle moves the search box, so the top bar's right-hand group (from the search box to the right edge: search, toggle, Add deal) is hidden in those screenshots, and the search box and the top bar's "Add deal" button are compared as screenshots of their own instead. Animations and the caret are off, and any difference of a single pixel fails the test. The same spec fails if any reference is missing its macOS or Linux twin, so a reference made on one platform can't pass locally and fail on CI. To remake the references after a Chrome update, check out the reference commit, run the test with `--update-snapshots` and look at the diff; never remake them to hide a real light-mode change.

Passing tests isn't the whole check: a change that touches the UI is also used in Chrome by a person, screen by screen, with the console open, and the result recorded in `docs/STATUS.md`.
