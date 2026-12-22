## What changed

<!-- One or two sentences. Link the issue if there is one. -->

## Why

<!-- The user-visible problem or gap this closes. -->

## Verification

- [ ] `npm test` passes (skill check + 49 tests)
- [ ] `npm run audit:slop` still reports 86/100, F, exit 1
- [ ] `npm run audit:clean` still reports 0/100, A, exit 0
- [ ] Docs updated if a rule, option, reporter or command changed (`README.md`, `docs/`, `CHANGELOG.md`)

## Score impact

<!-- If rules or examples changed, show before → after for both fixtures. Otherwise write "none". -->

| Fixture | Before | After |
| --- | --- | --- |
| `examples/slop` | 86/100 · F | |
| `examples/slopsniff` | 0/100 · A | |
