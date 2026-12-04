# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Sources: the review in `docs/changes/<branch>/`, the "Choices made during the build" and Done entries in `docs/STATUS.md`, the fixes made during the build, and anything the person asked for again or did themselves.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. "Twice" counts across changes too: look for the same kind of mistake in `docs/STATUS.md` and earlier reviews. Write the correction as a general rule, with this change's case as the example. Before adding a check, make sure it fails on the mistake. If it fails now because the fix needs the person, say so.
3. Remove anything out of date, including what this change's fixes made untrue in `docs/STATUS.md`, `docs/spec.md` and the change's own notes.
4. Record in `docs/STATUS.md` what this round changed in the harness, and what's left for the person.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
