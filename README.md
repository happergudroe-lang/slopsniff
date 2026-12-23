# slopsniff

[![CI](https://github.com/happergudroe-lang/slopsniff/actions/workflows/ci.yml/badge.svg)](https://github.com/happergudroe-lang/slopsniff/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/slopsniff.svg)](https://www.npmjs.com/package/slopsniff)
[![npm downloads](https://img.shields.io/npm/dm/slopsniff.svg)](https://www.npmjs.com/package/slopsniff)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](./package.json)

**Find and remove the generic "AI-generated" look in a UI.**  
slopsniff is a zero-dependency audit framework: 21 rules with `file:line` evidence, a 0–100 Slop Score, config files (including brand exemptions and dynamic class-name expansion), rule plugins, five report formats, baseline ratchets, a GitHub Action and an agent skill.

![slopsniff — the same product before (86/100, grade F) and after (0/100, grade A)](assets/social-preview/social-preview.png)

[Releases](https://github.com/happergudroe-lang/slopsniff/releases) · [Changelog](https://github.com/happergudroe-lang/slopsniff/blob/main/CHANGELOG.md)

> AI coding agents converge on the same look: Inter, a purple-to-indigo gradient, a centred hero, glass cards with `rounded-3xl` and `shadow-2xl`, ✨ emoji, and copy that says "Unlock" and "Supercharge". slopsniff finds those tells, tells you exactly where they are, and tells you what to do instead.

**npm package name:** `slopsniff` (renamed from `unslopped-cli` in 3.0.0). It installs the `slopsniff` command.

```bash
npx slopsniff audit .
```

```
  slopsniff v3.3.0  •  examples/slop  •  1 file scanned  •  17 ms

  SLOP SCORE   86 / 100    Grade F — full slop
  [##########################----]

  SIGNAL                               GROUP      HITS  PTS   EVIDENCE
  ------------------------------------ --------- ----- ----   ----------------------------------------
  Purple / indigo gradients            color         3   24   examples/slop/index.html:30, :37, :54
  Slop marketing copy                  copy         20   18   examples/slop/index.html:6, :74, :75 (+16 more)
  Hard-coded AI-indigo hex values      color         6   16   examples/slop/index.html:30, :37 (+2 more)
  Decorative emoji                     content      14   15   examples/slop/index.html:68, :73, :74 …
  …

  Verdict: FAIL — 86 >= threshold 25
```

| Fixture | Before | After |
| --- | --- | --- |
| `examples/slop` → `examples/slopsniff` | **86/100 · F · FAIL** | **0/100 · A · PASS** |
| `examples/tailwind-slop` (React + JSX) | **86/100 · F · FAIL** | — |

The two `examples/` pages are the same fictional product: the first is what a generator ships, the second is the same content rebuilt in the *Editorial Ink* direction from `slopsniff directions`.

## Install as an Agent Skill

```bash
npx -y skills@latest add happergudroe-lang/slopsniff --skill slopsniff
```

Add `--global` to install it for every project. The repository root is a complete Agent Skill: `SKILL.md` provides the workflow, while `bin/`, `src/`, `references/`, `docs/`, `examples/`, and `assets/` provide the executable auditor and its calibration material. Verify discovery before installing:

```bash
npx -y skills@latest add happergudroe-lang/slopsniff --list
```

Prefer a file? Each release attaches the skill as a zip with a `SHA256SUMS.txt`:

```bash
curl -LO https://github.com/happergudroe-lang/slopsniff/releases/download/v3.3.0/slopsniff-skill-3.3.0.zip
curl -LO https://github.com/happergudroe-lang/slopsniff/releases/download/v3.3.0/SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt   # macOS: shasum -a 256 -c SHA256SUMS.txt
```

After installation, ask your coding agent to "remove the AI-generated look from this UI" or "run slopsniff before shipping". The skill audits first, chooses one design direction, applies fixes, checks desktop/mobile screenshots, and re-audits.

### Visual test fixtures

The skill ships four Playwright-rendered PNGs in [`assets/visual-regression/`](assets/visual-regression/README.md):

| Before | After |
| --- | --- |
| ![Slop desktop](assets/visual-regression/slop-desktop.png) | ![Clean desktop](assets/visual-regression/clean-desktop.png) |
| **86/100 · F** at 1366px | **0/100 · A** at 1366px |
| ![Slop mobile](assets/visual-regression/slop-mobile.png) | ![Clean mobile](assets/visual-regression/clean-mobile.png) |
| **86/100 · F** at 390px | **0/100 · A** at 390px |

Run `npm run test:skill` to validate the skill metadata, linked resources, PNG fixtures, package contents, and both example audit scores.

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

Each rule has an id, a weight (points per counted hit), a cap (hits that still score) and a tip. Full table with rationale: [docs/RULES.md](docs/RULES.md). List them in your terminal with `npx slopsniff rules`, inspect one with `npx slopsniff explain ai-copy`.

**How the score works:** `raw = Σ min(hits, cap) × weight`, then `score = round(100 × (1 − e^(−raw / 78)))`. Raw 42 → 42/100; raw 150 → 88/100. Grades: A < 15, B < 30, C < 50, D < 75, F ≥ 75. The gate fails at `score ≥ threshold` (default 25).

## Usage

```text
slopsniff [audit] [targets...] [options]      audit files or folders (default: .)
slopsniff init [--preset strict] [--json] [--ci]   scaffold a config + CI workflow
slopsniff rules [--json] [--group copy]       list built-in rules
slopsniff explain <rule-id>                   why it matters + how to fix it
slopsniff directions [id] [--json]            six concrete design directions + starter CSS
slopsniff help | --version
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
| `--brand-color <hex,...>` | Declare brand colours — exempt from colour rules (repeatable) |
| `--brand-family <name,...>` | Declare brand Tailwind colour families (e.g. `violet,indigo`) — exempt |
| `--brand-font <name,...>` | Declare brand typefaces (e.g. `Poppins`) — exempt from font rules |
| `--no-dynamic` | Disable dynamic class-name expansion for this run |
| `--baseline` / `--baseline-file <file>` | Ignore hits recorded in a baseline (ratchet mode) |
| `--write-baseline` | Record current hits as the baseline; exits 0 |
| `--json` / `-q, --quiet` / `--no-color` | Output shaping |

**Exit codes:** `0` pass · `1` fail (`score ≥ threshold`; `--write-baseline` always exits 0) · `2` usage or config error.  
Targets may be files or folders; folders are walked recursively, skipping dependencies, build output, dot-directories and `.min.` files. HTML, CSS/SCSS/LESS, JSX/TSX, Vue, Svelte, Astro, JS and MDX are scanned as text — Tailwind classes are matched just like CSS declarations.

## Configuration

`slopsniff init` writes `slopsniff.config.mjs`; `.json`, `.cjs` and `package.json#slopsniff` are also discovered. Everything is optional.

```js
// slopsniff.config.mjs
export default {
  extends: ['recommended'],            // recommended | strict | relaxed
  threshold: 25,                        // fail at or above this Slop Score
  exclude: ['**/*.generated.*', 'public/vendor/**'],
  rules: {
    'ai-copy': 'off',                   // or false
    'emoji-decoration': { weight: 1, cap: 2 },
    'purple-gradient': 4,               // number = new weight
  },
  plugins: ['./tools/brand-guard.mjs', 'slopsniff-plugin-acme'],
  baseline: '.slopsniff-baseline.json', // ratchet mode
  brand: {                              // your real brand identity — exempt, not slop
    colors: ['#7c3aed', '#4f46e5'],     // hex literals masked before colour rules run
    families: ['violet', 'indigo'],     // Tailwind colour families exempt
    fonts: ['Poppins'],                 // brand typefaces exempt from font rules
  },
  dynamicClasses: true,                 // expand `rounded-${size}` / 'bg-' + color (default true)
};
```

### Brand colours & fonts — configure, don't rewrite your brand

If your product's actual brand colour is violet or its actual typeface is Poppins, colour/type rules will fire on deliberate design. Do **not** rename classes or change brand code to please the linter. Declare the values under `brand` (or pass `--brand-color "#7c3aed" --brand-family violet --brand-font Poppins`): they are masked with same-length block characters before any rule runs, so line numbers, columns and baseline fingerprints stay exact, and the report records what was exempted (`brand.masked`). A `brand.*` typo or invalid hex is a config error, not a silent miss.

| Preset | Threshold | Curve divisor | Use |
| --- | --- | --- | --- |
| `recommended` (default) | 25 | 78 | general use, CI gate |
| `strict` | 15 | 60 | design-sensitive products, pre-launch |
| `relaxed` | 40 | 96 | legacy codebases, first adoption |

Precedence: defaults → `--preset` → `config.extends` / `config.preset` → config file → CLI flags. Unknown options and unknown rule ids are errors, not silent no-ops. Full reference: [docs/CONFIG.md](docs/CONFIG.md) · JSON Schema: [`schema.json`](schema.json).

### Baseline ratchet

For existing projects, don't fix everything at once — freeze today's debt and fail only on new slop:

```bash
npx slopsniff audit . --write-baseline   # writes .slopsniff-baseline.json, exits 0
git add .slopsniff-baseline.json
npx slopsniff audit . --baseline         # PASS until a new/edited line adds slop
```

A hit is identified by `rule + file + text of its line`, so grandfathered lines stay ignored until someone edits them.

## Plugins

A plugin is `{ name, rules: [...] }`. Rules use the same shape as built-ins: a `RegExp`, several `RegExp`s, or a `detect(ctx)` function for computed signals.

```js
// brand-guard.mjs — run with: slopsniff audit src --plugin ./brand-guard.mjs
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
- `import { definePlugin, defineRule } from 'slopsniff'` is available for type hints; plain objects need no imports.
- Working example: [`examples/plugins/brand-guard.mjs`](examples/plugins/brand-guard.mjs). Details: [docs/PLUGINS.md](docs/PLUGINS.md).

## Reporters

```bash
npx slopsniff audit .                                # console (colour on a TTY)
npx slopsniff audit . --json                         # machine readable, schemaVersion 2
npx slopsniff audit . -f markdown -o report.md       # PR comments / artifacts
npx slopsniff audit . -f html -o report.html         # interactive report window, one file, no network
npx slopsniff audit . -f sarif -o slopsniff.sarif    # SARIF 2.1.0 for code scanning
```

All formats share the same report object: score, grade, verdict, threshold, per-signal hits/points/locations, `byGroup`, `topFixes`, `ruleCatalog`, `baseline`, `ruleErrors`.

### The HTML report

`-f html -o report.html` writes one self-contained file: inline CSS and JS, no network requests, no web fonts, no images. It opens as a macOS Tahoe-style split view: a 30 px squircle-cornered window on a pastel azure/peach/mint/lavender mesh wallpaper, a full-width Liquid Glass toolbar and a full-height glass sidebar that saturate the colour behind them, and an inner sheet carrying a richer fixed pastel mesh. The small windows inside — the grade card, metadata inspector, signal and fix lists — are large-radius (28 px) frosted glass tiles: translucent white (or dark) fill, a white top-left specular sweep, a diagonal reflection band, a perimeter glass rim and deep layered shadows, so the wash shows through and shifts as they scroll. Live `backdrop-filter` blur is limited to the toolbar, sidebar, mobile dock, reopened/minimised capsules and the sticky section bar, so inner panels keep the material look at a steady 60 fps while scrolling. Controls are capsules: copy button, filter chips, search field and segmented appearance control, with raised glass gradients and press-in feedback. On phones the report is full-bleed with a floating Liquid Glass tab bar.

![slopsniff HTML report — light appearance](assets/report-preview.png)

- **Overview** — score, verdict, threshold meter, and where the points come from by group (or the rule coverage that ran, on a clean report).
- **Signals** — search (press `/` to focus it, `Esc` to clear), filter by group from the sidebar or with chips on mobile, and expand evidence past the first two locations with an interruptible height animation.
- **Fix in this order** — the highest-impact fixes. The copy button flips its icon to a check, reads "Copied", shows a small "Copied · N fixes" toast, then restores itself after 1.8 s; a polite live region still announces the result to screen readers.
- **Pills that move like objects** — sidebar navigation, the group filter and the mobile tab bar each slide one shared pill between items; it stretches while travelling and settles with a slight overshoot. Only the selected mobile tab expands its label, and its icon gives a small bounce when it becomes current. On fine pointers, tab bar icons near the cursor lift like a dock.
- **A sticky section bar** — once the sheet is scrolled, a compact bar shows the current section name and a 2 px scroll-progress line; a clean, single-section report does not render it.
- **Window controls that do something** — zoom, minimize to a floating bar, close to a reopen pill; double-clicking the titlebar toggles zoom.
- **Appearance** — Auto / Light / Dark, remembered in `localStorage`; Auto follows `prefers-color-scheme` live. Switching reveals the new theme as a circle growing from the pressed control using the View Transitions API, and switches instantly where that is unsupported.
- **Quiet motion** — filtered rows and the first paint settle from a short blur and rise, staggered per row. Everything that moves is skipped under `prefers-reduced-motion`.
- **Accessibility** — visible focus rings, labelled controls, a polite live region for the result count, `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast: more` fallbacks, plus a print stylesheet that expands every location.
- **Self-audit** — the rendered clean report is run through slopsniff in the test suite and must score 0.

Design notes and sources are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#html-report-design-basis). No Apple assets, SF Symbols, fonts or code are used.

## CI and agents

```yaml
# .github/workflows/slopsniff.yml  (slopsniff init --ci writes this)
- name: Audit UI slop
  run: npx -y slopsniff audit . --format markdown --output slopsniff-report.md
```

Or as a composite action:

```yaml
- uses: happergudroe-lang/slopsniff@main
  with:
    path: src
    threshold: 25
    format: markdown
    output: slopsniff-report.md
    args: --baseline
```

For agent workflows (Claude Code, Codex, and anything that reads `SKILL.md`), [`SKILL.md`](SKILL.md) tells the agent to audit first, pick **one** direction, apply fixes in impact order, re-audit until the gate passes, and never edit the referee. See [docs/CI.md](docs/CI.md) for SARIF upload and baseline tips.

## Programmatic API

```js
import { audit, renderReport, defineRule, definePlugin } from 'slopsniff';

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

`slopsniff directions` ships six complete directions — constraints for colour, type, radius, layout, motion and what to avoid — plus starter CSS:

`editorial-ink` · `swiss` · `terminal` · `warm-analog` · `luxury-minimal` · `neo-brutalist`

Pick one; a mix is how slop comes back. The long-form rationale and fix recipes live in [`references/directions.md`](references/directions.md) and [`references/fix-recipes.md`](references/fix-recipes.md).

## Repository layout

```text
bin/slopsniff.mjs        CLI entry (shebang only)
src/cli.mjs              argument parsing, commands, exit codes
src/index.mjs            public API: config-aware audit()
src/engine.mjs           file walking, rule execution, scoring, baseline filtering
src/config.mjs           config discovery/merging, plugins, baseline IO
src/brand.mjs            brand exemptions (masking without shifting offsets)
src/dynamic.mjs          dynamic class-name expansion for JS/JSX/Vue/Svelte
src/kit.mjs              defineRule / definePlugin / defineConfig
src/rules/builtin.mjs    the 21 built-in rules
src/reporters/           console, json, markdown, html (interactive), sarif
src/directions.mjs       six directions as data
tests/                   56 tests on Node's built-in runner, no dev dependencies
scripts/                 skill validation and fixture capture helpers
assets/visual-regression/ four rendered before/after test images
examples/                slop, slopsniff, tailwind-slop, plugins
docs/                    RULES, CONFIG, PLUGINS, CI, ARCHITECTURE
references/              design directions, fix recipes, pattern field guide
```

Zero runtime dependencies. Node ≥ 18. ESM only.

## Honest limitations

- It is a **static text audit**, not a renderer. It cannot judge whether a layout is good, only whether the usual generated tells are present.
- Regex heuristics can false-positive: e.g. a product whose brand colour genuinely *is* violet will trip colour rules. Disable that rule or override its weight in config — don't sculpt the code to please the linter.
- `font-zoo` counts primary families (first in each `font-family`, plus Google Fonts families); `font-family: var(--x)` indirection is not resolved.
- Dynamic class construction is handled heuristically: `rounded-${size}`, `` `bg-${color}-500` ``, `'shadow-' + size` and similar concatenations in JS/JSX/TSX/Vue/Svelte/Astro/HTML are expanded into representative utility tokens, mapped back to the exact expression (with a `dynamic class … → …` note), and counted once per expression per rule. It cannot evaluate arbitrary runtime values: unknown identifiers produce no candidates, `bg-${color}` assumes brand-agnostic chromatic values unless those families are declared in `brand`, and non-Tailwind class conventions are not expanded. Disable with `dynamicClasses: false` or `--no-dynamic`.
- Brand false positives are handled by configuration (`brand.colors` / `brand.families` / `brand.fonts` or the `--brand-*` flags), not by changing code. Rules outside that list can still be disabled or re-weighted per rule.
- A passing score means "no known tells", not "good design" — it does not measure layout, visual hierarchy, copy quality or interaction. For rendered, click-level checks use a runtime browser audit (for example its sibling project vibeproof).
- **Maturity:** this is a young, single-maintainer project with a small community (early stars). Pin a version in CI, read `CHANGELOG.md` before upgrading, and report false positives or crashes via issues — long-term maintenance is best-effort, not an SLA.

## Contributing

Issues and PRs are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) — it covers the local test commands, how to add a rule with negative cases, and why the two example pages must never be edited to please the referee. False positives are tracked as bugs via the issue form. Security reports go through [SECURITY.md](SECURITY.md). This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](./LICENSE) © 2026 AIlab (happergudroe-lang)
