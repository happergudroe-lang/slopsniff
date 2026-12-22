# Contributing to slopsniff

Thanks for helping make the audit less gameable and easier to act on. Bug reports, false-positive reports, new rules, reporters and docs fixes are all welcome.

## Quick start

```bash
git clone https://github.com/happergudroe-lang/slopsniff.git
cd slopsniff
npm test            # skill check + 52 tests (Node >= 18, zero install)
npm run audit:slop  # examples/slop should report 86/100, F, exit 1
npm run audit:clean # examples/slopsniff should report 0/100, A, exit 0
```

There is no install step: the project has zero runtime and dev dependencies and runs on Node's built-in test runner.

## Ground rules

- **The audit is the referee.** Do not weaken a rule, raise a cap or lower a weight to make a fixture pass. Fix the fixture, or add a legitimate config override.
- **One behaviour per PR.** A rule change, a reporter change and a docs rewrite are three PRs.
- **Evidence must stay honest.** A hit needs `file:line` evidence. A rule that cannot point at a line is not ready.
- **No new dependencies** in the runtime package. Scripts used only for development (for example Playwright for screenshots) must stay outside `package.json` dependencies.
- **Document the limitation.** Every heuristic has false positives; say so in the rule's `why`/`tip` and in `docs/RULES.md`.

## Adding or changing a rule

1. Add the rule in `src/rules/builtin.mjs` with a unique `id`, `title`, `group`, `weight`, `cap`, a `pattern`/`patterns`/`detect`, plus `why` and `tip`.
2. Document it in `docs/RULES.md` and, if it is a new family of tell, in `references/slop-patterns.md`.
3. Add a test in `tests/rules.test.mjs` with a positive case and at least one negative case (a clean look-alike that must not hit).
4. If the change alters the score of `examples/slop` or `examples/slopsniff`, update the expected values in `tests/`, `scripts/check-skill.mjs`, `README.md` and the handoff/calibration copy together. The two example pages must stay the same fictional product.
5. Run `npm test` and `npm run test:skill`.

## Changing the reports or CLI

- Report shapes are a public contract. JSON is `schemaVersion: 2`; adding a field is fine, renaming or removing one needs a major version and a `CHANGELOG.md` entry.
- Exit codes are `0` pass, `1` fail, `2` usage/config error. Keep them stable.
- Update the matching test in `tests/reporters.test.mjs` or `tests/cli.test.mjs`, and every affected doc snippet in `README.md` and `docs/`.

## Docs and visual fixtures

- Visual fixtures live in `assets/visual-regression/` and are regenerated with `npm run capture:fixtures` (Playwright, available as a local dev tool; it is not a package dependency).
- The README hero image is rendered from `assets/social-preview/social-preview.html` at 1280×640; the PNG output is committed. The same PNG is uploaded to GitHub Settings → Social preview.
- Keep README claims synced with reality: rule count, test count, scores, versions and links.

## Commit and PR style

- Conventional-ish subject lines: `fix:`, `feat:`, `docs:`, `test:`, `chore:`. Explain **why** in the body.
- PRs should state what changed, the before/after score on the two fixtures, and how you verified it (`npm test` output).
- Fill in the pull request template.

## Releasing

Releases are cut by a maintainer:

1. Pick a fresh version (never reuse a staged or yanked version number), update `package.json`, `src/version.mjs`, `CHANGELOG.md` and `README.md` examples.
2. `npm test`, then `npm publish --access public`.
3. Push a `vX.Y.Z` tag and create a GitHub Release with the changelog and a skill zip + `SHA256SUMS.txt` attached.
4. Verify `npm view slopsniff version`, install in a clean directory with `npx -y slopsniff@X.Y.Z --version`, and check the release assets.

Note: the maintainer's npm account uses a security-key 2FA (Windows Hello). Publish with a short-lived granular bypass-2FA token created on npmjs.com, and revoke it immediately after the release.

## Reporting a false positive

Open the "False positive" issue form, paste the offending snippet (with the rule id and the line), and say what the correct behaviour should be. A minimal HTML/CSS repro is worth more than a paragraph.
