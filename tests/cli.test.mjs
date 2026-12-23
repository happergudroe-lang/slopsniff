import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(ROOT, 'bin', 'slopsniff.mjs');

function run(args, { cwd = ROOT } = {}) {
  const res = spawnSync(process.execPath, [BIN, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { code: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function tmpDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopsniff-'));
  fs.copyFileSync(path.join(ROOT, 'examples', 'slop', 'index.html'), path.join(dir, 'index.html'));
  return dir;
}

test('--version and --help', () => {
  const v = run(['--version']);
  assert.equal(v.code, 0);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(v.stdout.trim(), `slopsniff ${pkg.version}`);
  const h = run(['--help']);
  assert.equal(h.code, 0);
  assert.match(h.stdout, /Usage/);
  assert.match(h.stdout, /--write-baseline/);
  const ah = run(['help', 'audit']);
  assert.match(ah.stdout, /slopsniff audit/);
});

test('default command is audit: exit 1 on slop, exit 0 on clean, positional target works', () => {
  const bad = run(['examples/slop']);
  assert.equal(bad.code, 1);
  assert.match(bad.stdout, /SLOP SCORE\s+86 \/ 100/);
  assert.ok(!bad.stdout.includes('\x1b['), 'NO_COLOR respected');

  const good = run(['examples/slopsniff']);
  assert.equal(good.code, 0);
  assert.match(good.stdout, /PASS/);
});

test('audit --json is machine readable and exit code mirrors verdict', () => {
  const r = run(['audit', 'examples/slop', '--json']);
  assert.equal(r.code, 1);
  const data = JSON.parse(r.stdout);
  assert.equal(data.verdict, 'FAIL');
  assert.equal(data.score, 86);
  assert.equal(data.rulesEvaluated, 21);

  const r2 = run(['audit', 'examples/slopsniff', '--format=json']);
  assert.equal(r2.code, 0);
  assert.equal(JSON.parse(r2.stdout).verdict, 'PASS');
});

test('--threshold changes the gate', () => {
  const r = run(['audit', 'examples/slop', '--threshold', '95', '--quiet']);
  assert.equal(r.code, 0);
  assert.match(r.stdout, /PASS/);
  const r2 = run(['audit', 'examples/slopsniff', '--threshold', '0']);
  assert.equal(r2.code, 1, 'score 0 >= threshold 0 fails');
});

test('--disable removes a rule and --exclude skips files', () => {
  const full = JSON.parse(run(['audit', 'examples/slop', '--json']).stdout);
  const less = JSON.parse(run(['audit', 'examples/slop', '--json', '--disable', 'purple-gradient,ai-copy']).stdout);
  assert.ok(!less.signals.some((s) => s.id === 'purple-gradient'));
  assert.ok(!less.signals.some((s) => s.id === 'ai-copy'));
  assert.ok(less.score < full.score);

  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'ignored.html'), '<div class="bg-gradient-to-r from-purple-500 to-indigo-500">✨</div>');
  const r = JSON.parse(run(['audit', '.', '--json', '--exclude', 'ignored.html'], { cwd: dir }).stdout);
  assert.deepEqual(r.scannedFiles, ['index.html']);
});

test('--format html --output writes a file and keeps stdout clean', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopsniff-out-'));
  const r = run(['audit', path.join(ROOT, 'examples', 'tailwind-slop'), '-f', 'html', '-o', 'report.html'], { cwd: dir });
  assert.equal(r.code, 1);
  assert.equal(r.stdout, '');
  const html = fs.readFileSync(path.join(dir, 'report.html'), 'utf8');
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /SLOP SCORE|Slop score/);
});

test('usage errors exit 2 with a message on stderr', () => {
  const missing = run(['audit', 'definitely-not-here']);
  assert.equal(missing.code, 2);
  assert.match(missing.stderr, /no such file or folder/);

  const badFlag = run(['audit', '.', '--nope']);
  assert.equal(badFlag.code, 2);
  assert.match(badFlag.stderr, /unknown option --nope/);

  const badFormat = run(['audit', '.', '--format', 'xml']);
  assert.equal(badFormat.code, 2);
  assert.match(badFormat.stderr, /unknown format "xml"/);

  const badThreshold = run(['audit', '.', '--threshold', 'abc']);
  assert.equal(badThreshold.code, 2);

  const badConfig = run(['audit', 'examples/slop', '--config', 'nope.mjs']);
  assert.equal(badConfig.code, 2);
  assert.match(badConfig.stderr, /config file not found/);
});

test('rules, explain and directions commands', () => {
  const rules = run(['rules', '--json']);
  assert.equal(rules.code, 0);
  const list = JSON.parse(rules.stdout);
  assert.equal(list.length, 21);
  assert.ok(list.every((r) => r.id && r.title && r.group && r.weight > 0 && r.cap > 0 && r.tip && r.why));

  const table = run(['rules', '--group', 'copy']);
  assert.match(table.stdout, /ai-copy/);
  assert.match(table.stdout, /generic-hero-copy/);
  assert.doesNotMatch(table.stdout, /purple-gradient/);

  const ex = run(['explain', 'font-zoo']);
  assert.equal(ex.code, 0);
  assert.match(ex.stdout, /Font zoo/);
  assert.match(ex.stdout, /How to fix/);
  assert.equal(run(['explain', 'nope']).code, 2);

  const dirs = run(['directions', '--json']);
  assert.equal(JSON.parse(dirs.stdout).length, 6);
  const d = run(['directions', 'editorial-ink']);
  assert.equal(d.code, 0);
  assert.match(d.stdout, /Palette/);
  assert.match(d.stdout, /Starter CSS/);
  assert.equal(run(['directions', 'nope']).code, 2);
});

