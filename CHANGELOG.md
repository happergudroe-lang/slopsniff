# Changelog

## 3.3.0 — 2026-12-24

### Added
- **Brand exemptions (`brand`)**: declare real brand identity in config — `brand.colors` (hex), `brand.families` (Tailwind colour names), `brand.fonts` — or via `--brand-color` / `--brand-family` / `--brand-font`. Declared values are masked with same-length characters before any rule runs, so line/column/snippets/baseline fingerprints are unchanged; the report records `brand: { colors, families, fonts, masked }` and console shows how many values were exempted. The recommended fix for a violet brand is configuration, not rewriting code to please the linter.
- **Dynamic class-name expansion**: `rounded-${size}`, `` `bg-${color}-500` ``, `'shadow-' + size` and similar concatenations in JS/JSX/TSX/Vue/Svelte/Astro/HTML are expanded into representative Tailwind candidates, scanned, and mapped back to the exact expression with a `dynamic class … → …` note. One expression counts once per rule (no score inflation), hits keep baseline fingerprints, and the report exposes `dynamicClasses: { enabled, expressions, candidates }`. Turn off with `dynamicClasses: false` or `--no-dynamic`. Colour candidates require a colour-hint identifier or numeric shade; `text-${size}` is not treated as a colour.
- Console footer shows brand exemptions and dynamic expansion counts; schema.json and docs/CONFIG.md document both options; 4 new tests (56 total) cover dynamic expansion/mapping/dedupe, brand masking, CLI flags and invalid config.

### Changed
- README "Honest limitations" expanded: static-audit scope, heuristic limits of dynamic expansion, brand config guidance, and project maturity (young single-maintainer project — pin versions, report false positives).

### Fixed
- A brand colour or brand typeface no longer forces a choice between a false-positive score and rewriting the brand: exempt it in config or with `--brand-*` flags.

## 3.2.0 — 2026-12-22

### Changed
- Much rounder small windows and controls. Window radius 30 px, cards and panels 28 px, sidebar/group pills 12 px, code chips 8 px; push buttons, filter chips, search field and the segmented appearance control are full capsules; mobile dock 30 px with 24 px tabs; minimised bar 24 px. `corner-shape: squircle` still layers continuous corners on top.
- Real material on the inner cards. The content sheet now carries a stronger fixed mesh (azure/coral/mint/violet in light, blue/magenta/teal/violet in dark), and every card is a frosted-glass tile: 36% (light) / 46% (dark) translucent fill, a strong top-left white specular sweep, a diagonal reflection band, a bottom bounce light, a 0.75 px inner glass edge, 1.5 px top rim and deep layered shadows. The grade card, metadata inspector, signal list, fix list and empty state all pick up the colour behind them.
- Bigger glass controls to match: 32 px capsule buttons and chips, 36 px capsule search field, 30 px capsule segmented control, richer button/chip shadows and inner rims, capsule code chips, and larger card padding so content clears the 28 px corners.
- Text tokens retuned for the stronger wash (`--ink-2` / `--ink-3` in both themes, glass label tokens in dark) so secondary text stays above 4.5:1 on the sheet and on the tinted tiles.
- Live `backdrop-filter` stays limited to toolbar/sidebar/mobile dock/capsules/sticky bar; the richer card material is still baked translucency, so the GPU frame audit stays at 60 fps (fast scroll max 16.8 ms, same as 3.1.9).


## 3.1.9 — 2026-12-22

### Changed
- Restored round, Apple-style geometry. Window radius is 22 px (was 12), cards 16 px, buttons and pills 9–10 px, search 11 px, segmented control 10 px with an 8 px thumb, chips full capsules, mobile tab bar 28 px; `corner-shape: squircle` adds continuous corners where the browser supports it. The window now sits on a 20 px desktop margin so the corners and shadow read clearly.
- Brought back Liquid Glass on the outer window. The desktop is a pastel azure/peach/mint/lavender mesh wallpaper (deep blue/magenta/teal/violet in dark mode) that shows around and through the window; toolbar, sidebar, mobile dock, reopened and minimised capsules use translucent tinted glass with a specular gradient, inset rim, the pointer-tracked radial sheen and a crisp outer window rim.
- Gave the inner small windows the same material: the content sheet carries a soft fixed ambient wash, and the grade card, metadata inspector, signal list, fix list and empty state are frosted glass panels with translucent fill, a diagonal specular sheen, a bright perimeter edge and layered shadows. Buttons, chips, the search field and the copy toast use matching translucent fills and highlights.
- Kept scrolling and transitions at 60 fps: live `backdrop-filter` is limited to the `.glass` chrome, the sticky section bar while stuck and the mobile dock; the inner panels are translucent over an already smooth wash instead of each running a blur pass. Re-measured on a GPU-enabled Chromium: per-frame scroll, filter, nav scroll, disclosure, copy, dock hover, theme switch and 4× CPU-throttled mobile taps stay at 60 fps (one 50 ms frame on the mobile chip filter); the previous inner-panel blur dropped fast scroll to roughly half that.
- Tuned glass label tokens (`--ink-glass-*`) and dark glass opacity so secondary text on the colourful chrome stays above 4.5:1 in both appearances.


