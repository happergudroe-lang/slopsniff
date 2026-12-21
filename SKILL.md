---
name: unslopped
description: Remove the generic "AI-generated" look from a vibecoded web UI and give it a real design direction. Use when the user says the site looks AI-made / cheap / template-y / "slop", asks to "make it look designed", "unslop this", "去掉 AI 味", "美化一下", or before shipping any landing page or app UI. Runs a static slop audit, picks a concrete design direction, applies prioritised fixes, and re-audits until the Slop Score passes.
---

# unslopped

AI coding agents converge on the same look: Inter, a purple-to-indigo gradient, a centered hero, glass cards with `rounded-3xl` and `shadow-2xl`, ✨ emoji, and copy that says "Unlock" and "Supercharge". unslopped finds those tells with a static audit, replaces them with a deliberate direction, and proves the change with the score.

## When to use

- The user says the UI "looks AI-generated", "looks like a template", "feels cheap", "太 AI 味", "像模板", or asks you to make it look designed.
- Before shipping a landing page, dashboard, or any screen a real person will judge.
- Right after you finish building a UI, as a self-check before showing the user.

## Workflow

1. **Audit first.** From the project root:

   ```bash
   node scripts/audit.mjs --root .            # add --json for machine output
   node scripts/audit.mjs examples/slop       # or audit a single folder / file
   ```

   It prints a **Slop Score** (0–100), a grade, and every signal with `file:line` evidence. Exit code is `1` when the score is at or above the threshold (default 25), so it doubles as a gate.
2. **Pick one direction, not a mix.** Read `references/directions.md` and choose the direction that fits the product's audience (or ask the user with two options if it is genuinely ambiguous). State the choice in one line before editing, e.g. "Direction: Editorial ink-on-paper".
3. **Apply fixes in this order** (details and before/after code in `references/fix-recipes.md`):
   1. kill the gradient / glow / glass background → commit to one background and one accent colour from the direction;
   2. replace the default font stack → direction's display + body + mono pairing, with a real type scale;
   3. rewrite the hero → left-aligned or asymmetric, specific headline, one primary action;
   4. remove decoration emoji and badge soup → plain type, numbers, rules, or a real inline SVG;
   5. flatten cards → borders, spacing, and alignment instead of radius + shadow;
   6. rewrite slop copy → concrete nouns, numbers, and verbs (never "Unlock", "Supercharge", "Seamlessly").
4. **Re-run the audit** until the score is below the threshold (grade A/B). Do not edit `scripts/audit.mjs` or hide classes to dodge it — remove the actual patterns.
5. **Look at it.** If a browser is available, screenshot at 1366px and 390px; check hierarchy, spacing, contrast (WCAG AA 4.5:1 for body text), and that nothing overflows on mobile.
6. **Report**: direction chosen, score before → after, the 3–5 highest-impact changes, and anything left as a warning.

## What the audit flags

Purple/indigo gradients, gradient-clipped text, glow blobs, glassmorphism, glow-in-the-dark (slate-950 + neon), default fonts (Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Nunito), decorative emoji (✨🚀🔥💡⚡🎯…), slop copy ("unlock", "supercharge", "seamlessly", "elevate", "revolutionize", "cutting-edge", "next-gen", "harness the power"…), `rounded-2xl/3xl/full` and large radii, `shadow-xl/2xl` and heavy box-shadows, centred-everything, 3-column feature card grids, fake social proof ("Trusted by", "Join 10,000+", "★★★★★"), and animation spam. The full list with weights lives in `references/slop-patterns.md`.

## Rules

- A direction is a constraint: once picked, every colour, font, radius and shadow must come from it. Mixing two directions is how slop comes back.
- Restyle, don't rebuild. Keep copy's facts, routes and functionality intact.
- No new heavy dependencies for looks. System font stacks, one optional Google Font, and CSS are enough.
- Fixing the score by changing the audit script is cheating; the script is the referee.
