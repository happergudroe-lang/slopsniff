# The slop catalogue

What the audit looks for, why it reads as "AI made this", and what to do instead. Weights are per hit; hits are capped per signal, and the raw total is mapped softly onto a 0–100 **Slop Score**.

| Signal | Weight × cap | What it looks like | Why it reads as AI | Do instead |
|---|---|---|---|---|
| `purple-gradient` | 8 × 3 | `from-purple-500 via-indigo-500 to-blue-500`, `linear-gradient(135deg, #7c3aed, #4f46e5)` | The default Tailwind-era SaaS palette that every generator reaches for | One background, one accent from your direction. If the accent is everywhere, it's not an accent |
| `gradient-text` | 7 × 2 | `bg-clip-text`, `background-clip: text` on the headline | 2023 landing-page hype aesthetic; hurts contrast and legibility | Solid ink headline. Let scale and typeface carry the emphasis |
| `dark-neon` | 6 × 2 (per file) | `bg-slate-950` + indigo/violet/cyan accents on the same page | "AI product = dark mode + neon" cliché | Light paper direction, or a dark direction with a non-neon accent (see directions §3) |
| `default-font` | 6 × 3 | `Inter`, `Poppins`, `Montserrat`, `Roboto`, `Open Sans`, `Lato`, `Nunito` | Zero-decisions typography; every generated page loads Inter | Pair a display face with a quiet text face and a mono for labels |
| `glow-blobs` | 5 × 3 | absolutely-positioned circles with `filter: blur(120px)` | Decoration that adds no information and muddies the palette | Delete them. If you need depth: one tinted flat panel or a 1px rule |
| `glassmorphism` | 4 × 3 | `backdrop-filter: blur()`, `bg-white/10` cards | Frosted glass over gradient = template look | Opaque surface colour from the palette |
| `feature-card-grid` | 4 × 2 | `grid-template-columns: repeat(3, 1fr)` of equal cards with icon + title + lorem | The "three features, three cards" skeleton | Numbered rows, editorial split, or one feature shown large and the rest as a list |
| `fake-social-proof` | 4 × 3 | "Trusted by 10,000+ teams", "Loved by makers", "★★★★★", "Join 5,000+ founders" | Numbers nobody can verify; readers discount them instantly | One real, verifiable number or a named customer — or nothing |
| `emoji-decoration` | 3 × 5 | ✨ in the badge, 🚀 in the H1, ⚡🎯🔥 as card icons | Emoji used as a design system | Typographic markers (`01 / 02`), a single inline SVG set, or nothing |
| `ai-copy` | 3 × 6 | unlock, elevate, supercharge, seamless(ly), effortless(ly), empower, revolutionize, cutting-edge, next-gen, game-changer, harness the power, transform your, unleash, reimagine, streamline your, to the next level, world-class, state-of-the-art, delve into | Verbs with no object; claims with no number | Concrete nouns, numbers, timeframes. "Indexing 500 documents takes about a minute" |
| `rounded-overuse` | 2 × 5 | `rounded-2xl/3xl/full`, `border-radius: 24px`, pills everywhere | Pills + big radii = generic friendly-SaaS | One radius token, 0–8px for controls; blocks defined by space and rules |
| `shadow-overuse` | 2 × 5 | `shadow-xl/2xl`, `box-shadow: 0 24px 60px` | Floating cards on dark backgrounds | Borders, surface tints, or nothing. Shadows only for real elevation (menus, modals) and even then small |
| `centered-everything` | 2 × 4 | `text-align: center`, `margin: 0 auto`, `align-items: center` repeated on every block | Symmetric, safe, forgettable layout | Left-aligned or asymmetric grids; centre only short isolated moments |
| `animated-everything` | 2 × 3 | `animate-bounce/pulse`, `hover:scale-105`, `transition-all` | Motion as decoration; everything twitches | Animate state changes or one reveal. Specify properties: `transition: background-color .15s` |

## Not scored, but still slop

The audit is static and regex-based, so a few tells are left to your eyes:

- **Logo walls** of fictional companies (Acme, Globex, Hooli…). Remove them; they signal "template" to anyone who reads.
- **Stat cards with round numbers** ("99.9% uptime", "10x faster") without units or sources.
- **Fake testimonials** with stock names and generic headshots. One real quote beats three invented ones.
- **Hero illustrations** of floating 3D shapes or generic isometric people. Replace with a real screenshot of the product, or no image.
- **Badge soup** ("AI-Powered · Enterprise-Ready · SOC2 · 24/7"). One factual line beats four stickers.
- **Emoji favicons** and titles like "Nimbus — Unlock Your Potential with AI".

## How scoring works

- Each signal contributes `min(hits, cap) × weight` **raw points**.
- `score = round(100 × (1 − e^(−raw / 78)))`, clamped to 0–100.
- Grades: **A** 0–14 clean · **B** 15–29 nearly clean · **C** 30–49 noticeable slop · **D** 50–74 heavy slop · **F** 75–100 full slop.
- Verdict: `PASS` below `--threshold` (default **25**), `FAIL` at or above it. `--threshold 0` would demand a mathematically perfect page — don't; fix the real tells and aim for A/B.
- Calibration: `examples/slop/index.html` scores **87 (F)**; `examples/unslopped/index.html` scores **0–3 (A)**.

## Files scanned

`.html .htm .css .scss .less .jsx .tsx .vue .svelte .astro .js .mjs`, skipping `node_modules`, `dist`, `build`, `out`, `.next`, `.nuxt`, `coverage`, `vendor`, dot-folders and `*.min.*`. Comments count too — so don't park slop class names in comments and expect a pass.
