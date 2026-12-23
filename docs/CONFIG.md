# Configuration

slopsniff works with zero configuration. When you want to tune it, it looks for a config in this order:

1. `--config <file>` (must exist)
2. `slopsniff.config.mjs`, `slopsniff.config.js`, `slopsniff.config.cjs`, `slopsniff.config.json` in the working directory
3. `package.json` → `"slopsniff": { ... }`

`.mjs` and `.json` are the recommended formats. A JS config is a module whose default export is a plain object — no imports required:

```js
// slopsniff.config.mjs
export default {
  extends: ['recommended'],
  threshold: 25,
  exclude: ['**/*.generated.*', 'public/vendor/**'],
  rules: {
    'ai-copy': 'off',
    'emoji-decoration': { weight: 1, cap: 2 },
  },
  plugins: ['./tools/brand-guard.mjs'],
};
```

JSON Schema for editor autocomplete: [`schema.json`](../schema.json).

```json
{
  "$schema": "https://raw.githubusercontent.com/happergudroe-lang/slopsniff/main/schema.json",
  "extends": ["strict"],
  "threshold": 15
}
```

## Options

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `extends` | string \| string[] | — | Presets to start from, applied in order: `recommended`, `strict`, `relaxed` |
| `preset` | string | — | Single preset; same as a one-element `extends` |
| `threshold` | number 0–100 | `25` | Verdict is FAIL when `score >= threshold` |
| `scoring.divisor` | number > 0 | `78` | Curve constant. Smaller → higher scores. `score = round(100 × (1 − e^(−raw/divisor)))` |
| `extensions` | string[] | see below | Extensions to scan, with leading dot |
| `exclude` | string[] | `[]` | Globs (relative to the config file) never scanned; supports `*`, `**`, `?` |
| `excludeDirs` | string[] | see below | Directory names never walked into |
| `rules` | object | `{}` | Per-rule overrides, keyed by rule id |
| `plugins` | array | `[]` | Plugin module paths, npm package names, or inline plugin objects |
| `baseline` | bool \| string \| `{enabled, file}` | off | Ratchet mode, see below |
| `brand.colors` | string[] | `[]` | Hex brand colours (e.g. `#7c3aed`) masked before colour rules |
| `brand.families` | string[] | `[]` | Brand Tailwind colour families (e.g. `violet`) masked |
| `brand.fonts` | string[] | `[]` | Brand typefaces (e.g. `Poppins`) masked before font rules |
| `dynamicClasses` | boolean | `true` | Expand dynamic class concatenations in JS/JSX/Vue/Svelte |

Any other key is a **config error** (exit code 2), so typos don't silently do nothing.

Default `extensions`: `.html .htm .css .scss .less .jsx .tsx .vue .svelte .astro .js .mjs .cjs .mdx`.
Default `excludeDirs`: `node_modules .git dist build out .next .nuxt .svelte-kit .output coverage vendor .vibeproof .slopsniff .tools __pycache__ .venv venv .idea .vscode .cache .turbo`, plus any directory starting with `.`.

An explicitly named file on the command line is always scanned, whatever its extension.

## Brand exemptions

Declare your real brand instead of reshaping code to please a linter:

```js
export default {
  brand: {
    colors: ['#7c3aed', '#4f46e5'],
    families: ['violet', 'indigo'],
    fonts: ['Poppins'],
  },
};
```

Matching is case-insensitive. Colours must be 3/6/8-digit hex (an optional `#` is accepted); families are single Tailwind colour words; fonts are single names. Each declared value is replaced by same-length block characters before rule detection, so `file:line:column`, snippets and baseline fingerprints are unchanged. The report exposes `brand: { colors, families, fonts, masked }`, where `masked` is the number of values exempted during the scan. CLI equivalents: `--brand-color`, `--brand-family`, `--brand-font`.

## Dynamic class names

`dynamicClasses` (default `true`) expands concatenations that a text scan would otherwise miss:

```jsx
<div className={`rounded-${size} bg-${color}-500`}>
<button className={'shadow-' + size}>
```

Each expression is expanded to representative utility tokens in a virtual buffer appended after the real text; any resulting hit is mapped back to the expression's original line/column, carries a note like `dynamic class bg-${color}-500 → bg-purple-500`, and counts at most once per rule per expression. Identifiers that hint at colour (`color`, `accent`, `tone`, …) or a numeric shade (`-500`) produce colour candidates; `text-${size}` does not. Unknown families are ignored. Set `dynamicClasses: false` (or `--no-dynamic`) to turn expansion off.

## Presets

| Preset | threshold | divisor | Effect |
| --- | ---: | ---: | --- |
| `recommended` | 25 | 78 | Default. A few tells fail; a deliberately designed page passes. |
| `strict` | 15 | 60 | Harsher curve and lower gate — for design-sensitive products. |
| `relaxed` | 40 | 96 | Softer curve and higher gate — for first adoption on legacy code. |

Extending a preset is a starting point; every later key overrides it.

## Rule overrides

```js
rules: {
  'ai-copy': 'off',                          // disabled: not scored, not reported
  'rounded-overuse': false,                  // same as 'off'
  'purple-gradient': 4,                      // number → new weight (cap unchanged)
  'emoji-decoration': { weight: 1, cap: 2 }, // object form
  'glassmorphism': { off: true },
}
```

- Unknown rule ids are rejected with the list of known ids.
- `cap` must be ≥ 1; `weight` ≥ 0. A weight of `0` keeps the rule visible with zero points.
- Rules from plugins loaded in the same config can be overridden too.
- CLI `--disable a,b` is equivalent to setting those rules to `'off'` for one run.

## Precedence

```
defaults  →  --preset  →  config.extends / config.preset  →  config file  →  CLI flags
```

CLI flags that override config: `--threshold`, `--preset`, `--exclude`, `--disable`, `--plugin`, `--baseline`, `--baseline-file`.
`report.configSources` records which layers were applied, e.g. `['preset:strict', 'slopsniff.config.mjs', 'cli:threshold']`.

## Baseline (ratchet mode)

On an existing codebase you rarely want to fix a hundred hits before turning on the gate. Record today's hits as known debt and fail only on regressions:

```bash
slopsniff audit . --write-baseline     # writes .slopsniff-baseline.json (or --baseline-file), exits 0
slopsniff audit . --baseline           # ignores everything recorded; fails on new hits
```

- A hit's fingerprint is `sha1(ruleId + NUL + relative file + NUL + trimmed text of its line)[:16]`.
- Matching hits are removed before scoring, so a fully baselined project scores **0** and passes.
- Editing a line changes its fingerprint → that line is re-judged. Fixing a line removes its hit; breaking it brings it back with the new text.
- The baseline file is a committed artifact: `{ version, tool, createdAt, counts, fingerprints: { ruleId: [...] } }`.
- Enable it in config with `baseline: '.slopsniff-baseline.json'` (or `true` for the default path).
- A corrupt baseline file is an error (exit 2); a missing one behaves like an empty baseline.
- `--write-baseline` always exits 0, because writing a baseline is not a gate.

## Excluding code

```js
export default {
  exclude: ['**/*.generated.*', 'public/vendor/**', 'src/legacy/**', '**/__snapshots__/**'],
  excludeDirs: ['storybook-static', 'playwright-report'],
};
```

Globs are anchored to the full path relative to the working directory. `*` stops at `/`, `**` crosses directories, `?` is one non-slash character. Files inside skipped directories are never read.
