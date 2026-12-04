# Plan: dark mode

How the change in `intent.md` is built and proven. The behavior is in `docs/spec.md`: decisions 15–17, R10, and Look and feel. No new dependencies are needed: the toggle uses Lucide icons, which the app already has, and the tests use Playwright and Vitest, which it also already has.

## Files that change

### Light-mode reference (Phase 0)

| File | Change |
| --- | --- |
| `e2e/light-mode.spec.ts` | New. SC4: compares light-mode screenshots of every page with the references. |
| `e2e/light-mode.spec.ts-snapshots/` | New. Reference PNGs from today's code, one set for macOS (`-darwin`) and one for Linux (`-linux`). |
| `e2e/fixtures.ts` | New helper `useCapturedApi(page)`: answers `/api/*` from `frontend/src/test-fixtures/api.json` and fixes the browser clock at the fixtures' seed day (2 Dec 2026, 10:00), as the Vitest page tests do. |

### Tokens: every color in one place (Phase 1)

| File | Change |
| --- | --- |
| `frontend/src/styles/tokens.css` | Gains a token for every color now written elsewhere, with exactly today's light values. Examples: the top bar's shadow, the hover and pressed button fills (`#05c492`, `#e03a62`), the table header and row tints (`#f8fafb`, `#fafbfc`), the closed-column fill, the scrim, the toast and overlay shadows, the text colors on the Midnight panel (Sea Mist at 75% and 80%), and the ring track. |
| `frontend/src/styles/global.css` | Every hex, `rgb()`/`rgba()` and `#fff` is replaced by a token. Surfaces that mean "Midnight" (the wordmark tile, toasts) use `--midnight` instead of `--ink`, so they stay Midnight when `--ink` turns light in dark mode. |
| `frontend/src/lib/stages.ts` | `STAGE_COLOR` and `STATUS_COLOR` hold `var(--…)` references instead of hex values. New tokens cover the two values that aren't tokens yet: the Won soft tint `#DCE4E7` and the Lost text `#53666D`. |
| `frontend/src/components/charts/RevenueLine.tsx`, `WonLostBars.tsx`, `Funnel.tsx`, `StageSplitBar.tsx` | Colors come from tokens through class names styled in `global.css` (`fill`, `stroke` and `stop-color` are CSS properties), not hex values in props. The Funnel's chip uses `--bg`, its Won text uses white on `--won`, and its rim uses a token. |
| `frontend/src/components/ProbabilityRing.tsx` | The ring's track and centre use tokens. |
| `frontend/src/pages/Dashboard.tsx` | `color: '#fff'` on the overdue tile icon becomes a token. |

### Dark mode (Phase 2)

| File | Change |
| --- | --- |
| `frontend/src/styles/tokens.css` | A `:root[data-theme='dark']` block with the dark value of every color token (spec tokens table). |
| `frontend/index.html` | A few lines of inline script in `<head>`, before the stylesheet loads: read `accountable.theme` from localStorage inside `try`, and set `data-theme="dark"` on `<html>` when it is `dark` (R10.3, R10.4). The favicon's own colors stay as they are; the favicon isn't part of the page. |
| `frontend/src/lib/theme.ts` | New. `THEME_KEY`, `readTheme()` (anything but `dark` means light, and it never throws), `applyTheme(mode)` (sets or removes the attribute and saves the choice, ignoring storage errors), and a `useTheme()` hook. |
| `frontend/src/components/ThemeToggle.tsx` | New. A secondary icon button with Moon or Sun, accessible name "Dark mode", `aria-pressed`, and a tooltip saying "Switch to dark mode" or "Switch to light mode" (R10.1). |
| `frontend/src/components/TopBar.tsx` | Places `ThemeToggle` between `GlobalSearch` and "Add deal". |
| `frontend/src/styles/global.css` | Styles the toggle: the same 36px height as the other buttons, and the same at every width down to 1024px. |

### Tests (Phases 0–3)

