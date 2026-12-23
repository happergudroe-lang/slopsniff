import fsp from 'node:fs/promises';
import path from 'node:path';
import { compileGlobs, sha1hex, toPosix } from './util.mjs';
import { VERSION, REPORT_SCHEMA_VERSION } from './version.mjs';
import { applyBrandMask } from './brand.mjs';
import { expandDynamicClasses } from './dynamic.mjs';

export const DEFAULT_EXTENSIONS = [
  '.html', '.htm', '.css', '.scss', '.less', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.js', '.mjs', '.cjs', '.mdx',
];

export const DEFAULT_SKIP_DIRS = [
  'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', '.output', 'coverage', 'vendor',
  '.vibeproof', '.slopsniff', '.tools', '__pycache__', '.venv', 'venv', '.idea', '.vscode', '.cache', '.turbo',
];

export const GRADE_TEXT = {
  A: 'clean',
  B: 'nearly clean',
  C: 'noticeable slop',
  D: 'heavy slop',
  F: 'full slop',
};

const MAX_FILE_CHARS = 800_000;
const MAX_LOCATIONS_PER_RULE = 200;
const MAX_HITS_PER_RULE_PER_FILE = 2000;

/** Stable identity of a hit for baselines: rule + file + the text of its line. */
export function hitFingerprint(ruleId, relFile, lineText) {
  return sha1hex(`${ruleId}\0${relFile}\0${String(lineText).trim()}`).slice(0, 16);
}

function createLocator(text) {
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) lineStarts.push(i + 1);
  }
  const lineOf = (index) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const lineText = (line) => {
    const start = lineStarts[line - 1] ?? 0;
    const end = line < lineStarts.length ? lineStarts[line] - 1 : text.length;
    return text.slice(start, end);
  };
  const columnOf = (index) => index - (lineStarts[lineOf(index) - 1] ?? 0) + 1;
  return { lineOf, lineText, columnOf };
}

/**
 * Discover every scannable file under the given targets.
 * @returns {Promise<{files: string[], relOf: (abs: string) => string}>}
 */
export async function collectFiles(targets, config, cwd) {
  const exts = new Set((config.extensions || DEFAULT_EXTENSIONS).map((e) => e.toLowerCase()));
  const skipDirs = new Set(config.excludeDirs || DEFAULT_SKIP_DIRS);
  const excludeGlobs = compileGlobs(config.exclude || []);
  const relOf = (abs) => toPosix(path.relative(cwd, abs));
  const isExcluded = (abs) => {
    const rel = relOf(abs);
    return excludeGlobs.some((rx) => rx.test(rel) || rx.test(toPosix(abs)));
  };

  const found = new Map();
  async function walk(dir) {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (skipDirs.has(ent.name)) continue;
        if (ent.name.startsWith('.')) continue;
        if (isExcluded(abs)) continue;
        await walk(abs);
      } else if (ent.isFile()) {
        if (isExcluded(abs)) continue;
        if (ent.name.includes('.min.')) continue;
        if (ent.name.endsWith('.d.ts')) continue;
        if (!exts.has(path.extname(ent.name).toLowerCase())) continue;
        found.set(abs, true);
      }
    }
  }

  for (const target of targets) {
    const abs = path.resolve(cwd, target);
    let st;
    try {
      st = await fsp.stat(abs);
    } catch {
      const err = new Error(`no such file or folder: ${target}`);
      err.code = 'ENOTARGET';
      throw err;
    }
    if (st.isFile()) {
      // An explicitly named file is always scanned, whatever its extension.
      if (!isExcluded(abs)) found.set(abs, true);
    } else if (st.isDirectory()) {
      await walk(abs);
    }
  }

  const files = [...found.keys()].sort((a, b) => relOf(a).localeCompare(relOf(b)));
  return { files, relOf };
}

/**
 * Run the rule engine over the targets and return a report object.
 *
 * @param {object} options
 * @param {string[]} [options.targets]
 * @param {string} [options.cwd]
 * @param {object} options.config          resolved config (see config.mjs)
 * @param {object[]} options.rules         entries from effectiveRules()
 * @param {{file: string, fingerprints: Map<string, Set<string>>}|null} [options.baseline]
 */
