import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { definePlugin } from './kit.mjs';
import { DEFAULT_EXTENSIONS, DEFAULT_SKIP_DIRS } from './engine.mjs';
import { builtinRules, effectiveRules } from './rules/index.mjs';
import { emptyBrand, parseBrand, mergeBrand } from './brand.mjs';

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

export const PRESETS = {
  recommended: { threshold: 25, scoring: { divisor: 78 } },
  strict: { threshold: 15, scoring: { divisor: 60 } },
  relaxed: { threshold: 40, scoring: { divisor: 96 } },
};

export const CONFIG_FILENAMES = [
  'slopsniff.config.mjs',
  'slopsniff.config.js',
  'slopsniff.config.cjs',
  'slopsniff.config.json',
];

const ALLOWED_KEYS = new Set([
  '$schema', 'extends', 'preset', 'name', 'description',
  'threshold', 'scoring', 'extensions', 'exclude', 'excludeDirs', 'rules', 'plugins', 'baseline',
  'brand', 'dynamicClasses',
]);

const DEFAULT_BASELINE_FILE = '.slopsniff-baseline.json';

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function createBaseConfig(cwd) {
  return {
    threshold: PRESETS.recommended.threshold,
    scoring: { divisor: PRESETS.recommended.scoring.divisor },
    extensions: [...DEFAULT_EXTENSIONS],
    exclude: [],
    excludeDirs: [...DEFAULT_SKIP_DIRS],
    rules: {},
    plugins: [],
    baseline: { enabled: false, file: DEFAULT_BASELINE_FILE },
    brand: emptyBrand(),
    dynamicClasses: true,
    baseDir: cwd,
  };
}

function applyPreset(config, name, sources) {
  const preset = PRESETS[name];
  if (!preset) {
    throw new ConfigError(`unknown preset "${name}" (available: ${Object.keys(PRESETS).join(', ')})`);
  }
  config.threshold = preset.threshold;
  config.scoring = { ...config.scoring, ...preset.scoring };
  sources.push(`preset:${name}`);
}

