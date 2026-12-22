import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets', 'visual-regression');
await fs.mkdir(out, { recursive: true });

let playwright;
try {
  const modulePath = process.env.PLAYWRIGHT_PATH;
  playwright = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
} catch {
  console.error('Playwright is required to recapture fixtures. Install it with: npm install --no-save playwright');
  process.exit(2);
}

const browser = await playwright.chromium.launch({ headless: true });
const fixtures = [
  { file: 'examples/slop/index.html', prefix: 'slop' },
  { file: 'examples/slopsniff/index.html', prefix: 'clean' },
];
const sizes = [
  { name: 'desktop', width: 1366, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

try {
  for (const fixture of fixtures) {
    for (const size of sizes) {
      const page = await browser.newPage({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: 1,
        isMobile: size.name === 'mobile',
        hasTouch: size.name === 'mobile',
      });
      await page.goto(pathToFileURL(path.join(root, fixture.file)).href, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
      const target = path.join(out, `${fixture.prefix}-${size.name}.png`);
      await page.screenshot({ path: target, clip: { x: 0, y: 0, width: size.width, height: size.height } });
      console.log(`captured ${path.relative(root, target)}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
