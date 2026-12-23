import { padEnd, padStart } from '../util.mjs';

const CODES = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

function paint(enabled, code, text) {
  return enabled ? `${CODES[code]}${text}${CODES.reset}` : text;
}

function gradeColor(grade) {
  if (grade === 'A' || grade === 'B') return 'green';
  if (grade === 'C') return 'yellow';
  return 'red';
}

function groupColor(group) {
  return (
    {
      color: 'magenta',
      surface: 'cyan',
      type: 'cyan',
      layout: 'yellow',
      copy: 'yellow',
      content: 'yellow',
      motion: 'green',
      custom: 'dim',
    }[group] || 'dim'
  );
}

/** Pretty terminal report. */
export function renderConsole(report, { color = false, quiet = false } = {}) {
  const c = (code, text) => paint(color, code, text);
  const out = [];
  const filesLabel = `${report.filesScanned} file${report.filesScanned === 1 ? '' : 's'} scanned`;
  const baselineNote = report.baseline?.enabled && report.baseline.ignored > 0
    ? `  •  ${report.baseline.ignored} baselined hit${report.baseline.ignored === 1 ? '' : 's'} ignored`
    : '';
  out.push('');
  out.push(
    `  ${c('bold', 'slopsniff')} ${c('dim', 'v' + report.version)}  ${c('dim', '•')}  ${report.target}  ${c('dim', '•')}  ${filesLabel}  ${c('dim', '•')}  ${report.durationMs} ms${c('dim', baselineNote)}`
  );
  out.push('');

  const gcol = gradeColor(report.grade);
  out.push(
    `  ${c('dim', 'SLOP SCORE')}  ${c('bold', padStart(report.score, 3))}${c('dim', ' / 100')}    ${c('bold', `Grade ${report.grade}`)} — ${report.gradeText}`
  );
  const barLen = 30;
  const filled = Math.round((report.score / 100) * barLen);
  const bar = c(gcol, '#'.repeat(filled)) + c('dim', '-'.repeat(barLen - filled));
  out.push(`  [${bar}]`);
  out.push('');

  if (report.baseline?.written) {
    out.push(`  ${c('cyan', 'Baseline written:')} ${report.baseline.written.hits} hit fingerprint${report.baseline.written.hits === 1 ? '' : 's'} → ${report.baseline.written.file}`);
    out.push('');
  }

  if (!quiet) {
    if (report.baseline?.enabled && report.baseline.ignored > 0) {
      out.push(`  ${c('dim', `Baseline: ${report.baseline.ignored} known hit(s) in ${report.baseline.file} ignored.`)}`);
      out.push('');
    }
    if (!report.signals.length) {
      if (report.baseline?.enabled && report.baseline.ignored > 0) {
        out.push('  No new slop signals outside the baseline. Nothing regressed.');
      } else {
        out.push('  No slop signals found. This UI has its own face.');
      }
    } else {
      const W_TITLE = 36;
      const W_GROUP = 9;
      out.push(`  ${padEnd('SIGNAL', W_TITLE)} ${padEnd('GROUP', W_GROUP)} ${padStart('HITS', 5)} ${padStart('PTS', 4)}   EVIDENCE`);
      out.push(`  ${'-'.repeat(W_TITLE)} ${'-'.repeat(W_GROUP)} ${'-'.repeat(5)} ${'-'.repeat(4)}   ${'-'.repeat(40)}`);
      for (const r of report.signals) {
        const ev = r.evidence.join(', ') + (r.hits > r.evidence.length ? ` (+${r.hits - r.evidence.length} more)` : '');
        out.push(
          `  ${padEnd(r.title, W_TITLE)} ${c(groupColor(r.group), padEnd(r.group, W_GROUP))} ${padStart(r.hits, 5)} ${padStart(r.points, 4)}   ${ev}`
        );
      }
      out.push('');
      out.push('  TOP FIXES (highest impact first)');
      report.topFixes.forEach((f, i) => out.push(`   ${i + 1}. ${f.tip}`));
    }

    if (report.ruleErrors && report.ruleErrors.length) {
      out.push('');
      out.push(`  ${c('yellow', 'Rule errors')} (${report.ruleErrors.length})`);
      for (const e of report.ruleErrors.slice(0, 5)) out.push(`   - ${e.ruleId} on ${e.file}: ${e.message}`);
    }
  }

  out.push('');
  const verdictText = report.verdict === 'PASS'
    ? c('bold', c('green', 'PASS')) + ` — ${report.score} < threshold ${report.threshold}`
    : c('bold', c('red', 'FAIL')) + ` — ${report.score} >= threshold ${report.threshold}`;
  out.push(`  Verdict: ${verdictText}`);
  if (report.verdict === 'FAIL') out.push('  Fix the signals above, then re-run this audit until it passes.');
  if (report.brand && (report.brand.colors?.length || report.brand.families?.length || report.brand.fonts?.length)) {
    const listed = [...report.brand.colors, ...report.brand.families, ...report.brand.fonts].join(', ');
    out.push(`  Brand exemptions: ${report.brand.masked} value(s) masked by config (${listed})`);
  }
  if (report.dynamicClasses && report.dynamicClasses.expressions > 0) {
    out.push(`  Dynamic classes: ${report.dynamicClasses.expressions} expression(s) expanded to ${report.dynamicClasses.candidates} candidate token(s)`);
  }
  out.push('');
  return out.join('\n');
}