function applyLayer(config, raw, layerDir, sources, label) {
  if (!isPlainObject(raw)) throw new ConfigError(`${label}: config must export an object`);

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new ConfigError(`${label}: unknown option "${key}" (allowed: ${[...ALLOWED_KEYS].join(', ')})`);
    }
  }

  const extendsList = raw.extends === undefined ? [] : Array.isArray(raw.extends) ? raw.extends : [raw.extends];
  for (const name of extendsList) applyPreset(config, String(name), sources);
  if (raw.preset !== undefined) applyPreset(config, String(raw.preset), sources);

  if (raw.threshold !== undefined) {
    if (!Number.isFinite(raw.threshold) || raw.threshold < 0 || raw.threshold > 100) {
      throw new ConfigError(`${label}: threshold must be a number between 0 and 100`);
    }
    config.threshold = raw.threshold;
  }
  if (raw.scoring !== undefined) {
    if (!isPlainObject(raw.scoring)) throw new ConfigError(`${label}: scoring must be an object`);
    for (const key of Object.keys(raw.scoring)) {
      if (key !== 'divisor') throw new ConfigError(`${label}: unknown scoring option "${key}"`);
    }
    if (raw.scoring.divisor !== undefined) {
      if (!Number.isFinite(raw.scoring.divisor) || raw.scoring.divisor <= 0) {
        throw new ConfigError(`${label}: scoring.divisor must be a positive number`);
      }
      config.scoring.divisor = raw.scoring.divisor;
    }
  }
  if (raw.extensions !== undefined) {
    if (!Array.isArray(raw.extensions) || raw.extensions.some((e) => typeof e !== 'string' || !e.trim())) {
      throw new ConfigError(`${label}: extensions must be an array of strings like ".html"`);
    }
    config.extensions = raw.extensions.map((e) => (e.startsWith('.') ? e.toLowerCase() : '.' + e.toLowerCase()));
  }
  if (raw.exclude !== undefined) {
    if (!Array.isArray(raw.exclude) || raw.exclude.some((e) => typeof e !== 'string')) {
      throw new ConfigError(`${label}: exclude must be an array of glob strings`);
    }
    config.exclude.push(...raw.exclude);
  }
  if (raw.excludeDirs !== undefined) {
    if (!Array.isArray(raw.excludeDirs) || raw.excludeDirs.some((e) => typeof e !== 'string')) {
      throw new ConfigError(`${label}: excludeDirs must be an array of folder names`);
    }
    for (const d of raw.excludeDirs) config.excludeDirs.push(d);
  }
  if (raw.rules !== undefined) {
    if (!isPlainObject(raw.rules)) throw new ConfigError(`${label}: rules must be an object keyed by rule id`);
    Object.assign(config.rules, raw.rules);
  }
  if (raw.plugins !== undefined) {
    if (!Array.isArray(raw.plugins)) throw new ConfigError(`${label}: plugins must be an array`);
    for (const spec of raw.plugins) {
      if (typeof spec === 'string') {
        const isPath = spec.startsWith('.') || path.isAbsolute(spec) || fs.existsSync(path.resolve(layerDir, spec));
        config.plugins.push(isPath ? path.resolve(layerDir, spec) : spec);
      } else {
        config.plugins.push(spec);
      }
    }
  }
  if (raw.brand !== undefined) {
    let parsed;
    try { parsed = parseBrand(raw.brand, label); }
    catch (err) { throw new ConfigError(err.message); }
    config.brand = mergeBrand(config.brand, parsed);
    sources.push('brand');
  }
  if (raw.dynamicClasses !== undefined) {
    if (typeof raw.dynamicClasses !== 'boolean') throw new ConfigError(`${label}: dynamicClasses must be true or false`);
    config.dynamicClasses = raw.dynamicClasses;
  }
  if (raw.baseline !== undefined) {
    if (raw.baseline === true) config.baseline.enabled = true;
    else if (raw.baseline === false) config.baseline.enabled = false;
    else if (typeof raw.baseline === 'string') config.baseline = { enabled: true, file: raw.baseline };
    else if (isPlainObject(raw.baseline)) {
      if (raw.baseline.file !== undefined && typeof raw.baseline.file !== 'string') {
        throw new ConfigError(`${label}: baseline.file must be a string`);
      }
      config.baseline = {
        enabled: raw.baseline.enabled !== false,
        file: raw.baseline.file || config.baseline.file || DEFAULT_BASELINE_FILE,
      };
    } else {
      throw new ConfigError(`${label}: baseline must be true, false, a file path, or { enabled, file }`);
    }
  }
  sources.push(label);
}

let importSequence = 0;

