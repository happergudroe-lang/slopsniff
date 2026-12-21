# Slop patterns — field guide

21 signals in seven groups. The authoritative table (ids, weights, caps, regexes) is generated from the code in [`docs/RULES.md`](../docs/RULES.md); run `slopsniff rules` or `slopsniff explain <id>` any time. This page is the short field guide: what to look at, why it reads as generated, and what to do instead.

## Colour

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `purple-gradient` | `from-purple-500 to-indigo-600`, `linear-gradient(#7c3aed, #4f46e5)` | One ground + one accent from a direction |
| `ai-indigo-hex` | Hard-coded `#6366f1 #8b5cf6 #a855f7 #7c3aed #4f46e5 …` | Palette tokens; two colours is enough |
| `dark-neon` | Slate-900/950 canvas + purple/cyan neon accent | A light direction, or a terminal-style dark with one muted accent |
| `gradient-button` | `bg-gradient-to-r …` on CTAs and surfaces | Solid ink or one accent fill |
| `gradient-text` | `bg-clip-text` / `background-clip: text` headlines | Solid ink + type scale |

## Surface & depth

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `glow-blobs` | `blur-2xl/3xl`, `filter: blur(80px+)` decorative blobs | Delete; use a hairline or flat tinted panel |
| `glassmorphism` | `backdrop-blur`, `backdrop-filter: blur`, `bg-white/5…20` | Opaque surface colour from the palette |
| `rounded-overuse` | `rounded-2xl/3xl/full`, radii ≥16px, pills, 50% circles on blocks | One small radius token (0–10px) on controls |
| `shadow-overuse` | `shadow-xl/2xl`, box-shadows with big blur radii | 1px border or slightly darker surface |

## Typography

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `default-font` | Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Nunito | Deliberate pairing: characterful display + quiet text + mono labels |
| `eyebrow-uppercase` | Tiny `uppercase tracking-wide/wider/widest` labels above every section | Keep only when it carries real information (date, step, category) |
| `font-zoo` | More than 3 primary typefaces in one file (first family per declaration + Google Fonts families) | Three roles: display, body, mono |

## Layout

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `centered-everything` | Repeated `text-center`, `mx-auto`, `align-items: center`, `margin: auto` | Left-aligned or asymmetric hero; centring only for short moments |
| `feature-card-grid` | `grid-cols-3/4`, `repeat(3|4, …)` feature cards | Numbered editorial rows, asymmetric columns, or one large feature |

## Copy

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `ai-copy` | unlock, elevate, supercharge, seamless, effortless, empower, revolutionize, cutting-edge, next-gen, game-changer, harness the power, unleash, reimagine, streamline your, to the next level, world-class… | Concrete nouns, numbers, verbs; say what it does and for whom |
| `generic-hero-copy` | "the future of work", "everything you need to", "built for the modern", "10x your", "work smarter not harder", "from zero to one"… | Name the user, the job, one outcome |

## Content & proof

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `emoji-decoration` | ✨ 🚀 🔥 ⚡ 🎯 and friends used as icons or bullets | Typographic marks, numbers, or one consistent inline SVG set |
| `fake-social-proof` | "Trusted by", "Loved by", "Join 10,000+", "★★★★★", "N founders/teams" | A real, verifiable number or named customer — or nothing |
| `placeholder-copy` | lorem ipsum, John/Jane Doe, Acme, example.com, coming soon, your-name-here | Real copy or delete the block |

## Motion

| Rule | What it catches | Replace with |
| --- | --- | --- |
| `animated-everything` | `animate-bounce/pulse/spin`, `hover:scale-*`, `transition-all` | Animate one state change on purpose; transition specific properties |
| `glow-animation` | `animate-glow/shimmer/gradient/float/blob/aurora`, same-named `@keyframes` | Delete the loop; keep feedback motion (hover, focus, open, progress) |

---

## Reading a report

- **Hits** — occurrences found. **Pts** — `min(hits, cap) × weight`.
- Raw points map softly to 0–100: `score = round(100 × (1 − e^(−raw / 78)))`. 42 raw ≈ 42/100, 150 raw ≈ 88/100. That is why fixing the top rows matters most.
- Grades: A < 15 clean · B < 30 nearly clean · C < 50 noticeable slop · D < 75 heavy slop · F ≥ 75 full slop.
- "Slop" is about sameness, not ugliness: any of these can be right in isolation. Twenty of them together is the generated look. When one is a deliberate brand decision, override the rule in config instead of removing the pattern.
