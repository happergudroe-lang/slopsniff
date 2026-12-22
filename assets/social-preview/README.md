# Social preview and README hero

`social-preview.png` is the 1280×640 card shown when the repository is shared on GitHub, X, LinkedIn, Slack and Discord. The same image is the first screen of the README.

| File | Purpose |
| --- | --- |
| `social-preview.html` | Source layout — 1280×640, paper background, before/after fixtures side by side |
| `social-preview.png` | Rendered output; upload this to GitHub → Settings → Social preview and commit it here |

## Re-rendering

The PNG is rendered from the HTML with any Chromium-based browser at a 1280×640 viewport:

```js
// dev-only helper, Playwright is not a package dependency
import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
await page.goto('file://' + process.cwd() + '/assets/social-preview/social-preview.html', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'assets/social-preview/social-preview.png' });
await browser.close();
```

The image uses the four committed fixtures in `../visual-regression/`; regenerate those first with `npm run capture:fixtures` if an example page changed, then re-render this card so the scores and screenshots stay truthful.

## Setting it on GitHub

GitHub has no API for social previews. After the PNG changes, upload it manually at **Settings → Social preview → Edit → Upload an image**; the upload is saved immediately. Verify with:

```bash
curl -sL https://github.com/happergudroe-lang/slopsniff | grep og:image
```

`og:image` should point at `repository-images.githubusercontent.com/...` rather than the default `opengraph.githubassets.com` card.
