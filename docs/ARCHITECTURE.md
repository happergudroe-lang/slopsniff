# Architecture

slopsniff v2 is a small framework, not a pile of scripts: one engine, one rule contract, one report object, many ways in and out. Zero runtime dependencies; Node ≥ 18; ESM only.

## Pipeline

```
argv ──► cli.mjs ──► loadConfig() ──► buildRuleSet() ──► runAudit() ──► renderReport() ──► stdout / file
            │             │                  │                │
            │             ├ config layers    ├ builtins       ├ collectFiles()
            │             │  defaults        ├ plugins        ├ createLocator()
            │             │  preset          └ overrides      ├ rule.detect(ctx)
            │             │  file                             ├ scoring (raw → 0..100)
            │             │  CLI flags                        └ baseline filter
            │             └ resolvePlugins()
            └ exit code 0 / 1 / 2
```

## Modules

| Module | Responsibility |
| --- | --- |
| `bin/slopsniff.mjs` | Executable shim: calls `main()`, maps the returned code to `process.exitCode`, reports unexpected errors as exit 2 |
| `src/cli.mjs` | Argument parsing (flags, `=`-values, repeatable options), commands (`audit`, `init`, `rules`, `explain`, `directions`), output routing. `main(argv, io)` is exported and returns an exit code, so it can be tested and embedded without spawning |
| `src/index.mjs` | Public API. `audit(options)` = load config → build rules → load baseline → run engine → attach metadata |
| `src/config.mjs` | Config discovery and layer merge, validation, plugin resolution, preset table, baseline read/write, `ConfigError` |
| `src/engine.mjs` | `collectFiles`, `createLocator`, rule execution, hit recording/fingerprinting, scoring, report assembly |
| `src/kit.mjs` | `defineRule`, `definePlugin`, `defineConfig`, `RULE_GROUPS`. Normalisation, validation, freezing |
| `src/rules/builtin.mjs` | The 21 built-ins, written with the public API only |
| `src/rules/index.mjs` | Registry helpers: `effectiveRules(allRules, overrides)` |
| `src/reporters/*.mjs` | Pure renderers over a report object; `renderReport(format, report, opts)` dispatches |
| `src/reporters/html.mjs` + `html-assets.mjs` | Self-contained HTML report: markup/escaping in `html.mjs`, tokenised CSS and dependency-free behaviour in `html-assets.mjs` |
| `src/directions.mjs` | Six directions as structured data (palette, type, shape, layout, motion, avoid, starter CSS) |
| `src/util.mjs` | `globToRegExp`, `escapeHtml`, `truncate`, `sha1hex`, padding |
| `src/version.mjs` | `VERSION`, `REPORT_SCHEMA_VERSION` |

## HTML report: design basis

The HTML reporter is a single file with inline CSS and JS and no network access. Its interaction model is built from Apple's public design guidance; the implementation is original and uses no Apple assets, SF Symbols, fonts or source code.