| File | Change |
| --- | --- |
| `frontend/src/lib/theme.test.ts` | New: reading, saving and applying the mode. |
| `frontend/src/components/ThemeToggle.test.tsx` | New: the toggle's name, state, icon, tooltip and keyboard use. |
| `frontend/src/styles/tokens.test.ts` | New: both modes define the same color tokens, and every text and background pair passes contrast. |
| `frontend/src/styles/noStrayColors.test.ts` | New: no color values outside `tokens.css` (proves "no scattered overrides"). |
| `frontend/src/App.test.tsx` | Checks that the top bar shows the toggle. |
| `frontend/src/components/charts/Funnel.test.tsx` | Updated if it asserts hex fills. |
| `e2e/theme.spec.ts` | New. SC2: the toggle, remembered after a reload, with no flash. |
| `e2e/docs-screenshots.spec.ts` | New. SC3: writes the four PNGs into `docs/changes/dark-mode/`. It runs only when `DOC_SCREENSHOTS=1` is set, so it isn't part of `npm test`. |
| `e2e/start.spec.ts` | The test at 1024px also checks that the toggle is visible and that the top bar doesn't overflow. |

### Docs (Phase 4)

| File | Change |
| --- | --- |
| `docs/spec.md` | Brought into line with what was built: the extra tokens found in Phase 1 (with their dark values), the favicon exception to "no other file holds a color value", and the exact mask used by the light-mode comparison (see Risk 2). |
| `docs/STATUS.md` | Dark mode done; how to update the light-mode screenshots; the manual walkthrough result. |
| `docs/changes/dark-mode/dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` | SC3. |

## Order of work

Each phase ends with `npm run check:quick` passing, and with `e2e/light-mode.spec.ts` passing from Phase 1 on.

### Phase 0: freeze light mode, before any UI code changes

1. Add `useCapturedApi` to `e2e/fixtures.ts`. Make sure the captured responses render each page fully: the five sections plus `/organizations/9`, `/contacts/9` and `/deals/4`. Add whatever the pages also call (such as the follow-ups and timelines) if anything is missing.
2. Write `e2e/light-mode.spec.ts`:
   - At 1280×900, take a full-page screenshot of each of the 8 pages, plus 3 open states: the delete dialog on a deal, the Add deal side panel, and a toast after a save.
   - Turn off animations and the caret, with zero pixels allowed to differ.
   - Mask the top bar's right-hand group, from the left edge of the search box to the right edge (see Risk 2). Take separate element screenshots of the search box and the "Add deal" button, which don't depend on where those sit.
3. Run the test with `--update-snapshots` on the unchanged code to make the `-darwin` set. Make the `-linux` set the same way in Docker, with Playwright's image and Google Chrome installed in it, so CI has references too.
4. Commit the spec and both sets before touching any UI file. This commit is the evidence that the references come from the old look.

### Phase 1: move every color into tokens (light mode unchanged)

1. Add the missing light tokens to `tokens.css`, each with the exact value it replaces.
2. Replace the color values in `global.css`, `stages.ts`, the charts, `ProbabilityRing` and `Dashboard.tsx` with tokens.
3. Check first, in one chart, that a `fill` set by a class shows up in a Recharts SVG in Chrome. If it doesn't, read the tokens with `getComputedStyle` in a small hook instead. Either way, colors stay in `tokens.css`.
4. Add `noStrayColors.test.ts`.
5. Proof: `e2e/light-mode.spec.ts` passes unchanged, which shows the refactor moved no pixels.

### Phase 2: dark tokens and the toggle

1. Add the dark block to `tokens.css`. For tokens Phase 1 added that the spec doesn't list, choose dark values that pass the contrast test.
2. Add `lib/theme.ts`, the inline script in `index.html`, `ThemeToggle`, and its place in `TopBar`.
3. Add `theme.test.ts`, `ThemeToggle.test.tsx` and `tokens.test.ts`.
4. Proof: the light-mode comparison still passes, with the new toggle inside the masked group, and the unit tests pass.

### Phase 3: dark mode on every screen

1. Walk every page and state in dark mode in Chrome, with the console open:
   - the top bar, tables, search results, forms and comboboxes;
   - side panels, dialogs, toasts and tooltips;
   - the board, the drag overlay, late cards, and the Won and Lost columns;
   - the funnel, both charts, the follow-ups and the timeline.
   Fix anything still showing a light surface, or text that's hard to read, by changing tokens only.
