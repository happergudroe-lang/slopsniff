# Plugins

A plugin adds rules (or replaces a built-in rule with a house version). It is a module whose default export is:

```js
{ name: string, version?: string, description?: string, rules: Rule[] }
```

A `Rule` is the same object built-ins are made from:

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `id` | string | yes | kebab-case, unique. Same id as a built-in → replaces it |
| `title` | string | yes | label in reports |
| `group` | string | no (`custom`) | `color`, `surface`, `type`, `layout`, `copy`, `content`, `motion`, `custom` |
| `weight` | number | no (`2`) | points per counted hit |
| `cap` | number | no (`3`) | maximum hits that score |
| `pattern` | RegExp | one of these | single regex; `g`/`y` flags are handled for you |
| `patterns` | RegExp[] | one of these | several regexes for one signal |
| `detect` | `(ctx) => void` | one of these | computed detector; cannot be combined with patterns |
| `perFile` | boolean | no (`false`) | for `detect` rules that fire at most once per file |
| `tip` | string | recommended | the fix shown in "top fixes" |
| `why` | string | recommended | shown by `explain`, SARIF and the HTML report |
| `extensions` | string[] | no | restrict the rule to e.g. `['.css']` |

## Loading plugins

```js
// unslopped.config.mjs
export default {
  plugins: ['./tools/brand-guard.mjs', 'unslopped-plugin-acme'],
};
```

- Relative paths resolve from the config file's directory. `--plugin ./tools/brand-guard.mjs` resolves from the working directory.
- Bare names are resolved as npm packages from the working/config directory — install them like any dev dependency.
- Inline objects work in `.mjs`/`.js` configs (not JSON).
- A plugin may default-export a function; it is called and awaited, and should return the plugin object.
- A plugin that fails to load is a config error (exit 2), never silently skipped.

## Example: regex rule + computed rule

```js
// brand-guard.mjs — also shipped in examples/plugins/brand-guard.mjs
export default {
  name: 'brand-guard',
  version: '1.0.0',
  rules: [
    {
      id: 'brand-banned-font',
      title: 'Banned brand typeface (Comic Sans)',
      group: 'type', weight: 5, cap: 1,
      pattern: /\bComic Sans(?: MS)?\b/gi,
      why: 'The brand book forbids it everywhere, including fallback stacks.',
      tip: 'Remove Comic Sans from the font stack; use the brand text face.',
    },
    {
      id: 'brand-keyframe-budget',
      title: 'Over the keyframe budget',
      group: 'motion', weight: 3, cap: 2, perFile: true,
      detect(ctx) {
        const count = (ctx.text.match(/@keyframes\s+[\w-]+/g) || []).length;
        const over = count - 3;
        if (over > 0) ctx.add(ctx.text.indexOf('@keyframes'), { hits: over, note: `${count} @keyframes blocks (budget 3)` });
      },
      why: 'More than three keyframe blocks in one file means motion is decoration.',
      tip: 'Keep the three keyframes that communicate state; delete the loops.',
    },
  ],
};
```

```bash
npx unslopped-cli audit examples/tailwind-slop --plugin examples/plugins/brand-guard.mjs
```

## The `ctx` object

`detect(ctx)` is called once per rule per file, in file order. `ctx` provides:

| Member | Description |
| --- | --- |
| `ctx.text` | full file text (≤ 800 000 chars; larger files are skipped) |
| `ctx.file` | path relative to the working directory, forward slashes |
| `ctx.absFile`, `ctx.cwd`, `ctx.ext` | absolute path, working directory, lowercase extension |
| `ctx.add(index, opts?)` | record a hit at character offset `index` |
| `ctx.lineOf(index)` | 1-based line number |
| `ctx.columnOf(index)` | 1-based column |
| `ctx.lineText(line)` | text of that line (no newline) |

`opts` for `ctx.add`:

| Option | Default | Meaning |
| --- | --- | --- |
| `hits` | `1` | how many occurrences this call represents (e.g. `count - budget`) |
| `length` | auto | characters to include in the snippet (regex rules pass the match length) |
| `note` | — | extra explanation attached to the location, shown in HTML/console/SARIF |

Rules are generators: call `ctx.add()` zero or more times. A thrown error is caught per rule/file and reported in `report.ruleErrors` — it does not abort the audit. Zero-length regex matches are skipped automatically. At most 2 000 hits per rule per file and 200 stored locations per rule are kept (counts, and therefore scores, stay exact).

## Authoring with defineRule / definePlugin

```js
import { defineRule, definePlugin } from 'unslopped-cli';

export default definePlugin({
  name: 'acme',
  version: '1.0.0',
  rules: [
    defineRule({ id: 'acme-brand-violet', title: 'Violet is allowed here, only in the hero', group: 'color', weight: 1, cap: 1, detect() { /* … */ } }),
  ],
});
```

`defineRule` validates ids, groups, weights, caps and patterns immediately and freezes the rule. `definePlugin` accepts raw definitions or already-normalised rules and marks all of them as non-built-in. Plugins cannot change the scoring formula or the engine — only contribute rules.

## Overriding a built-in

Give the plugin rule the same `id`. Later definitions win, so the plugin's version is used for scoring and reporting (`ruleCatalog[].builtin === false`). Only enabled rules in the effective list are evaluated; a disabled override is just a rule with a built-in id and no effect.

## Testing a plugin

```js
import { audit, definePlugin } from 'unslopped-cli';
import plugin from './brand-guard.mjs';

const report = await audit({
  targets: ['fixtures/bad.html'],
  cwd: process.cwd(),
  cli: { plugins: ['./brand-guard.mjs'] },
});
console.log(report.signals.map((s) => [s.id, s.points]));
```

Or simply run the CLI against a small fixture file; exit code 1 means the rule fired.
