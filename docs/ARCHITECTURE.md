# Architecture

unslopped v2 is a small framework, not a pile of scripts: one engine, one rule contract, one report object, many ways in and out. Zero runtime dependencies; Node ≥ 18; ESM only.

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
| `bin/unslopped.mjs` | Executable shim: calls `main()`, maps the returned code to `process.exitCode`, reports unexpected errors as exit 2 |
| `src/cli.mjs` | Argument parsing (flags, `=`-values, repeatable options), commands (`audit`, `init`, `rules`, `explain`, `directions`), output routing. `main(argv, io)` is exported and returns an exit code, so it can be tested and embedded without spawning |
| `src/index.mjs` | Public API. `audit(options)` = load config → build rules → load baseline → run engine → attach metadata |
| `src/config.mjs` | Config discovery and layer merge, validation, plugin resolution, preset table, baseline read/write, `ConfigError` |
| `src/engine.mjs` | `collectFiles`, `createLocator`, rule execution, hit recording/fingerprinting, scoring, report assembly |
| `src/kit.mjs` | `defineRule`, `definePlugin`, `defineConfig`, `RULE_GROUPS`. Normalisation, validation, freezing |
| `src/rules/builtin.mjs` | The 21 built-ins, written with the public API only |
| `src/rules/index.mjs` | Registry helpers: `effectiveRules(allRules, overrides)` |
| `src/reporters/*.mjs` | Pure renderers over a report object; `renderReport(format, report, opts)` dispatches |
| `src/directions.mjs` | Six directions as structured data (palette, type, shape, layout, motion, avoid, starter CSS) |
| `src/util.mjs` | `globToRegExp`, `escapeHtml`, `truncate`, `sha1hex`, padding |
| `src/version.mjs` | `VERSION`, `REPORT_SCHEMA_VERSION` |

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

`npm test` runs 49 cases on `node:test` with no dev dependencies, across six files:

| File | Covers |
| --- | --- |
| `tests/rules.test.mjs` | Rule registry, fixture scores (slop 90 F, clean 0 A, tailwind 86 F), new rules, computed rules, caps, determinism |
| `tests/config.test.mjs` | Defaults, presets, mjs/json/package.json configs, overrides, inline and file plugins, validation errors, CLI precedence |
| `tests/baseline.test.mjs` | Write, ratchet pass, regression fail, missing and corrupt baselines, config-enabled baseline |
| `tests/reporters.test.mjs` | Console (plain/colour/quiet), JSON shape, Markdown, HTML content and escaping, SARIF 2.1.0, dispatcher |
| `tests/cli.test.mjs` | Exit codes, JSON output, threshold, disable/exclude, `-o` files, usage errors, `rules`/`explain`/`directions`, `init` scaffold, baseline workflow |
| `tests/kit.test.mjs` | `defineRule`/`definePlugin`/`effectiveRules` validation and freezing, built-in overrides, glob compiler, helpers |

CLI tests spawn `bin/unslopped.mjs` with `spawnSync` against temporary directories, so the executable path, argument parsing, streams and exit codes are exercised end to end.

