# Rules

slopsniff 3.1.2 ships **21 built-in rules**. Every rule is written with the public `defineRule()` API — plugins get exactly the same powers. List them from a terminal with `slopsniff rules`, inspect one with `slopsniff explain <id>`.

## Scoring, in one screen

- Each hit is one regex match (or one computed occurrence).
- A rule contributes `min(hits, cap) × weight` points. Hits beyond `cap` still appear in the report but stop adding points, so one noisy pattern cannot bury the rest.
- `raw = Σ points` over all enabled rules. `score = round(100 × (1 − e^(−raw / divisor)))` with `divisor = 78` in the recommended preset.
- Grades: **A** < 15 (clean) · **B** < 30 (nearly clean) · **C** < 50 (noticeable slop) · **D** < 75 (heavy slop) · **F** ≥ 75 (full slop).
- Verdict: `FAIL` when `score >= threshold` (default 25). Exit code 1 on FAIL, 0 on PASS, 2 on usage/config errors.

| Preset | threshold | divisor |
| --- | ---: | ---: |
| `recommended` (default) | 25 | 78 |
| `strict` | 15 | 60 |
| `relaxed` | 40 | 96 |

## Summary

| Rule id | Group | Weight | Cap | Max pts | Per file | What it flags |
| --- | --- | ---: | ---: | ---: | :---: | --- |
| [`purple-gradient`](#purple-gradient) | Colour | 8 | 3 | 24 |  | Purple / indigo gradients |
| [`ai-indigo-hex`](#ai-indigo-hex) | Colour | 4 | 4 | 16 |  | Hard-coded AI-indigo hex values |
| [`dark-neon`](#dark-neon) | Colour | 6 | 2 | 12 | yes | Dark slate + neon accent |
| [`gradient-button`](#gradient-button) | Colour | 3 | 3 | 9 |  | Gradient-filled buttons / surfaces |
| [`gradient-text`](#gradient-text) | Colour | 7 | 2 | 14 |  | Gradient-clipped text |
| [`glow-blobs`](#glow-blobs) | Surface & depth | 5 | 3 | 15 |  | Glow blobs / heavy blur |
| [`glassmorphism`](#glassmorphism) | Surface & depth | 4 | 3 | 12 |  | Glassmorphism |
| [`rounded-overuse`](#rounded-overuse) | Surface & depth | 2 | 5 | 10 |  | Oversized radii (rounded-2xl/3xl/full) |
| [`shadow-overuse`](#shadow-overuse) | Surface & depth | 2 | 5 | 10 |  | Heavy drop shadows |
| [`default-font`](#default-font) | Typography | 6 | 3 | 18 |  | Default AI fonts (Inter, Poppins, …) |
| [`eyebrow-uppercase`](#eyebrow-uppercase) | Typography | 2 | 2 | 4 |  | Uppercase tracking-wide eyebrow labels |
| [`font-zoo`](#font-zoo) | Typography | 5 | 2 | 10 | yes | Font zoo (4+ typefaces in one file) |
| [`centered-everything`](#centered-everything) | Layout | 2 | 4 | 8 |  | Centred-everything layout |
| [`feature-card-grid`](#feature-card-grid) | Layout | 4 | 2 | 8 |  | 3/4-column feature card grid |
| [`ai-copy`](#ai-copy) | Copy | 3 | 6 | 18 |  | Slop marketing copy |
| [`generic-hero-copy`](#generic-hero-copy) | Copy | 3 | 3 | 9 |  | Generic hero formulas |
| [`emoji-decoration`](#emoji-decoration) | Content & proof | 3 | 5 | 15 |  | Decorative emoji |
| [`fake-social-proof`](#fake-social-proof) | Content & proof | 4 | 3 | 12 |  | Generic social proof |
| [`placeholder-copy`](#placeholder-copy) | Content & proof | 4 | 3 | 12 |  | Placeholder or sample copy |
| [`animated-everything`](#animated-everything) | Motion | 2 | 3 | 6 |  | Animation spam |
| [`glow-animation`](#glow-animation) | Motion | 3 | 2 | 6 |  | Gradient / glow keyframe animations |

## Rules in detail

### Colour

#### purple-gradient

**Purple / indigo gradients** — weight 8, cap 3 (max 24 pts)

- **Why it reads as slop:** The violet-to-indigo gradient is the default output of every UI generator; it makes unrelated products look identical.
- **Fix:** Pick one background and one accent from a design direction. If the accent is not earning attention, make it neutral.
- **Matches:** `/(?:from|via|to)-(?:purple|violet|fuchsia|indigo)-\d{2,3}\b|\b(?:bg|text)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b|linear-gradient\([^)]*(?:#(?:7c3aed|8b5cf6|a855f7|6366f1|4f46e5|818cf8|9333ea|a78bfa|c084fc)|purple|violet|indigo)/i`

#### ai-indigo-hex

**Hard-coded AI-indigo hex values** — weight 4, cap 4 (max 16 pts)

- **Why it reads as slop:** Even without a gradient, the same handful of indigo/violet hex codes (#6366f1, #8b5cf6, #a855f7…) signal a generated palette.
- **Fix:** Replace indigo/violet literals with tokens from one direction palette. Two colours are enough: a ground and an accent.
- **Matches:** `/#(?:6366f1|818cf8|4f46e5|4338ca|3730a3|7c3aed|8b5cf6|a78bfa|a855f7|c4b5fd|ddd6fe|ede9fe|9333ea|c084fc|d946ef|e879f9|f0abfc)\b/i`

#### dark-neon

**Dark slate + neon accent** — weight 6, cap 2 (max 12 pts), counted once per file

- **Why it reads as slop:** Slate-950 with a neon purple or cyan glow is the "AI product at night" cliché and is hard to read in daylight.
- **Fix:** If the product is not a developer tool at night, consider a light direction (paper, ink, one accent).
- **Detector:** computed function (see `src/rules/builtin.mjs`).

#### gradient-button

**Gradient-filled buttons / surfaces** — weight 3, cap 3 (max 9 pts)

- **Why it reads as slop:** A gradient on every call to action is decoration doing the job of hierarchy.
- **Fix:** Fill the primary action with a solid ink or one accent colour; let weight and spacing create hierarchy.
- **Matches:** `/\bbg-gradient-to-(?:r|br|tr|b|t)\b/i`

#### gradient-text

**Gradient-clipped text** — weight 7, cap 2 (max 14 pts)

- **Why it reads as slop:** Clipped gradient headlines were novel once; now they are the single most recognisable generated hero.
- **Fix:** Use solid ink for headlines. Contrast and type scale do the work; gradients in text reduce legibility.
- **Matches:** `/bg-clip-text|background-clip\s*:\s*text/i`

### Surface & depth

#### glow-blobs

**Glow blobs / heavy blur** — weight 5, cap 3 (max 15 pts)

- **Why it reads as slop:** Large blurred colour blobs behind the hero are pure filler and cost paint time for nothing.
- **Fix:** Delete decorative blurred blobs. If depth is needed, use a single hairline border or a flat tinted panel.
- **Matches:** `/blur-(?:2xl|3xl)\b|filter\s*:\s*blur\(\s*(?:[4-9]\d|\d{3,})px\s*\)/i`

#### glassmorphism

**Glassmorphism** — weight 4, cap 3 (max 12 pts)

- **Why it reads as slop:** Translucent blurred cards on every element lower text contrast and make layouts read as template output.
- **Fix:** Replace translucent blur with an opaque surface colour from the palette.
- **Matches:** `/backdrop-blur(?:-\w+)?\b|backdrop-filter\s*:\s*blur\(|bg-white\/(?:5|10|20)\b/i`

#### rounded-overuse

**Oversized radii (rounded-2xl/3xl/full)** — weight 2, cap 5 (max 10 pts)

- **Why it reads as slop:** Everything-is-a-pill removes the distinction between buttons, cards and badges.
- **Fix:** Use one small radius token (0–10px) for controls. Let spacing and rules define blocks, not pill shapes.
- **Matches:** `/rounded-(?:2xl|3xl|full)\b|border-radius\s*:\s*(?:1[6-9]|[2-9]\d)px|border-radius\s*:\s*(?:999\d?px|50%)/i`

#### shadow-overuse

**Heavy drop shadows** — weight 2, cap 5 (max 10 pts)

- **Why it reads as slop:** Big soft ambient shadows are used to fake depth on cards that have no structural reason to float.
- **Fix:** Remove ambient glow shadows. Use a 1px border or a slightly darker surface for separation.
- **Matches:** `/shadow-(?:xl|2xl)\b|box-shadow\s*:\s*[^;{}]{0,90}?\b(?:2\d|3\d|[4-9]\d)px\b/i`

### Typography

#### default-font

**Default AI fonts (Inter, Poppins, …)** — weight 6, cap 3 (max 18 pts)

- **Why it reads as slop:** The same five default webfonts appear in nearly every generated page; the type stops carrying any brand meaning.
- **Fix:** Use a deliberate pairing: a characterful display face + a quiet text face + mono for labels (see references/directions.md).
- **Matches:** `/\b(?:Inter|Poppins|Montserrat|Roboto|Open Sans|Lato|Nunito)\b/`

#### eyebrow-uppercase

**Uppercase tracking-wide eyebrow labels** — weight 2, cap 2 (max 4 pts)

- **Why it reads as slop:** A tiny all-caps tracked label above every section is template scaffolding: it appears whether or not the section needs a kicker.
- **Fix:** Keep an eyebrow only where it carries real information (a date, a category, a step number). Otherwise delete it and let the heading speak.
- **Matches:** `/(?:\buppercase\b[^"'\`\n]{0,48}\btracking-(?:wide|wider|widest)\b|\btracking-(?:wide|wider|widest)\b[^"'\`\n]{0,48}\buppercase\b)/`

#### font-zoo

**Font zoo (4+ typefaces in one file)** — weight 5, cap 2 (max 10 pts), counted once per file

- **Why it reads as slop:** More than three typefaces in one file is almost always accidental; it flattens hierarchy instead of building it.
- **Fix:** Cut back to three roles: display, body, mono. Every other face should map onto one of them.
- **Detector:** computed function (see `src/rules/builtin.mjs`).

### Layout

#### centered-everything

**Centred-everything layout** — weight 2, cap 4 (max 8 pts)

- **Why it reads as slop:** Centring every block and every line of text produces the symmetric, undifferentiated hero that reads as generated.
- **Fix:** Go left-aligned or asymmetric. Reserve centring for short isolated moments (empty states, a single call to action).
- **Matches:** `/text-center|place-items\s*:\s*center|align-items\s*:\s*center|margin\s*:\s*[^;{}]*\bauto\b|mx-auto/i`

#### feature-card-grid

**3/4-column feature card grid** — weight 4, cap 2 (max 8 pts)

- **Why it reads as slop:** A row of equal icon cards is the default "features" section generated for every landing page.
- **Fix:** Replace the equal-card grid with an editorial layout: numbered list rows, asymmetric columns, or a single feature shown large.
- **Matches:** `/grid-cols-(?:3|4)\b|grid-template-columns\s*:\s*repeat\(\s*(?:3|4)\s*,/i`

### Copy

#### ai-copy

**Slop marketing copy** — weight 3, cap 6 (max 18 pts)

- **Why it reads as slop:** These are filler verbs that promise energy without saying what the product does.
- **Fix:** Rewrite headlines with concrete nouns, numbers and verbs. Say what it does and for whom.
- **Matches:** `/\b(?:unlock(?:s|ing)?|elevate|supercharg(?:e|ed|es|ing)|seamless(?:ly)?|effortless(?:ly)?|empower(?:s|ing)?|revolutioniz\w*|cutting-edge|next-gen|game[- ]chang(?:er|ing)|harness the power|transform your|unleash(?:es|ing)?|reimagine|streamline your|to the next level|delve into|world-class|state-of-the-art)\b/i`

#### generic-hero-copy

**Generic hero formulas** — weight 3, cap 3 (max 9 pts)

- **Why it reads as slop:** Interchangeable hero formulas fit any product, which means they describe none.
- **Fix:** Name the user, the job and one concrete outcome. If the headline could sit on a competitor's site, rewrite it.
- **Matches:** `/\b(?:the future of (?:work|ai|everything|software|productivity|design)|everything you need to\b|built for (?:the )?modern\b|work smarter,? not harder|think outside the box|\b10x your\b|supercharge your workflow|from zero to (?:one|hero)\b|in (?:seconds|minutes),? not (?:hours|days|weeks)\b)/i`

### Content & proof

#### emoji-decoration

**Decorative emoji** — weight 3, cap 5 (max 15 pts)

- **Why it reads as slop:** Emoji as icons and bullets give every generated page the same friendly-but-anonymous voice.
- **Fix:** Remove emoji used as icons or decoration. Use typographic marks, numbers, or one consistent inline SVG icon set.
- **Matches:** `/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2B07}]/u`

#### fake-social-proof

**Generic social proof** — weight 4, cap 3 (max 12 pts)

- **Why it reads as slop:** Unverifiable trust lines and invented star rows are the fastest way to lose a sceptical reader.
- **Fix:** Use a real, verifiable number or a named customer — or remove the claim until you have one.
- **Matches:** `/Trusted by|Loved by|Join \d[\d,.]*\+?|As seen (?:in|on)|★★★★★|\b\d[\d,.]*\+?\s+(?:teams|makers|founders|companies|users|customers)\b/i`

#### placeholder-copy

**Placeholder or sample copy** — weight 4, cap 3 (max 12 pts)

- **Why it reads as slop:** Lorem ipsum, "Acme" and "example.com" left in a page means nobody read it before shipping.
- **Fix:** Replace every placeholder with real copy, a real customer name or delete the block entirely.
- **Matches:** `/\b(?:lorem ipsum|john doe|jane doe|acme\b|example\.(?:com|org)|placeholder\.com|coming soon|your[- ]name here)\b/i`

### Motion

#### animated-everything

**Animation spam** — weight 2, cap 3 (max 6 pts)

- **Why it reads as slop:** Idle bounce/pulse loops and blanket transition-all add motion without meaning.
- **Fix:** Animate one thing on purpose (a state change or a reveal). Remove idle bounce/pulse and blanket transition-all.
- **Matches:** `/animate-(?:bounce|pulse|spin)\b|hover:scale-\d|transition-all\b/i`

#### glow-animation

**Gradient / glow keyframe animations** — weight 3, cap 2 (max 6 pts)

- **Why it reads as slop:** Animated aurora blobs and shimmering gradients are background decoration pretending to be product.
- **Fix:** Delete the loop. Keep motion for feedback: hover, focus, open/close, progress.
- **Matches:** `/animate-(?:glow|shimmer|gradient|float|blob|aurora)\b|@keyframes\s+(?:glow|shimmer|gradient|float|blob|aurora)\b/i`

## Tuning a rule

```js
// slopsniff.config.mjs
export default {
  rules: {
    'ai-copy': 'off',                       // stop scoring and reporting it
    'emoji-decoration': { weight: 1, cap: 2 }, // gentler
    'purple-gradient': 4,                    // number = new weight
  },
};
```

Unknown rule ids in `rules` are a config error, so a typo never silently disables nothing.

## False positives

These are heuristics over source text. A violet brand, a deliberately retro emoji-heavy page or a legitimate glass UI will trip rules. Prefer a targeted override (`rules: { ... }` / `--disable`) or — for brand colours, colour families and typefaces — declare them under `brand` in config (`--brand-color` / `--brand-family` / `--brand-font`) rather than contorting the code. See the limitations section of the README and docs/CONFIG.md.
