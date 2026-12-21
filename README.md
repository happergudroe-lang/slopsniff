# unslopped

**AI-generated UI has a look. This skill finds it and removes it.**

`unslopped` is an agent skill plus a zero-dependency audit script. It scans your HTML/CSS/JSX for the tells of a vibecoded page — the purple gradient, the Inter default, the ✨ emoji, `rounded-3xl` glass cards, "Unlock your potential" copy — prints a **Slop Score** with `file:line` evidence, then your coding agent applies one of six concrete design directions and re-audits until the page has a face of its own.

```
  unslopped audit   examples/slop   (1 file scanned)

  SLOP SCORE   87/100   Grade F — full slop
  [##########################----]

  SIGNAL                           HITS  PTS   EVIDENCE
  ------------------------------------------   ----------------------------------------
  Purple / indigo gradients           5   24   examples/slop/index.html:19, :20, :33, :40
  Slop marketing copy                20   18   examples/slop/index.html:6, :80, :81, :82
  Decorative emoji                   14   15   examples/slop/index.html:74, :79, :80, :90
  Gradient-clipped text               2   14   examples/slop/index.html:34
  Generic social proof                5   12   examples/slop/index.html:89, :90
  Glassmorphism                       3   12   examples/slop/index.html:28, :45, :53
  Default AI fonts (Inter, …)         2   12   examples/slop/index.html:8, :13
  ...
  Verdict: FAIL — 87 >= threshold 25
```

The same page rebuilt in one direction (**Editorial Ink**) scores **0/100 — Grade A**:

```
  unslopped audit   examples/unslopped   (1 file scanned)

  SLOP SCORE    0/100   Grade A — clean
  [------------------------------]

  No slop signals found. This UI has its own face.

  Verdict: PASS — 0 < threshold 25
```

Both files live in `examples/`; diff them to see what "fixing" means in practice.

## Quick start

Requires Node.js 18+. No install step, no dependencies.

```bash
# audit a whole project (or a single file / folder)
node scripts/audit.mjs --root .

# audit the bundled before / after examples
node scripts/audit.mjs examples/slop
node scripts/audit.mjs examples/unslopped

# machine-readable
node scripts/audit.mjs --root . --json
```

Exit code is `0` when the score is below the threshold (default **25**) and `1` when it is at or above — so it works as a pre-push or CI gate:

```json
"scripts": { "lint:slop": "node scripts/audit.mjs --root src --threshold 25" }
```

**Use it as a skill.** Copy this folder into your agent's skills directory (Claude Code: `.claude/skills/unslopped/`, Codex: `~/.codex/skills/unslopped/`, or keep it in the repo and say *"Read unslopped/SKILL.md and follow it"*), then ask:

> This landing page looks AI-generated. Unslop it.

The agent audits, picks a direction, applies the fixes in priority order, and re-runs the audit until it passes.

## What it catches

14 signals, each with a weight and a cap; see [`references/slop-patterns.md`](references/slop-patterns.md) for the full catalogue with examples and rewrites.

| Group | Tells |
|---|---|
| Colour & depth | purple/indigo gradients, gradient-clipped headlines, blurred glow blobs, glassmorphism, dark-slate + neon accents |
| Type | Inter / Poppins / Montserrat / Roboto / Open Sans / Lato / Nunito used as the whole system |
| Decoration | emoji as icons (✨🚀🔥💡⚡🎯), `rounded-2xl/3xl/full` everywhere, `shadow-xl/2xl`, animation spam |
| Layout | centred-everything hero, 3- or 4-column equal feature card grids |
| Words | "unlock", "supercharge", "seamlessly", "elevate", "revolutionize", "cutting-edge", "next-gen", "harness the power", "transform your", … plus fake social proof ("Trusted by 10,000+ teams", "★★★★★") |

**Scoring:** each signal contributes `min(hits, cap) × weight` raw points; `score = round(100 × (1 − e^(−raw/78)))`.

| Score | Grade | Meaning |
|---|---|---|
| 0–14 | A | clean — has its own face |
| 15–29 | B | nearly clean — a couple of tells left |
| 30–49 | C | noticeable slop |
| 50–74 | D | heavy slop |
| 75–100 | F | full slop |

`PASS` below threshold (default 25), `FAIL` at or above it.

## What the agent does with it

1. Runs the audit and reads the evidence.
2. Picks **one** of six directions from [`references/directions.md`](references/directions.md) — Editorial Ink, Swiss/International, Terminal/Technical, Warm Analog, Luxury Minimal, Neo-Brutalist — and says which one in a single line.
3. Applies fixes in the order from [`references/fix-recipes.md`](references/fix-recipes.md): background → type → hero → emoji → cards → buttons & shadows → copy → proof.
4. Re-runs the audit until PASS (A or B), then checks the rendered page at 1366px and 390px.
5. Reports direction, score before → after, and the highest-impact changes.

The directions are contracts, not mood boards: every colour, font, radius and shadow in the diff should trace back to the chosen one. That is what stops the redesign from drifting back into slop.

## Works with what

- Plain HTML + CSS, Tailwind utility classes, CSS-in-JS token names, JSX/TSX, Vue, Svelte, Astro.
- Scans `.html .htm .css .scss .less .jsx .tsx .vue .svelte .astro .js .mjs`, skipping `node_modules`, `dist`, `build`, `out`, `.next`, `.nuxt`, `coverage`, `vendor`, dot-folders and `*.min.*`.
- `--exclude examples,fixtures` to skip extra folders; `--threshold <n>` to change the gate; `--json` for machines.

## Limits (read these)

- It is a **static, regex-based** smoke alarm, not a design critic. It cannot see your rendered page, so it can't judge spacing, contrast, or whether the final result actually looks good. A low score is necessary, not sufficient — look at the page.
- A brand whose real identity is purple gradients or Inter will be flagged. That's the point of a threshold you control: `--exclude` the design-system folder, or raise `--threshold`, but understand what you are overruling.
- Comments count. Sloppy class names left in comments are still tells you left in the code.
- The scoring weights are editorial judgement, documented in the catalogue so you can argue with them.

## Files

```
SKILL.md                        # the skill: when to use, workflow, rules
scripts/audit.mjs               # the zero-dependency scanner
references/slop-patterns.md     # all 14 signals, why they read as AI, what to do
references/directions.md        # six design directions with palette / type / layout tokens
references/fix-recipes.md       # before → after code for each kind of fix
examples/slop/                  # 87/100, Grade F: the "before"
examples/unslopped/             # 0/100, Grade A: the same product rebuilt
```

## License

MIT — see [LICENSE](LICENSE). Use it, fork it, ship it.

> Unrelated to the similarly named `unslop` skill by heydamir; this project lives at `happergudroe-lang/unslopped`.
