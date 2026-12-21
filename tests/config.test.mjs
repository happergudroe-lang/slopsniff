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

function tmpDir(prefix = 'unslopped-config-') {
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

  const clean = await audit({ targets: ['examples/unslopped'], cwd: ROOT, preset: 'strict' });
  assert.equal(clean.verdict, 'PASS');
  assert.equal(clean.score, 0);
});

test('unslopped.config.mjs: threshold, rule overrides and an inline plugin', async () => {
  const dir = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir, 'index.html'));
  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default {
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
  assert.ok(report.configSources.includes('unslopped.config.mjs'));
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

test('.json config and package.json#unslopped are both discovered', async () => {
  const dir1 = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir1, 'index.html'));
  fs.writeFileSync(path.join(dir1, 'unslopped.config.json'), JSON.stringify({ extends: ['relaxed'], threshold: 33 }));
  const r1 = await audit({ targets: ['index.html'], cwd: dir1 });
  assert.equal(r1.threshold, 33);
  assert.ok(r1.configSources.includes('unslopped.config.json'));

  const dir2 = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir2, 'index.html'));
  fs.writeFileSync(path.join(dir2, 'package.json'), JSON.stringify({ name: 'x', unslopped: { threshold: 12, rules: { 'rounded-overuse': false } } }));
  const r2 = await audit({ targets: ['index.html'], cwd: dir2 });
  assert.equal(r2.threshold, 12);
  assert.ok(r2.configSources.includes('package.json#unslopped'));
  assert.ok(!r2.signals.some((s) => s.id === 'rounded-overuse'));
});

test('CLI-style overrides win over the config file', async () => {
  const dir = tmpDir();
  fs.copyFileSync(SLOP, path.join(dir, 'index.html'));
  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { threshold: 5, rules: { 'ai-copy': 'off' } };`);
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
  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { plugins: ['./brand-guard.mjs'] };`);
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

  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { treshold: 10 };`);
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /unknown option "treshold"/);

  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { rules: { 'no-such-rule': 'off' } };`);
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir }), /unknown rule "no-such-rule"/);

  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { threshold: 'high' };`);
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
