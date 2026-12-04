# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Contrast:** in every mode, text as it's rendered (including chart, funnel and other SVG text) is 4.5:1 or better on what it sits on, or white at 14px bold and up on Cerulean or Raspberry (decision 2). Check the real size and weight, not only the token pair.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what `docs/spec.md` and the current change's `docs/changes/<branch name>/plan.md` say, with nothing missing and nothing extra.
- **Coding standards:** the code follows `docs/STANDARDS.md`.
- **Code the spec doesn't describe:** flag any behavior in the code that `docs/spec.md` doesn't describe. Either the spec needs updating or the code shouldn't be there.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
