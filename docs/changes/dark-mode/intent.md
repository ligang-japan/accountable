# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice in the browser (localStorage), not the database. The page opens in the remembered mode with no flash of the other one.
- Light mode looks exactly as it does today, apart from the toggle.
- Dark mode follows the brand's dark surfaces: a `#04232E` page with black panels and cards. The Midnight panel at the top of the dashboard and the pipeline stays Midnight, with the same text, so it still reads as the headline panel.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
4. An end-to-end test compares every section in light mode against screenshots taken before the change, with the toggle masked out, and finds no difference.