| Source | What the report takes from it |
| --- | --- |
| [HIG — Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | Liquid Glass is a functional layer for controls and navigation, not content. Use the regular variant where text sits on top, avoid glass on glass, keep content on standard materials. |
| [HIG — Motion](https://developer.apple.com/design/human-interface-guidelines/motion) | Motion is purposeful, brief and optional; avoid idle loops; let people cancel or skip it. |
| [HIG — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) | Respond to Reduce Motion, Reduce Transparency and Increase Contrast; meet at least 4.5:1 for body text; never use colour as the only signal (verdicts carry a label and an icon). |
| [WWDC25 session 219 — Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) | Light responds to the geometry and motion of the pointer; scroll edge effects dissolve content as it passes under floating bars; sidebar-scale glass picks up ambient colour; tinting is reserved for emphasis. |
| [WWDC18 session 803 — Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/) | Respond on press, anchor transitions to the element's current on-screen geometry and keep them interruptible. |

Implementation map:

- **Structure**: the window is a real split view inside a 20 px desktop margin. `header.topbar` spans the full window width at the top (traffic lights, centred title, appearance control); `aside.sidebar` is a full-height column below it with a hairline on its trailing edge; `main.scroller` is a flush sheet with a fixed pastel ambient wash (no inner gutters or frames), and the window itself is a 30 px `corner-shape: squircle` with a bright outer rim.
- **Where live glass is used**: exactly three `.glass` elements — `header.topbar`, `aside.sidebar`, `nav.tabbar` (mobile only) — plus the minimised bar, reopened capsule and the sticky `.sheet-bar` while stuck. Those use `backdrop-filter` (`--glass-blur`, 36 px blur with 1.7–2.05 saturation). Content panels never use `backdrop-filter`: `.card`, `.meta`, `.signals-card` and `.fixes-card` are frosted-glass panels built from the ambient wash they sit on — a translucent fill (`--panel-bg`), a diagonal specular tint, a perimeter rim and layered shadows. With a smooth wash behind them, blurring would cost frames without changing pixels, so the blur is reserved for chrome and the sticky bar. A unit test asserts the `.glass` class count and that no card carries it.
- **Palette**: the desktop and sheet use a pastel mesh — azure, peach, mint and lavender in light mode, deep blue, magenta, teal and violet in dark mode — over neutral gray surfaces. One accent (`--accent`) marks interaction; `--tone` (red or green) is reserved for verdict and pass/fail. Category colour is not used: group filters, chips and breakdown bars are monochrome, and the only dots are semantic status dots on the reopen pill and minimised bar. `--ink-glass-2/3` keep secondary text above 4.5:1 on the coloured chrome.
- **Geometry and depth**: a generously rounded scale — `--r-window` 30 px, `--r-card` 28 px, `--r-control` 12 px for sidebar/group pills, `--r-key` 8 px for code chips, full capsules (`999px`) for push buttons, chips, search field, segmented control and toast, `--r-tabbar` 30 px, `--r-tab` 24 px, `--r-mini` 24 px — with 0.5 px hairlines. `corner-shape: squircle` applies continuous Apple-style corners as progressive enhancement. Depth is explicit: an outer window ring and layered shadow, glass rims and inset top lights, 0.75 px inner edges on glass tiles, 3-layer top-left specular/reflection/bounce sheens, and press-in feedback on raised capsule buttons.
- **Material**: the page background is a four-blob mesh wallpaper visible around the window and through the glass. The chrome blends a translucent tint (`--glass-bg`), a specular top gradient (`--glass-tint`), `--glass-blur`, an inset top rim and a pointer-tracked radial sheen whose position is lerped in `requestAnimationFrame` (static under Reduce Motion). The content sheet repeats the mesh as stronger fixed `--wash-*` radials (azure/coral/mint/violet light; blue/magenta/teal/violet dark), and each frosted tile samples that wash through a 36% / 46% translucent fill plus a 3-layer `--panel-tint` (white top-left specular sweep, diagonal reflection band, bottom bounce light), a 0.75 px inner glass edge and deep shadow, so cards visibly change tint as they scroll past the wash. Browsers do not expose Apple's native lensing shader; this is a web material, not a claim of pixel parity. Under `prefers-reduced-transparency: reduce` the chrome falls back to a solid surface, panels become opaque cards and the sheet loses its washes.
- **Sticky section bar**: `.sheet-bar` is a sticky grid row inside the content sheet; a passive scroll listener derives the section name from the scroll-spy target and sets `data-stuck="true"` after 24 px, at which point it gets a translucent background, a 22 px `backdrop-filter`, a hairline bottom and a `scaleX` progress line tracking `scrollTop / (scrollHeight - clientHeight)`. It is omitted from single-section (clean) reports and hidden in print.
- **Motion**: CSS transitions serve hover/press feedback; WAAPI FLIP handles zoom, minimise/restore and the shared pills; the evidence disclosure animates height with `cubic-bezier(0.32, 0.72, 0, 1)` and cancels any in-flight animation before measuring. `prefers-reduced-motion: reduce` removes transitions/animations, cancels pill and icon animations, and the script checks the same media query for every animated path.
- **Shared pills**: the sidebar navigation (`.nav-pill`), the group filter (`.group-pill`) and the mobile tab bar (`.tab-pill`) each move one element between items instead of re-rendering a selected state. Position is set first, then a WAAPI keyframe sequence stretches the pill along its travel axis and lets it settle; any in-flight animation is cancelled before the next move. Pills paint behind their labels (`z-index`), and only the selected tab label expands, using a `max-height` transition.
- **Copy feedback**: the button stacks two inline SVGs in one grid cell and swaps them with a small rotate/scale transition; an absolutely positioned toast sits above the button and a visually hidden `role="status"` region keeps screen readers informed. Both reset on a single timer.
- **Appearance transition**: when the View Transitions API is available, `document.startViewTransition` swaps `data-theme` and the new snapshot is revealed with a `clip-path: circle()` animation centred on the pressed control. The CSS keeps `::view-transition-old/new(root)` unblended so the circle stays clean; without the API or under Reduce Motion the theme flips directly.
- **Reveal and lift**: filtered rows and the first paint use a short `blur()` + translate keyframe with a per-row delay (`fill: 'backwards'`). On `(hover: hover) and (pointer: fine)` a `requestAnimationFrame` loop lerps tab-bar icons toward the pointer like a dock; touch input and Reduce Motion never start the loop.
- **State**: appearance preference is stored under `slopsniff.report.theme` inside a `try/catch` (storage can be blocked on `file://`); Auto resolves through `matchMedia('(prefers-color-scheme: dark)')` and listens for changes.
- **Self-audit**: the CSS is written with tokens (`--r-window`, `--glass-blur`, `--card-shadow`, …) rather than scattered literals, and `tests/reporters.test.mjs` writes the clean report to a temp file and asserts `audit()` returns score 0. Any new literal that trips a built-in rule fails the suite.
- **No-JS and print**: without JavaScript the report is a static document with every evidence location visible and non-functional controls hidden; print CSS flattens the window, hides chrome, and expands all rows and locations, including when the window was closed or minimised on screen.

## Rule contract

```js
Rule = {
  id, title, group, weight, cap, perFile,
  tip, why, extensions, builtin,
  detect(ctx) -> void,
  _patterns: [{ source, flags }],   // non-enumerable; shown by explain and docs
}
```

Rules are frozen. Two kinds exist, and they share one interface:

- **Regex rules** (`pattern` / `patterns`): `defineRule` compiles each to a global RegExp and synthesises `detect(ctx)` that calls `ctx.add(match.index, { length })` for every non-empty match.
- **Computed rules** (`detect(ctx)`): free-form code using `ctx.text`, `ctx.add(index, { hits, note })`, `ctx.lineOf/columnOf/lineText`. `perFile: true` documents that the rule fires at most once per file (`dark-neon`, `font-zoo`).

The engine never branches on rule kind. A thrown detector error is captured in `report.ruleErrors` for that rule/file and the audit continues.

## Engine details

- **Discovery:** explicit file targets are always read; directories are walked recursively; dot-directories, `excludeDirs`, `exclude` globs, `.min.*`, `*.d.ts` and non-matching extensions are skipped. Files are sorted by relative path for deterministic reports.
- **Reading:** UTF-8, files over 800 000 chars or containing NUL bytes are skipped (`skippedLargeFiles`).
- **Locator:** line-start offsets + binary search → O(log n) index → `{ line, column, lineText }`.
- **Hits:** each recorded hit keeps `{ file, line, column, snippet, fingerprint, note? }`. Storage is capped (200 locations per rule, 2 000 hits per rule per file), scores are computed from full counts.
- **Fingerprint:** `sha1(ruleId + "\0" + relFile + "\0" + trimmed line text)[:16]`. Baseline filtering happens inside `ctx.add`, before counts and scoring, so baselined hits are truly ignored.
- **Aggregation:** per rule `counted = min(hits, cap)`, `points = counted × weight`, `raw = Σ points`, `score = round(100 × (1 − e^(−raw/divisor)))`, clamped 0–100. Rows sorted by points desc, hits desc, id asc. `byGroup` sums points/hits/rules per group. `topFixes` = first five rows' tips.
- **Non-enumerable internals:** `report._fingerprints` (for `--write-baseline`) and `report._config` (for CLI path resolution) exist on the live object but never leak into JSON/SARIF.

## Report object (`schemaVersion: 2`)

```
tool, version, schemaVersion, target, targets[],
filesScanned, rulesEvaluated, durationMs,
rawPoints, score, grade, gradeText, threshold, verdict,
signals[]: { id, title, group, hits, counted, weight, cap, points,
             evidence[], locations[{ file, line, column, snippet, fingerprint, note? }],
             tip, baselined }
byGroup: { group: { points, hits, rules } }
topFixes[]: { id, tip }
scannedFiles[], ruleCatalog[]: { id, title, group, weight, cap, disabled, builtin, why, tip }
baseline: { enabled, file, ignored, written? }
ruleErrors[], configSources[], plugins[]: { name, version, rules[] }
```

Reporters are pure functions `report → string`. Adding a format means adding one module and one switch case; nothing else changes.

## Extension points

| Want to… | Do this |
| --- | --- |
| Add a rule for your project | Plugin (`{ name, rules }`) via `plugins` in config or `--plugin` |
| Replace a built-in | Plugin rule with the same `id` |
| Tune scoring | `rules[id] = { weight, cap, off }`, `scoring.divisor`, `threshold`, preset |
| Change what is scanned | `extensions`, `exclude`, `excludeDirs` |
| Adopt on legacy code | `--write-baseline`, then `--baseline` / `baseline:` in config |
| Consume results elsewhere | `--format json` / `sarif`, or `audit()` from Node |
| Add a report format | New module in `src/reporters/` + `renderReport` case |
| Change what the tool teaches | `src/directions.mjs`, `references/` |

## Tests

`npm test` runs 52 cases on `node:test` with no dev dependencies, across six files:

| File | Covers |
| --- | --- |
| `tests/rules.test.mjs` | Rule registry, fixture scores (slop 86 F, clean 0 A, tailwind 86 F), new rules, computed rules, caps, determinism |
| `tests/config.test.mjs` | Defaults, presets, mjs/json/package.json configs, overrides, inline and file plugins, validation errors, CLI precedence |
| `tests/baseline.test.mjs` | Write, ratchet pass, regression fail, missing and corrupt baselines, config-enabled baseline |
| `tests/reporters.test.mjs` | Console (plain/colour/quiet), JSON shape, Markdown, HTML content, glass-layer scope, clean-report self-audit and escaping, SARIF 2.1.0, dispatcher |
| `tests/cli.test.mjs` | Exit codes, JSON output, threshold, disable/exclude, `-o` files, usage errors, `rules`/`explain`/`directions`, `init` scaffold, baseline workflow |
| `tests/kit.test.mjs` | `defineRule`/`definePlugin`/`effectiveRules` validation and freezing, built-in overrides, glob compiler, helpers |

CLI tests spawn `bin/slopsniff.mjs` with `spawnSync` against temporary directories, so the executable path, argument parsing, streams and exit codes are exercised end to end.

