import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit, builtinRules, BUILTIN_RULE_COUNT } from '../src/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function tmpDir(prefix = 'slopsniff-rules-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('built-in rule set has 21 unique kebab-case rules', () => {
  assert.equal(BUILTIN_RULE_COUNT, 21);
  const ids = builtinRules.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
});

test('examples/slop fails with a high score and the expected top signals', async () => {
  const report = await audit({ targets: ['examples/slop'], cwd: ROOT });
  assert.equal(report.verdict, 'FAIL');
  assert.equal(report.grade, 'F');
  assert.ok(report.score >= 80, `expected >= 80, got ${report.score}`);
  assert.equal(report.filesScanned, 1);
  const ids = report.signals.map((s) => s.id);
  for (const id of ['purple-gradient', 'ai-copy', 'gradient-text', 'glassmorphism', 'default-font', 'emoji-decoration', 'feature-card-grid', 'fake-social-proof']) {
    assert.ok(ids.includes(id), `expected signal ${id}`);
  }
  const purple = report.signals.find((s) => s.id === 'purple-gradient');
  assert.equal(purple.points, purple.counted * purple.weight);
  assert.ok(purple.evidence[0].startsWith('examples/slop/index.html:'));
  assert.ok(purple.locations.length > 0);
});

test('examples/slopsniff is clean: score 0, grade A, PASS', async () => {
  const report = await audit({ targets: ['examples/slopsniff'], cwd: ROOT });
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.grade, 'A');
  assert.equal(report.score, 0);
  assert.equal(report.signals.length, 0);
});

test('examples/tailwind-slop: JSX and utility classes are scanned', async () => {
  const report = await audit({ targets: ['examples/tailwind-slop'], cwd: ROOT });
  assert.equal(report.verdict, 'FAIL');
  assert.equal(report.filesScanned, 1);
  assert.ok(report.signals.some((s) => s.id === 'glassmorphism'));
  assert.ok(report.signals.some((s) => s.id === 'gradient-button'));
  assert.ok(report.signals.some((s) => s.id === 'eyebrow-uppercase'));
  assert.ok(report.signals.some((s) => s.id === 'generic-hero-copy'));
});

test('new regex rules detect their patterns', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'index.html'), `
    <style>
      .btn { background: #6366f1; }
      @keyframes shimmer { from { opacity: .5 } to { opacity: 1 } }
    </style>
    <span class="inline-flex uppercase tracking-widest text-xs">new</span>
    <h1>Everything you need to build the future of work</h1>
    <p>Trusted by Acme and example.com since 1999.</p>
    <button class="bg-gradient-to-r animate-shimmer">Go</button>
  `);
  const report = await audit({ targets: ['.'], cwd: dir });
  const byId = Object.fromEntries(report.signals.map((s) => [s.id, s]));
  for (const id of ['ai-indigo-hex', 'gradient-button', 'eyebrow-uppercase', 'generic-hero-copy', 'placeholder-copy', 'glow-animation']) {
    assert.ok(byId[id], `expected ${id} to fire`);
    assert.ok(byId[id].hits >= 1);
  }
});

test('font-zoo is a computed rule: four typefaces fire, three do not', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'ok.html'), `<style>h1{font-family:"Fraunces",Georgia,serif}body{font-family:Lora,serif}code{font-family:"JetBrains Mono",monospace}</style>`);
  fs.writeFileSync(path.join(dir, 'zoo.html'), `<style>
    @import url("https://fonts.googleapis.com/css2?family=Fraunces&family=Lora&family=Oswald");
    h1{font-family:"Fraunces",Georgia,serif}body{font-family:Lora,serif}.a{font-family:Oswald,sans-serif}.b{font-family:"Comic Neue",cursive}
  </style>`);
  const report = await audit({ targets: ['.'], cwd: dir });
  const zoo = report.signals.find((s) => s.id === 'font-zoo');
  assert.ok(zoo, 'font-zoo should fire on zoo.html');
  assert.equal(zoo.hits, 1, 'ok.html has exactly three families and must not fire');
  assert.equal(zoo.evidence.length, 1);
  assert.match(zoo.evidence[0], /zoo\.html:1$/);
  assert.ok(zoo.locations[0].note.includes('typefaces'));
});

