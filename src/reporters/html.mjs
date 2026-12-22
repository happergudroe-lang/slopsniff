import { escapeHtml as esc } from '../util.mjs';
import { HTML_CSS, HTML_JS } from './html-assets.mjs';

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

const LOC_VISIBLE = 2;

function icon(body) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

const ICON = {
  overview: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 12l3.8-3.3"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>'),
  signals: icon('<path d="M9 6.5h10M9 12h10M9 17.5h6"/><circle cx="4.4" cy="6.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="4.4" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="4.4" cy="17.5" r="1.25" fill="currentColor" stroke="none"/>'),
  fixes: icon('<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8.4 12.3l2.5 2.4 4.7-4.9"/>'),
  search: icon('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.2 4.2"/>'),
  chevron: icon('<path d="M6 9.5l6 5.6 6-5.6"/>'),
  up: icon('<path d="M6 14.5l6-6 6 6"/>'),
  close: icon('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  copy: icon('<rect x="9" y="9" width="10.5" height="10.5" rx="3"/><path d="M6 15V7.5A2.5 2.5 0 0 1 8.5 5H15"/>'),
  check: icon('<path d="M5 12.6l4.4 4.3L19 6.8"/>'),
  fail: icon('<circle cx="8" cy="8" r="6.25" stroke-width="1.8"/><path d="M8 4.7v3.9" stroke-width="1.8"/><circle cx="8" cy="11.3" r="0.95" fill="currentColor" stroke="none"/>').replace('viewBox="0 0 24 24"', 'viewBox="0 0 16 16"'),
  pass: icon('<circle cx="8" cy="8" r="6.25" stroke-width="1.8"/><path d="M5.2 8.2l2 2 3.6-4" stroke-width="1.8"/>').replace('viewBox="0 0 24 24"', 'viewBox="0 0 16 16"'),
};

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function groupClass(group) {
  return `dot-${esc(group)}`;
}

/**
 * Self-contained interactive HTML report: one file, inline CSS and JS, no network.
 *
 * The chrome follows Apple's published design guidance without copying Apple assets:
 * Liquid Glass is used only on the navigation layer (titlebar, sidebar, mobile tab bar),
 * content sits on a standard material, motion is short and respects Reduce Motion,
 * and Reduce Transparency / Increase Contrast get solid, legible fallbacks.
 */
export function renderHtml(report) {
  const pass = report.verdict === 'PASS';
  const scoreNum = Math.max(0, Math.min(100, num(report.score)));
  const thresholdNum = Math.max(0, Math.min(100, num(report.threshold)));
  const filesScanned = num(report.filesScanned);
  const rulesEvaluated = num(report.rulesEvaluated);
  const durationMs = num(report.durationMs);
  const rawPoints = num(report.rawPoints);
  const signals = Array.isArray(report.signals) ? report.signals : [];
  const fixes = Array.isArray(report.topFixes) ? report.topFixes : [];
  const catalog = Array.isArray(report.ruleCatalog) ? report.ruleCatalog : [];
  const baseline = report.baseline || { enabled: false, ignored: 0 };
  const totalSignals = signals.length;
  const hasSignals = totalSignals > 0;
  const hasFixes = fixes.length > 0;

  // Group totals derived from signals so custom plugin groups work too.
  const groupMap = new Map();
  for (const s of signals) {
    const id = String(s.group ?? 'custom');
    const g = groupMap.get(id) || { id, points: 0, hits: 0, signals: 0 };
    g.points += num(s.points);
    g.hits += num(s.hits);
    g.signals += 1;
    groupMap.set(id, g);
  }
  const groups = [...groupMap.values()]
    .map((g) => ({ ...g, label: GROUP_LABEL[g.id] || g.id }))
    .sort((a, b) => b.points - a.points || b.hits - a.hits || a.label.localeCompare(b.label));
  const maxGroupPoints = groups.reduce((m, g) => Math.max(m, g.points), 0) || 1;

  // Rule coverage (used when there are no signals to break down).
  const coverageMap = new Map();
  for (const r of catalog) {
    const id = String(r.group ?? 'custom');
    coverageMap.set(id, (coverageMap.get(id) || 0) + 1);
  }
  const coverage = [...coverageMap.entries()]
    .map(([id, count]) => ({ id, label: GROUP_LABEL[id] || id, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  // ---- meta strip
  const metaCells = [
    ['Target', esc(report.target ?? '')],
    ['Files scanned', String(filesScanned)],
    ['Rules evaluated', String(rulesEvaluated)],
    ['Threshold', String(thresholdNum)],
    ['Duration', `${durationMs} ms`],
  ];
  if (baseline.enabled && num(baseline.ignored) > 0) {
    metaCells.push(['Baseline', `${num(baseline.ignored)} baselined hit${num(baseline.ignored) === 1 ? '' : 's'} ignored`]);
  }
  if (baseline.written) {
    metaCells.push(['Baseline', `written: ${num(baseline.written.hits)} fingerprint${num(baseline.written.hits) === 1 ? '' : 's'} → ${esc(baseline.written.file ?? '')}`]);
  }
  const metaHtml = metaCells
    .map(([k, v]) => `<div class="cell"><dt>${esc(k)}</dt><dd>${v}</dd></div>`)
    .join('');

  // ---- sidebar + mobile tabs
  const navItems = [{ id: 'overview', label: 'Overview', icon: ICON.overview }];
  if (hasSignals) navItems.push({ id: 'signals', label: 'Signals', count: totalSignals, icon: ICON.signals });
  if (hasFixes) navItems.push({ id: 'fixes', label: 'Fix order', count: fixes.length, icon: ICON.fixes });

  const navLinksHtml = navItems
    .map((n, i) => `<a href="#${n.id}" data-nav="${n.id}"${i === 0 ? ' aria-current="true"' : ''}>${n.icon}<span>${esc(n.label)}</span>${n.count !== undefined ? `<span class="nav-count">${n.count}</span>` : ''}</a>`)
    .join('');

  const sideGroupsHtml = hasSignals
    ? `<div class="side-groups js-only">
        <p class="side-label" id="groups-label">Filter by group</p>
        <div class="group-list" role="group" aria-labelledby="groups-label">
          <span class="group-pill" aria-hidden="true"></span>
          <button type="button" class="group-btn" data-group="all" data-side-filter="true" aria-pressed="true"><i class="dot dot-all" aria-hidden="true"></i><span class="g-name">All signals</span><span class="g-pts">${totalSignals}</span></button>
          ${groups.map((g) => `<button type="button" class="group-btn" data-group="${esc(g.id)}" data-side-filter="true" aria-pressed="false"><i class="dot ${groupClass(g.id)}" aria-hidden="true"></i><span class="g-name">${esc(g.label)}</span><span class="g-pts">${g.points} pts</span></button>`).join('')}
        </div>
      </div>`
    : '';

  const copyIcons = `${ICON.copy.replace('<svg', '<svg class="ico ico-copy"')}${ICON.check.replace('<svg', '<svg class="ico ico-check"')}`;

  const tabsHtml = navItems
    .map((n, i) => `<button type="button" class="tab" data-tab="${n.id}" aria-label="${esc(n.label === 'Fix order' ? 'Fixes' : n.label)}"${i === 0 ? ' aria-current="true"' : ''}>${n.icon}<span class="tab-label">${esc(n.id === 'fixes' ? 'Fixes' : n.label)}</span></button>`)
    .join('');

  // ---- overview: grade card breakdown
  let breakdownHtml;
  if (groups.length) {
    const bars = groups
      .map((g) => {
        const pct = Math.max(0, Math.min(100, (g.points / maxGroupPoints) * 100));
        return `<li class="bar-row ${groupClass(g.id)}"><span class="bar-label"><i class="dot" aria-hidden="true"></i>${esc(g.label)}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="--w:${pct.toFixed(1)}%"></span></span><span class="bar-val">${g.points}<span> pts</span></span></li>`;
      })
      .join('');
    breakdownHtml = `<p class="card-label">Points by group</p><ul class="bars">${bars}</ul>`;
  } else {
    const list = coverage.length
      ? `<div class="coverage-tags">${coverage.map((c) => `<span class="tag"><i class="dot ${groupClass(c.id)}" aria-hidden="true"></i>${esc(c.label)} · ${c.count}</span>`).join('')}</div>`
      : '';
    breakdownHtml = `<p class="card-label">Checks run</p><p class="coverage-line">${rulesEvaluated} rule${rulesEvaluated === 1 ? '' : 's'} evaluated${coverage.length ? ` across ${coverage.length} group${coverage.length === 1 ? '' : 's'}` : ''} on ${filesScanned} file${filesScanned === 1 ? '' : 's'}.</p>${list}`;
  }

  const cleanText = baseline.enabled && num(baseline.ignored) > 0
    ? 'No new slop signals outside the baseline. Nothing regressed.'
    : 'No slop signals found. This UI has its own face.';
  const cleanSub = baseline.enabled && num(baseline.ignored) > 0
    ? `${num(baseline.ignored)} baselined hit${num(baseline.ignored) === 1 ? '' : 's'} ignored. ${rulesEvaluated} rules ran on ${filesScanned} file${filesScanned === 1 ? '' : 's'}.`
    : `All ${rulesEvaluated} rule${rulesEvaluated === 1 ? '' : 's'} returned zero hits across ${filesScanned} scanned file${filesScanned === 1 ? '' : 's'}.`;
  const cleanPanelHtml = hasSignals
    ? ''
    : `<div class="clean-panel card" data-reveal data-reveal-delay="160">
        <div class="clean-mark" aria-hidden="true">${ICON.check}</div>
        <div>
          <p class="clean">${esc(cleanText)}</p>
          <p class="clean-sub">${esc(cleanSub)}</p>
        </div>
      </div>`;

  const overviewHtml = `<section class="section" id="overview" data-section aria-labelledby="overview-title">
  <h2 class="sr-only" id="overview-title">Overview</h2>
  <div class="hero">
    <div class="hero-main" data-reveal>
      <p class="kicker">Slop score</p>
      <p class="score" id="score" role="img" aria-label="Slop score ${scoreNum} out of 100"><span class="score-num" id="score-num" aria-hidden="true">${scoreNum}</span><span class="score-max" aria-hidden="true">/ 100</span></p>
      <div class="verdict-row">
        <span class="verdict-chip">${pass ? ICON.pass : ICON.fail}${pass ? 'PASS' : 'FAIL'}</span>
        <span class="verdict-note">${scoreNum} against a threshold of ${thresholdNum}</span>
      </div>
      <div class="meter-wrap">
        <div class="meter" role="img" aria-label="Score meter: ${scoreNum} out of 100, threshold at ${thresholdNum}">
          <span class="meter-fill" id="meter-fill" style="--w:${scoreNum}%"></span>
          <span class="meter-mark" style="left:${thresholdNum}%" aria-hidden="true"></span>
        </div>
        <div class="meter-legend" aria-hidden="true"><span>0</span><span>Threshold ${thresholdNum}</span><span>100</span></div>
      </div>
    </div>
    <aside class="grade-card card" aria-label="Grade and breakdown" data-reveal data-reveal-delay="70">
      <div class="grade-block">
        <div class="grade">${esc(report.grade)}</div>
        <div class="grade-copy">
          <p class="grade-title">${esc(report.gradeText ?? '')}</p>
          <p class="grade-sub">${pass ? `Passes below the threshold of ${thresholdNum}` : `Fails at or above the threshold of ${thresholdNum}`}</p>
        </div>
      </div>
      <div class="card-rule" aria-hidden="true"></div>
      ${breakdownHtml}
    </aside>
  </div>
  <dl class="meta" data-reveal data-reveal-delay="120">${metaHtml}</dl>
  ${cleanPanelHtml}
</section>`;

  // ---- signals
  const rowsHtml = signals
    .map((r, i) => {
      const grp = String(r.group ?? 'custom');
      const hits = num(r.hits);
      const counted = num(r.counted, hits);
      const weight = num(r.weight);
      const cap = num(r.cap);
      const points = num(r.points);
      const locs = Array.isArray(r.locations) ? r.locations : [];
      const calcText = hits > counted
        ? `${hits} hits · counted ${counted} × weight ${weight} · cap ${cap}`
        : `${hits} hit${hits === 1 ? '' : 's'} · counted ${counted} × weight ${weight}`;

      const locHtml = locs
        .map((l, j) => {
          const extra = j >= LOC_VISIBLE;
          const note = l.note ? `<span class="loc-note">${esc(l.note)}</span>` : '';
          const code = l.snippet ? `<code class="loc-code">${esc(l.snippet)}</code>` : '';
          return `<li class="${extra ? 'loc extra' : 'loc'}"${extra ? ' hidden' : ''}><span class="loc-ref">${esc(l.file)}:${num(l.line)}</span>${code}${note}</li>`;
        })
        .join('');

      const hiddenLocs = Math.max(locs.length - LOC_VISIBLE, 0);
      const hiddenHits = Math.max(hits - locs.length, 0);
      const moreHits = hiddenHits > 0
        ? `<li class="more${hiddenLocs > 0 ? ' extra' : ''}"${hiddenLocs > 0 ? ' hidden' : ''}>+${hiddenHits} more hit${hiddenHits === 1 ? '' : 's'} without a listed location</li>`
        : '';
      const evHtml = locHtml || moreHits
        ? `<div class="sig-ev"><ul class="ev" id="ev-${i}">${locHtml}${moreHits}</ul>${hiddenLocs > 0 ? (() => {
            const label = `Show ${hiddenLocs} more location${hiddenLocs === 1 ? '' : 's'}`;
            return `<button type="button" class="disclose js-only" aria-expanded="false" aria-controls="ev-${i}" data-label-closed="${esc(label)}" data-label-open="Show fewer"><span class="disclose-label">${esc(label)}</span>${ICON.chevron}</button>`;
          })() : ''}</div>`
        : '';

      return `<li class="signal" data-group="${esc(grp)}">
        <div class="sig-top">
          <div class="sig-heading">
            <h3 class="sig-title">${esc(r.title ?? r.id ?? '')}</h3>
            <span class="sig-id">${esc(r.id ?? '')}</span>
          </div>
          <span class="sig-points"><b>${points}</b><span>pts</span></span>
        </div>
        <div class="sig-meta">
          <span class="chip"><i class="dot ${groupClass(grp)}" aria-hidden="true"></i>${esc(GROUP_LABEL[grp] || grp)}</span>
          <span class="sig-calc">${esc(calcText)}</span>
        </div>
        <p class="sig-tip">${esc(r.tip ?? '')}</p>
        ${evHtml}
      </li>`;
    })
    .join('\n');

  const chipsHtml = groups
    .map((g) => `<button type="button" class="chip-btn" data-group="${esc(g.id)}" aria-pressed="false"><i class="dot ${groupClass(g.id)}" aria-hidden="true"></i>${esc(g.label)} <span class="g-pts">${g.points} pts</span></button>`)
    .join('');

  const signalsHtml = hasSignals
    ? `<section class="section" id="signals" data-section aria-labelledby="signals-title">
  <div class="sec-head" data-reveal>
    <div>
      <h2 id="signals-title">Signals</h2>
      <p class="sec-sub" id="result-count" aria-live="polite">Showing ${totalSignals} of ${totalSignals} signal${totalSignals === 1 ? '' : 's'}</p>
    </div>
    <div class="sec-tools">
      <button type="button" class="btn btn-quiet js-only" data-clear hidden>Clear filters</button>
    </div>
  </div>
  <div class="chip-row js-only" role="group" aria-label="Filter signals by group">
    <button type="button" class="chip-btn" data-group="all" aria-pressed="true">All <span class="g-pts">${totalSignals}</span></button>
    ${chipsHtml}
  </div>
  <div class="search-row js-only" role="search">
    <label class="sr-only" for="signal-search">Search signals</label>
    <div class="search">
      ${ICON.search}
      <input id="signal-search" type="search" placeholder="Search title, rule, file or snippet" autocomplete="off" spellcheck="false">
      <kbd aria-hidden="true">/</kbd>
      <button type="button" class="search-clear js-only" id="search-clear" aria-label="Clear search" hidden>${ICON.close}</button>
    </div>
  </div>
  <ul class="signals-card" id="signal-list" data-reveal>${rowsHtml}</ul>
  <div class="empty-filter card" id="no-match" hidden>
    <p>No signals match this filter.</p>
    <button type="button" class="btn" data-clear>Reset filters</button>
  </div>
</section>`
    : '';

  // ---- fixes
  const fixesHtml = hasFixes
    ? `<section class="section" id="fixes" data-section aria-labelledby="fixes-title">
  <div class="sec-head" data-reveal>
    <div>
      <h2 id="fixes-title">Fix in this order</h2>
      <p class="sec-sub">Rules with the most points, highest first.</p>
    </div>
    <div class="sec-tools copy-wrap">
      <span class="copy-status" id="copy-status" role="status" aria-live="polite"></span>
      <span class="copy-toast" id="copy-toast" aria-hidden="true"></span>
      <button type="button" class="btn js-only" id="copy-fixes">${copyIcons}<span class="btn-label">Copy list</span></button>
    </div>
  </div>
  <ol class="fixes-card" id="fixes-list" data-reveal>${fixes
    .map((f, i) => `<li class="fix-item"><span class="fix-num">${String(i + 1).padStart(2, '0')}</span><div class="fix-body"><p class="fix-tip">${esc(f.tip ?? '')}</p><span class="fix-id">${esc(f.id ?? '')}</span></div></li>`)
    .join('')}</ol>
</section>`
    : '';

  const sidebarHtml = `<aside class="sidebar glass" aria-label="Report navigation">
  <div class="side-head">
    <p class="brand-mark">slopsniff<b>.</b></p>
    <span class="version-chip">v${esc(report.version ?? '')}</span>
  </div>
  <nav class="nav" aria-label="Report sections">
    <span class="nav-pill" aria-hidden="true"></span>
    ${navLinksHtml}
  </nav>
  ${sideGroupsHtml}
  <div class="side-foot">
    <span>${filesScanned} file${filesScanned === 1 ? '' : 's'} · ${rulesEvaluated} rules</span>
    <span>${durationMs} ms · threshold ${thresholdNum}</span>
  </div>
</aside>`;

  const tabbarHtml = navItems.length > 1
    ? `<nav class="tabbar glass" aria-label="Report sections"><span class="tab-pill" aria-hidden="true"></span>${tabsHtml}</nav>`
    : '';

  const sheetBarHtml = navItems.length > 1
    ? `<div class="sheet-bar js-only" id="sheet-bar" data-stuck="false" aria-hidden="true"><div class="sheet-bar-in"><span class="sheet-bar-title" id="sheet-bar-title">${esc(navItems[0].label)}</span></div><span class="sheet-bar-fill" id="sheet-progress"></span></div>`
    : '';

  return `<!doctype html>
<html lang="en" data-theme="light" data-verdict="${pass ? 'pass' : 'fail'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>slopsniff report — ${scoreNum}/100 (Grade ${esc(report.grade)})</title>
<style>${HTML_CSS}</style>
<script>(function(){var r=document.documentElement;r.classList.add('js');var t='auto';try{var s=localStorage.getItem('slopsniff.report.theme');if(s==='light'||s==='dark')t=s;}catch(e){}var d=t;if(t==='auto'){try{d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}catch(e){d='light';}}r.setAttribute('data-theme',d);r.setAttribute('data-theme-pref',t);})();</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to report</a>
<div class="window" id="window" role="group" aria-label="slopsniff audit report">
  <div class="desk" aria-hidden="true"></div>
  <header class="topbar glass" id="topbar">
    <div class="traffic js-only" role="group" aria-label="Window controls">
      <button type="button" class="light" data-win="close" data-glyph="×" aria-label="Close report" title="Close"></button>
      <button type="button" class="light" data-win="min" data-glyph="−" aria-label="Minimize report" title="Minimize"></button>
      <button type="button" class="light" data-win="zoom" data-glyph="+" aria-label="Zoom report" aria-pressed="false" title="Zoom"></button>
    </div>
    <p class="win-title"><span class="brand">slopsniff<b>.</b></span><span class="sep"> / </span><span class="sub">Audit report</span></p>
    <fieldset class="segmented js-only">
      <legend>Appearance</legend>
      <input type="radio" name="appearance" id="app-auto" value="auto" checked>
      <input type="radio" name="appearance" id="app-light" value="light">
      <input type="radio" name="appearance" id="app-dark" value="dark">
      <span class="seg-thumb" aria-hidden="true"></span>
      <label for="app-auto" title="Follow the system appearance">Auto</label>
      <label for="app-light" title="Light appearance">Light</label>
      <label for="app-dark" title="Dark appearance">Dark</label>
    </fieldset>
  </header>
  ${sidebarHtml}
  <main class="scroller" id="main" tabindex="0" aria-label="Report content">
    <div class="scroll-edge" aria-hidden="true"></div>
    <div class="sheet">
      ${sheetBarHtml}
      <div class="sheet-inner">
        ${overviewHtml}
        ${signalsHtml}
        ${fixesHtml}
        <footer class="foot" data-reveal>
          <span>slopsniff v${esc(report.version ?? '')} — static UI slop audit</span>
          <span>raw ${rawPoints} pts · score = 100 × (1 − e^(−raw / divisor))</span>
        </footer>
      </div>
    </div>
  </main>
  ${tabbarHtml}
  <button type="button" class="mini" id="mini" hidden aria-label="Restore report window">
    <i class="dot" aria-hidden="true"></i>
    <span class="mini-title">slopsniff report</span>
    <span class="mini-score">${scoreNum}/100 · ${esc(report.grade)}</span>
    ${ICON.up}
  </button>
</div>
<div class="reopen-wrap" id="reopen-wrap" hidden>
  <button type="button" class="reopen" id="reopen"><i class="dot" aria-hidden="true"></i><span>Reopen report</span><span class="reopen-score">${scoreNum}/100 · ${esc(report.grade)}</span></button>
</div>
<script>${HTML_JS}</script>
</body>
</html>
`;
}
