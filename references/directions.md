# Six directions

Pick **one** before touching CSS. A direction is a contract: every colour, typeface, radius and shadow must be traceable to it. Write the choice down in your reply to the user (one line). If the product's audience is genuinely unclear, ask the user to choose between two directions — never blend them.

Format for each: when to use · palette · type · shape & depth · layout moves · motion · avoid.

---

## 1. Editorial Ink

*For: AI tools, writing products, agencies, portfolios, anything that wants to feel considered and human.*

- **Palette:** paper `#f3efe6` · ink `#17150f` · muted `#6d675c` · rule `#d6cfc0` · accent (pick one) vermilion `#c8452a`, ink blue `#1f3a5f`, or olive `#4a5a2a`.
- **Type:** display — a high-contrast serif with character (`Instrument Serif`, `Fraunces`, `Newsreader`, `Playfair Display`); body — quiet sans (`Public Sans`, `Source Sans 3`, `IBM Plex Sans`); labels — mono uppercase, 12px, `letter-spacing: .12em`.
- **Shape & depth:** radius 2–4px on controls, 0 on everything else; no shadows; 1px rules in `--rule` and 2px rules in `--ink` for section breaks.
- **Layout moves:** 1.35fr / .8fr split hero; oversized headline (`clamp(52px, 7vw, 96px)`, line-height `.96`, tracking `-.015em`); numbered lists (`01 / 02 / 03`) as the index; pull-quote with a 3px accent left rule; flex strip for numbers.
- **Motion:** colour-only transitions on interactive elements (`transition: background-color .15s ease`).
- **Avoid:** three equal cards, centred hero, purple anywhere, emoji.

## 2. Swiss / International

*For: developer tools, productivity apps, dashboards, data products — anything that should read as precise and neutral.*

- **Palette:** ground `#ffffff` or `#f7f7f5` · ink `#111111` · graphite `#555555` · one signal colour only (`#e5352b` red or `#1a4fd6` blue), used for ≤5% of the pixels.
- **Type:** one grotesque family in three weights (`"Helvetica Neue"`, `Archivo`, `Space Grotesk`); mono for data (`IBM Plex Mono`); sizes: 12 / 14 / 16 / 22 / 36 / clamp(44px, 6vw, 76px). Left-aligned, ragged right.
- **Shape & depth:** radius 0; no shadows; hairline rules `1px #e4e4e0`; visible grid via alignment, not lines everywhere.
- **Layout moves:** 12-column mental grid; hero takes 8 columns with the CTA in column 1 of the next row; data tables over cards; big numeral as ornament; asymmetric whitespace (more space *below* a block than above).
- **Motion:** none or underline-only hover states.
- **Avoid:** rounded pills, gradients, decorative icons.

## 3. Terminal / Technical

*For: APIs, CLIs, infrastructure, security, monitors, anything whose users live in a terminal.*

- **Palette:** screen `#0d100e` · panel `#131815` · ink `#d7e0d6` · muted `#7f8b80` · accent amber `#e0a83a` or phosphor green `#6fcf7f` (never both); hairline `#243027`.
- **Type:** everything mono (`JetBrains Mono`, `IBM Plex Mono`, `Berkeley Mono` if licensed); body 14–15px, line-height 1.6; headings 28–44px, weight 500; labels uppercase.
- **Shape & depth:** radius 0–2px; borders `1px solid #243027`; no shadows; focus as `outline: 1px solid accent`.
- **Layout moves:** terminal-window frame for a live snippet or honest status readout; key/value tables; ASCII separators (`── section ──`) as real text; one blinking-cursor detail at most.
- **Motion:** step reveal in 80–120ms, cursor blink on a single element.
- **Avoid:** glass cards, glow blobs, purple, playful emoji, rounded-3xl anything.

## 4. Warm Analog / Craft

*For: journals, learning apps, health, food, community, indie maker tools — products about everyday life.*

- **Palette:** parchment `#f7efe2` · terracotta `#c1613f` · olive `#6b7a4f` · ink `#2b2620` · soft rule `#e4d6bf`.
- **Type:** humanist serif or rounded slab for display (`Fraunces`, `Bitter`, `Zilla Slab`); body in a warm text face (`Lora`, `Source Serif 4`, `Alegreya Sans`); hand-written accent extremely sparingly, if at all.
- **Shape & depth:** radius 6–10px; borders instead of shadows; optional paper grain via a tiny repeating SVG/CSS noise texture at ≤3% opacity (no blur filters).
- **Layout moves:** two-column editorial with margin notes; numbered steps as recipe cards with honest texture; one hand-picked image rather than three abstract icons; soft dividers of `1px dashed`.
- **Motion:** slow fades (`opacity .3s`), underline draws.
- **Avoid:** neon, dark slate, glossy gradients, stats strips.

## 5. Luxury Minimal

*For: premium services, studio sites, private tools, anything sold on restraint.*

- **Palette:** ivory `#f6f4ef` · off-black `#121212` · warm grey `#8a857c` · brass accent `#a98c5c` at ≤3% of surface.
- **Type:** didone or refined serif display (`Bodoni Moda`, `Cormorant Garamond`), wide tracking on small caps labels (`letter-spacing: .28em; font-size: 11px`), body in the same family or a neutral sans (`Manrope`).
- **Shape & depth:** radius 0; no shadows; 1px rules in a tone only slightly darker than the ground.
- **Layout moves:** enormous whitespace (section padding ≥120px desktop), one headline per screen, product photography or nothing, CTA as text link with underline offset 6px.
- **Motion:** 200–300ms opacity/`translateY(4px)` reveal; no bounce.
- **Avoid:** card grids, badges, bright accent blocks, exclamation marks.

## 6. Neo-Brutalist

*For: side projects with attitude, event pages, tools for young makers, products that want to be memorable and a little loud.*

- **Palette:** white `#ffffff` · black `#000000` · one loud block colour: acid yellow `#ffd43b`, cobalt `#2545ff`, or pink `#ff5c8a`.
- **Type:** one heavy grotesque (`Archivo Black`, `Space Grotesk` 700) for headings; body 17px regular; mono for meta. Headline tracking `-.02em`, line-height `.95`.
- **Shape & depth:** radius 0; 2px solid black borders; hard offset shadows allowed but small (`box-shadow: 4px 4px 0 #000`) — under the audit's 20px threshold, and used on ≤3 elements.
- **Layout moves:** visible boxes and thick rules; marquee-style ticker only if it carries real information; oversized label blocks; diagonal or asymmetric overlaps on desktop, stacked on mobile.
- **Motion:** instant or `steps()` transitions; hover = invert colours.
- **Avoid:** soft gradients, blurred glass, pastel palettes — mixing brutalism with softness reads as a mistake.

---

## Choosing in 30 seconds

| If the product is… | Pick |
|---|---|
| an AI writing / thinking tool | 1 Editorial Ink |
| a dev tool, dashboard, data product | 2 Swiss, or 3 Terminal if the users are engineers |
| about home, health, learning, food, community | 4 Warm Analog |
| premium / studio / personal brand | 5 Luxury Minimal |
| a fun side project that wants personality | 6 Neo-Brutalist |

Then go to `fix-recipes.md` and apply changes in the listed order.
