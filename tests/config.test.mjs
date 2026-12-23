import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit, loadConfig, ConfigError, buildRuleSet, PRESETS } from '../src/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLOP = path.join(ROOT, 'examples', 'slop', 'index.html');
const TAILWIND = path.join(ROOT, 'examples', 'tailwind-slop');

function tmpDir(prefix = 'slopsniff-config-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('defaults: recommended preset, threshold 25, all built-in rules evaluated', async () => {
  const report = await audit({ targets: [SLOP], cwd: ROOT });
  assert.equal(report.threshold, 25);
  assert.equal(report.rulesEvaluated, 21);
  assert.deepEqual(report.configSources, []);
  assert.equal(report.plugins.length, 0);
});

test('presets change threshold and score curve without breaking the clean example', async () => {
  const recommended = await audit({ targets: [SLOP], cwd: ROOT });
  const strict = await audit({ targets: [SLOP], cwd: ROOT, preset: 'strict' });
  const relaxed = await audit({ targets: [SLOP], cwd: ROOT, preset: 'relaxed' });
  assert.equal(strict.threshold, PRESETS.strict.threshold);
  assert.equal(relaxed.threshold, PRESETS.relaxed.threshold);
  assert.ok(strict.score >= recommended.score, 'strict must not score lower than recommended');
  assert.ok(relaxed.score <= recommended.score, 'relaxed must not score higher than recommended');

  const clean = await audit({ targets: ['examples/slopsniff'], cwd: ROOT, preset: 'strict' });
  assert.equal(clean.verdict, 'PASS');
  assert.equal(clean.score, 0);
});

test('slopsniff.config.mjs: threshold, rule overrides and an inline plugin', async () => {
  const dir = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir, 'index.html'));
  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default {
    extends: ['recommended'],
    threshold: 40,
    rules: {
      'ai-copy': 'off',
      'emoji-decoration': { weight: 1, cap: 2 },
      'purple-gradient': 4,
    },
    plugins: [
      {
        name: 'local-test',
        rules: [
          { id: 'no-eta', title: 'No placeholder labels', group: 'copy', weight: 7, cap: 1, pattern: /\\bTODO\\b/g, tip: 'Remove TODO.' },
        ],
      },
    ],
  };`);
  fs.appendFileSync(path.join(dir, 'index.html'), '\n<!-- TODO later -->\n');

  const report = await audit({ targets: ['index.html'], cwd: dir });
  assert.equal(report.threshold, 40);
  assert.ok(report.configSources.includes('slopsniff.config.mjs'));
  assert.equal(report.rulesEvaluated, 21, '22 rules total, 1 disabled by config');
  assert.equal(report.ruleCatalog.length, 22);
  assert.equal(report.ruleCatalog.find((r) => r.id === 'no-eta').builtin, false);
  assert.equal(report.ruleCatalog.find((r) => r.id === 'ai-copy').disabled, true);

  const ids = report.signals.map((s) => s.id);
  assert.ok(!ids.includes('ai-copy'), 'ai-copy is disabled');
  const emoji = report.signals.find((s) => s.id === 'emoji-decoration');
  assert.equal(emoji.weight, 1);
  assert.equal(emoji.cap, 2);
  assert.equal(emoji.points, 2);
  const purple = report.signals.find((s) => s.id === 'purple-gradient');
  assert.equal(purple.weight, 4);
  const eta = report.signals.find((s) => s.id === 'no-eta');
  assert.ok(eta, 'plugin rule should fire on TODO');
  assert.equal(eta.points, 7);
  assert.deepEqual(report.plugins, [{ name: 'local-test', version: '0.0.0', rules: ['no-eta'] }]);
});

test('.json config and package.json#slopsniff are both discovered', async () => {
  const dir1 = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir1, 'index.html'));
  fs.writeFileSync(path.join(dir1, 'slopsniff.config.json'), JSON.stringify({ extends: ['relaxed'], threshold: 33 }));
  const r1 = await audit({ targets: ['index.html'], cwd: dir1 });
  assert.equal(r1.threshold, 33);
  assert.ok(r1.configSources.includes('slopsniff.config.json'));

  const dir2 = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir2, 'index.html'));
  fs.writeFileSync(path.join(dir2, 'package.json'), JSON.stringify({ name: 'x', slopsniff: { threshold: 12, rules: { 'rounded-overuse': false } } }));
  const r2 = await audit({ targets: ['index.html'], cwd: dir2 });
  assert.equal(r2.threshold, 12);
  assert.ok(r2.configSources.includes('package.json#slopsniff'));
  assert.ok(!r2.signals.some((s) => s.id === 'rounded-overuse'));
});

test('CLI-style overrides win over the config file', async () => {
  const dir = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir, 'index.html'));
  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default { threshold: 5, rules: { 'ai-copy': 'off' } };`);
  const report = await audit({
    targets: ['index.html'], cwd: dir, cli: { threshold: 70, disable: ['purple-gradient'], exclude: ['nothing/**'] },
  });
  assert.equal(report.threshold, 70);
  assert.ok(!report.signals.some((s) => s.id === 'purple-gradient'));
  assert.ok(!report.signals.some((s) => s.id === 'ai-copy'));
  assert.ok(report.configSources.includes('cli:threshold'));
  assert.ok(report.configSources.includes('cli:disable'));
});

