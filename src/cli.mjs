import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {
  VERSION, audit, writeBaseline, baselinePath, loadConfig, buildRuleSet, ConfigError,
  builtinRules, BUILTIN_RULE_COUNT, DIRECTIONS, findDirection, FORMATS, renderReport, PRESETS,
} from './index.mjs';
import { RULE_GROUPS } from './kit.mjs';
import { toPosix, padEnd } from './util.mjs';

class UsageError extends Error {}

const MAIN_HELP = `slopsniff v${VERSION} — find and remove the generic "AI-generated" look in a UI

Usage
  slopsniff [audit] [targets...] [options]      Audit files or folders (default target: .)
  slopsniff init [options]                      Create slopsniff.config.mjs (+ optional CI workflow)
  slopsniff rules [--json] [--group <name>]     List the built-in rules
  slopsniff explain <rule-id>                   Explain one rule and how to fix it
  slopsniff directions [id] [--json]            List or print the six design directions
  slopsniff help | --version

Audit options
  -f, --format <console|json|markdown|html|sarif>   Report format (default: console)
  -o, --output <file>                               Write the report to a file
  -t, --threshold <0-100>                           Fail at or above this score (default: 25)
  -c, --config <file>                               Use a specific config file
      --preset <recommended|strict|relaxed>         Scoring preset
      --plugin <path|package>                       Load a rules plugin (repeatable)
      --exclude <glob,glob>                         Skip files matching globs (repeatable)
      --disable <rule,rule>                         Turn rules off for this run
      --brand-color <hex,...>                       Brand colours exempt from colour rules (e.g. #7c3aed)
      --brand-family <name,...>                     Brand Tailwind colour families, exempt (e.g. violet,indigo)
      --brand-font <name,...>                       Brand typefaces exempt from font rules (e.g. Poppins)
      --no-dynamic                                  Do not expand dynamic class concatenations
      --baseline                                    Ignore hits recorded in .slopsniff-baseline.json
      --baseline-file <file>                        Use a specific baseline file (implies --baseline)
      --write-baseline                              Record current hits as the baseline and exit 0
      --json                                        Shorthand for --format json
  -q, --quiet                                       Score and verdict only (console)
      --no-color | --color                          Control ANSI colour
  -h, --help                                        Show help

Exit codes   0 pass  ·  1 fail (score >= threshold)  ·  2 usage or config error

Examples
  npx slopsniff audit .                         gate the current project
  npx slopsniff . --format markdown             PR-comment report on stdout
  npx slopsniff examples/slop -f html -o report.html
  npx slopsniff rules                           see all ${BUILTIN_RULE_COUNT} rules
`;

const AUDIT_HELP = `slopsniff audit — scan files or folders for UI slop signals

  slopsniff [audit] [targets...] [options]

Targets may be files or folders; folders are walked recursively, skipping build output,
dependencies and dot-directories. Default target: the current directory.

Options
  -f, --format <console|json|markdown|html|sarif>   Report format (default: console)
  -o, --output <file>                               Write the report to a file instead of stdout
  -t, --threshold <0-100>                           Fail at or above this Slop Score (default: 25)
  -c, --config <file>                               Config file (default: auto-discovered)
      --preset <recommended|strict|relaxed>         Scoring preset
      --plugin <path|package>                       Load a rules plugin (repeatable)
      --exclude <glob,glob>                         Extra globs to skip, relative to the working directory
      --disable <rule,rule>                         Turn rules off for this run
      --brand-color <hex,...>                       Brand colours exempt from colour rules (e.g. #7c3aed)
      --brand-family <name,...>                     Brand Tailwind colour families, exempt (e.g. violet,indigo)
      --brand-font <name,...>                       Brand typefaces exempt from font rules (e.g. Poppins)
      --no-dynamic                                  Do not expand dynamic class concatenations
      --baseline                                    Ignore hits recorded in the baseline file
      --baseline-file <file>                        Use a specific baseline file (implies --baseline)
      --write-baseline                              Record current hits as the baseline file; exits 0
      --json                                        Shorthand for --format json
  -q, --quiet                                       Console: print only the score and verdict
      --no-color | --color                          Control ANSI colour
  -h, --help                                        This text
`;