test('init scaffolds config, refuses to overwrite, --force and --ci work', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopsniff-init-'));
  const first = run(['init', '--preset', 'strict', '--ci'], { cwd: dir });
  assert.equal(first.code, 0);
  assert.match(first.stdout, /Created slopsniff\.config\.mjs/);
  const cfg = fs.readFileSync(path.join(dir, 'slopsniff.config.mjs'), 'utf8');
  assert.match(cfg, /extends: \['strict'\]/);
  assert.match(cfg, /threshold: 15/);
  assert.ok(fs.existsSync(path.join(dir, '.github', 'workflows', 'slopsniff.yml')));

  const second = run(['init'], { cwd: dir });
  assert.equal(second.code, 1);
  assert.match(second.stderr, /already exists/);

  const forced = run(['init', '--format', 'json', '--force'], { cwd: dir });
  assert.equal(forced.code, 0);
  const json = JSON.parse(fs.readFileSync(path.join(dir, 'slopsniff.config.json'), 'utf8'));
  assert.equal(json.extends[0], 'recommended');
  assert.equal(json.threshold, 25);

  // The generated mjs config must be loadable by audit.
  fs.copyFileSync(path.join(ROOT, 'examples', 'slopsniff', 'index.html'), path.join(dir, 'clean.html'));
  const auditRun = run(['audit', 'clean.html', '--config', 'slopsniff.config.mjs', '--json'], { cwd: dir });
  assert.equal(auditRun.code, 0);
  const rep = JSON.parse(auditRun.stdout);
  assert.equal(rep.verdict, 'PASS');
  assert.equal(rep.threshold, 15);
});

test('baseline workflow through the CLI', () => {
  const dir = tmpDir();
  const w = run(['audit', '.', '--write-baseline'], { cwd: dir });
  assert.equal(w.code, 0);
  assert.ok(fs.existsSync(path.join(dir, '.slopsniff-baseline.json')));
  const text = fs.readFileSync(path.join(dir, '.slopsniff-baseline.json'), 'utf8');
  const saved = JSON.parse(text);
  assert.ok(saved.counts.hits > 10);

  const b = run(['audit', '.', '--baseline', '--json'], { cwd: dir });
  assert.equal(b.code, 0);
  const rep = JSON.parse(b.stdout);
  assert.equal(rep.score, 0);
  assert.ok(rep.baseline.ignored >= saved.counts.hits, 'baselined occurrences are ignored');
  assert.equal(saved.tool, 'slopsniff');

  fs.appendFileSync(path.join(dir, 'index.html'), '<h1 class="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-indigo-500">New slop ✨</h1>');
  const reg = run(['audit', '.', '--baseline'], { cwd: dir });
  assert.equal(reg.code, 1);
  assert.match(reg.stdout, /FAIL/);
});


test('CLI brand flags exempt brand values and --no-dynamic disables dynamic class expansion', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'slopsniff-brand-'));
  fs.writeFileSync(path.join(dir, 'brand.css'), [
    '.brand { color: #7c3aed; }',
    '.hero { background: linear-gradient(90deg, #7c3aed, #4f46e5); }',
    '.cta { color: #8b5cf6; }',
    ".caption { font-family: 'Poppins', sans-serif; }",
  ].join('\n'));
  const before = run([dir, '-f', 'json']);
  assert.equal(before.code, 1, before.stderr);
  assert.ok(JSON.parse(before.stdout).signals.length > 0);
  const after = run([dir, '-f', 'json', '--brand-color', '#7c3aed,#4f46e5,#8b5cf6', '--brand-font', 'Poppins']);
  assert.equal(after.code, 0, after.stderr);
  assert.equal(JSON.parse(after.stdout).score, 0);

  const dyn = fs.mkdtempSync(path.join(os.tmpdir(), 'slopsniff-dyn-'));
  fs.writeFileSync(path.join(dyn, 'Card.jsx'), 'export const C = ({ size }) => <div className={`rounded-${size}`} />;\n');
  const withDyn = JSON.parse(run([dyn, '-f', 'json']).stdout);
  assert.equal(withDyn.dynamicClasses.enabled, true);
  assert.ok(withDyn.signals.some((s) => s.id === 'rounded-overuse'));
  const noDyn = JSON.parse(run([dyn, '-f', 'json', '--no-dynamic']).stdout);
  assert.equal(noDyn.dynamicClasses.enabled, false);
  assert.equal(noDyn.signals.length, 0);

  const bad = run([dir, '--brand-color', 'not-a-colour']);
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /brand\.colors entries must be hex colours|unknown target|brand/i);
});
