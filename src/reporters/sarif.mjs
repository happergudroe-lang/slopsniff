/**
 * SARIF 2.1.0 reporter — feed GitHub Code Scanning, Azure DevOps, etc.
 */
export function renderSarif(report) {
  const catalog = (report.ruleCatalog || []).filter((r) => !r.disabled);
  const rules = catalog.map((r) => ({
    id: r.id,
    name: r.title.replace(/[^A-Za-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ') || r.id,
    shortDescription: { text: r.title },
    fullDescription: { text: r.why || r.title },
    help: { text: `${r.why ? r.why + '\n\n' : ''}Fix: ${r.tip || 'See docs.'}`, markdown: `**${r.title}**\n\n${r.why || ''}\n\n**Fix:** ${r.tip || ''}` },
    defaultConfiguration: { level: r.weight >= 4 ? 'error' : 'warning' },
    properties: { group: r.group, weight: r.weight, cap: r.cap, tags: ['design', 'ui', 'slop', r.group] },
  }));

  const results = [];
  for (const signal of report.signals) {
    for (const loc of signal.locations) {
      results.push({
        ruleId: signal.id,
        level: signal.weight >= 4 ? 'error' : 'warning',
        message: {
          text: loc.note ? `${signal.title} (${loc.note}). ${signal.tip}` : `${signal.title}. ${signal.tip}`,
        },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri: loc.file, uriBaseId: '%SRCROOT%' },
              region: { startLine: loc.line, startColumn: loc.column, snippet: { text: loc.snippet || '' } },
            },
          },
        ],
        partialFingerprints: { 'unslopped/v1': loc.fingerprint },
        properties: { group: signal.group, points: signal.points },
      });
    }
  }

  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'unslopped',
            fullName: 'unslopped static UI slop audit',
            version: report.version,
            semanticVersion: report.version,
            informationUri: 'https://github.com/happergudroe-lang/unslopped',
            rules,
          },
        },
        automatedDetection: { category: 'design' },
        invocations: [
          {
            executionSuccessful: true,
            exitCode: report.verdict === 'PASS' ? 0 : 1,
            toolExecutionNotifications: [],
          },
        ],
        properties: {
          slopScore: report.score,
          grade: report.grade,
          verdict: report.verdict,
          threshold: report.threshold,
          filesScanned: report.filesScanned,
        },
        results,
      },
    ],
  };
  return JSON.stringify(sarif, null, 2);
}