const INIT_HELP = `slopsniff init — scaffold configuration

  slopsniff init [options]

Options
      --format <mjs|json>                           Config file flavour (default: mjs)
      --preset <recommended|strict|relaxed>         Preset written into the config (default: recommended)
      --ci                                          Also write .github/workflows/slopsniff.yml
      --force                                       Overwrite existing files
  -h, --help                                        This text
`;

const INIT_WORKFLOW = `name: slopsniff

on:
  push:
    branches: [main]
  pull_request:

jobs:
  slop-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Audit UI slop
        run: npx -y slopsniff audit . --format markdown --output slopsniff-report.md
      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: slopsniff-report
          path: slopsniff-report.md
`;

function normalizeFormat(raw) {
  const f = String(raw).toLowerCase();
  const norm = f === 'md' ? 'markdown' : f;
  if (!FORMATS.includes(norm)) throw new UsageError(`unknown format "${raw}" (available: ${FORMATS.join(', ')})`);
  return norm;
}

function parseThreshold(raw, flag) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new UsageError(`${flag} must be a number between 0 and 100`);
  return n;
}

function splitLong(arg) {
  if (arg.startsWith('--') && arg.includes('=')) {
    const i = arg.indexOf('=');
    return [arg.slice(0, i), arg.slice(i + 1)];
  }
  return [arg, undefined];
}

function parseAuditArgs(argv, cwd) {
  const o = {
    targets: [], format: 'console', output: null, threshold: undefined, configPath: undefined, preset: undefined,
    plugins: [], exclude: [], disable: [], baseline: false, baselineFile: undefined, writeBaseline: false,
    brandColors: [], brandFamilies: [], brandFonts: [], dynamicClasses: undefined,
    quiet: false, color: undefined, help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const [k, inlineValue] = splitLong(argv[i]);
    const take = () => {
      if (inlineValue !== undefined) return inlineValue;
      const next = argv[++i];
      if (next === undefined) throw new UsageError(`missing value for ${k}`);
      return next;
    };
    const list = () => take().split(',').map((s) => s.trim()).filter(Boolean);
    switch (k) {
      case '-h':
      case '--help':
        o.help = true;
        break;
      case '-f':
      case '--format':
        o.format = normalizeFormat(take());
        break;
      case '-o':
      case '--output':
        o.output = take();
        break;
      case '-t':
      case '--threshold':
        o.threshold = parseThreshold(take(), k);
        break;
      case '-c':
      case '--config':
        o.configPath = take();
        break;
      case '--preset':
        o.preset = take();
        break;
      case '--plugin': {
        const raw = take();
        const looksLikePath = raw.startsWith('.') || path.isAbsolute(raw) || fs.existsSync(path.resolve(cwd, raw));
        o.plugins.push(looksLikePath ? path.resolve(cwd, raw) : raw);
        break;
      }
      case '--exclude':
        o.exclude.push(...list());
        break;
      case '--disable':
        o.disable.push(...list());
        break;
      case '--brand-color':
        o.brandColors.push(...list());
        break;
      case '--brand-family':
        o.brandFamilies.push(...list());
        break;
      case '--brand-font':
        o.brandFonts.push(...list());
        break;
      case '--no-dynamic':
        o.dynamicClasses = false;
        break;
      case '--baseline':
        o.baseline = true;
        break;
      case '--baseline-file':
        o.baselineFile = take();
        break;
      case '--write-baseline':
        o.writeBaseline = true;
        break;
      case '--json':
        o.format = 'json';
        break;
      case '-q':
      case '--quiet':
        o.quiet = true;
        break;
      case '--no-color':
        o.color = false;
        break;
      case '--color':
        o.color = true;
        break;
      default:
        if (k.startsWith('-') && k !== '-') throw new UsageError(`unknown option ${k}`);
        o.targets.push(k);
    }
  }
  return o;
}

function write(io, text) {
  io.stdout.write(text);
}

