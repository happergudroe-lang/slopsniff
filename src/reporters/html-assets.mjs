/**
 * Styles and behaviour embedded into the self-contained HTML report.
 *
 * Design basis (all public Apple guidance, no assets or code copied):
 * - HIG Materials + WWDC25 session 219 "Meet Liquid Glass": live backdrop blur is kept
 *   for the navigation chrome (toolbar, sidebar, mobile dock, sticky bar, capsules).
 *   Content panels use a frosted finish built from translucency, a specular tint, a
 *   perimeter rim and depth over a fixed ambient wash; no per-panel backdrop-filter,
 *   because blurring an already smooth wash changes no pixels but costs frames.
 * - HIG Motion + WWDC18 session 803 "Designing Fluid Interfaces": short, purposeful,
 *   interruptible motion; respond on press; reduce motion means cross-fade or instant.
 * - HIG Accessibility: Reduce Motion, Reduce Transparency, Increase Contrast, WCAG AA
 *   contrast, colour is never the only carrier of meaning.
 *
 * The CSS is written with design tokens on purpose: radii, blur, shadows and easing
 * live in custom properties so the same report can pass slopsniff's own audit.
 */

export const HTML_CSS = `
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { height: 100%; }
html { -webkit-text-size-adjust: 100%; }
:root {
  color-scheme: light;
  --sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI Variable Display", "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, "Liberation Mono", monospace;
  --r-window: 30px; --r-glass: 30px; --r-panel: 0px; --r-card: 28px; --r-control: 12px; --r-chip: 12px; --r-full: 999px;
  --r-tabbar: 30px; --r-tab: 24px; --r-mini: 24px; --r-key: 8px; --r-window-sm: 0px; --r-glass-sm: 0px;
  --r-seg: 999px; --r-seg-thumb: 999px; --r-search: 999px;
  --side-w: 232px; --rail: var(--side-w); --bar-h: 52px; --nav-h: 34px; --crumb-h: 32px;
  --spring: cubic-bezier(0.32, 0.72, 0, 1);
  --spring-pop: cubic-bezier(0.34, 1.3, 0.5, 1);
  --ink: #1d1d1f; --ink-2: #45454a; --ink-3: #4e4e53;
  --card: #ffffff; --card-2: #f2f2f4; --code-bg: rgba(255, 255, 255, 0.62);
  --sheet: #edeff7; --sheet-solid: #edeff7;
  --hairline: rgba(0, 0, 0, 0.1); --hairline-strong: rgba(0, 0, 0, 0.2);
  --accent: #0066cc; --accent-soft: rgba(0, 102, 204, 0.1);
  --tone: #d70015; --tone-soft: rgba(215, 0, 21, 0.07); --tone-ring: rgba(215, 0, 21, 0.24);
  --fill-track: rgba(0, 0, 0, 0.06); --fill-hover: rgba(0, 0, 0, 0.045); --fill-selected: rgba(0, 0, 0, 0.075);
  --row-hover: rgba(0, 0, 0, 0.03);
  --glass-bg: rgba(250, 250, 253, 0.56); --glass-solid: #eef0f5;
  --glass-tint: linear-gradient(180deg, rgba(255, 255, 255, 0.46) 0%, rgba(255, 255, 255, 0.2) 46%, rgba(255, 255, 255, 0.12) 100%);
  --glass-border: rgba(255, 255, 255, 0.6); --glass-rim: rgba(255, 255, 255, 0.95); --glass-rim-bottom: rgba(0, 0, 0, 0.07);
  --glass-blur: blur(36px) saturate(2.05);
  --glass-shadow: 0 18px 44px -14px rgba(18, 28, 58, 0.34), 0 5px 14px -5px rgba(18, 28, 58, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.75);
  --sheen: rgba(255, 255, 255, 0.72);
  --ink-glass-2: #3c3c41; --ink-glass-3: #4a4a50;
  --wash-1: rgba(98, 166, 255, 0.58); --wash-2: rgba(255, 150, 128, 0.52); --wash-3: rgba(72, 214, 190, 0.52); --wash-4: rgba(158, 132, 255, 0.58);
  --panel-bg: rgba(255, 255, 255, 0.36);
  --panel-tint: linear-gradient(150deg, rgba(255, 255, 255, 0.86) 0%, rgba(255, 255, 255, 0.4) 9%, rgba(255, 255, 255, 0.1) 27%, rgba(255, 255, 255, 0) 46%), linear-gradient(118deg, rgba(255, 255, 255, 0) 55%, rgba(255, 255, 255, 0.22) 63%, rgba(255, 255, 255, 0) 73%), linear-gradient(0deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 13%);
  --panel-rim: rgba(255, 255, 255, 0.98); --panel-edge: rgba(255, 255, 255, 0.68);
  --panel-shadow: 0 14px 32px -16px rgba(20, 35, 80, 0.34), 0 5px 12px -7px rgba(20, 35, 80, 0.16), 0 1px 2px rgba(20, 35, 80, 0.07), inset 0 1.5px 0 var(--panel-rim), inset 0 0 0 0.75px var(--panel-edge), inset 0 -1px 0 rgba(0, 0, 0, 0.05);
  --control-bg: rgba(255, 255, 255, 0.5); --control-border: rgba(0, 0, 0, 0.08);
  --field-bg: rgba(255, 255, 255, 0.42); --field-bg-focus: rgba(255, 255, 255, 0.94); --field-bg-solid: #ececf1;
  --sheetbar-bg: rgba(246, 247, 251, 0.74); --sheetbar-blur: blur(22px) saturate(1.6);
  --toast-bg: rgba(29, 29, 31, 0.82);
  --sheet-blur: none;
  --sheet-shadow: none;
  --edge-blur: blur(7px); --edge-mask: linear-gradient(to bottom, #000 0%, transparent 100%);
  --card-shadow: 0 0.5px 1.5px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04);
  --input-shadow: inset 0 1px 2px rgba(20, 30, 60, 0.1), 0 1px 0 rgba(255, 255, 255, 0.65);
  --button-shadow: 0 2px 5px rgba(20, 30, 60, 0.16), 0 0.5px 1px rgba(20, 30, 60, 0.1), 0 0 0 0.5px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(0, 0, 0, 0.04);
  --chip-shadow: 0 2px 5px rgba(20, 30, 60, 0.14), 0 0 0 0.5px rgba(0, 0, 0, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  --seg-thumb: #ffffff;
  --btn-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(255, 255, 255, 0.52));
  --btn-bg-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.97), rgba(255, 255, 255, 0.68));
  --btn-bg-solid: linear-gradient(#ffffff, #f5f5f7);
  --seg-track: rgba(0, 0, 0, 0.055);
  --pill-bg: rgba(0, 0, 0, 0.085);
  --pill-ring: rgba(0, 0, 0, 0.06);
  --bar: #1d1d1f;
  --win-border: rgba(0, 0, 0, 0.2); --win-rim: rgba(255, 255, 255, 0.62);
  --win-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.2), 0 36px 84px -20px rgba(16, 24, 52, 0.46), 0 14px 32px -12px rgba(16, 24, 52, 0.24), 0 2px 6px rgba(0, 0, 0, 0.1);
  --desk: #d5dcf0; --wall-1: #7fb8ff; --wall-2: #ffbda8; --wall-3: #86e3d2; --wall-4: #d3dbf0; --wall-5: #b7a4ff;
  --focus-ring: #0071e3; --selection: rgba(0, 102, 204, 0.2);
  --scroll-thumb: rgba(0, 0, 0, 0.2);
  --c-close: #ff5f57; --c-min: #febc2e; --c-zoom: #28c840;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --ink: #f5f5f7; --ink-2: #cdcdd4; --ink-3: #b0b0b8;
  --card: #2c2c2e; --card-2: #3a3a3c; --code-bg: rgba(255, 255, 255, 0.1);
  --sheet: #1c1c1e; --sheet-solid: #1c1c1e;
  --hairline: rgba(255, 255, 255, 0.12); --hairline-strong: rgba(255, 255, 255, 0.24);
  --accent: #2997ff; --accent-soft: rgba(41, 151, 255, 0.16);
  --tone: #ff6961; --tone-soft: rgba(255, 105, 97, 0.12); --tone-ring: rgba(255, 105, 97, 0.3);
  --fill-track: rgba(255, 255, 255, 0.09); --fill-hover: rgba(255, 255, 255, 0.06); --fill-selected: rgba(255, 255, 255, 0.13);
  --row-hover: rgba(255, 255, 255, 0.03);
  --glass-bg: rgba(18, 18, 24, 0.6); --glass-solid: #1d1d21;
  --glass-tint: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.04) 46%, rgba(255, 255, 255, 0.06) 100%);
  --glass-border: rgba(255, 255, 255, 0.16); --glass-rim: rgba(255, 255, 255, 0.34); --glass-rim-bottom: rgba(0, 0, 0, 0.42);
  --glass-blur: blur(36px) saturate(1.7) brightness(0.86);
  --glass-shadow: 0 18px 46px -14px rgba(0, 0, 0, 0.72), 0 5px 14px -5px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2);
  --sheen: rgba(255, 255, 255, 0.18);
  --ink-glass-2: #dedee4; --ink-glass-3: #c8c8d0;
  --wash-1: rgba(40, 102, 248, 0.58); --wash-2: rgba(220, 64, 150, 0.42); --wash-3: rgba(14, 164, 158, 0.46); --wash-4: rgba(110, 64, 242, 0.52);
  --panel-bg: rgba(38, 38, 42, 0.46);
  --panel-tint: linear-gradient(150deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.09) 9%, rgba(255, 255, 255, 0.02) 27%, rgba(255, 255, 255, 0) 46%), linear-gradient(118deg, rgba(255, 255, 255, 0) 55%, rgba(255, 255, 255, 0.07) 63%, rgba(255, 255, 255, 0) 73%), linear-gradient(0deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0) 13%);
  --panel-rim: rgba(255, 255, 255, 0.3); --panel-edge: rgba(255, 255, 255, 0.14);
  --panel-shadow: 0 16px 34px -16px rgba(0, 0, 0, 0.78), 0 5px 12px -7px rgba(0, 0, 0, 0.5), 0 1px 2px rgba(0, 0, 0, 0.4), inset 0 1.5px 0 var(--panel-rim), inset 0 0 0 0.75px var(--panel-edge), inset 0 -1px 0 rgba(0, 0, 0, 0.32);
  --control-bg: rgba(255, 255, 255, 0.09); --control-border: rgba(255, 255, 255, 0.18);
  --field-bg: rgba(255, 255, 255, 0.08); --field-bg-focus: rgba(44, 44, 46, 0.92); --field-bg-solid: #2c2c2e;
  --sheetbar-bg: rgba(28, 28, 30, 0.76); --sheetbar-blur: blur(22px) saturate(1.6);
  --toast-bg: rgba(245, 245, 247, 0.86);
  --sheet-blur: none;
  --sheet-shadow: none;
  --card-shadow: 0 0.5px 1.5px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(0, 0, 0, 0.25);
  --input-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.45), 0 1px 0 rgba(255, 255, 255, 0.08);
  --button-shadow: 0 2px 6px rgba(0, 0, 0, 0.5), 0 0 0 0.5px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(0, 0, 0, 0.3);
  --chip-shadow: 0 2px 6px rgba(0, 0, 0, 0.45), 0 0 0 0.5px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2);
  --seg-thumb: #5a5a60;
  --btn-bg: linear-gradient(180deg, rgba(104, 104, 112, 0.66), rgba(64, 64, 70, 0.5));
  --btn-bg-hover: linear-gradient(180deg, rgba(124, 124, 134, 0.74), rgba(78, 78, 86, 0.6));
  --btn-bg-solid: linear-gradient(#4a4a4f, #3b3b40);
  --seg-track: rgba(0, 0, 0, 0.28);
  --pill-bg: rgba(255, 255, 255, 0.14);
  --pill-ring: rgba(255, 255, 255, 0.08);
  --bar: #f5f5f7;
  --win-border: rgba(255, 255, 255, 0.16); --win-rim: rgba(255, 255, 255, 0.16);
  --win-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.7), 0 38px 88px -20px rgba(0, 0, 0, 0.86), 0 14px 32px -12px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.5);
  --desk: #0b1020; --wall-1: #1a50cc; --wall-2: #b3347c; --wall-3: #0e7d80; --wall-4: #0b1020; --wall-5: #5230c2;
  --focus-ring: #4297f5; --selection: rgba(41, 151, 255, 0.3);
  --scroll-thumb: rgba(255, 255, 255, 0.2);
}
:root[data-verdict="pass"] { --tone: #187440; --tone-soft: rgba(24, 116, 64, 0.09); --tone-ring: rgba(24, 116, 64, 0.26); }
:root[data-theme="dark"][data-verdict="pass"] { --tone: #30d158; --tone-soft: rgba(48, 209, 88, 0.12); --tone-ring: rgba(48, 209, 88, 0.3); }

body {
  margin: 0; height: 100vh; height: 100dvh; overflow: hidden;
  display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr);
  padding: 20px;
  font-family: var(--sans); font-size: 15px; line-height: 1.55; color: var(--ink);
  background:
    radial-gradient(52% 64% at 4% 8%, var(--wall-1) 0%, transparent 68%),
    radial-gradient(46% 58% at 98% 2%, var(--wall-2) 0%, transparent 66%),
    radial-gradient(52% 62% at 86% 100%, var(--wall-3) 0%, transparent 68%),
    radial-gradient(48% 60% at 14% 96%, var(--wall-5) 0%, transparent 70%),
    var(--wall-4);
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
}
body::before { content: none; }
body[data-win="min"] { padding-bottom: 10px; }
body[data-win="min"] .window { align-self: end; }
body[data-zoom="on"] { padding: 0; }
::selection { background: var(--selection); }
:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }

.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.skip-link { position: fixed; top: 10px; left: 10px; z-index: 100; padding: 10px 14px; border-radius: var(--r-control); background: var(--card); color: var(--ink); font-size: 13px; font-weight: 600; box-shadow: var(--glass-shadow); transform: translateY(-200%); transition: transform .2s var(--spring); }
.skip-link:focus { transform: none; }
html:not(.js) .js-only { display: none !important; }
html:not(.js) .ev .extra[hidden] { display: flex !important; }

/* ---------- window: a real macOS split view, toolbar full width, sidebar and sheet flush ---------- */
.window {
  position: relative; isolation: isolate; overflow: hidden; justify-self: center; align-self: center;
  width: min(1640px, 100%); height: min(1120px, 100%);
  border-radius: var(--r-window); border: 0.5px solid var(--win-border);
  background: transparent; box-shadow: var(--win-shadow);
}
.window[data-zoom="on"] { width: 100%; height: 100%; border-radius: 0; border-color: transparent; }
.window::after {
  content: ""; position: absolute; inset: 0; z-index: 40; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px var(--win-rim), inset 0 1px 0 rgba(255, 255, 255, 0.7), inset 0 -1px 0 rgba(0, 0, 0, 0.06);
}
.window[data-zoom="on"]::after, .window[data-window="min"]::after { display: none; }
.desk { display: none; }

: new theme grows out of the chosen control ---------- */
::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
::view-transition-old(root) { z-index: 1; }
::view-transition-new(root) { z-index: 2; }

/* ---------- liquid glass (navigation layer only) ---------- */
.glass {
  background: var(--glass-tint), var(--glass-bg);
  -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-rim), inset 0 -1px 0 var(--glass-rim-bottom);
}
.glass::before {
  content: ""; position: absolute; inset: 0; z-index: 0; border-radius: inherit; pointer-events: none;
  background: radial-gradient(280px circle at var(--lx, 50%) var(--ly, 2%), var(--sheen), transparent 72%);
  opacity: .85; transition: opacity .3s ease;
}
.glass > * { position: relative; z-index: 1; }

/* ---------- titlebar ---------- */
.topbar {
  position: absolute; z-index: 30; top: 0; left: 0; right: 0; height: var(--bar-h);
  display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 10px;
  align-content: center; padding: 0 12px 0 14px;
  border-radius: 0; border: 0; border-bottom: 0.5px solid var(--hairline);
  box-shadow: inset 0 1px 0 var(--glass-rim), inset 0 -1px 0 rgba(0, 0, 0, 0.04), 0 0.5px 2px rgba(0, 0, 0, 0.08);
  --ink-2: var(--ink-glass-2); --ink-3: var(--ink-glass-3);
}
.topbar > * { align-self: center; }
.traffic { display: grid; grid-auto-flow: column; justify-content: start; justify-self: start; }
.light { position: relative; width: 22px; height: 22px; padding: 0; border: 0; border-radius: var(--r-full); background: transparent; display: grid; place-content: center; cursor: pointer; color: transparent; }
.light::before {
  content: ""; grid-area: 1 / 1; width: 12px; height: 12px; border-radius: var(--r-full); background: var(--light-c, #999);
  box-shadow: inset 0 0 0 0.5px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 1px 1px rgba(0, 0, 0, 0.12);
  transition: filter .15s ease, transform .12s ease;
}
.light::after { content: attr(data-glyph); grid-area: 1 / 1; position: relative; font-size: 9px; font-weight: 800; line-height: 1; color: transparent; transition: color .15s ease; }
.light[data-win="close"] { --light-c: var(--c-close); }
.light[data-win="min"] { --light-c: var(--c-min); }
.light[data-win="zoom"] { --light-c: var(--c-zoom); }
.traffic:hover .light::after, .light:focus-visible::after { color: rgba(52, 20, 8, 0.62); }
.light:hover::before { filter: brightness(1.06) saturate(1.1); }
.light:active::before { transform: scale(0.88); filter: brightness(0.9); }
.win-title { justify-self: center; text-align: center; margin: 0; min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; letter-spacing: -0.005em; color: var(--ink); }
.win-title b { color: var(--ink-3); font-weight: 600; }
.win-title .sep { color: var(--ink-3); font-weight: 400; }
.win-title .sub { color: var(--ink-3); font-weight: 400; }

.segmented {
  position: relative; display: grid; grid-template-columns: 1fr 1fr 1fr; min-width: 0; padding: 2px; margin: 0;
  border: 0; border-radius: var(--r-seg); background: var(--seg-track); box-shadow: inset 0 0.5px 1.5px rgba(0, 0, 0, 0.1); justify-self: end;
}
.segmented input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
.segmented legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.seg-thumb {
  position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / 3); border-radius: var(--r-seg-thumb); pointer-events: none;
  background: var(--seg-thumb); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16), 0 0 0 0.5px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transition: transform .34s var(--spring-pop);
}
.segmented label { position: relative; z-index: 1; display: grid; place-content: center; height: 26px; padding: 0 11px; font-size: 12px; font-weight: 500; color: var(--ink-2); border-radius: var(--r-seg-thumb); cursor: pointer; user-select: none; -webkit-user-select: none; transition: color .18s ease; }
#app-auto:checked ~ .seg-thumb { transform: translateX(0); }
#app-light:checked ~ .seg-thumb { transform: translateX(100%); }
#app-dark:checked ~ .seg-thumb { transform: translateX(200%); }
#app-auto:checked ~ label[for="app-auto"], #app-light:checked ~ label[for="app-light"], #app-dark:checked ~ label[for="app-dark"] { color: var(--ink); font-weight: 600; }
#app-auto:focus-visible ~ label[for="app-auto"], #app-light:focus-visible ~ label[for="app-light"], #app-dark:focus-visible ~ label[for="app-dark"] { outline: 2px solid var(--focus-ring); outline-offset: 1px; }

/* ---------- sidebar: full-height column under the toolbar ---------- */
.sidebar {
  position: absolute; z-index: 20; top: var(--bar-h); left: 0; bottom: 0; width: var(--side-w);
  border-radius: 0; padding: 12px 10px 10px; overflow: hidden;
  display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto;
  border: 0; border-right: 0.5px solid var(--hairline); box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.34);
  --ink-2: var(--ink-glass-2); --ink-3: var(--ink-glass-3);
}
.side-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-content: center; padding: 2px 8px 12px; }
.brand-mark { margin: 0; font-size: 17px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; color: var(--ink); }
.brand-mark b { color: var(--ink-3); font-weight: 600; }
.version-chip { align-self: center; font-size: 11px; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--ink-3); padding: 0; border-radius: 0; background: none; border: 0; white-space: nowrap; }
.nav { position: relative; display: grid; margin: 0; }
.nav-pill { position: absolute; top: 0; left: 0; right: 0; height: 34px; border-radius: var(--r-control); background: var(--pill-bg); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0.5px 1.5px var(--pill-ring); pointer-events: none; transform-origin: 50% 50%; will-change: transform; }
.nav a { position: relative; z-index: 1; display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; gap: 8px; align-content: center; height: var(--nav-h); padding: 0 8px; border-radius: var(--r-control); color: var(--ink-2); font-size: 13.5px; font-weight: 400; text-decoration: none; transition: background-color .16s ease, color .16s ease; }
.nav a > * { align-self: center; }
.nav a svg { width: 16px; height: 16px; }
.nav a:hover { background: var(--fill-hover); color: var(--ink); }
.nav a[aria-current="true"] { color: var(--ink); font-weight: 500; }
.nav a[aria-current="true"]:hover { background: transparent; }
.nav-count { font-size: 12px; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--ink-3); background: none; border-radius: 0; padding: 0; }
.side-groups { min-height: 0; overflow-y: auto; scrollbar-width: none; margin-top: 2px; }
.side-groups::-webkit-scrollbar { display: none; }
.side-label { margin: 16px 8px 4px; font-size: 11.5px; font-weight: 600; letter-spacing: 0; color: var(--ink-3); }
.group-list { position: relative; display: grid; gap: 0; }
.group-pill { position: absolute; left: 0; right: 0; top: 0; height: 32px; border-radius: var(--r-control); background: var(--pill-bg); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0.5px 1.5px var(--pill-ring); pointer-events: none; opacity: 0; transform-origin: 50% 50%; will-change: transform, opacity; }
.group-list[data-pill="on"] .group-pill { opacity: 1; }
.group-list[data-pill="on"] .group-btn[aria-pressed="true"] { background: transparent; box-shadow: none; }
.group-btn { position: relative; z-index: 1; width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-content: center; height: 32px; padding: 0 8px; border: 0; border-radius: var(--r-control); background: transparent; color: var(--ink-2); font: inherit; font-size: 13px; font-weight: 400; text-align: left; cursor: pointer; transition: background-color .15s ease, color .15s ease, transform .12s ease; }
.group-btn:active { transform: scale(0.985); }
.group-btn > * { align-self: center; }
.group-btn:hover { background: var(--fill-hover); color: var(--ink); }
.group-btn[aria-pressed="true"] { background: var(--pill-bg); color: var(--ink); font-weight: 500; }
.g-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.g-pts { font-size: 11.5px; font-weight: 400; color: var(--ink-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
.side-foot { margin-top: 8px; align-self: end; padding: 10px 8px 2px; border-top: 1px solid var(--hairline); display: grid; gap: 2px; font-size: 11px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.side-foot span { overflow-wrap: anywhere; }

/* ---------- content sheet: flush surface, no inner frame ---------- */
.scroller {
  position: absolute; z-index: 1; top: var(--bar-h); left: var(--rail); right: 0; bottom: 0;
  border-radius: 0; overflow-y: auto; overflow-x: hidden;
  background:
    radial-gradient(58% 70% at 4% 2%, var(--wash-1) 0%, transparent 72%),
    radial-gradient(54% 64% at 98% 0%, var(--wash-2) 0%, transparent 72%),
    radial-gradient(58% 68% at 94% 100%, var(--wash-3) 0%, transparent 74%),
    radial-gradient(54% 68% at 6% 98%, var(--wash-4) 0%, transparent 74%),
    var(--sheet-solid);
  outline: none; overscroll-behavior: contain;
  scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent;
}
.scroller:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: -2px; }
.scroller::-webkit-scrollbar { width: 10px; }
.scroller::-webkit-scrollbar-thumb { background: var(--scroll-thumb); border-radius: var(--r-full); border: 3px solid transparent; background-clip: content-box; }
.scroller::-webkit-scrollbar-track { background: transparent; }
.scroll-edge { display: none; }
.sheet { padding: 30px 40px 48px; }
.sheet-bar {
  position: sticky; top: 0; z-index: 8; height: var(--crumb-h); margin: -30px 0 30px;
  display: grid; grid-template-columns: minmax(0, 1fr); padding: 0 max(0px, calc((100% - 1020px) / 2));
  background: transparent; box-shadow: none; pointer-events: none;
  transition: background-color .22s ease, box-shadow .22s ease;
}
.sheet-bar-in { display: grid; grid-template-columns: minmax(0, 1fr); height: 100%; min-width: 0; }
.sheet-bar-title { justify-self: center; align-self: center; font-size: 13px; font-weight: 600; letter-spacing: -0.005em; line-height: 1.2; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; transform: translateY(3px); transition: opacity .2s ease, transform .3s var(--spring); }
.sheet-bar[data-stuck="true"] { background: var(--sheetbar-bg); -webkit-backdrop-filter: var(--sheetbar-blur); backdrop-filter: var(--sheetbar-blur); box-shadow: inset 0 -0.5px 0 var(--hairline-strong), 0 1px 3px rgba(0, 0, 0, 0.04); }
.sheet-bar[data-stuck="true"] .sheet-bar-title { opacity: 1; transform: none; }
.sheet-bar-fill { position: absolute; left: 0; right: 0; bottom: 0; height: 1px; border-radius: 0; background: var(--ink); transform-origin: 0 50%; transform: scaleX(0); opacity: 0; transition: opacity .2s ease; will-change: transform; pointer-events: none; }
.sheet-bar[data-stuck="true"] .sheet-bar-fill { opacity: .45; }
.sheet-inner { width: 100%; max-width: 1020px; margin-inline: auto; display: grid; gap: 40px; }

/* ---------- typography & shared blocks ---------- */
h2 { margin: 0; font-size: 20px; line-height: 1.25; font-weight: 600; letter-spacing: -0.015em; color: var(--ink); }
h3 { margin: 0; }
p { margin: 0; }
.kicker, .card-label { margin: 0; font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--ink-3); }
.sec-sub { margin-top: 3px; font-size: 13px; color: var(--ink-3); }
.section { display: grid; gap: 12px; min-width: 0; scroll-margin-top: 16px; }
.card, .meta, .signals-card, .fixes-card {
  background: var(--panel-tint), var(--panel-bg);
  border: 0.5px solid var(--hairline); border-radius: var(--r-card);
  box-shadow: var(--panel-shadow);
}
.dot { display: inline-block; width: 8px; height: 8px; border-radius: var(--r-full); background: var(--dot, var(--ink-3)); flex: none; }

/* ---------- overview ---------- */
.hero { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.7fr); gap: 44px; align-content: start; }
.hero-main { display: grid; align-content: start; min-width: 0; }
.score { margin: 4px 0 0; display: grid; grid-auto-flow: column; justify-content: start; align-items: baseline; column-gap: 7px; font-size: clamp(52px, 5.2vw, 72px); font-weight: 600; line-height: 1; letter-spacing: -0.035em; font-variant-numeric: tabular-nums; color: var(--ink); }
.score-max { font-size: 15px; font-weight: 500; letter-spacing: 0; color: var(--ink-3); }
.verdict-row { display: flex; flex-wrap: wrap; gap: 6px 10px; margin-top: 12px; }
.verdict-row > * { align-self: center; }
.verdict-chip { display: inline-grid; grid-auto-flow: column; gap: 5px; align-content: center; justify-content: start; height: 22px; padding: 0; color: var(--tone); font-size: 13px; font-weight: 600; letter-spacing: 0; }
.verdict-chip svg { width: 15px; height: 15px; }
.verdict-note { font-size: 13px; color: var(--ink-3); }
.meter-wrap { margin-top: 16px; max-width: 500px; }
.meter { position: relative; height: 5px; border-radius: 3px; background: var(--fill-track); box-shadow: none; }
.meter-fill { display: block; height: 100%; width: var(--w, 0%); max-width: 100%; border-radius: inherit; background: var(--tone); transform-origin: 0 50%; }
.meter-mark { position: absolute; top: -3px; bottom: -3px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--ink); opacity: .45; box-shadow: 0 0 0 2px var(--panel-edge); }
.meter-legend { display: flex; justify-content: space-between; gap: 12px; margin-top: 7px; font-size: 11.5px; color: var(--ink-3); font-variant-numeric: tabular-nums; }

.grade-card { padding: 20px 22px 22px; display: grid; gap: 12px; align-content: start; min-width: 0; }
.grade-block { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-content: center; }
.grade-block > * { align-self: center; }
.grade { color: var(--tone); font-size: 34px; font-weight: 600; line-height: 1; letter-spacing: -0.03em; }
.grade-copy { display: grid; gap: 3px; min-width: 0; }
.grade-title { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.25; color: var(--ink); }
.grade-sub { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--ink-3); text-wrap: pretty; }
.card-rule { height: 1px; background: var(--hairline); }
.bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
.bar-row { display: grid; grid-template-columns: 78px minmax(0, 1fr) 52px; gap: 9px; font-size: 12.5px; }
.bar-row > * { align-self: center; }
.bar-label { color: var(--ink-2); font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar-track { height: 4px; border-radius: 2px; background: var(--fill-track); overflow: hidden; }
.bar-fill { display: block; height: 100%; width: var(--w, 0%); border-radius: inherit; background: var(--bar); opacity: .8; transform-origin: 0 50%; }
.bar-val { font-variant-numeric: tabular-nums; font-weight: 500; font-size: 12px; color: var(--ink); text-align: right; white-space: nowrap; }
.bar-val span { font-weight: 400; color: var(--ink-3); font-size: 11px; }
.coverage-line { font-size: 13px; line-height: 1.5; color: var(--ink-2); }
.coverage-tags { display: flex; flex-wrap: wrap; gap: 0; }
.tag { display: inline; font-size: 12px; font-weight: 400; color: var(--ink-2); white-space: nowrap; }
.tag + .tag::before { content: "  ·  "; color: var(--ink-3); white-space: pre; }

.meta { display: grid; margin: 0; padding: 0; overflow: hidden; }
.meta .cell { display: grid; grid-template-columns: minmax(0, 150px) minmax(0, 1fr); gap: 16px; align-items: baseline; padding: 11px 20px; background: transparent; min-width: 0; }
.meta .cell + .cell { border-top: 1px solid var(--hairline); }
.meta dt { margin: 0; font-size: 12.5px; font-weight: 400; letter-spacing: 0; color: var(--ink-2); }
.meta dd { margin: 0; font-size: 12.5px; font-weight: 500; color: var(--ink); overflow-wrap: anywhere; }

.clean-panel { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-content: start; padding: 22px 24px; }
.clean-mark { width: 36px; height: 36px; display: grid; place-content: center; border-radius: var(--r-full); color: var(--tone); }
.clean-mark svg { width: 20px; height: 20px; }
.clean { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.3; color: var(--ink); text-wrap: balance; }
.clean-sub { margin: 4px 0 0; font-size: 13px; line-height: 1.55; color: var(--ink-3); max-width: 64ch; }

/* ---------- signals ---------- */
.sec-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; align-content: end; }
.sec-tools { display: flex; flex-wrap: wrap; gap: 8px 10px; justify-content: end; }
.sec-tools > * { align-self: center; }
.btn { display: inline-grid; grid-auto-flow: column; gap: 6px; align-content: center; justify-content: center; height: 32px; padding: 0 15px; border: 0.5px solid var(--control-border); border-radius: var(--r-full); background: var(--btn-bg); color: var(--ink); font: inherit; font-size: 13px; font-weight: 500; letter-spacing: 0; cursor: pointer; box-shadow: var(--button-shadow); transition: background .16s ease, transform .12s ease, border-color .16s ease, box-shadow .16s ease; }
.btn:hover { background: var(--btn-bg-hover); }
.btn:active { transform: scale(0.97); box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.14); }
.btn svg { width: 13px; height: 13px; }
.btn-quiet { background: transparent; border-color: transparent; box-shadow: none; color: var(--accent); padding: 0 12px; }
.btn-quiet:hover { background: var(--accent-soft); }
.copy-wrap { position: relative; }
#copy-fixes { min-width: 86px; }
.btn .ico { width: 13px; height: 13px; transition: opacity .18s ease, transform .32s var(--spring-pop); }
.btn .ico-check { grid-area: 1 / 1; opacity: 0; transform: scale(0.4) rotate(-40deg); }
.btn.is-copied .ico-copy { opacity: 0; transform: scale(0.4) rotate(40deg); }
.btn.is-copied .ico-check { opacity: 1; transform: none; color: var(--accent); }
.copy-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.copy-toast { position: absolute; right: 0; bottom: calc(100% + 8px); z-index: 4; padding: 5px 11px; border-radius: var(--r-full); background: var(--toast-bg); color: var(--card); font-size: 11.5px; font-weight: 600; letter-spacing: -0.005em; white-space: nowrap; pointer-events: none; opacity: 0; transform: translateY(6px) scale(0.94); transform-origin: 100% 100%; transition: opacity .18s ease, transform .28s var(--spring-pop); }
.copy-toast:empty { display: none; }
.copy-toast.is-on { opacity: 1; transform: none; }

.chip-row { display: none; }
.chip-btn { display: inline-grid; grid-auto-flow: column; gap: 6px; align-content: center; justify-content: start; flex: 0 0 auto; height: 32px; padding: 0 14px; border-radius: var(--r-full); border: 0.5px solid var(--control-border); background: var(--control-bg); color: var(--ink-2); font: inherit; font-size: 13px; font-weight: 400; white-space: nowrap; cursor: pointer; box-shadow: var(--chip-shadow); transition: background-color .16s ease, color .16s ease, border-color .16s ease, transform .12s ease; }
.chip-btn:active { transform: scale(0.96); }
.chip-btn[aria-pressed="true"] { background: var(--ink); color: var(--card); border-color: transparent; box-shadow: var(--chip-shadow); font-weight: 500; }

.search { position: relative; display: grid; grid-template-columns: 16px minmax(0, 1fr) auto auto; gap: 7px; height: 36px; max-width: 420px; padding: 0 10px 0 14px; border-radius: var(--r-search); background: var(--field-bg); border: 0; box-shadow: var(--input-shadow); transition: background-color .16s ease, box-shadow .16s ease; }
.search > * { align-self: center; }
.search:focus-within { background: var(--field-bg-focus); box-shadow: 0 0 0 3px var(--accent-soft), inset 0 0 0 1px var(--accent); }
.search > svg { width: 14px; height: 14px; color: var(--ink-3); }
.search input { height: 34px; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 13.5px; -webkit-appearance: none; appearance: none; }
.search input::placeholder { color: var(--ink-3); opacity: 1; }
.search input::-webkit-search-cancel-button, .search input::-webkit-search-decoration { -webkit-appearance: none; display: none; }
.search kbd { display: none; }
.search-clear { width: 20px; height: 20px; display: grid; place-content: center; padding: 0; border: 0; border-radius: var(--r-full); background: transparent; color: var(--ink-3); cursor: pointer; transition: background-color .15s ease, color .15s ease; }
.search-clear:hover { background: var(--fill-track); color: var(--ink); }
.search-clear svg { width: 11px; height: 11px; }

.signals-card { list-style: none; margin: 0; padding: 0; overflow: hidden; }
.signal { padding: 16px 20px; border-top: 1px solid var(--hairline); transition: background-color .2s ease; }
.signal:first-child { border-top: 0; }
.signal:hover { background: var(--row-hover); }
.sig-top { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; align-content: start; }
.sig-heading { display: grid; gap: 3px; min-width: 0; }
.sig-title { font-size: 15px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; color: var(--ink); overflow-wrap: anywhere; }
.sig-id { font-family: var(--mono); font-size: 11px; color: var(--ink-3); overflow-wrap: anywhere; }
.sig-points { display: grid; grid-auto-flow: column; gap: 4px; align-content: start; align-items: baseline; white-space: nowrap; font-variant-numeric: tabular-nums; }
.sig-points b { font-size: 17px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.1; color: var(--ink); }
.sig-points span { font-size: 11px; font-weight: 400; color: var(--ink-3); }
.sig-meta { display: flex; flex-wrap: wrap; gap: 2px 6px; margin-top: 7px; }
.sig-meta > * { align-self: center; }
.chip { display: inline; font-size: 12px; font-weight: 500; color: var(--ink-2); white-space: nowrap; }
.sig-calc { font-size: 12px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.sig-tip { margin: 7px 0 0; font-size: 13.5px; line-height: 1.55; color: var(--ink-2); max-width: 76ch; text-wrap: pretty; }
.sig-ev { margin-top: 9px; }
.ev { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
.loc { display: flex; flex-wrap: wrap; gap: 2px 8px; align-content: start; font-family: var(--mono); font-size: 11px; line-height: 1.7; color: var(--ink-2); }
.loc-ref { color: var(--ink); font-weight: 600; overflow-wrap: anywhere; }
.loc-code { font-family: inherit; font-size: inherit; background: var(--code-bg); color: var(--ink); padding: 1px 6px; border-radius: var(--r-key); overflow-wrap: anywhere; max-width: 100%; }
.loc-note { color: var(--ink-3); overflow-wrap: anywhere; }
.ev .more { font-family: var(--sans); font-size: 12px; color: var(--ink-3); }
.disclose { display: inline-grid; grid-auto-flow: column; gap: 3px; align-content: center; justify-content: start; height: auto; margin-top: 8px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--accent); font: inherit; font-size: 13px; font-weight: 400; cursor: pointer; }
.disclose:hover { background: none; text-decoration: underline; }
.disclose svg { width: 12px; height: 12px; transition: transform .28s var(--spring-pop); }
.disclose[aria-expanded="true"] svg { transform: rotate(180deg); }
.empty-filter { display: grid; justify-items: start; gap: 12px; padding: 30px 24px; font-size: 14px; color: var(--ink-2); }
.empty-filter p { margin: 0; }

/* ---------- fix order ---------- */
.fixes-card { list-style: none; margin: 0; padding: 0; overflow: hidden; }
.fix-item { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 6px; padding: 16px 20px; border-top: 1px solid var(--hairline); align-content: start; }
.fix-item:first-child { border-top: 0; }
.fix-num { font-family: var(--mono); font-size: 11.5px; font-weight: 500; color: var(--ink-3); padding-top: 2px; font-variant-numeric: tabular-nums; }
.fix-body { display: grid; gap: 4px; min-width: 0; }
.fix-tip { margin: 0; font-size: 13.5px; line-height: 1.55; color: var(--ink); max-width: 76ch; text-wrap: pretty; }
.fix-id { font-family: var(--mono); font-size: 11px; color: var(--ink-3); overflow-wrap: anywhere; }
.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 20px; padding-top: 14px; border-top: 1px solid var(--hairline); font-size: 11.5px; color: var(--ink-3); }

/* ---------- floating mobile tab bar ---------- */
.tabbar { display: none; position: absolute; z-index: 26; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); grid-auto-flow: column; gap: 2px; padding: 5px; border-radius: var(--r-tabbar); max-width: calc(100% - 24px); }
.tab-pill { position: absolute; top: 5px; bottom: 5px; left: 0; width: 0; z-index: 0; border-radius: var(--r-tab); background: var(--pill-bg); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4), 0 0.5px 2px var(--pill-ring); pointer-events: none; opacity: 0; transition: transform .44s var(--spring-pop), width .4s var(--spring-pop), opacity .18s ease; will-change: transform, width; }
.tabbar[data-pill="on"] .tab-pill { opacity: 1; }
.tabbar[data-pill="on"] .tab[aria-current="true"] { background: transparent; box-shadow: none; }
.tab { position: relative; z-index: 1; display: grid; grid-auto-flow: row; justify-items: center; align-content: center; gap: 2px; min-width: 78px; height: 48px; padding: 0 12px; border: 0; border-radius: var(--r-tab); background: transparent; color: var(--ink-2); font: inherit; font-size: 10.5px; font-weight: 600; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background-color .18s ease, color .18s ease; }
.tab svg { width: 19px; height: 19px; transform-origin: 50% 70%; transition: transform .18s ease; }
.tab:active svg { transform: scale(0.9); }
.tab-label { display: block; max-height: 0; opacity: 0; overflow: hidden; white-space: nowrap; line-height: 1.25; transform: translateY(2px); transition: max-height .32s var(--spring), opacity .18s ease, transform .32s var(--spring); }
.tab[aria-current="true"] { color: var(--ink); background: var(--fill-selected); box-shadow: var(--chip-shadow), inset 0 0 0 1px var(--hairline); }
.tab[aria-current="true"] .tab-label { max-height: 14px; opacity: 1; transform: none; }

/* ---------- closed / minimized states ---------- */
.reopen-wrap { display: grid; justify-items: center; justify-self: center; align-self: center; }
.reopen { display: inline-grid; grid-auto-flow: column; gap: 10px; align-content: center; justify-content: center; height: 46px; padding: 0 18px 0 14px; border: 1px solid var(--glass-border); border-radius: var(--r-full); background: var(--glass-tint), var(--glass-bg); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur); box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-rim); color: var(--ink); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: transform .12s ease; }
.reopen:active { transform: scale(0.97); }
.reopen > * { align-self: center; }
.reopen .dot { --dot: var(--tone); }
.reopen-score { font-size: 12px; font-weight: 600; color: var(--ink-2); font-variant-numeric: tabular-nums; white-space: nowrap; }
.mini { display: none; width: 100%; height: 100%; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: 8px; align-content: center; padding: 0 14px; border: 0; background: transparent; color: var(--ink); font: inherit; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; border-radius: inherit; }
.mini > * { align-self: center; }
.mini .dot { --dot: var(--tone); }
.mini svg { width: 16px; height: 16px; color: var(--ink-2); }
.mini-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mini-score { font-size: 12px; font-weight: 600; color: var(--ink-2); font-variant-numeric: tabular-nums; white-space: nowrap; }
.window[data-window="min"] {
  width: min(330px, 100%); height: 46px; border-radius: var(--r-mini);
  background: var(--glass-tint), var(--glass-bg); -webkit-backdrop-filter: var(--glass-blur); backdrop-filter: var(--glass-blur);
  border-color: var(--glass-border); box-shadow: var(--glass-shadow), inset 0 1px 0 var(--glass-rim);
}
.window[data-window="min"] > :not(.mini) { display: none !important; }
.window[data-window="min"] .mini { display: grid; }

/* ---------- responsive ---------- */
@media (max-width: 1020px) and (min-width: 861px) {
  :root { --side-w: 204px; }
  .sheet { padding: 26px 26px 44px; }
  .sheet-bar { margin: -26px 0 26px; }
  .win-title .sep, .win-title .sub { display: none; }
  .bar-row { grid-template-columns: 70px minmax(0, 1fr) 48px; }
  .hero { gap: 28px; }
}
@media (max-width: 860px) {
  :root { --side-w: 0px; --rail: 0px; --bar-h: 50px; }
  body { padding: 0; background: var(--sheet-solid); }
  .window { width: 100%; height: 100%; border-radius: 0; border: 0; box-shadow: none; }
  .window::after { display: none; }
  .topbar { height: 50px; padding: 0 10px; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; }
  .light { width: 20px; height: 20px; }
  .win-title { justify-self: start; text-align: left; font-size: 15px; }
  .win-title .sep, .win-title .sub { display: none; }
  .segmented label { padding: 0 7px; }
  .sidebar { display: none; }
  .scroller { top: 50px; left: 0; right: 0; bottom: 0; }
  .section { scroll-margin-top: 12px; }
  .sheet { padding: 22px 16px calc(104px + env(safe-area-inset-bottom, 0px)); }
  .sheet-bar { top: 0; height: 28px; margin: -22px 0 22px; padding: 0; }
  .sheet-inner { gap: 32px; }
  .tabbar { display: grid; }
  .hero { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .score { font-size: clamp(48px, 17vw, 64px); }
  .grade-card { padding: 14px 16px; }
  .meta .cell { grid-template-columns: minmax(0, 112px) minmax(0, 1fr); gap: 12px; padding: 9px 12px; }
  .sec-head { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .sec-tools { justify-content: start; }
  .chip-row { display: flex; gap: 6px; overflow-x: auto; margin: 0 -16px; padding: 2px 16px 4px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .chip-row::-webkit-scrollbar { display: none; }
  .search { max-width: none; }
  .signal { padding: 14px 14px; }
  .fix-item { padding: 12px 14px; }
  .clean-panel { padding: 16px; }
  .foot { flex-direction: column; }
}
 { .search kbd { display: none; } }
@media (max-width: 380px) {
  .light { width: 16px; }
  .segmented label { padding: 0 6px; font-size: 11.5px; }
  .sig-top { grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
  .bar-row { grid-template-columns: 64px minmax(0, 1fr) 44px; gap: 7px; }
  .meta .cell { grid-template-columns: minmax(0, 92px) minmax(0, 1fr); gap: 8px; }
}

/* ---------- continuous corners (Apple-style squircle), progressive enhancement ---------- */
@supports (corner-shape: squircle) {
  .window, .window[data-window="min"], .card, .signals-card, .fixes-card, .meta, .clean-panel, .grade-card,
  .btn, .chip-btn, .segmented, .seg-thumb, .segmented label, .search, .tabbar, .tab, .tab-pill,
  .reopen, .copy-toast, .nav-pill, .group-pill, .loc-code { corner-shape: squircle; }
}

/* ---------- accessibility preferences ---------- */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
@media (prefers-reduced-transparency: reduce) {
  .glass, .window[data-window="min"], .reopen { -webkit-backdrop-filter: none; backdrop-filter: none; background: var(--glass-solid); }
  .scroller { -webkit-backdrop-filter: none; backdrop-filter: none; background: var(--sheet-solid); }
  .sheet-bar { -webkit-backdrop-filter: none; backdrop-filter: none; }
  .card, .meta, .signals-card, .fixes-card { background: var(--card); }
  .btn { background: var(--btn-bg-solid); }
  .chip-btn { background: var(--card); }
  .chip-btn[aria-pressed="true"] { background: var(--ink); }
  .search { background: var(--field-bg-solid); }
  .search:focus-within { background: var(--card); }
  .sheet-bar[data-stuck="true"] { background: var(--sheet-solid); }
  .copy-toast { background: var(--ink); }
  .scroll-edge { display: none; }
}
@media (prefers-contrast: more) {
  :root { --ink-2: #2b2b2e; --ink-3: #3d3d41; --hairline: rgba(0, 0, 0, 0.32); --hairline-strong: rgba(0, 0, 0, 0.55); --glass-bg: rgba(255, 255, 255, 0.94); }
  :root[data-theme="dark"] { --ink-2: #dcdce0; --ink-3: #c2c2c8; --hairline: rgba(255, 255, 255, 0.3); --hairline-strong: rgba(255, 255, 255, 0.5); --glass-bg: rgba(28, 28, 32, 0.95); }
  .glass, .window[data-window="min"], .reopen { -webkit-backdrop-filter: none; backdrop-filter: none; }
  .sheet-bar { -webkit-backdrop-filter: none; backdrop-filter: none; }
  .card, .meta, .signals-card, .fixes-card { background: var(--card); }
  .sheet-bar[data-stuck="true"] { background: var(--sheet-solid); }
}
@media (forced-colors: active) {
  .glass, .window[data-window="min"], .reopen { background: Canvas; border: 1px solid CanvasText; }
  .scroller { background: Canvas; }
  .card, .meta, .signals-card, .fixes-card { background: Canvas; border: 1px solid CanvasText; }
  .sheet-bar { -webkit-backdrop-filter: none; backdrop-filter: none; }
}

/* ---------- print: full, flat, every location visible ---------- */
@media print {
  :root { --ink: #111; --ink-2: #333; --ink-3: #555; --card: #fff; --card-2: #f4f4f4; --sheet: #fff; --sheet-solid: #fff; --code-bg: #f2f2f2; --hairline: #d9d9d9; --hairline-strong: #bbb; --fill-track: #eee; --tone: #a12d18; --tone-soft: #f7e9e6; --tone-ring: #d9a99f; }
  html, body { height: auto; overflow: visible; display: block; padding: 0; background: #fff; }
  body::before { display: none; }
  #reopen-wrap, .tabbar, .empty-filter { display: none !important; }
  .window, .window[hidden], .window[data-window="min"] { display: block !important; position: static !important; justify-self: auto; align-self: auto; width: auto !important; height: auto !important; border: 0; border-radius: 0; box-shadow: none; overflow: visible; background: #fff; }
  .window > * { display: none !important; }
  .window > .scroller, .window[data-window="min"] > .scroller { display: block !important; }
  .scroller { position: static; inset: auto; overflow: visible; border: 0; border-radius: 0; background: #fff; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
  .scroll-edge, .sheet-bar, .js-only, .chip-row, .sec-tools, .copy-toast { display: none !important; }
  .sheet { padding: 0; }
  .sheet-inner { max-width: none; display: block; }
  .sheet-inner > * { margin-bottom: 28px; }
  .ev .extra[hidden] { display: flex !important; }
  .signal[hidden] { display: block !important; }
  .card, .meta, .signals-card, .fixes-card, .clean-panel { box-shadow: none; break-inside: avoid; }
  .card, .meta, .signals-card, .fixes-card { background: #fff !important; }
  .signal, .fix-item, .bar-row { break-inside: avoid; }
  .signal:hover { background: transparent; }
}
`;

