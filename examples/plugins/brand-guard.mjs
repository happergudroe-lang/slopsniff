/**
 * Example third-party plugin: two house rules for a fictional brand.
 *
 *   npx unslopped-cli audit examples/tailwind-slop --plugin examples/plugins/brand-guard.mjs
 *
 * A plugin is just { name, rules: [...] } exported as default. A rule is the same
 * object a built-in rule is written from: a RegExp, several RegExps, or detect(ctx).
 * You can also `import { definePlugin, defineRule } from 'unslopped-cli'` for
 * editor type hints — plain objects work without importing anything, which is why
 * this example needs no dependencies at all.
 */
export default {
  name: 'brand-guard',
  version: '1.0.0',
  description: 'House rules: no Comic Sans, no more than three keyframe animations per file.',
  rules: [
    {
      id: 'brand-banned-font',
      title: 'Banned brand typeface (Comic Sans)',
      group: 'type',
      weight: 5,
      cap: 1,
      pattern: /\bComic Sans(?: MS)?\b/gi,
      why: 'The brand book forbids Comic Sans everywhere, including fallback stacks.',
      tip: 'Remove Comic Sans from the font stack; use the brand text face.',
    },
    {
      id: 'brand-keyframe-budget',
      title: 'Over the keyframe budget',
      group: 'motion',
      weight: 3,
      cap: 2,
      perFile: true,
      detect(ctx) {
        const count = (ctx.text.match(/@keyframes\s+[\w-]+/g) || []).length;
        const over = count - 3;
        if (over > 0) ctx.add(ctx.text.indexOf('@keyframes'), { hits: over, note: `${count} @keyframes blocks in one file (budget 3)` });
      },
      why: 'Each keyframe block is a promise to animate; more than three in one file means motion is decoration.',
      tip: 'Keep the three keyframes that communicate state; delete the loops.',
    },
  ],
};
