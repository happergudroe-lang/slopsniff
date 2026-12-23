---
name: slopsniff
description: Remove the generic "AI-generated" look from a vibecoded web UI and give it a real design direction. This skill should be used when the user says the site looks AI-made, cheap, template-y, or "slop"; asks to "make it look designed", "unslop this", "去掉 AI 味", or "美化一下"; or before shipping a landing page or app UI. Run the slopsniff CLI for a 21-rule audit with file:line evidence, choose one concrete design direction, apply prioritised fixes, inspect desktop and mobile screenshots, and re-audit until the Slop Score passes.
agent_created: true
---

# slopsniff

AI coding agents converge on the same look: Inter, a purple-to-indigo gradient, a centred hero, glass cards with `rounded-3xl` and `shadow-2xl`, ✨ emoji, and copy that says "Unlock" and "Supercharge". slopsniff finds those tells with a static audit, replaces them with a deliberate direction, and proves the change with the score.

## When to use

- The user says the UI "looks AI-generated", "looks like a template", "feels cheap", "太 AI 味", "像模板", or asks to make it look designed.
- Before shipping a landing page, dashboard, or any screen a real person will judge.
- Right after finishing a UI, as a self-check before showing the user.

## Install this skill

```bash
npx -y skills@latest add happergudroe-lang/slopsniff --skill slopsniff
```

Add `--global` to make it available across projects. Verify discovery with `npx -y skills@latest add happergudroe-lang/slopsniff --list`; the repository root is the skill directory, so `SKILL.md`, `bin/`, `src/`, `references/`, `docs/`, `examples/`, and `assets/` install together.

## Workflow

1. **Audit first.** From the project root run the CLI (it is published as `slopsniff`; the installed command is `slopsniff`):

   ```bash
   npx -y slopsniff audit .                 # human-readable report
   npx -y slopsniff audit . --json          # machine output: score, verdict, signals[], topFixes[]
   npx -y slopsniff audit src/App.tsx       # a single file or folder also works
   ```

   If you already have this repo checked out locally, `node bin/slopsniff.mjs audit .` is equivalent. Read the **Slop Score** (0–100), the grade, and every signal with `file:line` evidence. Exit code is `1` when the score is at or above the threshold (default 25), so it doubles as a gate.
2. **Pick one direction, not a mix.** Run `npx -y slopsniff directions` to list six directions, and `npx -y slopsniff directions <id>` for palette, type, layout moves and starter CSS (`editorial-ink`, `swiss`, `terminal`, `warm-analog`, `luxury-minimal`, `neo-brutalist`). Choose the one that fits the product's audience (or ask the user with two options if it is genuinely ambiguous). State the choice in one line before editing, e.g. "Direction: Editorial Ink".
3. **Apply fixes in this order** (details and before/after code in `references/fix-recipes.md`; every rule's why + fix is in `docs/RULES.md` or `slopsniff explain <rule-id>`):
   1. kill the gradient / glow / glass / AI-indigo hexes → commit to one background and one accent colour from the direction;
   2. replace the default font stack → the direction's display + body + mono pairing, with a real type scale; cut back to three typefaces;
   3. rewrite the hero → left-aligned or asymmetric, specific headline, one primary action, no "future of work" formulas;
   4. remove decoration emoji, badge soup and tracked-uppercase eyebrows → plain type, numbers, rules, or a real inline SVG;
   5. flatten cards and shadows → borders, spacing, and alignment instead of radius + shadow; break the equal 3-column grid;
   6. rewrite slop copy and fake social proof → concrete nouns, numbers, and verbs; remove "Unlock", "Supercharge", "Seamlessly", "Trusted by 10,000+", placeholder "Acme"/"lorem ipsum".
4. **Re-run the audit** until the score is below the threshold (grade A/B). Do not edit the audit rules, disable rules, or hide classes to dodge it — remove the actual patterns. If a rule is a genuine false positive (e.g. the brand colour really is violet or the typeface is Poppins), report that to the user and let them decide: declare it in `brand` (`brand.colors` / `brand.families` / `brand.fonts`, or `--brand-color` / `--brand-family` / `--brand-font`) — never rewrite the brand to please the linter.
5. **Look at it.** If a browser is available, screenshot at 1366px and 390px; check hierarchy, spacing, contrast (WCAG AA 4.5:1 for body text), and that nothing overflows on mobile. Use the bundled visual fixtures in `assets/visual-regression/` as a calibration set: `slop-desktop.png` and `slop-mobile.png` show the generated tells; `clean-desktop.png` and `clean-mobile.png` show the same product after an Editorial Ink redesign. Do not treat a passing static score as proof that the rendered page looks good.
6. **Verify the skill installation.** When installing or debugging this skill, run `node scripts/check-skill.mjs` from the repository root. It validates the frontmatter, referenced files, visual fixtures, and the 86/F → 0/A example audit. Run it again after edits.
7. **Report**: direction chosen, score before → after, the 3–5 highest-impact changes, screenshot findings at desktop and mobile widths, and anything left as a warning.

## What the audit flags (21 rules)

- **Colour:** purple/indigo gradients, hard-coded AI-indigo hex values (`#6366f1`, `#8b5cf6`, `#a855f7`…), dark slate + neon accent, gradient-filled buttons, gradient-clipped text.
- **Surface & depth:** glow blobs / heavy blur, glassmorphism, oversized radii (`rounded-2xl/3xl/full`, ≥16px, pills), heavy drop shadows.
- **Typography:** default AI fonts (Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Nunito), tracked-uppercase eyebrow labels, font zoo (4+ typefaces in one file).
- **Layout:** centred-everything, 3/4-column feature card grid.
- **Copy:** slop marketing copy ("unlock", "supercharge", "seamlessly", "elevate", "revolutionize", "cutting-edge", "next-gen", "harness the power"…), generic hero formulas ("the future of work", "everything you need to", "10x faster").
- **Content & proof:** decorative emoji (✨🚀🔥💡⚡🎯…), generic social proof ("Trusted by", "Join 10,000+", "★★★★★"), placeholder copy ("lorem ipsum", "Acme", "example.com", "coming soon").
- **Motion:** animation spam (`animate-bounce/pulse/spin`, `hover:scale-*`, `transition-all`), gradient/glow keyframe animations.

Scoring: each rule adds `min(hits, cap) × weight` raw points; `score = round(100 × (1 − e^(−raw / 78)))`. Full table: `slopsniff rules`, `docs/RULES.md`, `references/slop-patterns.md`.

## Useful extra commands

- `npx -y slopsniff rules` / `explain <id>` — list rules or inspect one with why + fix.
- `npx -y slopsniff audit . -f markdown -o report.md` or `-f html -o report.html` — reports to show the user.
- `npx -y slopsniff init` — scaffold `slopsniff.config.mjs` (and `--ci` for a GitHub workflow).
- `npx -y slopsniff audit . --plugin ./brand-guard.mjs` — house rules written with `{ name, rules }` (see `docs/PLUGINS.md`).
- Baseline ratchet for legacy code (`--write-baseline` once, then `--baseline`): only use it when the user asks to adopt gradually, never to hide newly written slop.

## Rules

- A direction is a constraint: once picked, every colour, font, radius and shadow must come from it. Mixing two directions is how slop comes back.
- Restyle, don't rebuild. Keep copy's facts, routes and functionality intact.
- No new heavy dependencies for looks. System font stacks, one optional Google Font, and CSS are enough.
- Fixing the score by changing the audit rules is cheating; the audit is the referee. A legitimate rule override belongs in `slopsniff.config.mjs`, chosen by the user.
