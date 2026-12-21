import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineRule, definePlugin, defineConfig, effectiveRules, builtinRules, VERSION, RULE_GROUPS } from '../src/index.mjs';
import { globToRegExp, escapeHtml, truncate } from '../src/util.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('package.json version matches VERSION and bin targets exist', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.version, VERSION);
  assert.equal(pkg.name, 'unslopped-cli');
  assert.ok(pkg.bin.unslopped);
  assert.ok(fs.existsSync(path.join(ROOT, pkg.bin.unslopped)));
  assert.equal(pkg.dependencies, undefined, 'framework ships with zero runtime dependencies');
});

test('defineRule validates its input', () => {
  assert.throws(() => defineRule(null), /expected an object/);
  assert.throws(() => defineRule({ id: 'Bad_ID', title: 'x', pattern: /x/ }), /kebab-case/);
  assert.throws(() => defineRule({ id: 'ok-id', title: '', pattern: /x/ }), /title is required/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x' }), /needs a pattern/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x', pattern: 'not a regex' }), /RegExp/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x', pattern: /x/, detect() {} }), /not both/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x', pattern: /x/, weight: -1 }), /weight/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x', pattern: /x/, cap: 0 }), /cap/);
  assert.throws(() => defineRule({ id: 'ok-id', title: 'x', pattern: /x/, group: 'nope' }), /unknown group/);
});

test('defineRule freezes the rule and always compiles a global regex', () => {
  const rule = defineRule({ id: 'test-rule', title: 'Test', group: 'copy', weight: 3, cap: 2, pattern: /hello/i, tip: 'fix it', why: 'because' });
  assert.ok(Object.isFrozen(rule));
  assert.equal(rule.why, 'because');
  assert.equal(rule.builtin, true);
  assert.equal(rule._patterns[0].flags.includes('g'), true);
  assert.equal(rule._patterns[0].flags.includes('i'), true);
  assert.throws(() => { rule.weight = 99; }, TypeError);
});

test('definePlugin normalises raw rule definitions', () => {
  const plugin = definePlugin({
    name: 'my-plugin',
    version: '1.2.3',
    rules: [
      { id: 'one', title: 'One', group: 'color', pattern: /#ff00ff/gi, weight: 4, tip: 't' },
      defineRule({ id: 'two', title: 'Two', group: 'motion', weight: 1, cap: 1, detect() {} }),
    ],
  });
  assert.equal(plugin.name, 'my-plugin');
  assert.equal(plugin.rules.length, 2);
  assert.ok(plugin.rules.every((r) => r._normalized === true));
  assert.ok(Object.isFrozen(plugin));
  assert.throws(() => definePlugin({ name: '', rules: [] }), /name is required/);
  assert.throws(() => definePlugin({ name: 'x', rules: 'nope' }), /rules must be an array/);
});

test('effectiveRules applies overrides and rejects unknown ids', () => {
  const rule = (id) => defineRule({ id, title: id, group: 'custom', weight: 2, cap: 3, pattern: /x/ });
  const entries = effectiveRules([rule('a'), rule('b'), rule('c'), rule('d')], {
    a: 'off', b: 7, c: { weight: 5, cap: 1 }, d: { off: true },
  });
  const byId = Object.fromEntries(entries.map((e) => [e.rule.id, e]));
  assert.equal(byId.a.disabled, true);
  assert.equal(byId.b.weight, 7);
  assert.equal(byId.c.weight, 5);
  assert.equal(byId.c.cap, 1);
  assert.equal(byId.d.disabled, true);
  assert.throws(() => effectiveRules([rule('a')], { zzz: 'off' }), /unknown rule "zzz"/);
  assert.throws(() => effectiveRules([rule('a')], { a: 'loud' }), /invalid override/);
});

test('plugin rules with the same id override built-ins (last one wins)', () => {
  const override = defineRule({ id: 'ai-copy', title: 'House copy rule', group: 'copy', weight: 1, cap: 1, pattern: /synergy/i });
  const entries = effectiveRules([...builtinRules, override], {});
  const aiCopy = entries.find((e) => e.rule.id === 'ai-copy');
  assert.equal(aiCopy.rule.title, 'House copy rule');
  assert.equal(entries.filter((e) => e.rule.id === 'ai-copy').length, 1);
});

test('defineConfig is an identity helper', () => {
  const c = { threshold: 10 };
  assert.equal(defineConfig(c), c);
});

test('groups used by built-ins are all known', () => {
  for (const r of builtinRules) assert.ok(Object.hasOwn(RULE_GROUPS, r.group), `${r.id}: ${r.group}`);
  for (const r of builtinRules) {
    assert.ok(r.tip.length > 10, `${r.id} needs a useful tip`);
    assert.ok(r.why.length > 10, `${r.id} needs a why`);
  }
});

test('globToRegExp handles *, **, ? and dots', () => {
  const m = (glob, s) => globToRegExp(glob).test(s);
  assert.ok(m('**/*.generated.*', 'src/a.generated.ts'));
  assert.ok(m('**/*.generated.*', 'a.generated.css'));
  assert.ok(!m('**/*.generated.*', 'src/a.ts'));
  assert.ok(m('public/vendor/**', 'public/vendor/lib/x.css'));
  assert.ok(m('*.test.js', 'a.test.js'));
  assert.ok(!m('*.test.js', 'src/a.test.js'));
  assert.ok(m('src/?.js', 'src/a.js'));
  assert.ok(!m('src/?.js', 'src/ab.js'));
  assert.ok(m('./dist/**', 'dist/a/b.html'));
  assert.ok(!m('a.b', 'axb'), 'dots are literal');
});

test('escapeHtml and truncate', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(truncate('abcdef', 4), 'abc…');
  assert.equal(truncate('abc', 4), 'abc');
});
