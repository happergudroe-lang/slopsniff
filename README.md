# unslopped

[![npm](https://img.shields.io/npm/v/unslopped-cli.svg)](https://www.npmjs.com/package/unslopped-cli)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](./package.json)

**Find and remove the generic "AI-generated" look in a UI.**  
unslopped is a zero-dependency audit framework: 21 rules with `file:line` evidence, a 0–100 Slop Score, config files, rule plugins, five report formats, baseline ratchets, a GitHub Action and an agent skill.

> AI coding agents converge on the same look: Inter, a purple-to-indigo gradient, a centred hero, glass cards with `rounded-3xl` and `shadow-2xl`, ✨ emoji, and copy that says "Unlock" and "Supercharge". unslopped finds those tells, tells you exactly where they are, and tells you what to do instead.

**npm package name:** `unslopped-cli` — the plain `unslopped` name on npm already belongs to another project. The command it installs is still `unslopped`.

```bash
npx unslopped-cli audit .
```

```
  unslopped v2.0.0  •  examples/slop  •  1 file scanned  •  14 ms

  SLOP SCORE   90 / 100    Grade F — full slop
  [###########################---]

  SIGNAL                               GROUP      HITS  PTS   EVIDENCE
  ------------------------------------ --------- ----- ----   ----------------------------------------
  Purple / indigo gradients            color         5   24   examples/slop/index.html:19, :20, :33, :40 …
  Slop marketing copy                  copy         20   18   examples/slop/index.html:6, :80, :80, :81 …
  Hard-coded AI-indigo hex values      color        11   16   examples/slop/index.html:19, :20 …
  …

  Verdict: FAIL — 90 >= threshold 25
```

| Fixture | Before | After |
| --- | --- | --- |
| `examples/slop` → `examples/unslopped` | **90/100 · F · FAIL** | **0/100 · A · PASS** |
| `examples/tailwind-slop` (React + JSX) | **86/100 · F · FAIL** | — |

The two `examples/` pages are the same fictional product: the first is what a generator ships, the second is the same content rebuilt in the *Editorial Ink* direction from `unslopped directions`.

## What it checks — 21 rules in 7 groups

| Group | Rules |
| --- | --- |
| **Colour** | `purple-gradient`, `ai-indigo-hex`, `dark-neon`, `gradient-button`, `gradient-text` |
| **Surface & depth** | `glow-blobs`, `glassmorphism`, `rounded-overuse`, `shadow-overuse` |
| **Typography** | `default-font`, `eyebrow-uppercase`, `font-zoo` |
| **Layout** | `centered-everything`, `feature-card-grid` |
| **Copy** | `ai-copy`, `generic-hero-copy` |
| **Content & proof** | `emoji-decoration`, `fake-social-proof`, `placeholder-copy` |
| **Motion** | `animated-everything`, `glow-animation` |

Each rule has an id, a weight (points per counted hit), a cap (hits that still score) and a tip. Full table with rationale: [docs/RULES.md](docs/RULES.md). List them in your terminal with `npx unslopped-cli rules`, inspect one with `npx unslopped-cli explain ai-copy`.

**How the score works:** `raw = Σ min(hits, cap) × weight`, then `score = round(100 × (1 − e^(−raw / 78)))`. Raw 42 → 42/100; raw 150 → 88/100. Grades: A < 15, B < 30, C < 50, D < 75, F ≥ 75. The gate fails at `score ≥ threshold` (default 25).

## Usage

```text
unslopped [audit] [targets...] [options]      audit files or folders (default: .)
unslopped init [--preset strict] [--json] [--ci]   scaffold a config + CI workflow
unslopped rules [--json] [--group copy]       list built-in rules
unslopped explain <rule-id>                   why it matters + how to fix it
unslopped directions [id] [--json]            six concrete design directions + starter CSS
unslopped help | --version
```

| Audit option | What it does |
| --- | --- |
| `-f, --format <console\|json\|markdown\|html\|sarif>` | Report format (default `console`) |
| `-o, --output <file>` | Write the report to a file instead of stdout |
| `-t, --threshold <0-100>` | Fail at or above this score (default `25`) |
| `-c, --config <file>` | Use a specific config file |
| `--preset <recommended\|strict\|relaxed>` | Scoring preset (threshold + curve) |
| `--plugin <path\|package>` | Load a rules plugin (repeatable) |
| `--exclude <glob,glob>` | Skip files matching globs (repeatable) |
| `--disable <rule,rule>` | Turn rules off for this run |
| `--baseline` / `--baseline-file <file>` | Ignore hits recorded in a baseline (ratchet mode) |
| `--write-baseline` | Record current hits as the baseline; exits 0 |
| `--json` / `-q, --quiet` / `--no-color` | Output shaping |

**Exit codes:** `0` pass · `1` fail (`score ≥ threshold`; `--write-baseline` always exits 0) · `2` usage or config error.  
Targets may be files or folders; folders are walked recursively, skipping dependencies, build output, dot-directories and `.min.` files. HTML, CSS/SCSS/LESS, JSX/TSX, Vue, Svelte, Astro, JS and MDX are scanned as text — Tailwind classes are matched just like CSS declarations.

## Configuration

`unslopped init` writes `unslopped.config.mjs`; `.json`, `.cjs` and `package.json#unslopped` are also discovered. Everything is optional.

```js
// unslopped.config.mjs
export default {
  extends: ['recommended'],            // recommended | strict | relaxed
  threshold: 25,                        // fail at or above this Slop Score
  exclude: ['**/*.generated.*', 'public/vendor/**'],
  rules: {
    'ai-copy': 'off',                   // or false
    'emoji-decoration': { weight: 1, cap: 2 },
    'purple-gradient': 4,               // number = new weight
  },
  plugins: ['./tools/brand-guard.mjs', 'unslopped-plugin-acme'],
  baseline: '.unslopped-baseline.json', // ratchet mode
};
```

| Preset | Threshold | Curve divisor | Use |
| --- | --- | --- | --- |
| `recommended` (default) | 25 | 78 | general use, CI gate |
| `strict` | 15 | 60 | design-sensitive products, pre-launch |
| `relaxed` | 40 | 96 | legacy codebases, first adoption |

Precedence: defaults → `--preset` → `config.extends` / `config.preset` → config file → CLI flags. Unknown options and unknown rule ids are errors, not silent no-ops. Full reference: [docs/CONFIG.md](docs/CONFIG.md) · JSON Schema: [`schema.json`](schema.json).

### Baseline ratchet

For existing projects, don't fix everything at once — freeze today's debt and fail only on new slop:

```bash
npx unslopped-cli audit . --write-baseline   # writes .unslopped-baseline.json, exits 0
git add .unslopped-baseline.json
npx unslopped-cli audit . --baseline         # PASS until a new/edited line adds slop
```

A hit is identified by `rule + file + text of its line`, so grandfathered lines stay ignored until someone edits them.

## Plugins

A plugin is `{ name, rules: [...] }`. Rules use the same shape as built-ins: a `RegExp`, several `RegExp`s, or a `detect(ctx)` function for computed signals.

```js
// brand-guard.mjs — run with: unslopped audit src --plugin ./brand-guard.mjs
export default {
  name: 'brand-guard',
  rules: [
    {
      id: 'brand-banned-font',
      title: 'Banned brand typeface',
      group: 'type',            // color | surface | type | layout | copy | content | motion | custom
      weight: 5, cap: 1,
      pattern: /\bComic Sans(?: MS)?\b/gi,
      why: 'The brand book forbids it, including in fallback stacks.',
      tip: 'Remove it from the font stack.',
    },
    {
      id: 'brand-keyframe-budget',
      title: 'Over the keyframe budget',
      group: 'motion', weight: 3, cap: 2, perFile: true,
      detect(ctx) {
        const count = (ctx.text.match(/@keyframes\s+[\w-]+/g) || []).length;
        if (count > 3) ctx.add(0, { hits: count - 3, note: `${count} keyframes` });
      },
      tip: 'Keep the three that communicate state; delete the loops.',
    },
  ],
};
```

- `ctx` gives `{ file, absFile, text, ext, add(index, opts), lineOf, columnOf }`.
- A plugin rule with the same `id` as a built-in replaces it.
- `import { definePlugin, defineRule } from 'unslopped-cli'` is available for type hints; plain objects need no imports.
- Working example: [`examples/plugins/brand-guard.mjs`](examples/plugins/brand-guard.mjs). Details: [docs/PLUGINS.md](docs/PLUGINS.md).

## Reporters

```bash
npx unslopped-cli audit .                                # console (colour on a TTY)
npx unslopped-cli audit . --json                         # machine readable, schemaVersion 2
npx unslopped-cli audit . -f markdown -o report.md       # PR comments / artifacts
npx unslopped-cli audit . -f html -o report.html         # self-contained visual report, no network
npx unslopped-cli audit . -f sarif -o unslopped.sarif    # SARIF 2.1.0 for code scanning
```

All formats share the same report object: score, grade, verdict, threshold, per-signal hits/points/locations, `byGroup`, `topFixes`, `ruleCatalog`, `baseline`, `ruleErrors`.

## CI and agents

```yaml
# .github/workflows/unslopped.yml  (unslopped init --ci writes this)
- name: Audit UI slop
  run: npx -y unslopped-cli audit . --format markdown --output unslopped-report.md
```

Or as a composite action:

```yaml
- uses: happergudroe-lang/unslopped@main
  with:
    path: src
    threshold: 25
    format: markdown
    output: unslopped-report.md
    args: --baseline
```

For agent workflows (Claude Code, Codex, and anything that reads `SKILL.md`), [`SKILL.md`](SKILL.md) tells the agent to audit first, pick **one** direction, apply fixes in impact order, re-audit until the gate passes, and never edit the referee. See [docs/CI.md](docs/CI.md) for SARIF upload and baseline tips.

## Programmatic API

```js
import { audit, renderReport, defineRule, definePlugin } from 'unslopped-cli';

const report = await audit({
  targets: ['src'],
  cwd: process.cwd(),
  preset: 'strict',
  cli: { disable: ['emoji-decoration'], baseline: true }, // same overrides the CLI accepts
});
console.log(report.score, report.verdict);
console.log(renderReport('markdown', report));
```

Exports: `audit`, `runAudit`, `loadConfig`, `buildRuleSet`, `defineRule`, `definePlugin`, `defineConfig`, `builtinRules`, `effectiveRules`, `DIRECTIONS`, `findDirection`, `renderConsole/Json/Markdown/Html/Sarif/Report`, `loadBaseline`, `writeBaseline`, `PRESETS`, `VERSION`. Architecture notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Design directions

`unslopped directions` ships six complete directions — constraints for colour, type, radius, layout, motion and what to avoid — plus starter CSS:

`editorial-ink` · `swiss` · `terminal` · `warm-analog` · `luxury-minimal` · `neo-brutalist`

Pick one; a mix is how slop comes back. The long-form rationale and fix recipes live in [`references/directions.md`](references/directions.md) and [`references/fix-recipes.md`](references/fix-recipes.md).

## Repository layout

```text
bin/unslopped.mjs        CLI entry (shebang only)
src/cli.mjs              argument parsing, commands, exit codes
src/index.mjs            public API: config-aware audit()
src/engine.mjs           file walking, rule execution, scoring, baseline filtering
src/config.mjs           config discovery/merging, plugins, baseline IO
src/kit.mjs              defineRule / definePlugin / defineConfig
src/rules/builtin.mjs    the 21 built-in rules
src/reporters/           console, json, markdown, html, sarif
src/directions.mjs       six directions as data
tests/                   49 tests on Node's built-in runner, no dev dependencies
examples/                slop, unslopped, tailwind-slop, plugins
docs/                    RULES, CONFIG, PLUGINS, CI, ARCHITECTURE
references/              design directions, fix recipes, pattern field guide
```

Zero runtime dependencies. Node ≥ 18. ESM only.

## Honest limitations

- It is a **static text audit**, not a renderer. It cannot judge whether a layout is good, only whether the usual generated tells are present.
- Regex heuristics can false-positive: e.g. a product whose brand colour genuinely *is* violet will trip colour rules. Disable that rule or override its weight in config — don't sculpt the code to please the linter.
- `font-zoo` counts primary families (first in each `font-family`, plus Google Fonts families); `font-family: var(--x)` indirection is not resolved.
- JSX/Vue/Svelte are scanned as text: dynamic class construction (`'rounded-' + size`) is invisible.
- A passing score means "no known tells", not "good design". Use it as a floor, not a taste.

## License

[MIT](./LICENSE) © 2026 AIlab (happergudroe-lang)