2. Write `e2e/theme.spec.ts` and `e2e/docs-screenshots.spec.ts`, then extend the 1024px test.
3. Make the four SC3 screenshots: `DOC_SCREENSHOTS=1 npx playwright test e2e/docs-screenshots.spec.ts`.

### Phase 4: finish

1. Update `docs/spec.md` (see Files that change) and `docs/STATUS.md`.
2. Run `npm run check` until it passes.
3. Walk through both modes by hand in Chrome, as the spec asks for UI changes, and record the result in `docs/STATUS.md`.

## Risks

1. **The references must come from the old code.** If any UI file changes before Phase 0 is committed, SC4 proves nothing. *Mitigation:* Phase 0 is its own commit, made before any change to `frontend/`. Reviewers can check that `git log` shows the snapshots first.

2. **Adding the toggle moves the search box.** The search box is pushed right with `margin-left: auto`, so a 36px toggle shifts it left. Masking only the toggle would still fail the comparison. *Mitigation:* the full-page comparison masks the top bar's right-hand group, and the search box and "Add deal" are compared as element screenshots instead. This is a little looser than "the toggle masked out" in the intent, so please confirm it, or choose a different place for the toggle that moves nothing.

3. **The screenshots change from day to day.** The e2e database is seeded with dates relative to today (decision 14), and the greeting depends on the time of day. *Mitigation:* the light-mode test uses the captured API responses and a fixed clock (Phase 0.1), not the live backend.

4. **macOS and Linux render differently, and Chrome updates change pixels.** CI runs on Ubuntu with whatever Chrome the runner has, so a Chrome update can fail the test with no code change. *Mitigation:* separate `-darwin` and `-linux` references, made in Docker. `docs/STATUS.md` explains how to remake them after a Chrome update: check out the reference commit, run `--update-snapshots`, and look at the diff. Remaking them must never be used to hide a real light-mode change.

5. **Recharts and colors from CSS.** Recharts writes `fill` and `stroke` as SVG attributes, and a `var()` in an attribute isn't reliable. *Mitigation:* set chart colors through class names and CSS properties, checked early in Phase 1.3, with a computed-style fallback.

6. **Tokens that mean "Midnight" versus "text".** Today `--ink` does both jobs (text, and also the wordmark tile and toast backgrounds). If it isn't split, those turn Sea Mist in dark mode and fail contrast. *Mitigation:* `--midnight` for surfaces (Phase 1). The contrast test and the Phase 3 walkthrough catch any that are missed.

7. **A flash of light mode.** If the mode were applied from React, the page would first paint in light. *Mitigation:* the inline script in `<head>`, and an e2e check of the first paint. The key `accountable.theme` is written in two places (`index.html` and `lib/theme.ts`), so a unit test checks they match.

8. **The top bar at 1024px.** Adding a button to a full bar could make it wrap or overflow. *Mitigation:* the extended 1024px test checks that the bar's scroll width isn't wider than its own width.

9. **Contrast values the spec doesn't list yet.** Phase 1 will find colors with no dark value in the spec (Lost text, the Won tint, text on the closed columns). *Mitigation:* `tokens.test.ts` checks every text and background pair in both modes, and the new values go into the spec in Phase 4.

## Proof

| Success criterion | Proven by |
| --- | --- |
| SC1 `npm run check` passes | Phase 4, step 2 |
| SC2 the toggle works and is remembered | `e2e/theme.spec.ts` |
| SC3 four screenshots saved | `e2e/docs-screenshots.spec.ts` writes them into `docs/changes/dark-mode/` |
| SC4 light mode is unchanged | `e2e/light-mode.spec.ts` against the Phase 0 references |

### Unit tests (Vitest)

**`lib/theme.test.ts`** (R10.2, R10.4)
- With nothing stored, an unknown value, or a localStorage that throws, `readTheme()` returns light.
- `readTheme()` returns dark when `dark` is stored.
- `applyTheme('dark')` sets `data-theme="dark"` and saves `dark`. `applyTheme('light')` removes the attribute and saves `light`.
- `applyTheme` still sets the attribute when saving throws.
- The key in `frontend/index.html`'s inline script equals `THEME_KEY`.

