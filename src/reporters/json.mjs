/** Machine-readable report. Stable shape; `schemaVersion` bumps on breaking changes. */
export function renderJson(report) {
  return JSON.stringify(report, null, 2);
}
