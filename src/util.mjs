import crypto from 'node:crypto';

export function sha1hex(input) {
  return crypto.createHash('sha1').update(input).digest('hex');
}

const GLOB_SPECIAL = /[.+^${}()|[\]\\]/g;

/** Compile a small glob (`*`, `**`, `?`) into an anchored RegExp over forward-slash paths. */
export function globToRegExp(glob) {
  let g = String(glob).replace(/\\/g, '/').replace(/^\.\//, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        i++;
        if (g[i + 1] === '/') {
          i++;
          re += '(?:.*/)?';
        } else {
          re += '.*';
        }
      } else {
        re += '[^/]*';
      }
    } else if (c === '?') {
      re += '[^/]';
    } else {
      re += c.replace(GLOB_SPECIAL, '\\$&');
    }
  }
  return new RegExp('^' + re + '$');
}

export function compileGlobs(patterns) {
  return (patterns || []).map((p) => (p instanceof RegExp ? p : globToRegExp(p)));
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function truncate(value, max) {
  const s = String(value);
  return s.length > max ? s.slice(0, Math.max(0, max - 1)) + '…' : s;
}

export function padEnd(value, width) {
  return truncate(value, width).padEnd(width);
}

export function padStart(value, width) {
  return String(value).padStart(width);
}

export function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}