**`components/ThemeToggle.test.tsx`** (R10.1)
- A button named "Dark mode" with `aria-pressed="false"`, a Moon icon and the tooltip "Switch to dark mode".
- After a click: `aria-pressed="true"`, a Sun icon, the tooltip "Switch to light mode", the attribute set on `<html>`, and `dark` saved.
- Enter and Space switch it too.
- It starts pressed when `dark` is stored.

**`styles/tokens.test.ts`** (R10.7, decision 16)
- It parses `tokens.css`: every color token in `:root` has a dark value, and the dark block defines nothing that isn't in `:root`.
- Every text and background pair, in both modes, is 4.5:1 or better. The pairs include ink, muted and faint text on `--bg`, `--panel` and `--panel-raised`; each `-text` on `--panel` and on its `-soft`; white on `--raspberry-deep`, `--midnight` and `--won`; and the Midnight panel's text.
- White on the Cerulean and Raspberry fills is allowed only at 14px bold, as in decision 2.
- The light values equal today's (a fixed list), as a fast first check that light mode is unchanged.

**`styles/noStrayColors.test.ts`** (Look and feel, Tokens)
- No hex, `rgb()`, `rgba()`, `hsl()` or color keyword such as `white` in `frontend/src/**/*.{ts,tsx,css}` outside `tokens.css`, test files and `test-fixtures/`.
- None in `frontend/index.html` apart from the favicon's data URI.

**`App.test.tsx`**
- The top bar shows the "Dark mode" toggle between "Search everything" and "Add deal".

**Existing tests**
- They all still pass. `Funnel.test.tsx` is updated only where it checked hex colors.

### End-to-end tests (Playwright)

**`e2e/theme.spec.ts`**, labelled dark-mode SC2 (R10.1–R10.5). Each test starts with empty localStorage.
- **Default:** the app opens in light mode: `<html>` has no `data-theme`, the body background is `#F0F4F5`, and the toggle isn't pressed.
- **Switch:** pressing the toggle on the dashboard turns the page `#04232E` and the panels black, with no reload (no new navigation).
- **Remembered:** after a reload it's still dark. Going to each of the other four sections and a record page shows dark in every one. After a browser restart (a new page in the same context) it's still dark.
- **No flash:** with `dark` stored, an init script records the body's background at `DOMContentLoaded`, before React mounts, and it's already `#04232E`.
- **Back to light:** pressing it again and reloading gives light, with `light` stored.
- **Keyboard:** Tab to the toggle, then Space switches the mode.
- **Storage blocked:** with a localStorage that throws, the app opens in light mode, the toggle still switches for the visit, and there are no console errors (the existing console guard checks this).
- **Overlays follow the mode:** in dark mode, the Add deal side panel, a delete dialog, a toast after saving, and a chart tooltip each have a dark background and Sea Mist text, checked by computed style.
- **Pipeline in dark mode:** dragging a card to another column still works, and a late card has the dark Raspberry tint.

**`e2e/light-mode.spec.ts`**, labelled dark-mode SC4 (R10.6, decision 17)
- In light mode, at 1280×900, with the captured API and a fixed clock, each of these matches its reference with zero pixels different: Dashboard, Organizations, Contacts, Deals, Pipeline, `/organizations/9`, `/contacts/9`, `/deals/4`, the delete dialog, the Add deal side panel, and a toast.
- The top bar's right-hand group is masked (Risk 2), and the search box and "Add deal" each match their own element references.

**`e2e/start.spec.ts`** (existing 1024px test, extended)
- On every page at 1024px, the toggle is visible and the top bar doesn't overflow.

**`e2e/docs-screenshots.spec.ts`**, dark-mode SC3, run only with `DOC_SCREENSHOTS=1`
- Writes `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` into `docs/changes/dark-mode/`.

**Existing e2e tests**
- They all still pass in light mode, including the console-error guard and the "no requests leave the computer" check. The inline script makes no requests.

### By hand

- Both modes in Chrome, screen by screen with the console open, including at 1024px. The result goes in `docs/STATUS.md`, as the spec asks for UI changes.
