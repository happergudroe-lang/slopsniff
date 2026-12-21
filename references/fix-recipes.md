# Fix recipes

Apply in order. Each recipe is **before → after → why**, with code you can paste and adapt. Stop when the audit passes and the page looks like the direction you named — not when the numbers are padded.

---

## 1. Background: kill the glow, commit to one ground

**Before**

```css
body { background: #0f172a; }
.blob { position: absolute; width: 520px; height: 520px; border-radius: 50%; filter: blur(120px);
        background: linear-gradient(135deg, #7c3aed, #4f46e5); opacity: .55; }
```

**After** (Editorial Ink)

```css
:root { --paper: #f3efe6; --ink: #17150f; --rule: #d6cfc0; --accent: #c8452a; }
body { margin: 0; background: var(--paper); color: var(--ink); }
/* no blobs. delete the elements and their CSS. */
```

**Why:** every blob adds zero information and forces the rest of the page to fight a coloured haze for contrast. A flat ground makes type, alignment and a single accent do the work.

---

## 2. Type: replace the default stack, set a real scale

**Before**

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap" rel="stylesheet">
```
```css
body { font-family: 'Inter', system-ui, sans-serif; }
h1 { font-size: clamp(36px, 6vw, 64px); letter-spacing: -0.03em; }
```

**After** (Editorial Ink)

```html
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Public+Sans:wght@400;500;600&display=swap" rel="stylesheet">
```
```css
:root {
  --serif: "Instrument Serif", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --sans:  "Public Sans", "Avenir Next", "Segoe UI", system-ui, sans-serif;
  --mono:  ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
body { font-family: var(--sans); font-size: 17px; line-height: 1.55; }
h1   { font-family: var(--serif); font-weight: 400; font-size: clamp(52px, 7.4vw, 98px);
       line-height: .96; letter-spacing: -.015em; margin: 0; }
.eyebrow { font-family: var(--mono); font-size: 12px; letter-spacing: .12em;
           text-transform: uppercase; color: var(--accent); }
```

**Why:** one family can't carry hierarchy alone. Three roles — display (personality), text (legibility), mono (labels/data) — give the page a voice immediately. The audit doesn't require a specific font; it only asks that the stack was chosen on purpose.

---

## 3. Hero: from centred slogan to a left-aligned argument

**Before**

```html
<section style="text-align:center">
  <span class="badge">✨ AI-Powered Workspace</span>
  <h1>Unlock your potential with <span class="gradient-text">AI that supercharges your workflow</span> 🚀</h1>
  <p class="sub">Seamlessly elevate your team's productivity with next-generation automation.</p>
  <button>Get Started Free</button>
</section>
```

**After**

```html
<section class="hero">
  <div>
    <p class="eyebrow">AI workspace · for small product teams</p>
    <h1>The AI workspace that <em>finishes</em> the thought.</h1>
    <p class="lede">Nimbus turns your notes, docs and tickets into drafts you can actually send.
       Connect a folder, ask in plain English, edit in place.</p>
    <div class="actions">
      <button class="cta">Start a 14-day trial</button>
      <a class="text-link" href="#method">See how it works</a>
    </div>
    <p class="fine">No card required. Works with Google Drive, Notion and plain Markdown.</p>
  </div>
  <aside class="index"><!-- numbered "what it does" list: 01 Draft / 02 Edit / 03 Recall --></aside>
</section>
```
```css
.hero { display: grid; grid-template-columns: 1.35fr .8fr; gap: 72px; padding: 84px 0 76px; }
```

**Why:** the reader's eye enters top-left. A left edge with a second column gives them a path: claim → proof → what it does → action. Centring removes the path and reads as a template. Write the headline as *what it is + who it's for + a concrete promise*, not an abstract benefit.

---

## 4. Decoration: emoji out, structure in

| Before | After |
|---|---|
| `<span class="badge">✨ AI-Powered Workspace</span>` | `<p class="eyebrow">AI workspace · for small product teams</p>` |
| `<h3>⚡ Lightning Fast</h3>` in a card | `01` in mono + `<h3>Connect a folder</h3>` as a ruled row |
| `<div class="icon">🎯</div>` | Remove. If an icon is truly needed, one inline SVG set, 1.5px stroke, currentColor |
| `★★★★★` | A real quote with a name and role, or nothing |

**Why:** emoji are the fastest "generated" tell and they render differently on every OS. Numbers and rules give the same rhythm with none of the noise.

---

## 5. Cards: flatten the 3-grid into rows or asymmetric columns

**Before**

```css
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
.card { background: rgba(255,255,255,.06); border-radius: 24px; padding: 28px;
        box-shadow: 0 24px 60px rgba(15,23,42,.55); backdrop-filter: blur(16px); }
```

**After**

```css
.steps { border-top: 1px solid var(--rule); }
.step  { display: grid; grid-template-columns: 76px minmax(190px, 250px) 1fr; gap: 24px;
         padding: 28px 0 30px; border-bottom: 1px solid var(--rule); }
.step .n { font-family: var(--mono); font-size: 13px; color: var(--accent); }
.step h3 { font-family: var(--serif); font-weight: 400; font-size: 30px; margin: 0; }
```

**Why:** equal cards say "three things, equally important, no further thought". Ruled rows can be scanned, hold longer copy, and look like a publication instead of a template. Equal-card grids are fine when the content is genuinely a set of peers — then vary the cards' internal rhythm instead of their chrome.

---

## 6. Buttons and surfaces: one radius token, no ambient shadows

```css
/* before */
.btn { border-radius: 999px; background: linear-gradient(135deg,#7c3aed,#4f46e5);
       box-shadow: 0 18px 48px rgba(124,58,237,.45); transition: all .3s ease; }

/* after */
.cta { font: inherit; font-weight: 600; font-size: 15px; color: var(--paper);
       background: var(--ink); border: 1px solid var(--ink); border-radius: 3px;
       padding: 15px 26px; transition: background-color .15s ease, border-color .15s ease; }
.cta:hover { background: var(--accent); border-color: var(--accent); }
```

Rules of thumb: radius 0–8px for controls; shadows only for true overlays (menus, modals) and kept small; transition named properties, never `all`.

---

## 7. Copy: concrete nouns, numbers, verbs

| Slop | Rewrite |
|---|---|
| Unlock your potential with AI that supercharges your workflow | Nimbus turns notes, docs and tickets into drafts you can send |
| Seamlessly elevate your team's productivity | One folder in, first drafts out. No prompt library to learn |
| Lightning fast | 400 ms median first token on a 200-page workspace |
| Trusted by 10,000+ teams worldwide | Delete, or use a real number you can link to |
| Harness the power of AI to streamline your workflow | Reads your folder first; cites the document behind every claim |
| Effortlessly transform your ideas into reality | Connect Google Drive or Notion; indexing takes about a minute |
| Take your work to the next level | Ships a draft you can edit side-by-side and send |

Four checks for any sentence on the page:

1. Can a competitor paste this sentence on their site unchanged? Then cut it.
2. Is there a number, a name, or a noun you could point at? If not, add one or delete.
3. Any `-ly` adverb? Delete it and see if the verb still works.
4. Does it promise an outcome you can't show next to it? Rewrite to what the product literally does.

---

## 8. Proof: honest or absent

- Replace "Trusted by 10,000+ teams" with a count that is real and linked (GitHub stars, a user counter, an invoice you can stand behind).
- One named quote with role and company beats three anonymous ones. If you have no users, write "Built in public — here's the changelog" instead. Zero is fine; invented proof is not.
- Show the product: a real screenshot or a real snippet of output. Generated 3D shapes are decoration, and they are the first thing a reader scrolls past.

---

## 9. Definition of done

- `node scripts/audit.mjs --root <project>` exits 0 with a score in the A/B range.
- Rendered at 1366px and 390px: one clear visual hierarchy, left edge aligned, no horizontal scroll, body text contrast ≥ 4.5:1, focus visible on every control.
- Every colour, font, radius and shadow in the diff comes from the direction you named.
- No user-facing string says `unlock`, `supercharge`, `seamlessly`, `elevate`, or invites the reader to "take it to the next level".
- The page still does what it did before: no routes, copy facts, or functionality were removed during the restyle.
