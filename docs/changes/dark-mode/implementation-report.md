# Dark mode: implementation report

5 Dec 2026, branch `dark-mode`. Built from `plan.md`, phase by phase. Nothing is committed.

## Result

| Success criterion | Status | Evidence |
| --- | --- | --- |
| SC1 `npm run check` passes | ✅ locally | 98 pytest, 212 Vitest (94.5% statements, 84.6% branches), 63 Playwright, lint, types and gitleaks all clean |
| SC2 the toggle works and is remembered | ✅ | `e2e/theme.spec.ts`: 9 tests |
| SC3 four screenshots | ✅ | `dashboard-light/dark.png`, `pipeline-light/dark.png` in this folder |
| SC4 light mode unchanged | ⚠️ macOS only | `e2e/light-mode.spec.ts` passes with 0 pixels different against references taken before any UI change. **The `-linux` set is missing, so this test fails on CI** (see Blocked) |

## Blocked: Linux references

Docker on this Apple-silicon Mac runs amd64 images under qemu, and Google Chrome crashes on launch there (`qemu: uncaught target signal 5`). Google Chrome has no arm64 Linux build. Options:

1. **Turn on Rosetta in Docker Desktop** (Settings → General → "Use Rosetta for x86_64/amd64 emulation"). Then I make the set from the old UI: a worktree at the commit before the UI changes, with the new `e2e/` files copied in. This is the recommended option.
2. Generate them on CI from that same pre-change commit, then download the PNGs.

Either way, they must come from code without the UI changes.

## Commit order (Risk 1)

The plan wants the references committed before any UI change. You make the commits, so I made the `-darwin` references before touching `frontend/` and left the commits to you. To keep that order in history, make the first commit from only these files:

- `e2e/fixtures.ts` (adds `useCapturedApi`)
- `e2e/light-mode.spec.ts`
- `e2e/light-mode.spec.ts-snapshots/`

Then commit everything else.

## Where the build differs from the plan

| Point | What I did | Why |
| --- | --- | --- |
| Top-bar mask (Risk 2) | The right-hand group is hidden with an injected stylesheet (`visibility: hidden`). The search box and "Add deal" are compared as element screenshots | Playwright masks follow elements, so a moved search box would differ anyway. The `style` option of `toHaveScreenshot` had no effect here |
| Open states | Compared as window screenshots, not full page | Overlays are fixed to the window; a full page cuts the scrim at 900px |
| Stylesheets | `tokens.css` and `global.css` are now linked from `index.html` right after the inline script, no longer imported in `main.tsx` | In dev, Vite adds CSS from JavaScript, so the first paint would be unstyled (white) |
| No-flash test | Checks the background in the first animation frame, which runs just before the first paint | At `DOMContentLoaded` the app has already loaded. I confirmed the test fails when the script is broken |
| Chart colors | Recharts ticks need `!important`, because Recharts copies their fill into an inline style | Found while checking Phase 1.3; the computed style is now correct in both modes |
| Toast check | Expects Midnight with white text in dark mode, not Sea Mist | The spec says toasts look the same in both modes |
| Tooltip | The toggle's tooltip is the browser's own (`title`) | The app has no tooltip component |
| Extra tokens | 20 or so beyond the spec's table, all added to the spec with their dark values | `tokens.test.ts` checks every contrast pair in both modes; all pass |

## Walkthrough

I went through every page and state in dark mode in Chrome through Playwright and fixed one bug: the toggle's icon was squeezed to 8px. **Still to do (you):** walk through both modes yourself in Chrome, as `docs/STATUS.md` says.