## 3.1.8 — 2026-12-22

### Changed
- Rebuilt the report chrome as a real macOS split view instead of panels floating inside a window: one full-width translucent toolbar (traffic lights, centred window title, appearance control), a full-height sidebar below it separated by a hairline, and a flush content surface that runs to the window edges. The inner gutters, rounded inner frames and double borders are gone.
- Brought back material depth in the neutral palette. A muted, low-saturation desktop wallpaper sits behind the window; the toolbar and sidebar are Liquid Glass that blur and saturate it (30 px blur, specular top rim, pointer sheen), while content stays on an opaque standard surface.
- Restored tactile control details: 0.5 px hairline borders, soft layered card shadows, a recessed segmented-control track, inset search field, raised push buttons and chip buttons with top highlights and press-in shadows, glassy selected pills, and a multi-layer window shadow with a crisp outer ring.
- Phones are full-bleed: no phone-mockup padding, corners or frame; wallpaper is off, the sidebar is hidden, the toolbar spans the width and the Liquid Glass tab bar floats over content.
- Calmed the content layer: score is 72 px semibold (was 96 px bold), section headings 20 px semibold, signal titles 15 px, the grade is a plain glyph, points-by-group bars are 4 px, chips and tags are plain text, and the metadata strip is a vertical label/value list like a macOS inspector instead of five equal stat tiles.
- The sticky section bar is now a centred compact title under the toolbar with a 1 px ink progress hairline (was a left-aligned bar with a blue line); the page background no longer draws an aura.
- README and `docs/ARCHITECTURE.md` describe the split-view structure, wallpaper-backed glass and the neutral palette; `assets/report-preview*.png` regenerated.

## 3.1.7 — 2026-12-22

### Changed
- Palette moved to untinted macOS-style grays: the blue-slate surfaces are gone, replaced by neutral window chrome, sidebar, content sheet and card colors, and the colourful desktop aura behind the window is removed for a flat backdrop.
- One accent colour carries interaction. The seven-colour per-group palette was removed: sidebar filters, signal chips, mobile filter buttons and coverage tags are plain text, and the "Points by group" bars and counts are monochrome. Red and green now appear only for the verdict and pass/fail states.
- Decorative coloured dots were removed from filters, chips, bars and tags; the only dots left are the semantic status dots in the minimise bar and reopen pill.
- Tighter geometry: window radius 16px, glass and panels 12–14px, cards 12px, controls 8px, chips 7px. Cards, buttons, inputs and pills are flat with hairline borders instead of layered drop shadows.
- Typography calmed down: "Slop score", "Points by group", "Filter by group" and the metadata table labels are sentence-case medium weights instead of tracked uppercase micro-labels; the score tops out at 96px instead of 118px and section headings are 22px.
- The grade tile is now a plain 52px glyph rather than a tinted 76px rounded square, and the verdict chip is an icon and text label without a pill background.
- README HTML report section and `docs/ARCHITECTURE.md` note the neutral palette and radius/shadow rules; `assets/report-preview*.png` regenerated.

## 3.1.6 — 2026-12-22

