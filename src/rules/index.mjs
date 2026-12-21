export { builtinRules, BUILTIN_RULE_COUNT } from './builtin.mjs';
export { RULE_GROUPS } from '../kit.mjs';
export { defineRule, definePlugin } from '../kit.mjs';

/**
 * Merge built-ins with plugin rules and apply config overrides.
 * Later rules with the same id win, so a plugin can deliberately replace a built-in.
 *
 * @param {object[]} allRules  normalised rule objects (built-ins first, then plugins)
 * @param {Record<string, any>} [overrides]  config.rules
 * @returns {{rule: object, weight: number, cap: number, disabled: boolean}[]}
 */
export function effectiveRules(allRules, overrides = {}) {
  const map = new Map();
  for (const rule of allRules) map.set(rule.id, rule);

  for (const id of Object.keys(overrides)) {
    if (!map.has(id)) {
      const known = [...map.keys()].sort().join(', ');
      throw new Error(`unknown rule "${id}" in config.rules (known rules: ${known})`);
    }
  }

  const entries = [];
  for (const rule of map.values()) {
    const ov = overrides[rule.id];
    let weight = rule.weight;
    let cap = rule.cap;
    let disabled = false;
    if (ov === false || ov === 'off') {
      disabled = true;
    } else if (typeof ov === 'number' && Number.isFinite(ov)) {
      weight = ov;
    } else if (ov && typeof ov === 'object') {
      if (ov.off === true || ov.disabled === true || ov.enabled === false) disabled = true;
      if (Number.isFinite(ov.weight)) weight = ov.weight;
      if (Number.isFinite(ov.cap)) cap = ov.cap;
    } else if (ov !== undefined && ov !== true) {
      throw new Error(`invalid override for rule "${rule.id}": use "off", a number (weight) or { weight, cap, off }`);
    }
    entries.push({ rule, weight, cap, disabled });
  }
  return entries;
}