test('scoring: weight and cap bound the points a rule can add', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'index.html'), '✨ 🚀 🔥 ⚡ 🎯 🔮 🌟 💡 🧠 ✅'.repeat(3));
  const report = await audit({ targets: ['.'], cwd: dir });
  const emoji = report.signals.find((s) => s.id === 'emoji-decoration');
  assert.ok(emoji);
  assert.ok(emoji.hits >= 30);
  assert.equal(emoji.counted, emoji.cap);
  assert.equal(emoji.points, emoji.cap * emoji.weight);
  assert.ok(report.rawPoints >= emoji.points);
});

test('dark-neon counts once per file', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'a.html'), '<div class="bg-slate-950 text-purple-500">x</div><div class="bg-slate-950 text-indigo-500">y</div>');
  fs.writeFileSync(path.join(dir, 'b.html'), '<div class="bg-slate-950 to-violet-500">z</div>');
  const report = await audit({ targets: ['.'], cwd: dir });
  const dark = report.signals.find((s) => s.id === 'dark-neon');
  assert.ok(dark);
  assert.equal(dark.hits, 2, 'one hit per file');
});

test('deterministic: same input, same score and order', async () => {
  const a = await audit({ targets: ['examples/slop'], cwd: ROOT });
  const b = await audit({ targets: ['examples/slop'], cwd: ROOT });
  assert.equal(a.score, b.score);
  assert.deepEqual(a.signals.map((s) => [s.id, s.hits, s.points]), b.signals.map((s) => [s.id, s.hits, s.points]));
});


test('dynamic class concatenations are expanded and mapped back to the expression', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'Card.jsx'), [
    'export function Card({ size, color, isActive }) {',
    '  return (',
    '    <div className={`rounded-${size} bg-${color}-500 p-4`}>',
    "      <button className={'shadow-' + size}>Go</button>",
    "      <p className={`text-${size}`}>Body</p>",
    '    </div>',
    '  );',
    '}',
  ].join('\n'));
  const report = await audit({ targets: [dir], cwd: ROOT });
  assert.equal(report.dynamicClasses.enabled, true);
  assert.equal(report.dynamicClasses.expressions, 4, 'rounded-, bg-, shadow- concat and text- interpolation');
  assert.ok(report.dynamicClasses.candidates >= 8);
  const ids = report.signals.map((s) => s.id);
  assert.ok(ids.includes('rounded-overuse'), `ids: ${ids.join(', ')}`);
  assert.ok(ids.includes('purple-gradient'), `ids: ${ids.join(', ')}`);
  assert.ok(ids.includes('shadow-overuse'), `ids: ${ids.join(', ')}`);
  assert.ok(!ids.includes('dark-neon'), 'one dynamic expression must not fake a dark surface + neon pairing');
  assert.ok(!ids.includes('default-font'), 'text-${size} is a font-size, not a colour');

  const purple = report.signals.find((s) => s.id === 'purple-gradient');
  assert.equal(purple.hits, 1, 'a single dynamic expression counts once even with multiple candidates');
  const loc = purple.locations[0];
  assert.equal(loc.line, 3);
  assert.match(loc.snippet, /bg-\$\{color\}-500/);
  assert.match(loc.note, /dynamic class bg-\$\{color\}-500 → bg-purple-500/);
  const rounded = report.signals.find((s) => s.id === 'rounded-overuse');
  assert.equal(rounded.hits, 1, 'rounded-${size} expands to 3 candidates but counts as one hit');
  assert.ok(loc.fingerprint, 'dynamic hits keep a baseline fingerprint');

  const off = await audit({ targets: [dir], cwd: ROOT, cli: {} });
  assert.ok(off.dynamicClasses.expressions >= 3);
  // config can disable the expansion
  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({ dynamicClasses: false }));
  const disabled = await audit({ targets: ['.'], cwd: dir });
  assert.equal(disabled.dynamicClasses.enabled, false);
  assert.equal(disabled.dynamicClasses.expressions, 0);
  assert.equal(disabled.signals.length, 0, 'plain classes in the fixture are clean; no static signals');
});