### Added
- Same-group sliding pills. The sidebar navigation, the sidebar group filter and the mobile tab bar each move one shared pill between items in the same group: it stretches along the travel direction and settles with a slight overshoot. On phones only the selected tab expands its label, and its icon gives a small bounce when it becomes current.
- Sticky section bar with scroll progress. Once the content sheet is scrolled, a compact bar under the titlebar shows the name of the section in view and a 2 px progress line; clean single-section reports do not render it.
- Copy feedback on "Copy list": the icon flips in place to a check, the label reads "Copied", a small "Copied · N fixes" toast appears above the button, and everything resets after 1.8 s. The polite live region stays for screen readers.
- Appearance switches now use the View Transitions API: the incoming theme is revealed as a circle growing from the control that was pressed. Browsers without `startViewTransition`, and Reduce Motion, switch instantly.
- Rows revealed by a filter change, and the first paint of the report, settle from a short blur and rise, staggered by row; the chosen filter chip scrolls itself to the centre of the horizontal strip.
- Dock-style lift on the mobile tab bar (fine pointers only): icons near the pointer grow in proportion to their distance, one frame at a time, and fall back on touch and under Reduce Motion.
- Press feedback on filter chips, group buttons and tab icons.

### Fixed
- In light appearance the selected sidebar filter label could look washed out because the sliding pill was painted above its label; the pill now sits behind the buttons.

### Changed
- README HTML report section and `docs/ARCHITECTURE.md` document the new motion and its fallbacks; preview images regenerated for both appearances.

## 3.1.5 — 2026-12-22

### Changed
- Rewrote the HTML report as a calm, Apple-inspired report window: rounded frame, Liquid Glass titlebar, sidebar and mobile tab bar over a standard content surface, concentric radii, and system typography instead of the dense editorial table. Glass is limited to the navigation layer, following Apple's HIG guidance; no Apple assets, symbols or code are used.
- The report is now interactive: animated score and meter, section scroll-spy with a sliding sidebar indicator, live search (`/` to focus, `Esc` to clear), group filters synced between sidebar and mobile chips, expandable evidence with an interruptible height animation, Auto/Light/Dark appearance that persists and follows the system, working zoom / minimize / close window controls, and a copy button for the fix list.
- Accessibility and fallbacks: Reduce Motion turns off transitions and long animations, Reduce Transparency swaps glass for solid surfaces, Increase Contrast strengthens text and borders, and print expands to a flat, complete document.
- Added `assets/report-preview.png` and `assets/report-preview-dark.png`, used in the README's new HTML report section.
- Updated test counts to 52 in README, CONTRIBUTING, ARCHITECTURE and CI.

### Added
- `src/reporters/html-assets.mjs`: the report's design-token CSS and dependency-free behaviour script, kept separate from the markup renderer.
- Tests for the clean report passing slopsniff's own audit with score 0, for glass being confined to the navigation layer, and for hostile strings staying escaped in data and class attributes.

## 3.1.4 — 2026-12-22

### Fixed
- Re-importing a rewritten `slopsniff.config.*` or plugin file in the same millisecond could hit the ESM module cache and silently load the previous version. Import URLs now include a sequence number and random suffix; caught by the Node 22 CI job.

