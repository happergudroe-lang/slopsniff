/**
 * Dynamic class-name expansion.
 *
 * A static text audit cannot evaluate `rounded-${size}` or `'bg-' + color + '-500'`:
 * the resulting utility class never appears literally in the file, so every
 * pattern rule misses it. This module finds those concatenations in JS / JSX /
 * Vue / Svelte / Astro sources and expands each one into a small set of
 * representative utility tokens. The engine appends the tokens to a virtual
 * scan buffer and maps every virtual hit back to the line and column of the
 * original expression, so reports point at the real code and one expression
 * counts once per rule (no inflation from multiple candidate values).
 */

const JSISH = new Set(['.js', '.mjs', '.cjs', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.html', '.htm', '.mdx']);

const COLOR_FAMILIES = ['purple', 'indigo', 'violet', 'fuchsia', 'cyan'];

/** Choose representative Tailwind classes for a dynamic expression. */
function candidatesFor(prefixBase, exprName, suffix) {
  // prefixBase looks like "rounded-", "bg-", "hover:" already stripped.
  const low = exprName.toLowerCase();
  const colorHint = /(colou?r|accent|tone|hue|brand|palette|theme|shade|primary|secondary|variant|kind)/.test(low) || /(^|\.)c$/.test(low);
  const fontHint = /(font|family|typeface|face)/.test(low);
  const shade = /^-(?:50|[1-9]00)$/.test(suffix) ? suffix : '';
  const out = [];
  switch (prefixBase) {
    case 'rounded-':
      out.push('rounded-2xl', 'rounded-3xl', 'rounded-full');
      break;
    case 'shadow-':
      out.push('shadow-xl', 'shadow-2xl');
      break;
    case 'blur-':
      out.push('blur-2xl', 'blur-3xl');
      break;
    case 'backdrop-blur-':
      out.push('backdrop-blur-xl');
      break;
    case 'animate-':
      out.push('animate-glow', 'animate-shimmer', 'animate-float', 'animate-bounce', 'animate-pulse');
      break;
    case 'grid-cols-':
      out.push('grid-cols-3', 'grid-cols-4');
      break;
    case 'bg-gradient-to-':
      out.push('bg-gradient-to-r', 'bg-gradient-to-br', 'bg-gradient-to-tr');
      break;
    case 'bg-':
      // A dynamic colour class is one colour, not a palette: only emit the
      // chromatic candidates (adding a dark-surface candidate here would pair
      // with the neon candidate from the same expression and fake dark-neon).
      for (const f of COLOR_FAMILIES) out.push(`bg-${f}${shade || '-500'}`);
      break;
    case 'from-':
    case 'via-':
    case 'to-':
      if (colorHint || shade) {
        for (const f of COLOR_FAMILIES) out.push(`${prefixBase}${f}${shade || '-500'}`);
      }
      break;
    case 'text-':
      if (colorHint) for (const f of COLOR_FAMILIES) out.push(`text-${f}${shade || '-500'}`);
      break;
    case 'border-':
    case 'ring-':
    case 'fill-':
    case 'stroke-':
      if (colorHint) for (const f of COLOR_FAMILIES) out.push(`${prefixBase}${f}${shade || '-500'}`);
      break;
    case 'font-':
      if (fontHint) out.push('font-Poppins', 'font-Inter', 'font-Montserrat');
      break;
    default:
      break;
  }
  return [...new Set(out)];
}

const TEMPLATE_FRAGMENT = /[A-Za-z][A-Za-z0-9:-]*(?:-\$\{[^{}]+\})(?:-[A-Za-z0-9]+)*/g;
const TEMPLATE_PARTS = /^([A-Za-z][A-Za-z0-9-]*-)\$\{([^{}]+)\}((?:-[A-Za-z0-9]+)*)$/;
const CONCAT = /(['"])([A-Za-z][A-Za-z0-9:-]*-)\1\s*\+\s*([A-Za-z_$][\w$.]*)(?:\s*\+\s*(['"])(-[A-Za-z0-9-]*)\4)?/g;

/**
 * @param {string} text   file source
 * @param {string} ext    lowercase extension with dot
 * @returns {{expressions: number, tokens: {token: string, originIndex: number, source: string}[]}}
 */
export function expandDynamicClasses(text, ext) {
  if (!JSISH.has(ext) || !text.includes('$') && !text.includes('+')) return { expressions: 0, tokens: [] };
  const found = [];
  const seenOrigin = new Set();

  const push = (originIndex, source, prefix, expr, suffix) => {
    const key = `${originIndex}|${prefix}|${expr}|${suffix}`;
    if (seenOrigin.has(key)) return;
    seenOrigin.add(key);
    const rawPrefix = prefix.toLowerCase();
    const prefixBase = rawPrefix.split(':').pop();
    const tokens = candidatesFor(prefixBase, expr, suffix);
    for (const token of tokens) {
      found.push({ token, originIndex, source: source.slice(0, 60) });
    }
  };

  for (const m of text.matchAll(TEMPLATE_FRAGMENT)) {
    const frag = m[0];
    // drop leading variant prefixes like hover: / md: for the structural parse
    const stripped = frag.replace(/^(?:[a-z0-9-]+:)+/i, '');
    const parts = TEMPLATE_PARTS.exec(stripped);
    if (!parts) continue;
    push(m.index, frag, parts[1], parts[2].trim(), parts[3] || '');
  }
  for (const m of text.matchAll(CONCAT)) {
    const prefix = m[2];
    const expr = m[3];
    const suffix = m[5] || '';
    if (!prefix.endsWith('-')) continue;
    push(m.index, m[0], prefix, expr, suffix);
  }
  return { expressions: seenOrigin.size, tokens: found };
}
