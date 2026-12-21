/**
 * The 21 built-in rules. Every rule here is written with the same public
 * `defineRule()` API that plugins use — there is no private shortcut.
 */
import { defineRule } from '../kit.mjs';

const AI_INDIGO = '#(?:6366f1|818cf8|4f46e5|4338ca|3730a3|7c3aed|8b5cf6|a78bfa|a855f7|c4b5fd|ddd6fe|ede9fe|9333ea|c084fc|d946ef|e879f9|f0abfc)';
const DARK_SURFACE = /(?:bg-(?:slate|gray|zinc|neutral|stone)-(?:900|950)\b|background(?:-color)?\s*:\s*#(?:0[0-9a-f]|1[0-9a-f]|2[0-3])[0-9a-f]{4}\b)/i;
const NEON_ACCENT = /(?:from|via|to|text|bg)-(?:purple|violet|indigo|fuchsia|cyan)-\d{2,3}\b|#(?:7c3aed|8b5cf6|a855f7|6366f1|4f46e5|818cf8|c084fc|38bdf8|22d3ee)/i;

const GENERIC_FAMILIES = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif',
  'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'inherit', 'initial', 'unset', 'revert',
]);

export const builtinRules = [
  // ---------------------------------------------------------------- colour
  defineRule({
    id: 'purple-gradient',
    title: 'Purple / indigo gradients',
    group: 'color',
    weight: 8, cap: 3,
    pattern: /(?:from|via|to)-(?:purple|violet|fuchsia|indigo)-\d{2,3}\b|\b(?:bg|text)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b|linear-gradient\([^)]*(?:#(?:7c3aed|8b5cf6|a855f7|6366f1|4f46e5|818cf8|9333ea|a78bfa|c084fc)|purple|violet|indigo)/gi,
    why: 'The violet-to-indigo gradient is the default output of every UI generator; it makes unrelated products look identical.',
    tip: 'Pick one background and one accent from a design direction. If the accent is not earning attention, make it neutral.',
  }),
  defineRule({
    id: 'ai-indigo-hex',
    title: 'Hard-coded AI-indigo hex values',
    group: 'color',
    weight: 4, cap: 4,
    pattern: new RegExp(`${AI_INDIGO}\\b`, 'gi'),
    why: 'Even without a gradient, the same handful of indigo/violet hex codes (#6366f1, #8b5cf6, #a855f7…) signal a generated palette.',
    tip: 'Replace indigo/violet literals with tokens from one direction palette. Two colours are enough: a ground and an accent.',
  }),
  defineRule({
    id: 'dark-neon',
    title: 'Dark slate + neon accent',
    group: 'color',
    weight: 6, cap: 2, perFile: true,
    detect(ctx) {
      const dark = DARK_SURFACE.exec(ctx.text);
      if (dark && NEON_ACCENT.test(ctx.text)) {
        ctx.add(dark.index, { note: 'dark slate canvas + neon purple/cyan accent' });
      }
    },
    why: 'Slate-950 with a neon purple or cyan glow is the "AI product at night" cliché and is hard to read in daylight.',
    tip: 'If the product is not a developer tool at night, consider a light direction (paper, ink, one accent).',
  }),
  defineRule({
    id: 'gradient-button',
    title: 'Gradient-filled buttons / surfaces',
    group: 'color',
    weight: 3, cap: 3,
    pattern: /\bbg-gradient-to-(?:r|br|tr|b|t)\b/gi,
    why: 'A gradient on every call to action is decoration doing the job of hierarchy.',
    tip: 'Fill the primary action with a solid ink or one accent colour; let weight and spacing create hierarchy.',
  }),

  // ---------------------------------------------------------------- surface
  defineRule({
    id: 'gradient-text',
    title: 'Gradient-clipped text',
    group: 'color',
    weight: 7, cap: 2,
    pattern: /bg-clip-text|background-clip\s*:\s*text/gi,
    why: 'Clipped gradient headlines were novel once; now they are the single most recognisable generated hero.',
    tip: 'Use solid ink for headlines. Contrast and type scale do the work; gradients in text reduce legibility.',
  }),
  defineRule({
    id: 'glow-blobs',
    title: 'Glow blobs / heavy blur',
    group: 'surface',
    weight: 5, cap: 3,
    pattern: /blur-(?:2xl|3xl)\b|filter\s*:\s*blur\(\s*(?:[4-9]\d|\d{3,})px\s*\)/gi,
    why: 'Large blurred colour blobs behind the hero are pure filler and cost paint time for nothing.',
    tip: 'Delete decorative blurred blobs. If depth is needed, use a single hairline border or a flat tinted panel.',
  }),
  defineRule({
    id: 'glassmorphism',
    title: 'Glassmorphism',
    group: 'surface',
    weight: 4, cap: 3,
    pattern: /backdrop-blur(?:-\w+)?\b|backdrop-filter\s*:\s*blur\(|bg-white\/(?:5|10|20)\b/gi,
    why: 'Translucent blurred cards on every element lower text contrast and make layouts read as template output.',
    tip: 'Replace translucent blur with an opaque surface colour from the palette.',
  }),
  defineRule({
    id: 'rounded-overuse',
    title: 'Oversized radii (rounded-2xl/3xl/full)',
    group: 'surface',
    weight: 2, cap: 5,
    pattern: /rounded-(?:2xl|3xl|full)\b|border-radius\s*:\s*(?:1[6-9]|[2-9]\d)px|border-radius\s*:\s*(?:999\d?px|50%)/gi,
    why: 'Everything-is-a-pill removes the distinction between buttons, cards and badges.',
    tip: 'Use one small radius token (0–10px) for controls. Let spacing and rules define blocks, not pill shapes.',
  }),
  defineRule({
    id: 'shadow-overuse',
    title: 'Heavy drop shadows',
    group: 'surface',
    weight: 2, cap: 5,
    pattern: /shadow-(?:xl|2xl)\b|box-shadow\s*:\s*[^;{}]{0,90}?\b(?:2\d|3\d|[4-9]\d)px\b/gi,
    why: 'Big soft ambient shadows are used to fake depth on cards that have no structural reason to float.',
    tip: 'Remove ambient glow shadows. Use a 1px border or a slightly darker surface for separation.',
  }),

  // ---------------------------------------------------------------- type
  defineRule({
    id: 'default-font',
    title: 'Default AI fonts (Inter, Poppins, …)',
    group: 'type',
    weight: 6, cap: 3,
    pattern: /\b(?:Inter|Poppins|Montserrat|Roboto|Open Sans|Lato|Nunito)\b/g,
    why: 'The same five default webfonts appear in nearly every generated page; the type stops carrying any brand meaning.',
    tip: 'Use a deliberate pairing: a characterful display face + a quiet text face + mono for labels (see references/directions.md).',
  }),
  defineRule({
    id: 'eyebrow-uppercase',
    title: 'Uppercase tracking-wide eyebrow labels',
    group: 'type',
    weight: 2, cap: 2,
    pattern: /(?:\buppercase\b[^"'`\n]{0,48}\btracking-(?:wide|wider|widest)\b|\btracking-(?:wide|wider|widest)\b[^"'`\n]{0,48}\buppercase\b)/g,
    why: 'A tiny all-caps tracked label above every section is template scaffolding: it appears whether or not the section needs a kicker.',
    tip: 'Keep an eyebrow only where it carries real information (a date, a category, a step number). Otherwise delete it and let the heading speak.',
  }),
  defineRule({
    id: 'font-zoo',
    title: 'Font zoo (4+ typefaces in one file)',
    group: 'type',
    weight: 5, cap: 2, perFile: true,
    detect(ctx) {
      const families = new Set();
      for (const m of ctx.text.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'\s>]+)/g)) {
        let query = m[1];
        try { query = decodeURIComponent(query); } catch { /* keep raw */ }
        for (const part of query.split('&')) {
          const mm = /^family=([^:&]+)/.exec(part);
          if (mm) families.add(mm[1].replace(/\+/g, ' ').trim().toLowerCase());
        }
      }
      for (const m of ctx.text.matchAll(/font-family\s*:\s*([^;{}\n]+)/gi)) {
        // Only the first family is the typeface in use; the rest of the stack is fallback.
        let f = m[1].split(',')[0].trim().replace(/^["']|["']$/g, '').trim();
        if (!f || f.toLowerCase().startsWith('var(')) continue;
        if (GENERIC_FAMILIES.has(f.toLowerCase())) continue;
        families.add(f.toLowerCase());
      }
      const excess = families.size - 3;
      if (excess > 0) {
        ctx.add(0, {
          hits: excess,
          note: `${families.size} typefaces: ${[...families].slice(0, 6).join(', ')}`,
        });
      }
    },
    why: 'More than three typefaces in one file is almost always accidental; it flattens hierarchy instead of building it.',
    tip: 'Cut back to three roles: display, body, mono. Every other face should map onto one of them.',
  }),

  // ---------------------------------------------------------------- layout
  defineRule({
    id: 'centered-everything',
    title: 'Centred-everything layout',
    group: 'layout',
    weight: 2, cap: 4,
    pattern: /text-center|place-items\s*:\s*center|align-items\s*:\s*center|margin\s*:\s*[^;{}]*\bauto\b|mx-auto/gi,
    why: 'Centring every block and every line of text produces the symmetric, undifferentiated hero that reads as generated.',
    tip: 'Go left-aligned or asymmetric. Reserve centring for short isolated moments (empty states, a single call to action).',
  }),
  defineRule({
    id: 'feature-card-grid',
    title: '3/4-column feature card grid',
    group: 'layout',
    weight: 4, cap: 2,
    pattern: /grid-cols-(?:3|4)\b|grid-template-columns\s*:\s*repeat\(\s*(?:3|4)\s*,/gi,
    why: 'A row of equal icon cards is the default "features" section generated for every landing page.',
    tip: 'Replace the equal-card grid with an editorial layout: numbered list rows, asymmetric columns, or a single feature shown large.',
  }),

  // ---------------------------------------------------------------- copy
  defineRule({
    id: 'ai-copy',
    title: 'Slop marketing copy',
    group: 'copy',
    weight: 3, cap: 6,
    pattern: /\b(?:unlock(?:s|ing)?|elevate|supercharg(?:e|ed|es|ing)|seamless(?:ly)?|effortless(?:ly)?|empower(?:s|ing)?|revolutioniz\w*|cutting-edge|next-gen|game[- ]chang(?:er|ing)|harness the power|transform your|unleash(?:es|ing)?|reimagine|streamline your|to the next level|delve into|world-class|state-of-the-art)\b/gi,
    why: 'These are filler verbs that promise energy without saying what the product does.',
    tip: 'Rewrite headlines with concrete nouns, numbers and verbs. Say what it does and for whom.',
  }),
  defineRule({
    id: 'generic-hero-copy',
    title: 'Generic hero formulas',
    group: 'copy',
    weight: 3, cap: 3,
    pattern: /\b(?:the future of (?:work|ai|everything|software|productivity|design)|everything you need to\b|built for (?:the )?modern\b|work smarter,? not harder|think outside the box|\b10x your\b|supercharge your workflow|from zero to (?:one|hero)\b|in (?:seconds|minutes),? not (?:hours|days|weeks)\b)/gi,
    why: 'Interchangeable hero formulas fit any product, which means they describe none.',
    tip: 'Name the user, the job and one concrete outcome. If the headline could sit on a competitor\'s site, rewrite it.',
  }),

  // ---------------------------------------------------------------- content
  defineRule({
    id: 'emoji-decoration',
    title: 'Decorative emoji',
    group: 'content',
    weight: 3, cap: 5,
    pattern: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2B07}]/gu,
    why: 'Emoji as icons and bullets give every generated page the same friendly-but-anonymous voice.',
    tip: 'Remove emoji used as icons or decoration. Use typographic marks, numbers, or one consistent inline SVG icon set.',
  }),
  defineRule({
    id: 'fake-social-proof',
    title: 'Generic social proof',
    group: 'content',
    weight: 4, cap: 3,
    pattern: /Trusted by|Loved by|Join \d[\d,.]*\+?|As seen (?:in|on)|★★★★★|\b\d[\d,.]*\+?\s+(?:teams|makers|founders|companies|users|customers)\b/gi,
    why: 'Unverifiable trust lines and invented star rows are the fastest way to lose a sceptical reader.',
    tip: 'Use a real, verifiable number or a named customer — or remove the claim until you have one.',
  }),
  defineRule({
    id: 'placeholder-copy',
    title: 'Placeholder or sample copy',
    group: 'content',
    weight: 4, cap: 3,
    pattern: /\b(?:lorem ipsum|john doe|jane doe|acme\b|example\.(?:com|org)|placeholder\.com|coming soon|your[- ]name here)\b/gi,
    why: 'Lorem ipsum, "Acme" and "example.com" left in a page means nobody read it before shipping.',
    tip: 'Replace every placeholder with real copy, a real customer name or delete the block entirely.',
  }),

  // ---------------------------------------------------------------- motion
  defineRule({
    id: 'animated-everything',
    title: 'Animation spam',
    group: 'motion',
    weight: 2, cap: 3,
    pattern: /animate-(?:bounce|pulse|spin)\b|hover:scale-\d|transition-all\b/gi,
    why: 'Idle bounce/pulse loops and blanket transition-all add motion without meaning.',
    tip: 'Animate one thing on purpose (a state change or a reveal). Remove idle bounce/pulse and blanket transition-all.',
  }),
  defineRule({
    id: 'glow-animation',
    title: 'Gradient / glow keyframe animations',
    group: 'motion',
    weight: 3, cap: 2,
    pattern: /animate-(?:glow|shimmer|gradient|float|blob|aurora)\b|@keyframes\s+(?:glow|shimmer|gradient|float|blob|aurora)\b/gi,
    why: 'Animated aurora blobs and shimmering gradients are background decoration pretending to be product.',
    tip: 'Delete the loop. Keep motion for feedback: hover, focus, open/close, progress.',
  }),
];

export const BUILTIN_RULE_COUNT = builtinRules.length;
