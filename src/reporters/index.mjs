import { renderConsole } from './console.mjs';
import { renderJson } from './json.mjs';
import { renderMarkdown } from './markdown.mjs';
import { renderHtml } from './html.mjs';
import { renderSarif } from './sarif.mjs';

export { renderConsole, renderJson, renderMarkdown, renderHtml, renderSarif };

export const FORMATS = ['console', 'json', 'markdown', 'html', 'sarif'];

export function renderReport(format, report, options = {}) {
  switch (format) {
    case 'console':
      return renderConsole(report, options);
    case 'json':
      return renderJson(report, options);
    case 'markdown':
    case 'md':
      return renderMarkdown(report, options);
    case 'html':
      return renderHtml(report, options);
    case 'sarif':
      return renderSarif(report, options);
    default:
      throw new Error(`unknown format "${format}" (available: ${FORMATS.join(', ')})`);
  }
}
