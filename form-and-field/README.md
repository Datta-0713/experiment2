# FORM & FIELD

An independent creative production studio site: **37 real HTML pages**, four
colour themes, a scripted scroll/animation system, a Sanity Studio content
model, and a Cloudflare Pages–ready static build.

FORM & FIELD is a fictional studio. Every project, client, quote and contact
detail is invented demo content — the contact form validates locally and never
transmits or stores anything. Nothing here is presented as the official site of
any existing studio, and no third-party site code, copy, brand assets or media
are used.

## Requirements

- Node **22 LTS** (`.nvmrc` and `package.json#engines` pin `22.x`; newer local
  Node versions generally work but are not the target).
- npm (lockfile committed; use `npm ci` for reproducible installs).
- For E2E tests: a locally installed Google Chrome (`channel: 'chrome'` in
  `playwright.config.mjs`) — no browser download is required.

## Run it

```bash
npm ci
npm run dev        # generates all pages, then serves http://127.0.0.1:5180
```

`npm run dev` runs `npm run pages` first. After editing content data, CMS
schemas, templates or build scripts, regenerate the HTML:

```bash
npm run pages      # writes all 37 .html files + sitemap/robots/_redirects + theme CSS
npm run build      # pages + production bundle into dist/
npm run preview    # serve the built bundle locally
```

The dev server is pinned to **127.0.0.1:5180** with `strictPort` in
`vite.config.js`.

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite 8 (multi-page, `appType: 'mpa'`) |
| Markup | Hand-written HTML generated at build time from templates + content data |
| Styles | Plain CSS, custom properties (no Tailwind) |
| Scripts | Vanilla ES modules (no React, Next, TypeScript, custom backend) |
| Animation | GSAP 3 + ScrollTrigger, SplitText, Flip, Draggable, Inertia, Observer, CustomEase |
| Page transitions | Barba.js |
| Smooth scroll | Lenis |
| Fonts | Syne 700/800, Kalam 400/700, Manrope 500/600/700 — self-hosted woff2 |
| CMS | Sanity Studio v7 in `cms/` (separate package, own lockfile) |
| Hosting | Cloudflare Pages Free — static `dist/` |

## How the pages are produced

There is no client-side router producing HTML. `scripts/build-pages.mjs` loads
the content, validates it, and writes one real `.html` file per route into the
project root; Vite then treats each as an MPA entry.

```
src/data/*.js              fixture content (projects, services, site copy…)
scripts/lib/content/       content modes, Sanity fetch, fixture builder, validator
scripts/lib/rich-text.mjs  allowlisted Portable Text → HTML
scripts/templates/*        markup composed from normalised content
scripts/build-pages.mjs    → 37 .html files + meta files
scripts/build-meta.mjs     sitemap, robots, _redirects, theme overrides
src/main.js                Barba + per-page module init (no content rendering)
src/modules/*.js           animation and interaction per page type
src/styles/*.css           tokens → base → layout → components → per-page
cms/                       Sanity Studio schemas, structure and migration script
docs/                      DEPLOYMENT.md and SECURITY.md
tests/                     Vitest unit tests + Playwright E2E/axe tests
```

37 routes = 7 core pages (home, work, services, studios, about, contact,
privacy) + 21 case studies from one template + 8 service pages from one
template + `404.html`.

### Content modes (`CONTENT_SOURCE`)

The build supports two explicit content sources, both normalised to the same
shape and validated by `scripts/lib/content/validate.mjs` before any page is
written. See [`.env.example`](.env.example).

| Mode | When | Behaviour |
| --- | --- | --- |
| `fixture` (default) | no env var, or `CONTENT_SOURCE=fixture` | Builds from `src/data/*` and local media in `public/media/`. Treated as **demo**: every page gets `noindex, nofollow`, `robots.txt` disallows crawling, sitemap is empty. |
| `sanity` | `CONTENT_SOURCE=sanity` | Fetches **published** Sanity documents at build time over the public query API (`SANITY_PROJECT_ID`, `SANITY_DATASET`, optional `SANITY_API_VERSION`). Missing credentials, unreachable API or validation errors **fail the build loudly** — there is no silent fallback to fixture content. Uses Sanity's image CDN (`auto=format`, `fit=max`, hotspots, `srcset` widths) and Sanity-hosted video assets. |

