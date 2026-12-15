# Hartline — Independent Portfolio Version

An independent, portfolio-safe reconstruction **inspired by** the design and
interaction principles of [LxL Creative](https://www.lxlcreative.co.uk/).
All branding, project titles, clients, people and artwork here are **fictional
and original** to this study. No original LxL campaign photography, logos or
copy are used. See `../research/REFERENCE-REPORT.md` for the attributed
reference investigation.

## Run it

No build step, no dependencies (fonts load from Google Fonts):

```bash
cd portfolio-version
python -m http.server 4173
# then open http://localhost:4173/
```

Routes (hash-based): `#/` home · `#/work` · `#/work/<slug>` (21 projects) ·
`#/services` · `#/service/<slug>` (8 services) · `#/studios` · `#/about` ·
`#/contact` · `#/privacy`.

## Features

- Responsive header with Work/Services dropdown mega-panels + mobile menu
- Homepage hero with staggered headline rows, script overlays, animated SVG
  line ("thread") and a pointer/touch/keyboard **drag strip with momentum**
- Optional ambient-sound toggle (Web Audio, off by default)
- Work page: all 8 filters functional, asymmetric editorial grid
- Data-driven project detail pages (meta, per-service galleries, video
  placeholders with play buttons, "Next up…" chain)
- Services overview + 8 individual service pages (berry world)
- Hartline Studios division (sky/royal-blue world, 7 fictional campaigns)
- About page with fictional founder profiles
- Contact page with working copy-email interaction (fictional address)
- Rotating testimonials, scroll reveals, page-transition veil
- `prefers-reduced-motion` support throughout

## Files

- `index.html` — shell, header/nav
- `css/style.css` — design system (palette mirrors the reference swatches)
- `js/data.js` — all fictional content (single source of truth)
- `js/app.js` — routing, drag, filters, animations, interactions
- `check.mjs` — node sanity check (`node check.mjs`)