async function cmdAudit(argv, io) {
  let opts;
  try {
    opts = parseAuditArgs(argv, io.cwd);
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr.write(`slopsniff: ${err.message}\n\n`);
      io.stderr.write(AUDIT_HELP);
      return 2;
    }
    throw err;
  }
  if (opts.help) {
    write(io, AUDIT_HELP);
    return 0;
  }

  let report;
  try {
    report = await audit({
      targets: opts.targets.length ? opts.targets : ['.'],
      cwd: io.cwd,
      configPath: opts.configPath,
      preset: opts.preset,
      cli: {
        threshold: opts.threshold,
        exclude: opts.exclude,
        disable: opts.disable,
        plugins: opts.plugins,
        brandColors: opts.brandColors,
        brandFamilies: opts.brandFamilies,
        brandFonts: opts.brandFonts,
        dynamicClasses: opts.dynamicClasses,
        baseline: opts.baseline || Boolean(opts.baselineFile),
        baselineFile: opts.baselineFile,
      },
      writeBaseline: opts.writeBaseline,
    });
  } catch (err) {
    if (err instanceof ConfigError || err.code === 'ENOTARGET') {
      io.stderr.write(`slopsniff: ${err.message}\n`);
      return 2;
    }
    throw err;
  }

  if (opts.writeBaseline) {
    const config = report._config || {};
    const abs = opts.baselineFile
      ? path.resolve(io.cwd, opts.baselineFile)
      : baselinePath(config, io.cwd);
    try {
      const written = await writeBaseline(report, abs);
      const rel = toPosix(path.relative(io.cwd, abs)) || path.basename(abs);
      report.baseline = { enabled: false, file: null, ignored: 0, written: { file: rel, hits: written.hits, rules: written.rules } };
    } catch (err) {
      io.stderr.write(`slopsniff: cannot write baseline: ${err.message}\n`);
      return 2;
    }
  }

  const format = opts.format;
  const color = opts.color !== undefined
    ? opts.color
    : (format === 'console' && !opts.output && Boolean(io.stdout.isTTY) && !(io.env && io.env.NO_COLOR));
  let text;
  try {
    text = renderReport(format, report, { color, quiet: opts.quiet });
  } catch (err) {
    io.stderr.write(`slopsniff: ${err.message}\n`);
    return 2;
  }
  if (!text.endsWith('\n')) text += '\n';

  if (opts.output) {
    const outAbs = path.resolve(io.cwd, opts.output);
    await fsp.mkdir(path.dirname(outAbs), { recursive: true });
    await fsp.writeFile(outAbs, text, 'utf8');
    if (format === 'console') write(io, `Report written to ${toPosix(path.relative(io.cwd, outAbs)) || outAbs}\n`);
  } else {
    write(io, text);
  }
  if (opts.writeBaseline) return 0;
  return report.verdict === 'PASS' ? 0 : 1;
}

function initConfigMjs(preset) {
  const p = PRESETS[preset];
  return `// slopsniff configuration — https://github.com/happergudroe-lang/slopsniff
// Docs: docs/CONFIG.md
export default {
  // Preset: recommended | strict | relaxed
  extends: ['${preset}'],
  // Fail at or above this Slop Score (0-100).
  threshold: ${p.threshold},
  // Globs, relative to this file, that should never be scanned.
  exclude: ['**/*.generated.*', 'public/vendor/**'],
  // Per-rule overrides: 'off' | a number (points per hit) | { weight, cap, off }.
  rules: {
    // 'ai-copy': 'off',
    // 'rounded-overuse': { weight: 1, cap: 3 },
  },
  // Local paths or npm package names exporting { name, rules }. See docs/PLUGINS.md.
  plugins: [],
  // Ratchet mode: known hits recorded here are ignored until the line changes.
  // baseline: '.slopsniff-baseline.json',
};
`;
}

function initConfigJson(preset) {
  const p = PRESETS[preset];
  const obj = {
    $schema: 'https://raw.githubusercontent.com/happergudroe-lang/slopsniff/main/schema.json',
    extends: [preset],
    threshold: p.threshold,
    exclude: ['**/*.generated.*', 'public/vendor/**'],
    rules: {},
    plugins: [],
  };
  return JSON.stringify(obj, null, 2) + '\n';
}