The site build needs no write token. `SITE_URL` sets the public HTTPS origin
used for canonical, Open Graph, sitemap and robots URLs (default
`https://form-and-field.pages.dev`). `site.demoBuild` / the fixture mode drives
`isDemo`, `noindex` and the empty sitemap; only published, indexable routes on
a real Sanity build enter `sitemap.xml`.

## CMS (`cms/`)

Sanity Studio v7 with schemas for Site Settings, Navigation, Homepage, Projects,
Services, About, Studios, Contact, Privacy & Credits, and Design Settings —
with validation, reusable references, allowlisted Portable Text, palette-only
design tokens, safe link schemes and conditional EPK fields. The CMS is an
isolated npm package so it is never bundled into the public site.

- Studio + migration docs: [`cms/README.md`](cms/README.md)
- Dry-run migration output: [`cms/MIGRATION-REPORT.md`](cms/MIGRATION-REPORT.md)
- `npm run migrate` builds 37 unpublished `drafts.*` documents, 86 photo images
  + 5 posters, 5 videos (dry run by default; writes the report, no network).
- `npm run migrate:commit` (needs `cms/.env` with project/dataset and a
  migration-only `SANITY_API_WRITE_TOKEN`) uploads assets and creates/replaces
  the drafts idempotently. Nothing is published automatically; editors review
  and publish in the Studio.

## Themes

Four themes, switched per route and per scroll zone. Background, foreground and
nav colours tween over ~0.6s.

| Theme | Background | Text | Nav |
| --- | --- | --- | --- |
| `dark` | Deep Ink `#29231F` | Warm Cream `#FBF2C7` | Cream |
| `light` | Warm Cream `#FBF2C7` | Deep Ink | Ink |
| `berry` | Berry `#741B36` | Warm Cream | Cream |
| `studios` | Pale Sky `#E3F1F8` | Deep Ink | Studio Blue `#145FE8` |

Coral `#F15A37` is the accent throughout; Deep Berry `#5E142C` is the berry
surface and Warm White `#FFFEFA` the light surface. Colours resolve through CSS
custom properties in `src/styles/tokens.css`; Sanity Design Settings can only
pick from the allowlisted palette tokens and are emitted into a generated
external stylesheet.

## Motion and interaction

- **Entrance**: `yPercent 25 → 0` with `autoAlpha 0 → 1`, 0.75s, stagger 0.05,
  delay 0.15; scroll-triggered in batches.
- **Easing**: a global `osmo` CustomEase = `cubic-bezier(0.625, 0.05, 0, 1)`,
  default duration 0.6s, mirrored in CSS `--ease` / `--dur` tokens.
- **Transitions**: a two-panel diagonal veil covers the viewport on Barba
  `leave` and reveals on `enter`; scroll resets between pages; Barba `sync` is
  enforced per transition and each page registers cleanup in a central registry.
- **Nav**: hover-intent mega menu (90ms open / 150ms close) plus keyboard
  Enter/Space opening on a closed trigger; mobile drawer with focus trap,
  Escape close, focus restore and scroll lock; inner pages get a feathered scrim,
  the home page keeps a bare nav over its theme zones.
- **Home**: hero image cycling ~1500ms; service stack pinned and scroll-scrubbed;
  featured project stack scales earlier cards; testimonial autoplay (5s),
  circular portrait reveal and SplitText quotes; stats counters.
- **Work**: desktop locked draggable infinite rail with inertia and modular
  recentring; filter buttons + `?filter=` deep links, empty-state message,
  keyboard arrow support and three copies with only the middle accessible;
  mobile uses native scroll-snap with one copy.
- **Project**: per-project configurable EPK and social clips (EPK section only
  when `epk: true`), thumbnail crossfades, title fitting, pinned zoom.
