import path from 'node:path';
import { VERSION } from './version.mjs';
import { loadConfig, buildRuleSet, loadBaseline, baselinePath, ConfigError } from './config.mjs';
import { runAudit } from './engine.mjs';
import { toPosix } from './util.mjs';

export { VERSION, REPORT_SCHEMA_VERSION } from './version.mjs';
export { defineRule, definePlugin, defineConfig, RULE_GROUPS } from './kit.mjs';
export { builtinRules, BUILTIN_RULE_COUNT, effectiveRules } from './rules/index.mjs';
export { DEFAULT_EXTENSIONS, DEFAULT_SKIP_DIRS, runAudit, collectFiles, hitFingerprint } from './engine.mjs';
export { DIRECTIONS, findDirection } from './directions.mjs';
export { renderConsole, renderJson, renderMarkdown, renderHtml, renderSarif, renderReport, FORMATS } from './reporters/index.mjs';
export {
  PRESETS, CONFIG_FILENAMES, ConfigError, loadConfig, buildRuleSet, resolvePlugins, loadBaseline, writeBaseline, baselinePath,
} from './config.mjs';

/**
 * High-level, config-aware audit. This is what the CLI calls and what you call
 * when embedding unslopped in a script.
 *
 * @param {object} [options]
 * @param {string[]} [options.targets=['.']]
 * @param {string} [options.cwd=process.cwd()]
 * @param {string} [options.configPath]
 * @param {'recommended'|'strict'|'relaxed'} [options.preset]
 * @param {object} [options.cli]     CLI-style overrides: { threshold, exclude, disable, plugins, baseline, baselineFile, preset }
 * @param {boolean} [options.writeBaseline]  ignore any existing baseline (used before writing a new one)
 * @returns {Promise<object>} report
 */
export async function audit(options = {}) {
  const cwd = options.cwd || process.cwd();
  const targets = options.targets && options.targets.length ? options.targets : ['.'];
  const { config, sources } = await loadConfig({
    cwd,
    configPath: options.configPath,
    preset: options.preset,
    cli: options.cli || {},
  });
  const { entries, plugins } = await buildRuleSet(config);

  let baseline = null;
  if (config.baseline.enabled && !options.writeBaseline) {
    const abs = baselinePath(config, cwd);
    baseline = await loadBaseline(abs);
    baseline.file = toPosix(path.relative(cwd, abs)) || path.basename(abs);
  }

  const report = await runAudit({ targets, cwd, config, rules: entries, baseline });
  report.configSources = sources;
  report.plugins = plugins.map((p) => ({ name: p.name, version: p.version, rules: p.rules.map((r) => r.id) }));
  if (options.writeBaseline) {
    // keep a pointer for the CLI; the actual write happens through writeBaseline()
    report.baseline = { enabled: false, file: null, ignored: 0, pendingWrite: true };
  }
  // Non-enumerable: lets the CLI resolve config-dependent paths without polluting JSON output.
  Object.defineProperty(report, '_config', { value: config, enumerable: false });
  return report;
}
