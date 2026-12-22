# Visual regression fixtures

These PNGs are deterministic above-the-fold viewport captures rendered directly from the two example pages with Playwright Chromium.

| Fixture | Expected static audit | Viewport |
| --- | --- | --- |
| `slop-desktop.png` | 86/100, F | 1366 × 900 |
| `slop-mobile.png` | 86/100, F | 390 × 844 |
| `clean-desktop.png` | 0/100, A | 1366 × 900 |
| `clean-mobile.png` | 0/100, A | 390 × 844 |

Use them to calibrate visual review: the static audit finds known code-level tells, while the screenshots show hierarchy, spacing, density, responsive layout, and whether the chosen design direction is actually visible.

Recapture after changing either example page:

```bash
npm install --no-save playwright
npm run capture:fixtures
```

The screenshots are test fixtures, not product marketing images.