// ESM caches modules by URL. A millisecond timestamp alone can collide when a
// config or plugin is rewritten and re-imported within the same tick (seen on
// fast CI runners), which would silently load the previous file. The sequence
// number and random suffix make every import URL unique.
function freshImportUrl(absFile) {
  importSequence += 1;
  return `${pathToFileURL(absFile).href}?t=${Date.now()}-${importSequence}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function importConfigModule(absFile) {
  const url = freshImportUrl(absFile);
  try {
    const mod = await import(url);
    return mod.default !== undefined ? mod.default : mod;
  } catch (err) {
    throw new ConfigError(`cannot load ${absFile}: ${err.message}`);
  }
}

async function readConfigFile(absFile) {
  if (absFile.endsWith('.json')) {
    let raw;
    try {
      raw = await fsp.readFile(absFile, 'utf8');
    } catch (err) {
      throw new ConfigError(`cannot read ${absFile}: ${err.message}`);
    }
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new ConfigError(`${absFile}: invalid JSON (${err.message})`);
    }
  }
  return importConfigModule(absFile);
}

/**
 * Load and merge configuration: defaults -> preset -> config file -> CLI flags.
 * @returns {Promise<{config: object, sources: string[]}>}
 */
export async function loadConfig({ cwd = process.cwd(), configPath, preset, cli = {} } = {}) {
  const config = createBaseConfig(cwd);
  const sources = [];
  if (preset) applyPreset(config, preset, sources);

  let fileConfig = null;
  let fileDir = cwd;
  let label = null;

  if (configPath) {
    const abs = path.resolve(cwd, configPath);
    if (!fs.existsSync(abs)) throw new ConfigError(`config file not found: ${configPath}`);
    fileConfig = await readConfigFile(abs);
    fileDir = path.dirname(abs);
    label = path.relative(cwd, abs).replace(/\\/g, '/') || abs;
  } else {
    for (const name of CONFIG_FILENAMES) {
      const abs = path.join(cwd, name);
      if (fs.existsSync(abs)) {
        fileConfig = await readConfigFile(abs);
        label = name;
        break;
      }
    }
    if (fileConfig === null) {
      const pkgPath = path.join(cwd, 'package.json');
      if (fs.existsSync(pkgPath)) {
        try {
          const pkg = JSON.parse(await fsp.readFile(pkgPath, 'utf8'));
          if (isPlainObject(pkg.slopsniff)) {
            fileConfig = pkg.slopsniff;
            label = 'package.json#slopsniff';
          }
        } catch { /* a broken package.json is not this tool's problem */ }
      }
    }
  }
  if (fileConfig !== null) {
    applyLayer(config, fileConfig, fileDir, sources, label);
    config.baseDir = fileDir;
  }

  // CLI flags win over the config file.
  if (cli.preset) applyPreset(config, cli.preset, sources);
  if (cli.threshold !== undefined) {
    if (!Number.isFinite(cli.threshold)) throw new ConfigError('threshold must be a number');
    config.threshold = cli.threshold;
    sources.push('cli:threshold');
  }
  if (cli.exclude && cli.exclude.length) {
    config.exclude.push(...cli.exclude);
    sources.push('cli:exclude');
  }
  if (cli.excludeDirs && cli.excludeDirs.length) {
    config.excludeDirs.push(...cli.excludeDirs);
  }
  if (cli.disable && cli.disable.length) {
    for (const id of cli.disable) config.rules[id] = 'off';
    sources.push('cli:disable');
  }
  if (cli.plugins && cli.plugins.length) {
    config.plugins.push(...cli.plugins);
    sources.push('cli:plugin');
  }
  if (cli.brandColors?.length || cli.brandFamilies?.length || cli.brandFonts?.length) {
    let parsed;
    try {
      parsed = parseBrand({ colors: cli.brandColors || [], families: cli.brandFamilies || [], fonts: cli.brandFonts || [] }, 'cli');
    } catch (err) { throw new ConfigError(err.message); }
    config.brand = mergeBrand(config.brand, parsed);
    sources.push('cli:brand');
  }
  if (cli.dynamicClasses === false) {
    config.dynamicClasses = false;
    sources.push('cli:dynamicClasses');
  }
  if (cli.baselineFile) {
    config.baseline = { enabled: true, file: cli.baselineFile };
    sources.push('cli:baseline');
  } else if (cli.baseline === true) {
    config.baseline.enabled = true;
    sources.push('cli:baseline');
  } else if (cli.baseline === false) {
    config.baseline.enabled = false;
  }

  return { config, sources };
}

function resolveFrom(baseDir, spec) {
  try {
    const req = createRequire(path.join(baseDir, '__slopsniff_resolve__.cjs'));
    return req.resolve(spec);
  } catch {
    return null;
  }
}

/**
 * Load plugins from config.plugins. Each spec may be:
 *  - an absolute / relative module path (already resolved by loadConfig)
 *  - an npm package name exporting a plugin as default
 *  - an inline plugin object (in .mjs configs)
 *  - a function returning one of the above
 */
export async function resolvePlugins(specs = [], baseDir = process.cwd()) {
  const out = [];
  for (const spec of specs) {
    let mod;
    const label = typeof spec === 'string' ? spec : '(inline plugin)';
    if (typeof spec === 'string') {
      const isPath = path.isAbsolute(spec) || spec.startsWith('.');
      let target = null;
      if (isPath) {
        target = path.isAbsolute(spec) ? spec : path.resolve(baseDir, spec);
        if (!fs.existsSync(target)) throw new ConfigError(`plugin not found: ${spec}`);
      } else {
        target = resolveFrom(baseDir, spec);
        if (!target) throw new ConfigError(`cannot resolve plugin package "${spec}" from ${baseDir} — is it installed?`);
      }
      try {
        mod = await import(freshImportUrl(target));
      } catch (err) {
        throw new ConfigError(`failed to load plugin ${label}: ${err.message}`);
      }
      mod = mod.default !== undefined ? mod.default : mod;
    } else {
      mod = spec;
    }
    if (typeof mod === 'function') mod = await mod();
    if (mod && mod.default !== undefined && !mod.rules) mod = mod.default;
    if (!mod || !Array.isArray(mod.rules)) {
      throw new ConfigError(`plugin ${label} must export { name, rules: [...] }`);
    }
    try {
      out.push(definePlugin(mod));
    } catch (err) {
      throw new ConfigError(`invalid plugin ${label}: ${err.message}`);
    }
  }
  return out;
}

/**
 * Build the effective rule set: built-ins + plugin rules, with config overrides applied.
 */
export async function buildRuleSet(config) {
  const plugins = await resolvePlugins(config.plugins, config.baseDir || process.cwd());
  const all = [...builtinRules];
  for (const plugin of plugins) {
    for (const rule of plugin.rules) all.push(rule);
  }
  let entries;
  try {
    entries = effectiveRules(all, config.rules);
  } catch (err) {
    throw new ConfigError(err.message);
  }
  return { entries, plugins };
}

export function baselinePath(config, cwd = process.cwd()) {
  return path.resolve(cwd, config.baseline?.file || DEFAULT_BASELINE_FILE);
}

/**
 * Read a baseline file. A missing file means "empty baseline"; a corrupt one is an error.
 */
export async function loadBaseline(file) {
  if (!fs.existsSync(file)) return { file: path.basename(file), fingerprints: new Map() };
  let data;
  try {
    data = JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch (err) {
    throw new ConfigError(`baseline file ${file} is not valid JSON: ${err.message}`);
  }
  if (!data || typeof data !== 'object' || typeof data.fingerprints !== 'object') {
    throw new ConfigError(`baseline file ${file} is not an slopsniff baseline (missing fingerprints)`);
  }
  const fingerprints = new Map();
  for (const [ruleId, list] of Object.entries(data.fingerprints)) {
    if (Array.isArray(list)) fingerprints.set(ruleId, new Set(list.map(String)));
  }
  return { file: path.basename(file), fingerprints };
}

/**
 * Persist the fingerprints of every current hit as a new baseline.
 * @returns {Promise<{file: string, hits: number, rules: number}>}
 */
export async function writeBaseline(report, file) {
  const fingerprints = report._fingerprints || {};
  const sorted = {};
  let hits = 0;
  for (const id of Object.keys(fingerprints).sort()) {
    const list = [...new Set(fingerprints[id])].sort();
    if (!list.length) continue;
    sorted[id] = list;
    hits += list.length;
  }
  const payload = {
    version: 1,
    tool: 'slopsniff',
    versionOfTool: report.version,
    createdAt: new Date().toISOString(),
    note: 'Known slop hits. Hits whose rule + file + line text match an entry are ignored until the line changes.',
    counts: { hits, rules: Object.keys(sorted).length },
    fingerprints: sorted,
  };
  await fsp.mkdir(path.dirname(file), { recursive: true });
  await fsp.writeFile(file, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return { file, hits, rules: Object.keys(sorted).length };
}
