/**
 * Brand identity exemptions.
 *
 * slopsniff's colour/typography rules are pattern heuristics: a brand whose
 * actual palette is violet or whose actual typeface is Poppins will trip them
 * even though the design is deliberate. The fix is configuration, not rewriting
 * a brand to please a linter — declare the brand here and those values are
 * masked before the rules run (same offsets, so every location and baseline
 * fingerprint still points at the real source line).
 */

const HEX3 = /^#?[0-9a-f]{3}$/i;
const HEX6 = /^#?[0-9a-f]{6}([0-9a-f]{2})?$/i;
const FAMILY_RE = /^[a-z]+$/;

export function emptyBrand() {
  return { colors: [], families: [], fonts: [] };
}

function normColor(value, label) {
  const v = String(value).trim();
  if (!HEX3.test(v) && !HEX6.test(v)) {
    throw new Error(`${label}: brand.colors entries must be hex colours like "#7c3aed" (got ${JSON.stringify(value)})`);
  }
  return '#' + v.replace(/^#/, '').toLowerCase();
}

/**
 * Validate and normalise a `brand` object from config / CLI.
 * @param {any} raw
 * @param {string} label
 */
export function parseBrand(raw, label = 'config') {
  if (raw === undefined || raw === null) return emptyBrand();
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`${label}: brand must be an object with colors / families / fonts arrays`);
  }
  const allowed = new Set(['colors', 'families', 'fonts']);
  for (const key of Object.keys(raw)) {
    if (!allowed.has(key)) throw new Error(`${label}: unknown brand option "${key}" (allowed: colors, families, fonts)`);
  }
  const out = emptyBrand();
  for (const key of ['colors', 'families', 'fonts']) {
    const list = raw[key];
    if (list === undefined) continue;
    if (!Array.isArray(list) || list.some((v) => typeof v !== 'string' || !v.trim())) {
      throw new Error(`${label}: brand.${key} must be an array of non-empty strings`);
    }
    for (const item of list) {
      if (key === 'colors') out.colors.push(normColor(item, label));
      else if (key === 'families') {
        const f = item.trim().toLowerCase();
        if (!FAMILY_RE.test(f)) throw new Error(`${label}: brand.families entries must be single words like "violet" (got ${JSON.stringify(item)})`);
        out.families.push(f);
      } else {
        out.fonts.push(item.trim());
      }
    }
  }
  out.colors = [...new Set(out.colors)];
  out.families = [...new Set(out.families)];
  out.fonts = [...new Set(out.fonts)];
  return out;
}

export function mergeBrand(base, extra) {
  return {
    colors: [...new Set([...(base.colors || []), ...(extra.colors || [])])],
    families: [...new Set([...(base.families || []), ...(extra.families || [])])],
    fonts: [...new Set([...(base.fonts || []), ...(extra.fonts || [])])],
  };
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Replace declared brand values with block characters of the same UTF-16 length
 * so all offsets, line numbers and columns stay identical.
 * @returns {{text: string, masked: number}}
 */
export function applyBrandMask(text, brand) {
  if (!brand || (!brand.colors?.length && !brand.families?.length && !brand.fonts?.length)) {
    return { text, masked: 0 };
  }
  let out = text;
  let masked = 0;
  const mask = (m) => '█'.repeat(m.length);

  for (const color of brand.colors || []) {
    const digits = color.replace(/^#/, '');
    let re;
    if (digits.length === 3) re = new RegExp(`#${digits}(?![0-9a-f])`, 'gi');
    else re = new RegExp(`(?<![0-9a-f])#?${digits}(?![0-9a-f])`, 'gi');
    out = out.replace(re, (m) => { masked += 1; return mask(m); });
  }
  for (const family of brand.families || []) {
    const re = new RegExp(`\\b${escapeRe(family)}\\b`, 'gi');
    out = out.replace(re, (m) => { masked += 1; return mask(m); });
  }
  for (const font of brand.fonts || []) {
    const re = new RegExp(`\\b${escapeRe(font)}\\b`, 'gi');
    out = out.replace(re, (m) => { masked += 1; return mask(m); });
  }
  return { text: out, masked };
}