- **Studios**: pointer drag gallery on `scrollLeft` plus keyboard scrolling.
- **Showreel**: FLIP lightbox from the nav trigger to the centred frame, focus
  trap, Escape close/focus restore, scroll lock, click-to-toggle playback with
  an autoplay-rejection fallback that never overrides a deliberate pause.
- **Reduced motion**: `prefers-reduced-motion` short-circuits the entrance,
  scrubs, stack, lightbox FLIP, theme tween and transitions, leaving static,
  fully visible content.

## Accessibility

Semantic landmarks, one `h1` per page, skip link, visible focus rings, labelled
controls, `aria-expanded`/`aria-pressed`/`aria-current`, `role="alert"` field
errors, live status messages, alt text on every photograph, and keyboard
support for nav/mega menu, mobile drawer, work carousel, filters, testimonials,
galleries and the lightbox. Automated axe scans (WCAG A/AA) run on every core,
project and service route at desktop and phone widths.

## Media and credits

Photographs and clips are Pexels stock, downloaded and optimised locally:
90 photographs at 1600 / 1000 / 640 px in AVIF + WebP, and 5 clips re-encoded
to H.264 1600px wide with poster frames. Sources, authors and licences are kept
in **[ASSET-CREDITS.md](ASSET-CREDITS.md)** (generated from
`media-credits.json` and `public/media/video/sources.json`). Fonts are the
latin subsets from Google Fonts, self-hosted in `public/fonts`, so the site
makes no third-party requests at runtime in fixture mode. In Sanity mode,
images/videos come from `cdn.sanity.io`.

## Quality gates

```bash
npm run lint            # ESLint 10 flat config
npm run format:check    # Prettier 3
npm run test:unit       # Vitest: 52 tests in 5 files (content, meta, rich text, carousel, fixtures)
npm run test:cms        # node --test: 10 migration tests (offline, no credentials)
npm run test:e2e        # builds, then Playwright + axe: 132 tests (real Chrome, local static server)
node scripts/check-encoding.mjs   # UTF-8 / mojibake sweep
npm audit               # site package: 0 vulnerabilities
```

The E2E suite (`tests/e2e/`, Playwright, `baseURL http://127.0.0.1:4173`,
served by `tests/e2e/server.mjs` with the same `_headers`/`_redirects` rules as
Cloudflare Pages) covers home motion, nav/mega menu/mobile drawer, work
carousel, projects, services, studios, contact form honesty, reduced motion,
all six target viewports (1440×900, 1366×768, 1024×768, 768×1024, 390×844,
360×800), SEO/meta/404, accessibility (axe WCAG A/AA) and security/CSP. Traces
are recorded on first retry (`--trace on` to force one); the suite is tuned to
be tolerant of slow developer machines.

## Hosting and security

- **Deployment** — Cloudflare Pages Free, root `form-and-field`, build
  `npm run build`, output `dist`, Node 22 (`NODE_VERSION=22`), `_headers`,
  generated `_redirects`, custom 404, and the Sanity published-only webhook →
  Cloudflare Deploy Hook setup: see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
  External accounts (Cloudflare, Sanity) are owner-created; this repo contains
  no credentials and does not deploy itself.
- **Security** — see [`docs/SECURITY.md`](docs/SECURITY.md): secrets handling,
  strict CSP (`style-src 'self'`, no inline styles/scripts), HSTS and hardening
  headers, honest contact form, optional future form-endpoint notes (server
  validation, rate limits, Turnstile), no analytics without a privacy update,
  2FA guidance, and dependency-audit status (site: 0; `cms/`: 17 transitive
  advisories in Sanity tooling, not deployed with the site).

## Layout notes

Breakpoints sit at **992px** (tablet: two-column layouts collapse, the drag
carousel becomes native scroll) and **768px** (phone: hero becomes a vertical
stack, the service card puts its still behind the copy, the footer pairs its
columns). Verified at 1440×900, 1366×768, 1024×768, 768×1024, 390×844 and
360×800.
