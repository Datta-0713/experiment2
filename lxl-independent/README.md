# FORM & FIELD

An original, independent front-end build of a creative production studio site:
37 routes, four colour themes, and a fully scripted scroll/animation system.

FORM & FIELD is a fictional studio. Every project, client, quote and contact
detail on the site is invented for this build — the contact form validates
locally and never transmits anything. Nothing here is presented as an official
site for any existing studio.

> The site was built as a study of a reference layout. No original code, copy,
> brand assets or media from the reference are used; the palette, section order
> and animation choreography were reimplemented from scratch.

## Run it

```bash
npm install
npm run dev        # generates all pages, then serves on http://127.0.0.1:5180
```

`npm run dev` runs `npm run pages` first. Any time you edit a template or the
data modules, regenerate the HTML:

```bash
npm run pages      # writes all 37 routes as real .html files
npm run build      # pages + production bundle into dist/
npm run preview    # serve the built bundle
```

Dev server is pinned to **port 5180** with `strictPort` in `vite.config.js`
(another local project occupies 5173).

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite 8 (multi-page, `appType: 'mpa'`) |
| Markup | Hand-written HTML, generated at build time from templates |
| Styles | Plain CSS, 14 files, custom properties |
| Scripts | Vanilla ES modules |
| Animation | GSAP 3 + ScrollTrigger, SplitText, Flip, Draggable, Inertia, Observer, CustomEase |
| Page transitions | Barba.js |
| Smooth scroll | Lenis |
| Fonts | Syne 700/800, Kalam, Manrope 500/600/700 — self-hosted woff2 |

No React, Next, TypeScript, Tailwind, jQuery, Webflow, Odyn or Finsweet.

## How the pages are produced

There is no client-side router producing HTML. `scripts/build-pages.mjs` imports
the data modules and the templates, and writes one real `.html` file per route
into the project root. Vite then treats each as an MPA entry.

```
src/data/*.js          content only — projects, services, nav, themes, site copy
scripts/templates/*    markup, composed from the data
scripts/build-pages.mjs  →  37 .html files
src/main.js            Barba + per-page module init (no content rendering)
src/modules/*.js       animation and interaction for each page type
src/styles/*.css       tokens → base → layout → components → per-page
```

37 routes = 7 core pages (home, work, services, studios, about, contact,
privacy) + 21 case studies from one template + 8 service pages from one
template + `404.html`.

## Themes

Four themes, switched per-route and per-scroll-zone. Background and foreground
are tweened over ~0.6s; the nav has its own foreground token because the studios
theme sets navigation in Studio Blue over Pale Sky while body copy stays ink.

| Theme | Background | Text | Nav |
| --- | --- | --- | --- |
| `dark` | Deep Ink `#29231F` | Warm Cream `#FBF2C7` | Cream |
| `light` | Warm Cream `#FBF2C7` | Deep Ink | Ink |
| `berry` | Berry `#741B36` | Warm Cream | Cream |
| `studios` | Pale Sky `#E3F1F8` | Deep Ink | Studio Blue `#145FE8` |

Coral `#F15A37` is the accent throughout; Deep Berry `#5E142C` is the berry
surface and Warm White `#FFFEFA` the light surface. Every colour resolves
through a custom property in `src/styles/tokens.css` — there are no scattered
literals in layout code.

## Motion

- **Entrance**: `yPercent 25 → 0` with `autoAlpha 0 → 1`, 0.75s, stagger 0.05,
  delay 0.15. Scroll-triggered in batches so long pages stagger in view.
- **Easing**: a global `osmo` CustomEase = `cubic-bezier(0.625, 0.05, 0, 1)`,
  default duration 0.6s, mirrored in the CSS `--ease` / `--dur` tokens.
- **Transitions**: a two-panel diagonal veil covers the viewport on Barba
  `leave` and reveals on `enter`; scroll position resets between pages.
- **Nav scrim**: inner pages get a translucent bar once scrolled, feathering out
  below the bar so headings and body copy never read through the links. The
  home page skips it, because its nav colours already follow each theme zone
  and a bar edge would cut across the oversized hero wordmark.
- **Hero**: image cycling every ~1500ms with preloading, pausable via dots.
- **Service stack**: pinned, scroll-scrubbed cards that rest, then rise to cover
  the previous one (8px deck offset, 0.95 scale on the featured stack).
- **Work index**: desktop is a locked, draggable infinite rail with inertia
  (`edgeResistance 0.85`, `dragResistance 0.05`); mobile falls back to native
  scroll-snap so touch momentum is the platform's own.
- **Testimonials**: 5000ms autoplay, circular `clip-path` reveal on the
  portrait, SplitText on the quote, prev/next/dot controls.
- **Media**: scroll-driven crossfades, a pinned zoom on the closing film, a
  FLIP showreel lightbox, and subtle magnetic hover on controls.

`prefers-reduced-motion` is honoured throughout: the entrance system, scroll
scrubs and the service stack all fall back to static, fully visible layouts
(the stack becomes a plain list), and transitions collapse to ~0.

## Accessibility

Semantic landmarks, one `h1` per page, skip link, visible focus rings, labelled
controls, `aria-expanded`/`aria-pressed`/`aria-current` on interactive state,
`role="alert"` field errors, alt text on every photograph, and keyboard support
for the project galleries, filters, testimonial controls and the lightbox
(Escape closes, focus is held inside while open).

## Media

All photographs and clips are Pexels stock, downloaded and optimised locally:

- 90 photographs at 1600 / 1000 / 640 px in AVIF + WebP (540 files).
- 5 clips re-encoded to H.264 at 1600px wide, with poster frames.
- Sources, authors and licences: **ASSET-CREDITS.md**.

Photographs are lazy-loaded below the fold and served through `<picture>` with
AVIF first. Fonts are the latin subsets from Google Fonts, self-hosted in
`public/fonts`, so the site makes no third-party requests at runtime.

## Layout notes

Breakpoints sit at **992px** (tablet: two-column layouts collapse, the drag
carousel becomes native scroll) and **768px** (phone: hero becomes a vertical
stack, the service card puts its still behind the copy, the footer pairs its
columns). Verified at 1440×900, 1366×768, 1024×768, 768×1024, 390×844 and
360×800.