test('external plugin file works through config.plugins (relative path)', async () => {
  const dir = tmpDir();
  fs.copyFileSync(path.join(TAILWIND, 'App.jsx'), path.join(dir, 'App.jsx'));
  fs.writeFileSync(path.join(dir, 'fix.jsx'), '<p style={{ fontFamily: "Comic Sans MS" }}>old</p>');
  const rel = path.relative(dir, path.join(ROOT, 'examples', 'plugins', 'brand-guard.mjs')).replace(/\\/g, '/');
  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default { plugins: ['./brand-guard.mjs'] };`);
  fs.copyFileSync(path.join(ROOT, 'examples', 'plugins', 'brand-guard.mjs'), path.join(dir, 'brand-guard.mjs'));
  // silence unused warning; rel is only informational
  assert.ok(rel.length > 0);
  const report = await audit({ targets: ['fix.jsx'], cwd: dir });
  assert.deepEqual(report.plugins.map((p) => p.name), ['brand-guard']);
  const banned = report.signals.find((s) => s.id === 'brand-banned-font');
  assert.ok(banned, 'brand-banned-font should fire');
  assert.equal(banned.points, 5);
  assert.equal(report.ruleCatalog.find((r) => r.id === 'brand-keyframe-budget').builtin, false);
});

test('invalid config fails loudly with ConfigError', async () => {
  const dir = tmpDir();
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir, configPath: 'missing.config.mjs' }), ConfigError);

  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default { treshold: 10 };`);
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /unknown option "treshold"/);

  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default { rules: { 'no-such-rule': 'off' } };`);
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /unknown rule "no-such-rule"/);

  fs.writeFileSync(path.join(dir, 'slopsniff.config.mjs'), `export default { threshold: 'high' };`);
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), ConfigError);
});

test('buildRuleSet marks disabled rules and keeps catalog metadata', async () => {
  const dir = tmpDir();
  const { config } = await loadConfig({ cwd: dir, cli: { disable: ['ai-copy'] } });
  const { entries, plugins } = await buildRuleSet(config);
  assert.equal(entries.length, 21);
  assert.equal(plugins.length, 0);
  const copy = entries.find((e) => e.rule.id === 'ai-copy');
  assert.equal(copy.disabled, true);
  const purple = entries.find((e) => e.rule.id === 'purple-gradient');
  assert.equal(purple.disabled, false);
  assert.equal(purple.rule.builtin, true);
});


test('brand config masks declared colours, families and fonts (configuration, not code changes)', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'brand.css'), [
    ".brand { color: #7c3aed; font-family: 'Poppins', sans-serif; }",
    '.hero { background: linear-gradient(90deg, #7c3aed, #4f46e5); }',
    '.card { background: linear-gradient(90deg, var(--x)); }',
    '.grad { background-image: linear-gradient(#7c3aed, #4f46e5); }',
  ].join('\n'));
  fs.writeFileSync(path.join(dir, 'violet.html'), '<div class="from-violet-500 to-indigo-500">x</div>');
  const before = await audit({ targets: ['.'], cwd: dir });
  assert.ok(before.signals.some((s) => s.id === 'ai-indigo-hex'));
  assert.ok(before.signals.some((s) => s.id === 'purple-gradient'));
  assert.ok(before.signals.some((s) => s.id === 'default-font'));
  assert.equal(before.brand.masked, 0);

  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({
    brand: { colors: ['#7c3aed', '#4f46e5'], families: ['violet', 'indigo'], fonts: ['Poppins'] },
  }));
  const after = await audit({ targets: ['.'], cwd: dir });
  assert.equal(after.score, 0, `expected clean, got signals: ${after.signals.map((s) => s.id).join(', ')}`);
  assert.equal(after.signals.length, 0);
  assert.deepEqual(after.brand.colors, ['#7c3aed', '#4f46e5']);
  assert.deepEqual(after.brand.families, ['violet', 'indigo']);
  assert.deepEqual(after.brand.fonts, ['Poppins']);
  assert.ok(after.brand.masked >= 6, `masked ${after.brand.masked}`);
  assert.ok(after.configSources.includes('brand'));
  assert.equal(after.filesScanned, 2, 'masking must not change collected files');
});

test('brand values can be supplied from CLI overrides and invalid brand config is rejected', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'brand.css'), ".brand { color: #7c3aed; font-family: 'Poppins', sans-serif; }\n");
  const viaCli = await audit({ targets: ['.'], cwd: dir, cli: { brandColors: ['#7c3aed'], brandFonts: ['Poppins'] } });
  assert.equal(viaCli.score, 0, `signals: ${viaCli.signals.map((s) => s.id).join(', ')}`);
  assert.ok(viaCli.configSources.includes('cli:brand'));

  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({ brand: { colors: ['purple'] } }));
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /brand\.colors entries must be hex colours/);
  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({ brand: { shapes: ['round'] } }));
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /unknown brand option "shapes"/);
  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({ brand: { families: ['two words'] } }));
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /brand\.families entries must be single words/);
  fs.writeFileSync(path.join(dir, 'slopsniff.config.json'), JSON.stringify({ dynamicClasses: 'yes' }));
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /dynamicClasses must be true or false/);
});