### Added
- `assets/social-preview/`: a 1280×640 before/after social card (HTML source + rendered PNG), used as the README hero and set as the GitHub repository social preview.
- `.github/workflows/ci.yml`: runs the skill check and 49 tests on Node 18/20/22, asserts the clean fixture passes and the slop fixture exits 1, and smoke-tests the composite action.
- Community files: `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, issue forms for bugs / false positives / feature requests, and a pull request template.
- Release assets: `slopsniff-skill-<version>.zip` and `SHA256SUMS.txt`, linked from the README.

### Changed
- README now opens with the before/after hero, CI/downloads badges, the skill zip download and a Contributing section.
- GitHub Discussions enabled for questions and before/after shares.

## 3.1.3 — 2026-12-22

### Changed
- Replaced the dark neon slop fixture with a light, template-heavy example so public screenshots demonstrate generic AI design without relying on neon or glow effects.
- Updated the fixture audit expectation from 90/F to 86/F and regenerated all four desktop/mobile screenshots.
- Updated the README CLI sample to match the new fixture output.

### Fixed
- Ignored `.miora` editor artifacts at both git and npm levels (`.gitignore` and a `!**/*.miora` exclusion in `package.json` `files`) so they cannot leak into local npm packs.

## 3.1.2 — 2026-12-22

Release retry after npm reserved the previous staged version number. Contents remain the verified Agent Skill package with visual fixtures and validation scripts.

## 3.1.1 — 2026-12-22

Release retry after npm retained a staged 3.1.0 record from a failed browser authorization. Contents are identical to 3.1.0: complete Agent Skill packaging, visual fixtures, and deterministic skill validation.

## 3.1.0 — 2026-12-22

### Added
- Complete Agent Skill packaging: standard `agent_created` metadata, installation instructions, bundled executable resources, and visual-review workflow.
- Four Playwright-rendered visual fixtures at 1366px and 390px for the 90/F slop example and the 0/A clean example.
- `npm run test:skill` validation for metadata, local links, required resources, PNG integrity, npm package contents, and fixture audit scores.
- `npm run capture:fixtures` to reproduce the screenshots with Playwright.

### Fixed
- Definition-of-done documentation now invokes the published `slopsniff` CLI instead of the removed `scripts/audit.mjs` path.

## 3.0.0 — 2026-12-22

Renamed to **slopsniff**. Breaking: the npm package is now `slopsniff` (was `unslopped-cli`), the binary is `slopsniff` (was `unslopped`), config files are `slopsniff.config.*`, the baseline file is `.slopsniff-baseline.json`, the generated workflow is `.github/workflows/slopsniff.yml` and report artifacts are `slopsniff-report.*`.

### Changed
- GitHub repository moved to `happergudroe-lang/slopsniff`.
- All CLI text, reports, JSON `tool` field, SARIF driver name, schema and docs use the new name.
- Version bumped to 3.0.0; rule set, scoring and report schema are unchanged from 2.0.0.

## 2.0.0 — 2026-12-22

The single-file script becomes a framework. Breaking: the old `scripts/audit.mjs` entry point is gone; use the `unslopped` binary (or `node bin/unslopped.mjs`).

### Added
- **21 built-in rules** (was 14): `ai-indigo-hex`, `gradient-button`, `eyebrow-uppercase`, `font-zoo` (computed), `generic-hero-copy`, `placeholder-copy`, `glow-animation`.
- **Rule engine** with one public contract for built-ins and plugins: `defineRule({ pattern | patterns | detect(ctx) })`, `definePlugin({ name, rules })`.
- **CLI** with subcommands: `audit` (default), `init`, `rules`, `explain`, `directions`, `help`, `--version`. Flags: `--format`, `--output`, `--threshold`, `--config`, `--preset`, `--plugin`, `--exclude`, `--disable`, `--baseline`, `--baseline-file`, `--write-baseline`, `--json`, `--quiet`, `--color/--no-color`.
- **Configuration**: `unslopped.config.mjs|js|cjs|json`, `package.json#unslopped`, presets (`recommended`, `strict`, `relaxed`), per-rule overrides (`'off'`, weight number, `{ weight, cap, off }`), glob excludes, extension list, JSON Schema.
- **Plugins**: local paths, npm packages, inline objects, function exports; plugin rules can replace built-ins with the same id.
- **Reporters**: `console`, `json` (schemaVersion 2), `markdown`, self-contained `html`, `sarif` 2.1.0.
- **Baseline ratchet**: `--write-baseline`, `--baseline`, fingerprint = rule + file + line text.
- **CI surface**: `action.yml` composite action and `init --ci` workflow generator.
- **Programmatic API**: `audit()`, `runAudit()`, `loadConfig()`, `buildRuleSet()`, reporters, `DIRECTIONS`, `findDirection()`.
- **Directions as data**: `unslopped directions [id] [--json]`, each with palette, type, shape, layout, motion, avoid and starter CSS.
- **Tests**: 49 cases on `node:test`, zero dev dependencies.
- `examples/tailwind-slop/App.jsx` and `examples/plugins/brand-guard.mjs`.

### Changed
- Published as npm package `unslopped-cli` (binary names `unslopped` and `unslopped-cli`); the `unslopped` npm name belongs to another project.
- Scoring formula kept (`raw = Σ min(hits, cap) × weight`, `score = 100 × (1 − e^(−raw/divisor))`, divisor 78); `examples/slop` now scores 90 because the new colour/copy rules also fire. `examples/unslopped` still scores 0.
- `font-zoo` counts primary families only (first family in each `font-family` declaration + Google Fonts families).
- Report JSON reshaped: `signals[].locations`, `ruleCatalog`, `byGroup`, `baseline`, `plugins`, `configSources`.

## 1.0.0 — 2026-12-22

- Initial release: single-file zero-dependency static audit with 14 signals, 0–100 Slop Score and `file:line` evidence.
- `SKILL.md` agent workflow, six design directions, fix recipes, before/after example (87/100 F → 0/100 A).