async function cmdInit(argv, io) {
  const opts = { format: 'mjs', preset: 'recommended', ci: false, force: false, help: false };
  try {
    for (let i = 0; i < argv.length; i++) {
      const [k, v] = splitLong(argv[i]);
      const take = () => {
        if (v !== undefined) return v;
        const next = argv[++i];
        if (next === undefined) throw new UsageError(`missing value for ${k}`);
        return next;
      };
      switch (k) {
        case '-h':
        case '--help':
          opts.help = true;
          break;
        case '--format': {
          const f = take();
          if (f !== 'mjs' && f !== 'json') throw new UsageError('--format must be mjs or json');
          opts.format = f;
          break;
        }
        case '--preset': {
          const p = take();
          if (!PRESETS[p]) throw new UsageError(`unknown preset "${p}" (available: ${Object.keys(PRESETS).join(', ')})`);
          opts.preset = p;
          break;
        }
        case '--ci':
          opts.ci = true;
          break;
        case '--force':
          opts.force = true;
          break;
        default:
          throw new UsageError(`unknown option ${k}`);
      }
    }
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr.write(`slopsniff: ${err.message}\n\n${INIT_HELP}`);
      return 2;
    }
    throw err;
  }
  if (opts.help) {
    write(io, INIT_HELP);
    return 0;
  }

  const fileName = opts.format === 'json' ? 'slopsniff.config.json' : 'slopsniff.config.mjs';
  const filePath = path.join(io.cwd, fileName);
  if (fs.existsSync(filePath) && !opts.force) {
    io.stderr.write(`slopsniff: ${fileName} already exists (use --force to overwrite)\n`);
    return 1;
  }
  const content = opts.format === 'json' ? initConfigJson(opts.preset) : initConfigMjs(opts.preset);
  await fsp.writeFile(filePath, content, 'utf8');
  write(io, `Created ${fileName}\n`);

  if (opts.ci) {
    const wfDir = path.join(io.cwd, '.github', 'workflows');
    const wfPath = path.join(wfDir, 'slopsniff.yml');
    if (fs.existsSync(wfPath) && !opts.force) {
      write(io, 'Skipped .github/workflows/slopsniff.yml (already exists)\n');
    } else {
      await fsp.mkdir(wfDir, { recursive: true });
      await fsp.writeFile(wfPath, INIT_WORKFLOW, 'utf8');
      write(io, 'Created .github/workflows/slopsniff.yml\n');
    }
  }
  write(io, `\nNext:\n  npx slopsniff audit .\n  npx slopsniff rules\n`);
  return 0;
}

function rulesTable(rules, groupFilter) {
  const list = rules.filter((r) => !groupFilter || r.group === groupFilter);
  const out = [];
  out.push('');
  out.push(`  slopsniff — ${list.length} built-in rule${list.length === 1 ? '' : 's'}${groupFilter ? ` in group "${groupFilter}"` : ''}`);
  out.push('');
  out.push(`  ${padEnd('ID', 24)}${padEnd('GROUP', 10)}${padEnd('MAX', 5)}WHAT IT FLAGS`);
  out.push(`  ${'-'.repeat(24)}${'-'.repeat(10)}${'-'.repeat(5)}${'-'.repeat(44)}`);
  for (const r of list) {
    out.push(`  ${padEnd(r.id, 24)}${padEnd(r.group, 10)}${padEnd(String(r.weight * r.cap), 5)}${r.title}`);
  }
  out.push('');
  out.push('  MAX = weight × cap (the most points a rule can contribute).');
  out.push('  slopsniff explain <id>    for why it matters and how to fix it');
  out.push('');
  return out.join('\n');
}