export const HTML_JS = `
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var win = doc.getElementById('window');
  var scroller = doc.getElementById('main');
  var body = doc.body;
  var mqMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function reduceMotion() { return !!(mqMotion && mqMotion.matches); }
  var raf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
  function onMediaChange(mq, fn) { if (!mq) return; if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  var motionSubs = [];
  onMediaChange(mqMotion, function () { motionSubs.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } }); });

  /* ---------- appearance: auto / light / dark ---------- */
  var THEME_KEY = 'slopsniff.report.theme';
  var themeRadios = doc.querySelectorAll('input[name="appearance"]');
  var themePref = 'auto';
  function readPref() {
    try { var v = localStorage.getItem(THEME_KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; }
  }
  function writePref(p) { try { localStorage.setItem(THEME_KEY, p); } catch (e) { /* storage can be blocked on file:// */ } }
  function applyTheme(pref) {
    var resolved = pref === 'light' || pref === 'dark' ? pref : ((mqDark && mqDark.matches) ? 'dark' : 'light');
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-pref', pref);
    each(themeRadios, function (r) { r.checked = r.value === pref; });
  }
  themePref = readPref();
  applyTheme(themePref);
  function setTheme(pref) {
    themePref = pref;
    writePref(pref);
    applyTheme(pref);
  }
  each(themeRadios, function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return;
      var pref = r.value === 'light' || r.value === 'dark' ? r.value : 'auto';
      var label = doc.querySelector('label[for="' + r.id + '"]');
      if (reduceMotion() || !doc.startViewTransition || !label || !label.getBoundingClientRect || !root.animate) {
        setTheme(pref);
        return;
      }
      var rect = label.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var rmax = Math.ceil(Math.sqrt(Math.pow(Math.max(cx, window.innerWidth - cx), 2) + Math.pow(Math.max(cy, window.innerHeight - cy), 2)));
      var run = function () { setTheme(pref); };
      try {
        var vt = doc.startViewTransition(run);
        vt.ready.then(function () {
          try {
            root.animate([
              { clipPath: 'circle(0px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)' },
              { clipPath: 'circle(' + rmax + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)' }
            ], { duration: 460, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', pseudoElement: '::view-transition-new(root)' });
          } catch (err) { /* older engine: theme is already applied */ }
        }).catch(function () { /* transition skipped: callback still ran */ });
      } catch (e) { run(); }
    });
  });
  onMediaChange(mqDark, function () { if (themePref === 'auto') applyTheme('auto'); });

  /* ---------- score + meter build in on load ---------- */
  var scoreDone = false;
  function markScoreDone() {
    if (scoreDone) return;
    scoreDone = true;
    root.setAttribute('data-score-done', 'true');
  }
  (function animateScore() {
    var num = doc.getElementById('score-num');
    var meter = doc.getElementById('meter-fill');
    if (!num) { markScoreDone(); return; }
    var target = parseInt(num.textContent, 10);
    if (!isFinite(target)) target = 0;
    if (reduceMotion() || !win || !win.animate) { num.textContent = String(target); markScoreDone(); return; }
    var start = null;
    var dur = 720;
    num.textContent = '0';
    if (meter) meter.style.transform = 'scaleX(0)';
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      num.textContent = String(Math.round(target * eased));
      if (meter) meter.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      if (t < 1) { raf(step); return; }
      num.textContent = String(target);
      if (meter) meter.style.transform = '';
      markScoreDone();
    }
    raf(step);
  })();

  /* ---------- liquid glass: light follows the pointer (smoothed) ---------- */
  (function glassLight() {
    if (!window.PointerEvent) return;
    each(doc.querySelectorAll('.glass'), function (el) {
      var tx = 50, ty = 2, cx = 50, cy = 2, running = false;
      function frame() {
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        el.style.setProperty('--lx', cx.toFixed(1) + '%');
        el.style.setProperty('--ly', cy.toFixed(1) + '%');
        if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) { raf(frame); } else { running = false; }
      }
      function aim(x, y) { tx = x; ty = y; if (!running) { running = true; raf(frame); } }
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || reduceMotion()) return;
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var nx = (e.clientX - r.left) / r.width;
        var ny = (e.clientY - r.top) / r.height;
        aim(Math.max(0, Math.min(100, nx * 100)), Math.max(0, Math.min(100, ny * 100)));
      });
      el.addEventListener('pointerleave', function () { aim(50, 2); });
      el.addEventListener('pointercancel', function () { aim(50, 2); });
    });
  })();

  /* ---------- navigation: scroll spy, liquid pills, compact title + scroll progress ---------- */
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('a[data-nav]'));
  var tabs = Array.prototype.slice.call(doc.querySelectorAll('button[data-tab]'));
  var sections = Array.prototype.slice.call(doc.querySelectorAll('[data-section]'));
  var navPill = doc.querySelector('.nav-pill');
  var tabbar = doc.querySelector('.tabbar');
  var tabPill = doc.querySelector('.tab-pill');
  var groupList = doc.querySelector('.group-list');
  var groupPill = doc.querySelector('.group-pill');
  var sheetBar = doc.getElementById('sheet-bar');
  var sheetBarTitle = doc.getElementById('sheet-bar-title');
  var sheetProgress = doc.getElementById('sheet-progress');
  var activeSection = null;
  var pillY = null;
  var tabPillX = null;
  var groupPillY = null;
  var labels = {};
  each(navLinks, function (a) {
    var s = a.querySelector('span');
    if (s) labels[a.getAttribute('data-nav')] = s.textContent.trim();
  });

  function linkFor(id) {
    for (var i = 0; i < navLinks.length; i++) if (navLinks[i].getAttribute('data-nav') === id) return navLinks[i];
    return null;
  }
  function placePill(link, animate) {
    if (!navPill || !link || link.offsetParent === null) return;
    var y = Math.max(0, link.offsetTop + (link.offsetHeight - navPill.offsetHeight) / 2);
    var prev = pillY;
    pillY = y;
    navPill.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    if (!animate || prev === null || Math.abs(prev - y) < 1 || reduceMotion() || !navPill.animate) return;
    if (navPill.getAnimations) each(navPill.getAnimations(), function (a) { a.cancel(); });
    var mid = prev + (y - prev) * 0.62;
    navPill.animate([
      { transform: 'translateY(' + prev.toFixed(1) + 'px) scaleY(1) scaleX(1)' },
      { transform: 'translateY(' + mid.toFixed(1) + 'px) scaleY(1.24) scaleX(0.94)', offset: 0.62 },
      { transform: 'translateY(' + y.toFixed(1) + 'px) scaleY(1) scaleX(1)' }
    ], { duration: 420, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' });
  }
  function placeTabPill(btn, animate) {
    if (!tabbar || !tabPill || !btn || btn.offsetParent === null) return;
    var bar = tabbar.getBoundingClientRect();
    var r = btn.getBoundingClientRect();
    if (!bar.width || !r.width) return;
    var x = r.left - bar.left - (parseFloat(getComputedStyle(tabbar).borderLeftWidth) || 0);
    var w = r.width;
    var prev = tabPillX;
    tabPillX = x;
    tabPill.style.width = w.toFixed(1) + 'px';
    tabPill.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    tabbar.setAttribute('data-pill', 'on');
    if (!animate || prev === null || Math.abs(prev - x) < 1 || reduceMotion() || !tabPill.animate) return;
    if (tabPill.getAnimations) each(tabPill.getAnimations(), function (a) { a.cancel(); });
    var mid = prev + (x - prev) * 0.68;
    tabPill.animate([
      { transform: 'translateX(' + prev.toFixed(1) + 'px) scaleX(1)' },
      { transform: 'translateX(' + mid.toFixed(1) + 'px) scaleX(1.12)', offset: 0.66 },
      { transform: 'translateX(' + x.toFixed(1) + 'px) scaleX(1)' }
    ], { duration: 420, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' });
  }
  function placeGroupPill(animate) {
    if (!groupList || !groupPill) return;
    var btn = groupList.querySelector('.group-btn[aria-pressed="true"]');
    if (!btn || btn.offsetParent === null || !btn.offsetHeight) return;
    var y = btn.offsetTop;
    var prev = groupPillY;
    groupPillY = y;
    groupPill.style.height = btn.offsetHeight + 'px';
    groupPill.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    groupList.setAttribute('data-pill', 'on');
    if (!animate || prev === null || Math.abs(prev - y) < 1 || reduceMotion() || !groupPill.animate) return;
    if (groupPill.getAnimations) each(groupPill.getAnimations(), function (a) { a.cancel(); });
    var mid = prev + (y - prev) * 0.62;
    groupPill.animate([
      { transform: 'translateY(' + prev.toFixed(1) + 'px) scaleY(1)' },
      { transform: 'translateY(' + mid.toFixed(1) + 'px) scaleY(1.22)', offset: 0.62 },
      { transform: 'translateY(' + y.toFixed(1) + 'px) scaleY(1)' }
    ], { duration: 360, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' });
  }
  function updateScrollBar() {
    if (!sheetBar || !scroller) return;
    var max = scroller.scrollHeight - scroller.clientHeight;
    var p = max > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / max)) : 0;
    if (sheetProgress) sheetProgress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    sheetBar.setAttribute('data-stuck', scroller.scrollTop > 24 ? 'true' : 'false');
  }
  function bounceIcon(btn) {
    if (!btn || reduceMotion()) return;
    var svg = btn.querySelector('svg');
    if (svg && svg.animate) {
      svg.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.18)', offset: 0.45 },
        { transform: 'scale(1)' }
      ], { duration: 340, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' });
    }
  }
  function setActive(id) {
    if (!id || id === activeSection) return;
    var first = activeSection === null;
    activeSection = id;
    each(navLinks, function (a) {
      if (a.getAttribute('data-nav') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    each(tabs, function (b) {
      if (b.getAttribute('data-tab') === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    placePill(linkFor(id), !first);
    var tab = tabbar ? tabbar.querySelector('.tab[aria-current="true"]') : null;
    if (tab) {
      placeTabPill(tab, !first);
      if (!first) bounceIcon(tab);
    }
    if (sheetBarTitle) sheetBarTitle.textContent = labels[id] || id;
  }
  function scrollToSection(id) {
    var sec = doc.getElementById(id);
    if (!sec || !scroller) return;
    var top = sec.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 88;
    if (top < 0) top = 0;
    try { scroller.scrollTo({ top: top, behavior: reduceMotion() ? 'auto' : 'smooth' }); } catch (e) { scroller.scrollTop = top; }
    setActive(id);
  }
  function bindNav(el, attr) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      scrollToSection(el.getAttribute(attr));
    });
  }
  each(navLinks, function (a) { bindNav(a, 'data-nav'); });
  each(tabs, function (b) { bindNav(b, 'data-tab'); });

  var spyTick = false;
  function spy() {
    spyTick = false;
    if (!sections.length || !scroller) return;
    var scTop = scroller.getBoundingClientRect().top;
    var probe = scTop + Math.min(scroller.clientHeight * 0.34, 220);
    var current = sections[0].id;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= probe) current = sections[i].id;
    }
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) current = sections[sections.length - 1].id;
    setActive(current);
    updateScrollBar();
  }
  if (scroller) {
    scroller.addEventListener('scroll', function () {
      if (!spyTick) { spyTick = true; raf(spy); }
    }, { passive: true });
  }
  function relayout() {
    placePill(linkFor(activeSection), false);
    var tab = tabbar ? tabbar.querySelector('.tab[aria-current="true"]') : null;
    placeTabPill(tab, false);
    placeGroupPill(false);
    updateScrollBar();
  }
  window.addEventListener('resize', function () { tabPillX = null; relayout(); }, { passive: true });
  motionSubs.push(function () {
    if (!reduceMotion()) return;
    each(doc.querySelectorAll('.tab svg'), function (s) { s.style.transform = ''; });
    each([navPill, tabPill, groupPill], function (p) { if (p && p.getAnimations) each(p.getAnimations(), function (a) { a.cancel(); }); });
  });

  /* ---------- glass dock: icons near the pointer lift (fine pointers only) ---------- */
  (function dockLift() {
    if (!tabbar || !window.PointerEvent) return;
    var fine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
    if (fine && !fine.matches) return;
    var icons = Array.prototype.slice.call(tabbar.querySelectorAll('.tab svg'));
    if (!icons.length) return;
    var targets = icons.map(function () { return 1; });
    var cur = icons.map(function () { return 1; });
    var running = false;
    function frame() {
      var moving = false;
      for (var i = 0; i < icons.length; i++) {
        cur[i] += (targets[i] - cur[i]) * 0.22;
        if (Math.abs(targets[i] - cur[i]) > 0.003) moving = true;
        if (cur[i] > 1.002) icons[i].style.transform = 'scale(' + cur[i].toFixed(3) + ')';
        else icons[i].style.transform = '';
      }
      if (moving) raf(frame); else running = false;
    }
    tabbar.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || reduceMotion()) return;
      for (var i = 0; i < icons.length; i++) {
        var b = icons[i].getBoundingClientRect();
        var d = Math.abs(e.clientX - (b.left + b.width / 2));
        targets[i] = d < 96 ? 1 + 0.16 * (1 - d / 96) : 1;
      }
      if (!running) { running = true; raf(frame); }
    });
    tabbar.addEventListener('pointerleave', function () {
      for (var i = 0; i < targets.length; i++) targets[i] = 1;
      if (!running) { running = true; raf(frame); }
    });
  })();

  /* ---------- signals: search, group filter, empty state ---------- */
  var rows = Array.prototype.slice.call(doc.querySelectorAll('.signal'));
  var groupBtns = Array.prototype.slice.call(doc.querySelectorAll('.group-btn, .chip-btn'));
  var list = doc.getElementById('signal-list');
  var countEl = doc.getElementById('result-count');
  var noMatch = doc.getElementById('no-match');
  var clearBtns = Array.prototype.slice.call(doc.querySelectorAll('[data-clear]'));
  var searchInput = doc.getElementById('signal-search');
  var searchClear = doc.getElementById('search-clear');
  var filterGroup = 'all';
  var totalRows = rows.length;
  each(rows, function (row) { row.setAttribute('data-search', (row.textContent + ' ' + row.getAttribute('data-group')).toLowerCase()); });

  function applyFilter(animate) {
    if (!rows.length) return;
    var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var shown = 0;
    var changed = [];
    each(rows, function (row) {
      var okGroup = filterGroup === 'all' || row.getAttribute('data-group') === filterGroup;
      var okQuery = !q || (row.getAttribute('data-search') || '').indexOf(q) !== -1;
      var show = okGroup && okQuery;
      var wasHidden = row.hidden;
      row.hidden = !show;
      if (wasHidden !== row.hidden) changed.push(row);
      if (show) shown++;
    });
    var filtering = filterGroup !== 'all' || q !== '';
    if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + totalRows + ' signal' + (totalRows === 1 ? '' : 's');
    if (list) list.hidden = shown === 0;
    if (noMatch) noMatch.hidden = shown !== 0;
    each(clearBtns, function (b) { b.hidden = !filtering; });
    if (searchClear) searchClear.hidden = !(searchInput && searchInput.value);
    each(groupBtns, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-group') === filterGroup ? 'true' : 'false'); });
    placeGroupPill(!!animate);
    if (animate && !reduceMotion() && list && list.animate && changed.length) {
      var k = 0;
      each(changed, function (row) {
        if (row.hidden) return;
        var delay = Math.min(k * 16, 140);
        k++;
        row.animate([
          { opacity: 0, transform: 'translateY(6px)', filter: 'blur(3px)' },
          { opacity: 1, transform: 'none', filter: 'blur(0px)' }
        ], { duration: 240, delay: delay, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)', fill: 'backwards' });
      });
    }
  }
  function resetFilters() {
    filterGroup = 'all';
    if (searchInput) searchInput.value = '';
    applyFilter(true);
  }
  each(groupBtns, function (btn) {
    btn.addEventListener('click', function () {
      var g = btn.getAttribute('data-group');
      if (g !== filterGroup) {
        filterGroup = g;
        applyFilter(true);
      }
      if (btn.hasAttribute('data-side-filter')) scrollToSection('signals');
      else if (btn.classList && btn.classList.contains('chip-btn') && btn.scrollIntoView) {
        try { btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); } catch (e) { /* older engine */ }
      }
    });
  });
  each(clearBtns, function (b) { b.addEventListener('click', resetFilters); });
  if (searchInput) {
    searchInput.addEventListener('input', function () { applyFilter(true); });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        searchInput.value = '';
        applyFilter(true);
      }
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', function () {
      if (searchInput) { searchInput.value = ''; applyFilter(true); searchInput.focus(); }
    });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target || {};
    var tag = (t.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
    if (!searchInput || searchInput.offsetParent === null) return;
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  });
  applyFilter(false);

  /* ---------- evidence: springy disclosure, interruptible ---------- */
  each(doc.querySelectorAll('.disclose'), function (btn) {
    var panel = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    var label = btn.querySelector('.disclose-label');
    var closedLabel = btn.getAttribute('data-label-closed') || (label ? label.textContent : 'More');
    var openLabel = btn.getAttribute('data-label-open') || 'Show fewer';
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (label) label.textContent = open ? openLabel : closedLabel;
      var extras = panel.querySelectorAll('.extra');
      if (!extras.length) return;
      if (reduceMotion() || !panel.animate) {
        each(extras, function (li) { li.hidden = !open; });
        return;
      }
      var from = panel.getBoundingClientRect().height;
      if (panel.getAnimations) each(panel.getAnimations(), function (a) { a.cancel(); });
      each(extras, function (li) { li.hidden = !open; });
      var to = panel.getBoundingClientRect().height;
      if (Math.abs(to - from) < 0.5) return;
      panel.style.overflow = 'hidden';
      var anim = panel.animate(
        [{ height: from + 'px' }, { height: to + 'px' }],
        { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
      );
      var clear = function () { panel.style.overflow = ''; };
      anim.onfinish = clear;
      anim.oncancel = clear;
    });
  });

  /* ---------- copy the fix list: icon morphs to a check, toast confirms ---------- */
  var copyBtn = doc.getElementById('copy-fixes');
  var copyStatus = doc.getElementById('copy-status');
  var copyToast = doc.getElementById('copy-toast');
  var copyLabel = copyBtn ? copyBtn.querySelector('.btn-label') : null;
  if (copyBtn) {
    var copyTimer = 0;
    var resetCopy = function () {
      if (copyStatus) copyStatus.textContent = '';
      copyBtn.classList.remove('is-copied');
      if (copyLabel) copyLabel.textContent = 'Copy list';
      if (copyToast) copyToast.classList.remove('is-on');
    };
    var finishCopy = function (ok, count) {
      if (copyStatus) copyStatus.textContent = ok ? 'Copied ' + count + ' fix' + (count === 1 ? '' : 'es') : 'Copy blocked — select the list manually';
      copyBtn.classList.toggle('is-copied', !!ok);
      if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Copy list';
      if (copyToast) {
        copyToast.textContent = ok ? 'Copied' + (count ? ' · ' + count + ' fix' + (count === 1 ? '' : 'es') : '') : 'Copy blocked';
        copyToast.classList.add('is-on');
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(resetCopy, 1800);
    };
    copyBtn.addEventListener('click', function () {
      var items = Array.prototype.slice.call(doc.querySelectorAll('#fixes-list .fix-item'));
      var text = 'slopsniff fixes, highest impact first' + String.fromCharCode(10) + items.map(function (li, i) {
        var tip = li.querySelector('.fix-tip');
        var id = li.querySelector('.fix-id');
        return (i + 1) + '. ' + (id ? '[' + id.textContent.trim() + '] ' : '') + (tip ? tip.textContent.trim() : '');
      }).join(String.fromCharCode(10));
      var fallback = function () {
        var ok = false;
        try {
          var ta = doc.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-2000px';
          ta.style.opacity = '0';
          body.appendChild(ta);
          ta.select();
          ok = !!(doc.execCommand && doc.execCommand('copy'));
          body.removeChild(ta);
        } catch (e) { ok = false; }
        finishCopy(ok, items.length);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { finishCopy(true, items.length); }, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- window controls: zoom (FLIP), minimize, close, reopen ---------- */
  var zoomBtn = doc.querySelector('[data-win="zoom"]');
  var minBtn = doc.querySelector('[data-win="min"]');
  var closeBtn = doc.querySelector('[data-win="close"]');
  var topbar = doc.getElementById('topbar');
  var mini = doc.getElementById('mini');
  var reopenWrap = doc.getElementById('reopen-wrap');
  var reopenBtn = doc.getElementById('reopen');

  function flipWindow(mutate) {
    if (!win || !win.animate || reduceMotion()) { mutate(); return; }
    var first = win.getBoundingClientRect();
    var firstRadius = getComputedStyle(win).borderRadius;
    mutate();
    var last = win.getBoundingClientRect();
    var lastRadius = getComputedStyle(win).borderRadius;
    if (!first.width || !first.height || !last.width || !last.height) return;
    var dx = first.left - last.left;
    var dy = first.top - last.top;
    var sx = first.width / last.width;
    var sy = first.height / last.height;
    if (!isFinite(dx) || !isFinite(dy) || !isFinite(sx) || !isFinite(sy)) return;
    win.animate([
      { transform: 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')', transformOrigin: '0 0', borderRadius: firstRadius },
      { transform: 'none', transformOrigin: '0 0', borderRadius: lastRadius }
    ], { duration: 440, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  }
  function focusEl(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }

  function toggleZoom() {
    if (!win || win.hidden || win.getAttribute('data-window') === 'min') return;
    var on = win.getAttribute('data-zoom') === 'on';
    flipWindow(function () {
      if (on) { win.removeAttribute('data-zoom'); body.removeAttribute('data-zoom'); }
      else { win.setAttribute('data-zoom', 'on'); body.setAttribute('data-zoom', 'on'); }
    });
    if (zoomBtn) zoomBtn.setAttribute('aria-pressed', on ? 'false' : 'true');
    setTimeout(function () { relayout(); }, 480);
  }
  function setMin(on) {
    if (!win) return;
    if (on) {
      flipWindow(function () {
        win.setAttribute('data-window', 'min');
        body.setAttribute('data-win', 'min');
        if (mini) mini.hidden = false;
      });
      focusEl(mini);
    } else {
      flipWindow(function () {
        win.removeAttribute('data-window');
        body.removeAttribute('data-win');
        if (mini) mini.hidden = true;
      });
      focusEl(minBtn);
    }
  }
  function closeWin() {
    if (!win || !reopenWrap || !reopenBtn) return;
    var finish = function () {
      if (win.hidden) return;
      win.hidden = true;
      reopenWrap.hidden = false;
      if (reduceMotion() || !reopenBtn.animate) { focusEl(reopenBtn); return; }
      reopenBtn.animate([
        { opacity: 0, transform: 'scale(0.94)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 260, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' });
      focusEl(reopenBtn);
    };
    if (!win.animate || reduceMotion()) { finish(); return; }
    var a = win.animate([
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'scale(0.96)' }
    ], { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)' });
    a.onfinish = finish;
  }
  function reopenWin() {
    if (!win || !reopenWrap) return;
    reopenWrap.hidden = true;
    win.hidden = false;
    if (win.animate && !reduceMotion()) {
      win.animate([
        { opacity: 0, transform: 'scale(0.96)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 320, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' });
    }
    focusEl(closeBtn);
    setTimeout(function () { relayout(); spy(); }, 40);
  }
  if (zoomBtn) zoomBtn.addEventListener('click', toggleZoom);
  if (minBtn) minBtn.addEventListener('click', function () { setMin(true); });
  if (closeBtn) closeBtn.addEventListener('click', closeWin);
  if (mini) mini.addEventListener('click', function () { setMin(false); });
  if (reopenBtn) reopenBtn.addEventListener('click', reopenWin);
  if (topbar) {
    topbar.addEventListener('dblclick', function (e) {
      if (e.target && e.target.closest && e.target.closest('button, label, input, fieldset')) return;
      toggleZoom();
    });
  }

  /* ---------- reveal on first view (one-time, brief) ---------- */
  (function revealOnScroll() {
    if (reduceMotion() || !('IntersectionObserver' in window) || !scroller) return;
    var targets = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var delay = parseInt(el.getAttribute('data-reveal-delay') || '0', 10) || 0;
        if (el.animate) {
          el.animate([
            { opacity: 0, transform: 'translateY(10px)', filter: 'blur(6px)' },
            { opacity: 1, transform: 'none', filter: 'blur(0px)' }
          ], { duration: 560, delay: delay, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)', fill: 'backwards' });
        }
        io.unobserve(el);
      });
    }, { root: scroller, rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- first paint state ---------- */
  window.addEventListener('pageshow', function () { applyFilter(false); });
  raf(function () {
    spy();
    relayout();
    if (!activeSection && sections[0]) setActive(sections[0].id);
    root.setAttribute('data-ready', 'true');
  });
})();
`;
