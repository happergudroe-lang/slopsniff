/**
 * Six concrete design directions. `slopsniff directions` prints them.
 * A direction is a contract: colours, type, radius and motion must trace back to it.
 */
export const DIRECTIONS = [
  {
    id: 'editorial-ink',
    name: 'Editorial Ink',
    tagline: 'Paper, ink, one vermilion accent, a serif that says something.',
    bestFor: ['AI writing / thinking tools', 'agencies', 'portfolios', 'anything that should feel considered and human'],
    palette: [
      ['paper', '#f3efe6'], ['ink', '#17150f'], ['muted', '#6d675c'], ['rule', '#d6cfc0'],
      ['accent', '#c8452a (or ink blue #1f3a5f / olive #4a5a2a)'],
    ],
    type: 'Display: Instrument Serif, Fraunces, Newsreader or Playfair Display. Body: Public Sans, Source Sans 3 or IBM Plex Sans. Labels: mono, uppercase, 12px, letter-spacing .12em.',
    shape: 'Radius 2–4px on controls, 0 elsewhere. No shadows. 1px rules in --rule, 2px rules in --ink for section breaks.',
    layout: '1.35fr / .8fr split hero; oversized headline clamp(52px, 7vw, 96px), line-height .96, tracking -.015em; numbered index 01/02/03; pull-quote with a 3px accent left rule; flex strip for real numbers.',
    motion: 'Colour-only transitions on interactive elements (background-color .15s ease).',
    avoid: 'Three equal cards, centred hero, purple anywhere, emoji.',
    starterCss: `:root { --paper:#f3efe6; --ink:#17150f; --muted:#6d675c; --rule:#d6cfc0; --accent:#c8452a;
  --serif:"Instrument Serif", Georgia, serif; --sans:"Public Sans", system-ui, sans-serif; --mono:ui-monospace, Menlo, monospace; }
body { background:var(--paper); color:var(--ink); font-family:var(--sans); }
h1 { font-family:var(--serif); font-weight:400; font-size:clamp(52px,7vw,96px); line-height:.96; letter-spacing:-.015em; }
.cta { background:var(--ink); color:var(--paper); border-radius:3px; border:1px solid var(--ink); }`,
  },
  {
    id: 'swiss',
    name: 'Swiss / International',
    tagline: 'White ground, black ink, one signal colour under 5% of pixels, no radius.',
    bestFor: ['developer tools', 'productivity apps', 'dashboards', 'data products'],
    palette: [
      ['ground', '#ffffff or #f7f7f5'], ['ink', '#111111'], ['graphite', '#555555'],
      ['signal (≤5% of pixels)', '#e5352b red or #1a4fd6 blue'],
    ],
    type: 'One grotesque in three weights (Helvetica Neue, Archivo, Space Grotesk). Mono for data (IBM Plex Mono). Scale 12 / 14 / 16 / 22 / 36 / clamp(44px, 6vw, 76px). Left-aligned, ragged right.',
    shape: 'Radius 0. No shadows. Hairline rules 1px #e4e4e0. Visible grid through alignment, not lines everywhere.',
    layout: '12-column mental grid; hero takes 8 columns with the CTA starting the next row; data tables over cards; a big numeral as the only ornament; more space below a block than above it.',
    motion: 'None, or underline-only hover states.',
    avoid: 'Rounded pills, gradients, decorative icons.',
    starterCss: `:root { --ground:#f7f7f5; --ink:#111111; --graphite:#555555; --signal:#e5352b; --rule:#e4e4e0;
  --sans:"Archivo","Helvetica Neue",Arial,sans-serif; --mono:"IBM Plex Mono",ui-monospace,monospace; }
body { background:var(--ground); color:var(--ink); font-family:var(--sans); }
h1 { font-size:clamp(44px,6vw,76px); font-weight:700; letter-spacing:-.03em; line-height:1; }
* { border-radius:0; }`,
  },
  {
    id: 'terminal',
    name: 'Terminal / Technical',
    tagline: 'Phosphor on near-black, mono everywhere, borders instead of shadows.',
    bestFor: ['APIs', 'CLIs', 'infrastructure', 'security', 'monitors'],
    palette: [
      ['screen', '#0d100e'], ['panel', '#131815'], ['ink', '#d7e0d6'], ['muted', '#7f8b80'],
      ['hairline', '#243027'], ['accent (pick one)', '#e0a83a amber or #6fcf7f phosphor green'],
    ],
    type: 'Everything mono (JetBrains Mono, IBM Plex Mono). Body 14–15px / 1.6; headings 28–44px weight 500; labels uppercase.',
    shape: 'Radius 0–2px. Borders 1px solid #243027. No shadows. Focus: outline 1px solid accent.',
    layout: 'A terminal-window frame for a live snippet or honest status readout; key/value tables; ASCII separators as real text; at most one blinking cursor.',
    motion: 'Step reveal in 80–120ms; cursor blink on a single element.',
    avoid: 'Glass cards, glow blobs, purple, playful emoji, rounded-3xl anything.',
    starterCss: `:root { --screen:#0d100e; --panel:#131815; --ink:#d7e0d6; --muted:#7f8b80; --line:#243027; --accent:#e0a83a;
  --mono:"JetBrains Mono","IBM Plex Mono",ui-monospace,monospace; }
body { background:var(--screen); color:var(--ink); font-family:var(--mono); font-size:15px; line-height:1.6; }
.card { background:var(--panel); border:1px solid var(--line); border-radius:2px; box-shadow:none; }`,
  },
  {
    id: 'warm-analog',
    name: 'Warm Analog / Craft',
    tagline: 'Parchment, terracotta, olive, a humanist serif and borders instead of shadows.',
    bestFor: ['journals', 'learning apps', 'health', 'food', 'community', 'indie maker tools'],
    palette: [
      ['parchment', '#f7efe2'], ['terracotta', '#c1613f'], ['olive', '#6b7a4f'], ['ink', '#2b2620'], ['soft rule', '#e4d6bf'],
    ],
    type: 'Humanist serif or rounded slab for display (Fraunces, Bitter, Zilla Slab). Body in a warm text face (Lora, Source Serif 4). Handwriting only as a rare accent, if at all.',
    shape: 'Radius 6–10px; borders instead of shadows; optional paper grain at ≤3% opacity via a tiny repeating SVG, no blur filters.',
    layout: 'Two-column editorial with margin notes; numbered steps as recipe cards; one hand-picked image instead of three abstract icons; 1px dashed dividers.',
    motion: 'Slow fades (opacity .3s), underline draws.',
    avoid: 'Neon, dark slate, glossy gradients, stats strips.',
    starterCss: `:root { --parchment:#f7efe2; --terracotta:#c1613f; --olive:#6b7a4f; --ink:#2b2620; --rule:#e4d6bf;
  --display:"Fraunces",Georgia,serif; --body:"Lora",Georgia,serif; }
body { background:var(--parchment); color:var(--ink); font-family:var(--body); }
h1,h2 { font-family:var(--display); }
.card { background:#fffaf0; border:1px solid var(--rule); border-radius:8px; box-shadow:none; }`,
  },
  {
    id: 'luxury-minimal',
    name: 'Luxury Minimal',
    tagline: 'Ivory, off-black, a brass accent at 3%, enormous whitespace, no cards.',
    bestFor: ['premium services', 'studio sites', 'private tools', 'anything sold on restraint'],
    palette: [
      ['ivory', '#f6f4ef'], ['off-black', '#121212'], ['warm grey', '#8a857c'], ['brass (≤3%)', '#a98c5c'],
    ],
    type: 'Didone or refined serif display (Bodoni Moda, Cormorant Garamond); small-caps labels letter-spacing .28em, 11px; body same family or a neutral sans (Manrope).',
    shape: 'Radius 0. No shadows. 1px rules only slightly darker than the ground.',
    layout: 'Section padding ≥120px on desktop; one headline per screen; product photography or nothing; CTA as a text link with underline offset 6px.',
    motion: '200–300ms opacity / translateY(4px) reveal; no bounce.',
    avoid: 'Card grids, badges, bright accent blocks, exclamation marks.',
    starterCss: `:root { --ivory:#f6f4ef; --ink:#121212; --grey:#8a857c; --brass:#a98c5c;
  --display:"Bodoni Moda",Didot,Georgia,serif; --sans:"Manrope",system-ui,sans-serif; }
body { background:var(--ivory); color:var(--ink); font-family:var(--sans); }
section { padding:120px 0; }
.label { font-size:11px; letter-spacing:.28em; text-transform:uppercase; color:var(--grey); }`,
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist',
    tagline: 'White, black, one loud block colour, 2px borders and small hard shadows.',
    bestFor: ['side projects with attitude', 'event pages', 'tools for young makers', 'products that want to be memorable'],
    palette: [
      ['ground', '#ffffff'], ['ink', '#000000'], ['loud colour (pick one)', '#ffd43b acid yellow, #2545ff cobalt or #ff5c8a pink'],
    ],
    type: 'One heavy grotesque (Archivo Black, Space Grotesk 700) for headings; body 17px regular; mono for meta. Headline tracking -.02em, line-height .95.',
    shape: 'Radius 0; 2px solid black borders; hard offset shadows allowed but small (4px 4px 0 #000, under the 20px audit threshold) and on ≤3 elements.',
    layout: 'Visible boxes and thick rules; a ticker only if it carries real information; oversized label blocks; asymmetric overlaps on desktop, stacked on mobile.',
    motion: 'Instant or steps() transitions; hover = invert colours.',
    avoid: 'Soft gradients, blurred glass, pastel palettes — mixing brutalism with softness reads as a mistake.',
    starterCss: `:root { --ground:#ffffff; --ink:#000000; --loud:#ffd43b; --heavy:"Archivo Black","Space Grotesk",sans-serif; }
body { background:var(--ground); color:var(--ink); font-family:"Space Grotesk",system-ui,sans-serif; font-size:17px; }
h1 { font-family:var(--heavy); line-height:.95; letter-spacing:-.02em; }
.card { border:2px solid var(--ink); border-radius:0; box-shadow:4px 4px 0 var(--ink); }`,
  },
];

export function findDirection(id) {
  return DIRECTIONS.find((d) => d.id === id || d.name.toLowerCase() === String(id).toLowerCase()) || null;
}
