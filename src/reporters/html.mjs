import { escapeHtml as esc } from '../util.mjs';

const GROUP_LABEL = {
  color: 'Colour',
  surface: 'Surface',
  type: 'Typography',
  layout: 'Layout',
  copy: 'Copy',
  content: 'Content',
  motion: 'Motion',
  custom: 'Custom',
};

/**
 * Self-contained HTML report: one file, no network, no scripts.
 * Styled as an editorial document on paper (the tool should not look like the thing it flags).
 */
export function renderHtml(report) {
  const pass = report.verdict === 'PASS';
  const tone = pass ? '#4a5a2a' : '#c8452a';
  const rows = report.signals
    .map((r) => {
      const ev = r.locations
        .slice(0, 8)
        .map((l) => {
          const note = l.note ? `  — ${esc(l.note)}` : '';
          return `<li><span class="loc">${esc(l.file)}:${l.line}</span> <code>${esc(l.snippet || '')}</code>${note}</li>`;
        })
        .join('');
      const more = r.locations.length > 8 || r.hits > r.locations.length
        ? `<li class="more">+${Math.max(r.hits - Math.min(r.locations.length, 8), 0)} more occurrence(s)</li>`
        : '';
      return `<tr>
        <td><span class="grp grp-${esc(r.group)}">${esc(GROUP_LABEL[r.group] || r.group)}</span></td>
        <td><strong>${esc(r.title)}</strong><span class="rid">${esc(r.id)}</span><div class="tip">${esc(r.tip)}</div></td>
        <td class="num">${r.hits}</td>
        <td class="num">${r.counted}<span class="cap"> × ${r.weight}</span></td>
        <td class="num"><strong>${r.points}</strong></td>
        <td><ul class="ev">${ev}${more}</ul></td>
      </tr>`;
    })
    .join('\n');

  const fixes = report.topFixes
    .map((f) => `<li><span class="rid">${esc(f.id)}</span> ${esc(f.tip)}</li>`)
    .join('\n');

  const metaBits = [
    `<strong>${esc(report.target)}</strong>`,
    `${report.filesScanned} file${report.filesScanned === 1 ? '' : 's'} scanned`,
    `${report.rulesEvaluated} rules evaluated`,
    `threshold ${report.threshold}`,
    `${report.durationMs} ms`,
  ];
  if (report.baseline?.enabled && report.baseline.ignored > 0) {
    metaBits.push(`${report.baseline.ignored} baselined hit${report.baseline.ignored === 1 ? '' : 's'} ignored`);
  }
  if (report.baseline?.written) {
    metaBits.push(`baseline written: ${report.baseline.written.hits} fingerprint(s) → ${esc(report.baseline.written.file)}`);
  }

  const body = report.signals.length
    ? `<table class="signals">
        <thead><tr><th>Group</th><th>Signal</th><th class="num">Hits</th><th class="num">Points</th><th class="num">Pts</th><th>Evidence</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <h2>Fix in this order</h2>
      <ol class="fixes">${fixes}</ol>`
    : `<p class="clean">${report.baseline?.enabled && report.baseline.ignored > 0
        ? 'No new slop signals outside the baseline. Nothing regressed.'
        : 'No slop signals found. This UI has its own face.'}</p>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>slopsniff report — ${report.score}/100 (Grade ${esc(report.grade)})</title>
<style>
  :root {
    --paper: #f6f2ea; --ink: #17150f; --muted: #6d675c; --rule: #d8d0c0; --accent: ${tone};
    --serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
    --sans: "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif;
    --mono: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font-family: var(--sans); font-size: 16px; line-height: 1.55; }
  .page { max-width: 1120px; margin: 0 auto; padding: 28px 28px 64px; }
  .mono { font-family: var(--mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); margin: 0; }
  header { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--ink); }
  .wordmark { font-family: var(--serif); font-size: 26px; line-height: 1; }
  .wordmark i { color: var(--accent); font-style: normal; }
  .hero { display: grid; grid-template-columns: 1fr auto; gap: 32px; align-items: end; padding: 46px 0 26px; }
  .score { font-family: var(--serif); font-weight: 400; font-size: clamp(88px, 15vw, 188px); line-height: .82; letter-spacing: -.03em; margin: 12px 0 0; }
  .score span { font-size: .24em; color: var(--muted); letter-spacing: 0; margin-left: 10px; }
  .badge { text-align: right; }
  .grade { display: inline-block; font-family: var(--serif); font-size: 64px; line-height: 1; border: 2px solid var(--accent); color: var(--accent); padding: 4px 18px 8px; }
  .verdict { font-family: var(--mono); letter-spacing: .14em; font-size: 13px; margin: 12px 0 2px; color: var(--accent); }
  .badge .sub { color: var(--muted); font-size: 14px; margin: 0; }
  .bar { height: 10px; background: var(--rule); position: relative; margin-bottom: 26px; }
  .bar span { position: absolute; inset: 0 auto 0 0; background: var(--accent); }
  .meta { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 14px; color: var(--muted); border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 12px 0; margin: 0 0 40px; }
  .meta strong { color: var(--ink); font-weight: 600; }
  h2 { font-family: var(--serif); font-weight: 400; font-size: 34px; line-height: 1.05; margin: 44px 0 14px; padding-top: 16px; border-top: 2px solid var(--ink); }
  table.signals { width: 100%; border-collapse: collapse; font-size: 14px; }
  .signals th { text-align: left; font-family: var(--mono); font-weight: 400; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); padding: 0 10px 8px 0; border-bottom: 1px solid var(--ink); }
  .signals td { vertical-align: top; padding: 14px 10px 14px 0; border-bottom: 1px solid var(--rule); }
  .signals td.num, .signals th.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; padding-right: 14px; }
  .signals td.num { font-family: var(--mono); font-size: 13px; }
  .cap { color: var(--muted); }
  .grp { font-family: var(--mono); font-size: 10px; letter-spacing: .1em; text-transform: uppercase; border: 1px solid var(--rule); padding: 2px 6px; white-space: nowrap; color: var(--muted); }
  .rid { display: block; font-family: var(--mono); font-size: 11px; color: var(--muted); margin-top: 2px; }
  .tip { color: var(--muted); margin-top: 6px; max-width: 46ch; }
  ul.ev { list-style: none; margin: 0; padding: 0; font-family: var(--mono); font-size: 11.5px; line-height: 1.7; color: var(--muted); }
  ul.ev code { font-family: inherit; color: var(--ink); background: #ece5d7; padding: 1px 4px; word-break: break-all; }
  ul.ev .loc { color: var(--ink); }
  ul.ev .more { color: var(--muted); }
  .clean { font-family: var(--serif); font-size: 30px; line-height: 1.25; max-width: 26ch; margin: 30px 0 10px; color: var(--ink); }
  ol.fixes { margin: 0; padding-left: 22px; max-width: 78ch; }
  ol.fixes li { padding: 8px 0; border-bottom: 1px solid var(--rule); }
  ol.fixes .rid { display: inline; margin: 0 6px 0 0; }
  footer { margin-top: 56px; padding-top: 14px; border-top: 1px solid var(--ink); display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; color: var(--muted); font-size: 13px; }
  @media (max-width: 860px) {
    .hero { grid-template-columns: 1fr; gap: 18px; }
    .badge { text-align: left; }
    .signals, .signals tbody { display: block; }
    .signals thead { display: none; }
    .signals tr { display: block; padding: 14px 0; border-bottom: 1px solid var(--rule); }
    .signals td { display: block; border: 0; padding: 2px 0; }
    .signals td.num { display: inline-block; text-align: left; padding: 8px 14px 0 0; }
    .signals td:nth-child(3)::before { content: "hits "; color: var(--muted); }
    .signals td:nth-child(4)::before { content: "× "; }
    .signals td:nth-child(5)::before { content: "= "; }
    .signals td:nth-child(5)::after { content: " pts"; color: var(--muted); }
    .signals td:nth-child(6) { margin-top: 10px; }
  }
</style>
</head>
<body>
<div class="page">
  <header>
    <span class="wordmark">slopsniff<i>.</i></span>
    <p class="mono">Slop audit report · v${esc(report.version)}</p>
  </header>

  <section class="hero">
    <div>
      <p class="mono">Slop score</p>
      <p class="score">${report.score}<span>/ 100</span></p>
    </div>
    <div class="badge">
      <div class="grade">${esc(report.grade)}</div>
      <p class="verdict">${esc(report.verdict)}</p>
      <p class="sub">${esc(report.gradeText)} · threshold ${report.threshold}</p>
    </div>
  </section>
  <div class="bar" role="img" aria-label="Slop score ${report.score} out of 100"><span style="width:${Math.max(0, Math.min(100, report.score))}%"></span></div>

  <p class="meta">${metaBits.map((b) => `<span>${b}</span>`).join('')}</p>

  ${body}

  <footer>
    <span>slopsniff v${esc(report.version)} — static UI slop audit</span>
    <span>raw ${report.rawPoints} pts · score = 100 × (1 − e^(−raw / divisor))</span>
  </footer>
</div>
</body>
</html>
`;
}
