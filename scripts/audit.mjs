#!/usr/bin/env node
/**
 * unslopped audit — static detector for the generic "AI-generated" UI look.
 * Zero dependencies. Node 18+.
 *
 *   node scripts/audit.mjs --root .            audit a project
 *   node scripts/audit.mjs examples/slop       audit a folder or a file
 *   node scripts/audit.mjs --root . --json     machine-readable output
 *
 * Exit codes: 0 = score below threshold (pass), 1 = at/above threshold, 2 = bad usage.
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const HELP = `unslopped audit — find the "AI-generated UI" tells in a codebase

  node scripts/audit.mjs [target]            file or folder to scan (default: current dir)
  --root <dir|file>                          same as positional target
  --threshold <n>                            fail at or above this Slop Score (default 25)
  --exclude <a,b>                            extra folder names to skip
  --json                                     print JSON only
  -h, --help                                 this text

Exit code 0 = below threshold (pass), 1 = at or above threshold (fail).`;

// ---------- signals ----------
// weight = points per hit, cap = max hits counted per signal (per scan).
const SIGNALS = [
  {
    id: 'purple-gradient',
    label: 'Purple / indigo gradients',
    weight: 8, cap: 3,
    re: /(?:from|via|to)-(?:purple|violet|fuchsia|indigo)-\d{2,3}\b|\b(?:bg|text)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b|linear-gradient\([^)]*(?:#(?:7c3aed|8b5cf6|a855f7|6366f1|4f46e5|818cf8|9333ea|a78bfa|c084fc)|purple|violet|indigo)/gi,
    tip: 'Pick one background and one accent from a design direction. If the accent is not earning attention, make it neutral.',
  },
  {
    id: 'gradient-text',
    label: 'Gradient-clipped text',
    weight: 7, cap: 2,
    re: /bg-clip-text|background-clip\s*:\s*text/gi,
    tip: 'Use solid ink for headlines. Contrast and type scale do the work; gradients in text reduce legibility.',
  },
  {
    id: 'glow-blobs',
    label: 'Glow blobs / heavy blur',
    weight: 5, cap: 3,
    re: /blur-(?:2xl|3xl)\b|filter\s*:\s*blur\(\s*(?:[4-9]\d|\d{3,})px\s*\)/gi,
    tip: 'Delete decorative blurred blobs. If depth is needed, use a single hairline border or a flat tinted panel.',
  },
  {
    id: 'glassmorphism',
    label: 'Glassmorphism',
    weight: 4, cap: 3,
    re: /backdrop-blur(?:-\w+)?\b|backdrop-filter\s*:\s*blur\(|bg-white\/(?:5|10|20)\b/gi,
    tip: 'Replace translucent blur with an opaque surface colour from the palette.',
  },
  {
    id: 'dark-neon',
    label: 'Dark slate + neon accent',
    weight: 6, cap: 2, perFile: true,
    tip: 'If the product is not a developer tool at night, consider a light direction (paper, ink, one accent).',
  },
  {
    id: 'default-font',
    label: 'Default AI fonts (Inter, Poppins, …)',
    weight: 6, cap: 3,
    re: /\b(?:Inter|Poppins|Montserrat|Roboto|Open Sans|Lato|Nunito)\b/g,
    tip: 'Use a deliberate pairing: a characterful display face + a quiet text face + mono for labels (see references/directions.md).',
  },
  {
    id: 'emoji-decoration',
    label: 'Decorative emoji',
    weight: 3, cap: 5,
    re: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2B07}]/gu,
    tip: 'Remove emoji used as icons or decoration. Use typographic marks, numbers, or one consistent inline SVG icon set.',
  },
  {
    id: 'ai-copy',
    label: 'Slop marketing copy',
    weight: 3, cap: 6,
    re: /\b(?:unlock(?:s|ing)?|elevate|supercharg(?:e|ed|es|ing)|seamless(?:ly)?|effortless(?:ly)?|empower(?:s|ing)?|revolutioniz\w*|cutting-edge|next-gen|game[- ]chang(?:er|ing)|harness the power|transform your|unleash(?:es|ing)?|reimagine|streamline your|to the next level|delve into|world-class|state-of-the-art)\b/gi,
    tip: 'Rewrite headlines with concrete nouns, numbers and verbs. Say what it does and for whom.',
  },
  {
    id: 'rounded-overuse',
    label: 'Oversized radii (rounded-2xl/3xl/full)',
    weight: 2, cap: 5,
    re: /rounded-(?:2xl|3xl|full)\b|border-radius\s*:\s*(?:1[6-9]|[2-9]\d)px|border-radius\s*:\s*(?:999\d?px|50%)/gi,
    tip: 'Use one small radius token (0–10px) for controls. Let spacing and rules define blocks, not pill shapes.',
  },
  {
    id: 'shadow-overuse',
    label: 'Heavy drop shadows',
    weight: 2, cap: 5,
    re: /shadow-(?:xl|2xl)\b|box-shadow\s*:\s*[^;{}]{0,90}?\b(?:2\d|3\d|[4-9]\d)px\b/gi,
    tip: 'Remove ambient glow shadows. Use a 1px border or a slightly darker surface for separation.',
  },
  {
    id: 'centered-everything',
    label: 'Centred-everything layout',
    weight: 2, cap: 4,
    re: /text-center|place-items\s*:\s*center|align-items\s*:\s*center|margin\s*:\s*[^;{}]*\bauto\b|mx-auto/gi,
    tip: 'Go left-aligned or asymmetric. Reserve centring for short isolated moments (empty states, a single call to action).',
  },
  {
    id: 'feature-card-grid',
    label: '3/4-column feature card grid',
    weight: 4, cap: 2,
    re: /grid-cols-(?:3|4)\b|grid-template-columns\s*:\s*repeat\(\s*(?:3|4)\s*,/gi,
    tip: 'Replace the equal-card grid with an editorial layout: numbered list rows, asymmetric columns, or a single feature shown large.',
  },
  {
    id: 'fake-social-proof',
    label: 'Generic social proof',
    weight: 4, cap: 3,
    re: /Trusted by|Loved by|Join \d[\d,.]*\+?|As seen (?:in|on)|★★★★★|\b\d[\d,.]*\+?\s+(?:teams|makers|founders|companies|users|customers)\b/gi,
    tip: 'Use a real, verifiable number or a named customer — or remove the claim until you have one.',
  },
  {
    id: 'animated-everything',
    label: 'Animation spam',
    weight: 2, cap: 3,
    re: /animate-(?:bounce|pulse|spin)\b|hover:scale-\d|transition-all\b/gi,
    tip: 'Animate one thing on purpose (a state change or a reveal). Remove idle bounce/pulse and blanket transition-all.',
  },
];

const DARK_RE = /(?:bg-(?:slate|gray|zinc|neutral|stone)-(?:900|950)\b|background(?:-color)?\s*:\s*#(?:0[0-9a-f]|1[0-9a-f]|2[0-3])[0-9a-f]{4}\b)/i;
const NEON_RE = /(?:from|via|to|text|bg)-(?:purple|violet|indigo|fuchsia|cyan)-\d{2,3}\b|#(?:7c3aed|8b5cf6|a855f7|6366f1|4f46e5|818cf8|c084fc|38bdf8|22d3ee)/i;

const SCAN_EXT = new Set(['.html', '.htm', '.css', '.scss', '.less', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.js', '.mjs']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', '.output', 'coverage', 'vendor', '.vibeproof', '.unslopped', '.tools', '__pycache__', '.venv', 'venv', '.idea', '.vscode']);

// ---------- args ----------
function usageError(msg) { console.error(`unslopped: ${msg}\n`); console.error(HELP); process.exit(2); }
let target = '';
let threshold = 25;
let asJson = false;
let excludes = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const k = argv[i];
  if (k === '--root') target = argv[++i] ?? usageError('missing value for --root');
  else if (k === '--threshold') { threshold = Number(argv[++i]); if (!Number.isFinite(threshold)) usageError('--threshold must be a number'); }
  else if (k === '--json') asJson = true;
  else if (k === '--exclude') excludes = (argv[++i] || '').split(',').map(s => s.trim()).filter(Boolean);
  else if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0); }
  else if (k.startsWith('-')) usageError(`unknown option ${k}`);
  else if (!target) target = k;
  else usageError(`unexpected argument ${k}`);
}
target = target || '.';
excludes.forEach(e => SKIP_DIRS.add(e));
if (!fs.existsSync(target)) usageError(`no such file or folder: ${target}`);

// ---------- collect files ----------
async function collect(p) {
  const st = await fsp.stat(p);
  if (st.isFile()) return SCAN_EXT.has(path.extname(p).toLowerCase()) ? [p] : [];
  const out = [];
  for (const ent of await fsp.readdir(p, { withFileTypes: true })) {
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name) || ent.name.startsWith('.')) continue;
      out.push(...await collect(path.join(p, ent.name)));
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      if (!SCAN_EXT.has(ext)) continue;
      if (ent.name.includes('.min.')) continue;
      if (ent.name.endsWith('.d.ts')) continue;
      out.push(path.join(p, ent.name));
    }
  }
  return out;
}

const files = await collect(target);
const relOf = f => path.relative(process.cwd(), f).replace(/\\/g, '/') || path.basename(f);

// ---------- scan ----------
const agg = new Map(); // id -> {hits, evidence: []}
for (const sig of SIGNALS) agg.set(sig.id, { hits: 0, evidence: [] });

for (const file of files) {
  let text;
  try { text = await fsp.readFile(file, 'utf8'); } catch { continue; }
  if (!text || text.length > 800_000) continue;
  const rel = relOf(file);
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) lineStarts.push(i + 1);
  const lineOf = idx => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= idx) lo = mid; else hi = mid - 1; } return lo + 1; };

  for (const sig of SIGNALS) {
    const rec = agg.get(sig.id);
    if (sig.perFile) {
      if (DARK_RE.test(text) && NEON_RE.test(text)) {
        rec.hits += 1;
        if (rec.evidence.length < 4) rec.evidence.push(`${rel}:1`);
      }
      continue;
    }
    const re = new RegExp(sig.re.source, sig.re.flags.includes('g') ? sig.re.flags : sig.re.flags + 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      rec.hits += 1;
      if (rec.evidence.length < 4) rec.evidence.push(`${rel}:${lineOf(m.index)}`);
      if (rec.hits > 400) break;
    }
  }
}

// ---------- score ----------
let raw = 0;
const rows = [];
for (const sig of SIGNALS) {
  const rec = agg.get(sig.id);
  const counted = Math.min(rec.hits, sig.cap);
  const points = counted * sig.weight;
  raw += points;
  if (rec.hits > 0) rows.push({ id: sig.id, label: sig.label, hits: rec.hits, counted, weight: sig.weight, points, evidence: rec.evidence, tip: sig.tip });
}
// 150 raw points ≈ a thoroughly sloppy page → map softly onto 0–100.
const score = Math.max(0, Math.min(100, Math.round(100 * (1 - Math.exp(-raw / 78)))));
rows.sort((a, b) => b.points - a.points || b.hits - a.hits);

const grade = score >= 75 ? 'F' : score >= 50 ? 'D' : score >= 30 ? 'C' : score >= 15 ? 'B' : 'A';
const gradeText = { A: 'clean', B: 'nearly clean', C: 'noticeable slop', D: 'heavy slop', F: 'full slop' }[grade];
const verdict = score >= threshold ? 'FAIL' : 'PASS';

const result = {
  tool: 'unslopped-audit',
  version: '1.0.0',
  target: relOf(path.resolve(target)),
  filesScanned: files.length,
  rawPoints: raw,
  score,
  grade,
  gradeText,
  threshold,
  verdict,
  signals: rows.map(({ tip, ...r }) => r),
  topFixes: rows.slice(0, 5).map(r => r.tip),
  scannedFiles: files.map(relOf),
};

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
  process.exit(verdict === 'PASS' ? 0 : 1);
}

// ---------- pretty output ----------
const barLen = 30;
const filled = Math.round(score / 100 * barLen);
const bar = '#'.repeat(filled) + '-'.repeat(barLen - filled);
const pad = (s, n) => String(s).padEnd(n).slice(0, n);
const lpad = (s, n) => String(s).padStart(n).slice(0, n);

console.log('');
console.log(`  unslopped audit   ${result.target}   (${files.length} file${files.length === 1 ? '' : 's'} scanned)`);
console.log('');
console.log(`  SLOP SCORE  ${lpad(score, 3)}/100   Grade ${grade} — ${gradeText}`);
console.log(`  [${bar}]`);
console.log('');
if (!rows.length) {
  console.log('  No slop signals found. This UI has its own face.');
} else {
  console.log(`  ${pad('SIGNAL', 32)}${lpad('HITS', 5)}${lpad('PTS', 5)}   EVIDENCE`);
  console.log(`  ${'-'.repeat(32)}${'-'.repeat(5)}${'-'.repeat(5)}   ${'-'.repeat(40)}`);
  for (const r of rows) {
    const ev = r.evidence.join(', ') + (r.hits > r.evidence.length ? ` (+${r.hits - r.evidence.length} more)` : '');
    console.log(`  ${pad(r.label, 32)}${lpad(r.hits, 5)}${lpad(r.points, 5)}   ${ev}`);
  }
  console.log('');
  console.log('  TOP FIXES (highest impact first)');
  rows.slice(0, 5).forEach((r, i) => console.log(`   ${i + 1}. ${r.tip}`));
}
console.log('');
console.log(`  Verdict: ${verdict} — ${score} ${verdict === 'PASS' ? '<' : '>='} threshold ${threshold}`);
if (verdict === 'FAIL') console.log('  Fix the signals above, then re-run this audit until it passes.');
console.log('');
process.exit(verdict === 'PASS' ? 0 : 1);
