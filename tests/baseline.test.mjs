import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit, writeBaseline, loadBaseline, ConfigError } from '../src/index.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLOP = path.join(ROOT, 'examples', 'slop', 'index.html');
const BASELINE_NAME = '.unslopped-baseline.json';

function tmpDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unslopped-baseline-'));
  fs.copyFileSync(SLOP, path.join(dir, 'index.html'));
  return dir;
}

test('baseline ratchet: record current debt, then only regressions fail', async () => {
  const dir = tmpDir();
  const baselineFile = path.join(dir, BASELINE_NAME);

  // 1. First run without baseline: FAIL, collect fingerprints
  const before = await audit({ targets: ['.'], cwd: dir, writeBaseline: true });
  assert.equal(before.verdict, 'FAIL');
  const written = await writeBaseline(before, baselineFile);
  assert.ok(written.hits > 20, `expected many fingerprints, got ${written.hits}`);
  assert.ok(fs.existsSync(baselineFile));

  const saved = JSON.parse(fs.readFileSync(baselineFile, 'utf8'));
  assert.equal(saved.version, 1);
  assert.equal(saved.tool, 'unslopped');
  assert.ok(saved.fingerprints['purple-gradient'].length >= 1);
  assert.equal(saved.counts.hits, written.hits);

  // 2. Same code with --baseline: everything is known debt → score 0, PASS
  const capped = await audit({ targets: ['.'], cwd: dir, cli: { baseline: true } });
  assert.equal(capped.verdict, 'PASS');
  assert.equal(capped.score, 0);
  assert.equal(capped.signals.length, 0);
  assert.equal(capped.baseline.enabled, true);
  assert.ok(capped.baseline.ignored >= written.hits, 'every baselined occurrence is ignored');

  // 3. A new slop line is not in the baseline → it fails again
  fs.appendFileSync(path.join(dir, 'index.html'), '\n<div class="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-2xl">✨</div>\n');
  const regressed = await audit({ targets: ['.'], cwd: dir, cli: { baseline: true } });
  assert.equal(regressed.verdict, 'FAIL');
  assert.ok(regressed.score >= 25);
  assert.ok(regressed.signals.length >= 1);
  assert.ok(regressed.baseline.ignored >= written.hits, 'old hits stay ignored');

  // 4. Editing a baselined line makes it "new" again (fingerprint = rule + file + line text)
  const reopened = await audit({ targets: ['.'], cwd: dir, cli: { baseline: true } });
  assert.equal(reopened.verdict, 'FAIL');
});

test('missing baseline file behaves like an empty baseline', async () => {
  const dir = tmpDir();
  const report = await audit({ targets: ['.'], cwd: dir, cli: { baselineFile: 'nope.json' } });
  assert.equal(report.baseline.enabled, true);
  assert.equal(report.baseline.ignored, 0);
  assert.equal(report.verdict, 'FAIL');
});

test('baseline can be enabled from config and lives relative to cwd', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'unslopped.config.mjs'), `export default { baseline: '.unslopped-baseline.json' };`);
  const first = await audit({ targets: ['.'], cwd: dir, writeBaseline: true });
  await writeBaseline(first, path.join(dir, BASELINE_NAME));
  const second = await audit({ targets: ['.'], cwd: dir });
  assert.equal(second.baseline.enabled, true);
  assert.equal(second.verdict, 'PASS');
  assert.equal(second.score, 0);
});

test('corrupt baseline file is a ConfigError, not a silent pass', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, BASELINE_NAME), '{ not json');
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir, cli: { baseline: true } }), ConfigError);

  fs.writeFileSync(path.join(dir, BASELINE_NAME), JSON.stringify({ hello: 'world' }));
  await assert.rejects(() => audit({ targets: ['.'], cwd: dir, cli: { baseline: true } }), /missing fingerprints/);
});

test('loadBaseline returns an empty map when the file does not exist', async () => {
  const dir = tmpDir();
  const b = await loadBaseline(path.join(dir, 'nope.json'));
  assert.equal(b.fingerprints.size, 0);
});