export async function runAudit(options) {
  const startedAt = Date.now();
  const cwd = options.cwd || process.cwd();
  const targets = options.targets && options.targets.length ? options.targets : ['.'];
  const config = options.config;
  const rules = options.rules || [];
  const baseline = options.baseline || null;
  const divisor = Number(config.scoring?.divisor) > 0 ? Number(config.scoring.divisor) : 78;
  const threshold = Number.isFinite(config.threshold) ? config.threshold : 25;

  const { files, relOf } = await collectFiles(targets, config, cwd);

  const agg = new Map();
  for (const entry of rules) {
    agg.set(entry.rule.id, { entry, hits: 0, baselined: 0, locations: [], fingerprints: new Set() });
  }
  const ruleErrors = [];
  let filesScanned = 0;
  let skippedLarge = 0;
  let brandMasked = 0;
  let dynExpressions = 0;
  let dynCandidates = 0;

  for (const absFile of files) {
    let text;
    try {
      text = await fsp.readFile(absFile, 'utf8');
    } catch {
      continue;
    }
    if (!text || text.length > MAX_FILE_CHARS) {
      if (text && text.length > MAX_FILE_CHARS) skippedLarge++;
      continue;
    }
    if (text.includes('\u0000')) continue; // binary
    filesScanned++;
    const rel = relOf(absFile);
    const ext = path.extname(absFile).toLowerCase();
    const loc = createLocator(text);

    // Brand values are masked (same string length) before any rule runs.
    const masked = applyBrandMask(text, config.brand);
    const scanBase = masked.text;
    brandMasked += masked.masked;

    // Dynamic class concatenations are expanded into a virtual buffer appended
    // after the real text; hits inside it map back to the original expression.
    const dyn = config.dynamicClasses === false
      ? { expressions: 0, tokens: [] }
      : expandDynamicClasses(scanBase, ext);
    let scanText = scanBase;
    const virtualEntries = [];
    if (dyn.tokens.length) {
      const lines = [];
      let cursor = scanBase.length + 1;
      for (const t of dyn.tokens) {
        lines.push(t.token);
        virtualEntries.push({ start: cursor, end: cursor + t.token.length, originIndex: t.originIndex, source: t.source, token: t.token });
        cursor += t.token.length + 1;
      }
      scanText = scanBase + '\n' + lines.join('\n');
      dynExpressions += dyn.expressions;
      dynCandidates += dyn.tokens.length;
    }
    const baseLen = scanBase.length;
    const virtualFor = (idx) => {
      let lo = 0;
      let hi = virtualEntries.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const e = virtualEntries[mid];
        if (idx < e.start) hi = mid - 1;
        else if (idx >= e.end) lo = mid + 1;
        else return e;
      }
      return null;
    };

    for (const entry of rules) {
      if (entry.disabled) continue;
      const { rule } = entry;
      if (rule.extensions && !rule.extensions.includes(ext)) continue;
      const rec = agg.get(rule.id);
      const known = baseline?.fingerprints?.get(rule.id) || null;
      let recordedThisFile = 0;
      const dynSeen = new Set();

      const add = (index, opts = {}) => {
        if (recordedThisFile >= MAX_HITS_PER_RULE_PER_FILE) return;
        let rawIdx = Number.isFinite(index) ? index : 0;
        let note = opts.note;
        let spanLen = opts.length;
        if (rawIdx >= baseLen) {
          const ve = virtualFor(rawIdx);
          if (ve) {
            // One dynamic expression counts at most once per rule.
            const dk = `d:${ve.originIndex}`;
            if (dynSeen.has(dk)) return;
            dynSeen.add(dk);
            rawIdx = ve.originIndex;
            spanLen = ve.source.length;
            note = `dynamic class ${ve.source} → ${ve.token}${note ? ` (${note})` : ''}`;
          } else {
            rawIdx = baseLen - 1;
          }
        }
        const idx = Math.max(0, Math.min(text.length, rawIdx));
        const line = loc.lineOf(idx);
        const rawLine = loc.lineText(line);
        const fp = hitFingerprint(rule.id, rel, rawLine);
        const mult = Number.isFinite(opts.hits) && opts.hits > 0 ? Math.floor(opts.hits) : 1;
        recordedThisFile += mult;
        if (known && known.has(fp)) {
          rec.baselined += mult;
          return;
        }
        rec.hits += mult;
        rec.fingerprints.add(fp);
        if (rec.locations.length < MAX_LOCATIONS_PER_RULE) {
          const snippetLen = Number.isFinite(spanLen) && spanLen > 0 ? Math.min(spanLen, 80) : 60;
          const hit = {
            file: rel,
            line,
            column: loc.columnOf(idx),
            snippet: text.slice(idx, idx + snippetLen).replace(/\s+/g, ' ').trim(),
            fingerprint: fp,
          };
          if (note) hit.note = String(note);
          rec.locations.push(hit);
        }
      };

      const ctx = {
        file: rel,
        absFile,
        cwd,
        ext,
        text: scanText,
        add,
        brand: config.brand,
        dynamicClasses: dyn.expressions,
        lineOf: loc.lineOf,
        columnOf: loc.columnOf,
        lineText: loc.lineText,
      };

      try {
        rule.detect(ctx);
      } catch (err) {
        ruleErrors.push({ ruleId: rule.id, file: rel, message: err && err.message ? err.message : String(err) });
      }
    }
  }

  let raw = 0;
  const rows = [];
  const byGroup = {};
  for (const entry of rules) {
    if (entry.disabled) continue;
    const rec = agg.get(entry.rule.id);
    if (!rec || rec.hits <= 0) continue;
    const counted = Math.min(rec.hits, entry.cap);
    const points = counted * entry.weight;
    raw += points;
    const row = {
      id: entry.rule.id,
      title: entry.rule.title,
      group: entry.rule.group,
      hits: rec.hits,
      counted,
      weight: entry.weight,
      cap: entry.cap,
      points,
      evidence: rec.locations.slice(0, 4).map((l) => `${l.file}:${l.line}`),
      locations: rec.locations,
      tip: entry.rule.tip,
      baselined: rec.baselined,
    };
    rows.push(row);
    const g = (byGroup[row.group] ||= { points: 0, hits: 0, rules: 0 });
    g.points += points;
    g.hits += rec.hits;
    g.rules += 1;
  }
  rows.sort((a, b) => b.points - a.points || b.hits - a.hits || a.id.localeCompare(b.id));

  const score = Math.max(0, Math.min(100, Math.round(100 * (1 - Math.exp(-raw / divisor)))));
  const grade = score >= 75 ? 'F' : score >= 50 ? 'D' : score >= 30 ? 'C' : score >= 15 ? 'B' : 'A';
  const verdict = score >= threshold ? 'FAIL' : 'PASS';

  const fingerprints = {};
  for (const [id, rec] of agg) {
    if (rec.fingerprints.size) fingerprints[id] = [...rec.fingerprints].sort();
  }
  const totalBaselined = [...agg.values()].reduce((n, r) => n + r.baselined, 0);
  const ruleCatalog = rules.map((e) => ({
    id: e.rule.id,
    title: e.rule.title,
    group: e.rule.group,
    weight: e.weight,
    cap: e.cap,
    disabled: e.disabled,
    builtin: e.rule.builtin,
    why: e.rule.why,
    tip: e.rule.tip,
  }));

  const report = {
    tool: 'slopsniff',
    version: VERSION,
    schemaVersion: REPORT_SCHEMA_VERSION,
    target: targets.map((t) => toPosix(t)).join(' '),
    targets: [...targets],
    filesScanned,
    rulesEvaluated: rules.filter((r) => !r.disabled).length,
    ruleCatalog,
    durationMs: Date.now() - startedAt,
    rawPoints: raw,
    score,
    grade,
    gradeText: GRADE_TEXT[grade],
    threshold,
    verdict,
    signals: rows,
    byGroup,
    brand: {
      colors: [...(config.brand?.colors || [])],
      families: [...(config.brand?.families || [])],
      fonts: [...(config.brand?.fonts || [])],
      masked: brandMasked,
    },
    dynamicClasses: {
      enabled: config.dynamicClasses !== false,
      expressions: dynExpressions,
      candidates: dynCandidates,
    },
    topFixes: rows.slice(0, 5).map((r) => ({ id: r.id, tip: r.tip })),
    scannedFiles: files.map(relOf),
    baseline: baseline
      ? { enabled: true, file: baseline.file, ignored: totalBaselined }
      : { enabled: false, file: null, ignored: 0 },
    ruleErrors,
  };
  // Non-enumerable: used by --write-baseline, kept out of JSON output.
  Object.defineProperty(report, '_fingerprints', { value: fingerprints, enumerable: false });
  return report;
}
