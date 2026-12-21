/**
 * Authoring kit: defineRule / definePlugin / defineConfig.
 * Everything the built-in rules use is the same API third-party plugins get.
 */

export const RULE_GROUPS = {
  color: 'Colour',
  surface: 'Surface & depth',
  type: 'Typography',
  layout: 'Layout',
  copy: 'Copy',
  content: 'Content & proof',
  motion: 'Motion',
  custom: 'Custom',
};

const ID_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function compilePattern(p, id) {
  if (!(p instanceof RegExp)) {
    throw new TypeError(`defineRule(${id}): patterns must be RegExp instances`);
  }
  const flags = [...new Set(p.flags.split('').filter((f) => f !== 'g' && f !== 'y').concat('g'))].join('');
  return new RegExp(p.source, flags);
}

function makeRegexDetect(regexes) {
  return function detect(ctx) {
    for (const re of regexes) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(ctx.text)) !== null) {
        if (m[0].length === 0) {
          re.lastIndex++;
          continue;
        }
        ctx.add(m.index, { length: m[0].length });
        if (re.lastIndex >= ctx.text.length) break;
      }
    }
  };
}

/**
 * Turn a plain rule description into an immutable rule object.
 *
 * @param {object} def
 * @param {string} def.id            kebab-case identifier, unique
 * @param {string} def.title         human label shown in reports
 * @param {string} [def.group]       one of RULE_GROUPS
 * @param {number} [def.weight=2]    points per counted hit
 * @param {number} [def.cap=3]       maximum hits that score points
 * @param {RegExp|RegExp[]} [def.pattern|def.patterns]
 * @param {(ctx: object) => void} [def.detect]  custom detector for computed signals
 * @param {boolean} [def.perFile=false]         computed rules: one hit per file
 * @param {string} [def.tip]         highest-impact fix advice
 * @param {string} [def.why]         why the pattern reads as slop
 * @param {string[]} [def.extensions] restrict to these file extensions (with dot)
 */
export function defineRule(def) {
  if (!def || typeof def !== 'object') throw new TypeError('defineRule: expected an object');
  const { id, title } = def;
  if (typeof id !== 'string' || !ID_RE.test(id)) {
    throw new TypeError(`defineRule: id must be kebab-case (a-z, 0-9, single dashes), got ${JSON.stringify(id)}`);
  }
  if (typeof title !== 'string' || !title.trim()) throw new TypeError(`defineRule(${id}): title is required`);
  const weight = def.weight ?? 2;
  const cap = def.cap ?? 3;
  if (!Number.isFinite(weight) || weight < 0) throw new TypeError(`defineRule(${id}): weight must be a number >= 0`);
  if (!Number.isFinite(cap) || cap < 1) throw new TypeError(`defineRule(${id}): cap must be a number >= 1`);

  const rawPatterns = [];
  if (def.pattern) rawPatterns.push(def.pattern);
  if (def.patterns) rawPatterns.push(...def.patterns);
  const regexes = rawPatterns.map((p) => compilePattern(p, id));

  if (def.detect !== undefined && typeof def.detect !== 'function') {
    throw new TypeError(`defineRule(${id}): detect must be a function`);
  }
  if (def.detect && regexes.length) {
    throw new TypeError(`defineRule(${id}): use either pattern(s) or detect(), not both`);
  }
  if (!def.detect && !regexes.length) {
    throw new TypeError(`defineRule(${id}): needs a pattern, patterns[] or a detect() function`);
  }

  const group = def.group || 'custom';
  if (!Object.hasOwn(RULE_GROUPS, group)) {
    throw new TypeError(`defineRule(${id}): unknown group "${group}" (allowed: ${Object.keys(RULE_GROUPS).join(', ')})`);
  }

  let extensions = null;
  if (Array.isArray(def.extensions) && def.extensions.length) {
    extensions = def.extensions.map((e) => (String(e).startsWith('.') ? String(e).toLowerCase() : '.' + String(e).toLowerCase()));
  }

  const rule = {
    id,
    title: title.trim(),
    group,
    weight,
    cap,
    perFile: Boolean(def.perFile),
    tip: def.tip || '',
    why: def.why || '',
    extensions,
    builtin: def.builtin !== false,
    detect: def.detect || makeRegexDetect(regexes),
  };
  Object.defineProperty(rule, '_normalized', { value: true, enumerable: false });
  Object.defineProperty(rule, '_patterns', {
    value: regexes.map((r) => ({ source: r.source, flags: r.flags })),
    enumerable: false,
  });
  return Object.freeze(rule);
}

/**
 * Bundle rules (and metadata) into a plugin.
 * `rules` may contain rule definitions or already-normalised rules.
 */
export function definePlugin(def) {
  if (!def || typeof def !== 'object') throw new TypeError('definePlugin: expected an object');
  if (typeof def.name !== 'string' || !def.name.trim()) throw new TypeError('definePlugin: name is required');
  if (!Array.isArray(def.rules)) throw new TypeError(`definePlugin(${def.name}): rules must be an array`);
  const rules = def.rules.map((r) => {
    if (r && r._normalized) {
      // Re-wrap so plugin rules are always marked as non-builtin, even if authored with defineRule().
      return defineRule({
        id: r.id, title: r.title, group: r.group, weight: r.weight, cap: r.cap, perFile: r.perFile,
        tip: r.tip, why: r.why, extensions: r.extensions, detect: r.detect, builtin: false,
      });
    }
    return defineRule({ ...r, builtin: false });
  });
  return Object.freeze({
    name: def.name.trim(),
    version: def.version || '0.0.0',
    description: def.description || '',
    rules: Object.freeze(rules),
  });
}

/** Identity helper that gives editors type hints in config files. */
export function defineConfig(config) {
  return config;
}