async function cmdRules(argv, io) {
  let asJson = false;
  let group = null;
  try {
    for (let i = 0; i < argv.length; i++) {
      const [k, v] = splitLong(argv[i]);
      if (k === '-h' || k === '--help') {
        write(io, `slopsniff rules [--json] [--group <name>]\n\nGroups: ${Object.keys(RULE_GROUPS).filter((g) => g !== 'custom').join(', ')}\n`);
        return 0;
      } else if (k === '--json') asJson = true;
      else if (k === '--group') {
        group = v !== undefined ? v : argv[++i];
        if (!group) throw new UsageError('missing value for --group');
      } else throw new UsageError(`unknown option ${k}`);
    }
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr.write(`slopsniff: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
  if (group && !Object.hasOwn(RULE_GROUPS, group)) {
    io.stderr.write(`slopsniff: unknown group "${group}" (groups: ${Object.keys(RULE_GROUPS).join(', ')})\n`);
    return 2;
  }
  const rows = builtinRules
    .filter((r) => !group || r.group === group)
    .map((r) => ({
      id: r.id, title: r.title, group: r.group, weight: r.weight, cap: r.cap, maxPoints: r.weight * r.cap,
      perFile: r.perFile, why: r.why, tip: r.tip,
      patterns: r._patterns ? r._patterns.map((p) => `/${p.source}/${p.flags.replace('g', '')}`) : null,
    }));
  if (asJson) {
    write(io, JSON.stringify(rows, null, 2) + '\n');
    return 0;
  }
  write(io, rulesTable(rows, group));
  return 0;
}

async function cmdExplain(argv, io) {
  let id = null;
  let asJson = false;
  try {
    for (const a of argv) {
      if (a === '-h' || a === '--help') {
        write(io, 'slopsniff explain <rule-id> [--json]\n');
        return 0;
      } else if (a === '--json') asJson = true;
      else if (a.startsWith('-')) throw new UsageError(`unknown option ${a}`);
      else if (!id) id = a;
      else throw new UsageError(`unexpected argument ${a}`);
    }
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr.write(`slopsniff: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
  if (!id) {
    io.stderr.write('slopsniff: explain needs a rule id, e.g. "slopsniff explain ai-copy"\n');
    return 2;
  }

  let entries = null;
  let configError = null;
  try {
    const { config } = await loadConfig({ cwd: io.cwd });
    const built = await buildRuleSet(config);
    entries = built.entries;
  } catch (err) {
    if (err instanceof ConfigError) configError = err.message;
    else throw err;
  }
  if (!entries) {
    // Fall back to built-ins so explain still works in a broken-config folder.
    entries = builtinRules.map((rule) => ({ rule, weight: rule.weight, cap: rule.cap, disabled: false }));
  }
  const entry = entries.find((e) => e.rule.id === id);
  if (!entry) {
    io.stderr.write(`slopsniff: unknown rule "${id}"${configError ? ` (${configError})` : ''}. Run "slopsniff rules" to list them.\n`);
    return 2;
  }
  const r = entry.rule;
  const data = {
    id: r.id, title: r.title, group: r.group, weight: entry.weight, cap: entry.cap, maxPoints: entry.weight * entry.cap,
    disabled: entry.disabled, perFile: r.perFile, builtin: r.builtin, why: r.why, tip: r.tip,
    patterns: r._patterns ? r._patterns.map((p) => `/${p.source}/${p.flags.replace('g', '')}`) : null,
  };
  if (asJson) {
    write(io, JSON.stringify(data, null, 2) + '\n');
    return 0;
  }
  const out = [];
  out.push('');
  out.push(`  ${r.title}`);
  out.push(`  ${'─'.repeat(r.title.length)}`);
  out.push('');
  out.push(`  id       ${r.id}`);
  out.push(`  group    ${r.group}${entry.disabled ? '   (disabled by current config)' : ''}`);
  out.push(`  scoring  weight ${entry.weight} × cap ${entry.cap} = at most ${entry.weight * entry.cap} pts`);
  out.push(`  source   ${r.builtin ? 'built-in' : 'plugin'}${r.perFile ? ' · counted once per file' : ''}`);
  if (data.patterns && data.patterns.length) {
    out.push(`  matches  ${data.patterns.join('\n           ')}`);
  } else {
    out.push('  matches  computed detector (counts occurrences across the file)');
  }
  if (r.why) {
    out.push('');
    out.push(`  Why it matters`);
    out.push(`  ${r.why}`);
  }
  out.push('');
  out.push(`  How to fix`);
  out.push(`  ${r.tip || '(no tip)'}`);
  out.push('');
  write(io, out.join('\n'));
  return 0;
}

async function cmdDirections(argv, io) {
  let asJson = false;
  let id = null;
  try {
    for (const a of argv) {
      if (a === '-h' || a === '--help') {
        write(io, 'slopsniff directions [id] [--json]\n\n' + DIRECTIONS.map((d) => `  ${padEnd(d.id, 18)}${d.name}`).join('\n') + '\n');
        return 0;
      } else if (a === '--json') asJson = true;
      else if (a.startsWith('-')) throw new UsageError(`unknown option ${a}`);
      else if (!id) id = a;
      else throw new UsageError(`unexpected argument ${a}`);
    }
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr.write(`slopsniff: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
  if (id) {
    const d = findDirection(id);
    if (!d) {
      io.stderr.write(`slopsniff: unknown direction "${id}". Try: ${DIRECTIONS.map((x) => x.id).join(', ')}\n`);
      return 2;
    }
    if (asJson) {
      write(io, JSON.stringify(d, null, 2) + '\n');
      return 0;
    }
    const out = [];
    out.push('');
    out.push(`  ${d.name}  (${d.id})`);
    out.push(`  ${d.tagline}`);
    out.push('');
    out.push(`  For     ${d.bestFor.join(' · ')}`);
    out.push('');
    out.push('  Palette');
    for (const [name, hex] of d.palette) out.push(`    ${padEnd(name, 24)}${hex}`);
    out.push('');
    out.push(`  Type    ${d.type}`);
    out.push(`  Shape   ${d.shape}`);
    out.push(`  Layout  ${d.layout}`);
    out.push(`  Motion  ${d.motion}`);
    out.push(`  Avoid   ${d.avoid}`);
    out.push('');
    out.push('  Starter CSS');
    for (const line of d.starterCss.split('\n')) out.push(`    ${line}`);
    out.push('');
    write(io, out.join('\n'));
    return 0;
  }
  if (asJson) {
    write(io, JSON.stringify(DIRECTIONS, null, 2) + '\n');
    return 0;
  }
  const out = [];
  out.push('');
  out.push('  slopsniff — six directions. Pick ONE before touching CSS.');
  out.push('');
  for (const d of DIRECTIONS) {
    out.push(`  ${padEnd(d.id, 18)}${padEnd(d.name, 24)}${d.tagline}`);
  }
  out.push('');
  out.push('  slopsniff directions <id>   palette, type, layout moves and starter CSS');
  out.push('');
  write(io, out.join('\n'));
  return 0;
}

/**
 * CLI entry point. Returns the exit code instead of calling process.exit(),
 * which keeps it testable and embeddable.
 *
 * @param {string[]} argv
 * @param {{cwd?: string, stdout?: NodeJS.WritableStream, stderr?: NodeJS.WritableStream, env?: object}} [io]
 * @returns {Promise<number>}
 */
export async function main(argv = process.argv.slice(2), io = {}) {
  const ctx = {
    cwd: io.cwd || process.cwd(),
    stdout: io.stdout || process.stdout,
    stderr: io.stderr || process.stderr,
    env: io.env || process.env,
  };
  const args = [...argv];
  const first = args[0];

  if (first === undefined) return cmdAudit([], ctx);

  if (first === '-v' || first === '--version' || first === 'version') {
    write(ctx, `slopsniff ${VERSION}\n`);
    return 0;
  }
  if (first === '-h' || first === '--help' || first === 'help') {
    const topic = first === 'help' ? args[1] : null;
    if (topic === 'audit' || topic === 'check') write(ctx, AUDIT_HELP);
    else if (topic === 'init') write(ctx, INIT_HELP);
    else write(ctx, MAIN_HELP);
    return 0;
  }
  try {
    switch (first) {
      case 'audit':
      case 'check':
        return await cmdAudit(args.slice(1), ctx);
      case 'init':
        return await cmdInit(args.slice(1), ctx);
      case 'rules':
        return await cmdRules(args.slice(1), ctx);
      case 'explain':
        return await cmdExplain(args.slice(1), ctx);
      case 'directions':
        return await cmdDirections(args.slice(1), ctx);
      default:
        // No subcommand: treat everything as audit arguments (targets + flags).
        return await cmdAudit(args, ctx);
    }
  } catch (err) {
    if (err instanceof ConfigError) {
      ctx.stderr.write(`slopsniff: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
}
