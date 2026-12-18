# FORM & FIELD

Inspired from LxL Creative

FORM & FIELD is a site I built for a fictional creative production studio. It's 37 real HTML pages, four colour themes, a GSAP scroll and motion layer, a Sanity Studio content model and a static build ready for Cloudflare Pages.

All the content is made up — projects, clients, quotes and contact details are demo material, and the contact form only checks its fields in the browser. It doesn't send or store anything. No code, copy, brand assets or media from another studio's site are used.

## What's in it

- **37 real HTML pages**: 7 core pages (home, work, services, studios, about, contact, privacy), 21 case studies from one template, 8 service pages from one template, and a custom `404.html`.
- **Four themes** that switch per route and per scroll zone, with the colours tweening as you move down the page.
- **A motion layer** built with GSAP (ScrollTrigger, SplitText, Flip, Draggable, Inertia, Observer, CustomEase), Barba for page transitions and Lenis for smooth scrolling.
- **An intro loader** on every page: the `form&field` wordmark pops in on a cream plate, then two ribbon layers wipe away. It only plays on a cold open or reload, never on internal navigation.
- **A Sanity Studio** in `cms/` with schemas for every piece of content, validation, palette-only design tokens and a fixture-to-drafts migration.
- **Editable content without touching HTML**: the site builds from either local demo data (`fixture`) or published Sanity documents (`sanity`).

## Tech I used

| Layer | Choice |
| --- | --- |
| Build | Vite 8, multi-page (`appType: 'mpa'`) |
| Markup | HTML generated at build time from templates and content data |
| Styles | Plain CSS with custom properties (no Tailwind) |
| Scripts | Vanilla ES modules (no React, Next or TypeScript, no backend) |
| Animation | GSAP 3 with ScrollTrigger, SplitText, Flip, Draggable, Inertia, Observer, CustomEase |
| Page transitions | Barba.js |
| Smooth scroll | Lenis |
| Fonts | Syne 700/800, Kalam 400/700, Manrope 500/600/700 — self-hosted woff2 |
| CMS | Sanity Studio v7 in `cms/` (its own package and lockfile) |
| Hosting target | Cloudflare Pages Free, serving the static `dist/` folder |

## Why a multi-page build

I didn't want a single-page app doing everything. Every route is generated as a real `.html` file by `scripts/build-pages.mjs` from templates and content data, and Vite treats each one as an entry point. That means pages work without JavaScript, deep links and refreshes just work, and there's no client-side router producing content.

The trade-off is that navigation needs a little more thought, so Barba handles page transitions with a two-panel diagonal veil, and every page registers its own cleanup so scroll triggers, listeners and videos are torn down properly between routes.

## How the project is laid out

```
form-and-field/
├─ *.html / */index.html        37 generated pages (built, not hand-edited)
├─ 404.html                     custom error page
├─ scripts/
│  ├─ build-pages.mjs           content → validate → render every route + meta
│  ├─ build-meta.mjs            sitemap, robots.txt, _redirects, theme overrides
│  ├─ lib/content/              fixture | sanity loaders + shared validator
│  ├─ lib/                      rich-text renderer, markup and media helpers
│  ├─ templates/                shell, home, work, project, services, pages, partials
│  └─ make-credits.mjs          regenerates ASSET-CREDITS.md
├─ src/
│  ├─ main.js                   boot, Barba, veil, theme zones, module dispatch
│  ├─ lib/                      GSAP setup, cleanup registry, Lenis sync, carousel maths
│  ├─ modules/                  one file per page or behaviour (table below)
│  ├─ data/                     demo content: projects, services, homepage, site…
│  └─ styles/                   tokens, base, layout, components, one file per page…
├─ public/
│  ├─ _headers                  Cloudflare Pages headers, CSP and cache policy
│  ├─ boot.css                  first-paint theme background + intro loader styles
│  ├─ boot.js                   plain-script recovery for the intro loader
│  ├─ no-js.css                 hides the loader when JavaScript is off
│  ├─ fonts/                    self-hosted woff2 (latin subsets)
│  └─ media/photos|video/       optimised derivatives, posters, sources.json
├─ cms/                         Sanity Studio v7 (own package.json)
├─ docs/                        DEPLOYMENT.md, SECURITY.md
├─ media-credits.json           per-photo licence record
├─ ASSET-CREDITS.md             generated credits list
└─ vite.config.js, eslint/prettier configs, .nvmrc, .env.example
```

## The pages and content

`scripts/build-pages.mjs` loads the content, validates it and writes one `.html` file per route into the project root. There are two content sources, both normalised to the same shape and checked by `scripts/lib/content/validate.mjs` before anything is written:

| Mode | When | What happens |
| --- | --- | --- |
| `fixture` (default) | no env var, or `CONTENT_SOURCE=fixture` | Builds from `src/data/*` and local media in `public/media/`. Treated as a demo: every page gets `noindex, nofollow`, `robots.txt` disallows crawling and the sitemap is empty. |
| `sanity` | `CONTENT_SOURCE=sanity` | Fetches **published** Sanity documents at build time through the public query API. Uses Sanity's image CDN (`auto=format`, `fit=max`, hotspots, `srcset` widths) and Sanity-hosted video. Missing credentials, an unreachable API or invalid content stops the build with an error — there's no silent fallback to fixture data. |

A few decisions behind the content pipeline:

- **No silent fallback.** Both modes go through the same validator, and a broken Sanity setup fails the build loudly instead of quietly serving demo pages.
- **Demo protection.** Fixture builds emit `noindex, nofollow`, an empty sitemap and `Disallow: /`; only a real Sanity build puts routes into `sitemap.xml`.
- **Design settings.** Editors can only pick from nine allowlisted palette tokens. Anything that differs from the defaults is written to `src/styles/theme-overrides.css` at build time — never inline styles, because the CSP is strict.
- **Escaping and rich text.** Templates escape every value. The Portable Text renderer only emits allowlisted blocks and marks, and checks link targets (internal `/…`, `https://`, `mailto:`, `tel:` — no `javascript:` or protocol-relative URLs).
- **Missing legacy photos.** Two stock ids referenced by old fixture entries were never downloaded. The fixture builder skips them and the migration lists them as skipped; nothing is invented to replace them.

## Modules

| Module | What it handles |
| --- | --- |
| `main.js` | Boot, Barba lifecycle, diagonal veil, page-module dispatch, theme zones, cleanup, scroll reset, active nav, font-ready refresh |
| `loader.js` | Intro loader: wordmark pop, two-layer wipe exit, skip on internal navigation, safety timers |
| `theme.js` | Tweens `--bg`/`--fg`/nav colour over 0.6s; watches `[data-theme-to]` zones on scroll |
| `nav.js` | Hover-intent mega menu (90ms/150ms) plus Enter/Space; mobile drawer with focus trap, Escape, focus restore and scroll lock; active link; compact/scrim state |
| `entrance.js` | Batched `yPercent`/`autoAlpha` reveals; skipped under reduced motion |
| `home.js` | Hero cycling, service stack scrub, about crossfade, featured stack, testimonials, stats |
| `work.js` | Infinite draggable/scrollable carousel with recentring, filters and `?filter=` deep links, empty state, status text, mobile scroll-snap |
| `project.js` | Thumbnail-driven hero crossfade, title fitting, scrubbed settle, per-project EPK/social video blocks |
| `services.js` | Service index rows and in-page jump navigation |
| `gallery.js` | Drag gallery on `scrollLeft` with inertia pointer drag; keyboard rAF scroll tween |
| `video.js` | Deferred `data-src` loading, play/mute, posters, pause on route cleanup |
| `lightbox.js` | FLIP showreel dialog, focus trap, Escape + focus restore, scroll lock, autoplay fallback that never overrides a deliberate pause |
| `contact.js` | Local validation, clear "not connected" status, email draft/mailto, clipboard copy with fallback |
| `cursor.js`, `magnetic.js` | Custom cursor and subtle magnetic pull (pointer: fine only) |

`nav.js`, `cursor.js` and `lightbox.js` are page chrome, so they bind their document/window listeners once at boot. Everything that belongs to a page goes through `listen()`/`onCleanup()` in `src/lib/context.js` so it can be torn down on navigation.

## The intro loader

Every page opens on a cream plate with the `form&field` wordmark popping in one letter at a time — solid letters, with the `&` staying coral like the navbar — then two ribbon layers wipe away to reveal the page. It plays on a cold arrival or reload; clicks between pages are marked in `sessionStorage` and skip it.

A few things I made sure of:

- `public/boot.css` loads in `<head>` before the bundled CSS. It paints the right theme background on first paint (so there's no white flash) and hides the loader after 8s as a CSS-only failsafe. `public/no-js.css` hides it immediately when scripting is off, and `prefers-reduced-motion` skips it entirely.
- `public/boot.js` is a small plain script that takes the scroll lock and releases the overlay and lock at 8s even if the module bundle fails to load. `loader.js` checks its flag first, so a bundle that starts late doesn't restart the intro.
- `src/modules/loader.js` waits for fonts before playing, then wipes out. It has its own 7s safety timer.
- The scrollbar is hidden on `html`/`body` in `src/styles/base.css`.

## Themes

Four themes, switched per route and per scroll zone. Background, foreground and nav colours tween over about 0.6s.

| Theme | Background | Text | Nav |
| --- | --- | --- | --- |
| `dark` | Deep Ink `#29231F` | Warm Cream `#FBF2C7` | Cream |
| `light` | Warm Cream `#FBF2C7` | Deep Ink | Ink |
| `berry` | Berry `#741B36` | Warm Cream | Cream |
| `studios` | Pale Sky `#E3F1F8` | Deep Ink | Studio Blue `#145FE8` |

Coral `#F15A37` is the accent throughout. Deep Berry `#5E142C` is the berry surface and Warm White `#FFFEFA` the light surface. Colours come from CSS custom properties in `src/styles/tokens.css`.

## Motion and interaction

- **Entrance**: `yPercent 25 → 0` with `autoAlpha 0 → 1`, 0.75s, stagger 0.05, delay 0.15; scroll-triggered in batches.
- **Easing**: a global `osmo` CustomEase (`cubic-bezier(0.625, 0.05, 0, 1)`), default duration 0.6s, mirrored in the CSS `--ease` and `--dur` tokens.
- **Transitions**: a two-panel diagonal veil covers the viewport on Barba `leave` and reveals on `enter`; scroll resets between pages; cleanup is registered per page.
- **Nav**: hover-intent mega menu (90ms open / 150ms close) and Enter/Space opening; mobile drawer with focus trap, Escape, focus restore and scroll lock. Inner pages get a feathered scrim behind the nav; home keeps a bare nav over its theme zones.
- **Home**: hero images cycle about every 1.5s; the service stack is pinned and scrubbed; featured project cards scale as earlier ones pass; testimonials autoplay every 5s with a circular portrait reveal and SplitText quotes; stats count up.
- **Work**: desktop has a locked draggable infinite rail with inertia and modular recentring; filters and `?filter=` deep links work; arrow keys move between slides; the rail is cloned three times with only the middle copy accessible. Mobile uses native scroll-snap with one copy.
- **Project**: EPK and social clips are configured per project (the EPK section only appears when `epk: true`), with thumbnail crossfades, title fitting and a pinned zoom.
- **Studios**: pointer-drag gallery on `scrollLeft`, plus keyboard scrolling.
- **Showreel**: FLIP lightbox from the nav button to a centred frame, with focus trap, Escape close and focus restore, scroll lock, and click-to-toggle playback. If autoplay is rejected it falls back to muted playback, but never overrides a deliberate pause.
- **Reduced motion**: `prefers-reduced-motion` short-circuits the entrance, scrubs, stack, lightbox FLIP, theme tween, loader and transitions, leaving static, fully visible content.

## Accessibility

Semantic landmarks, one `h1` per page, skip link, visible focus rings, labelled controls, `aria-expanded`/`aria-pressed`/`aria-current`, `role="alert"` field errors, live status messages, alt text on every photograph, and keyboard support for the nav, mega menu, mobile drawer, work carousel, filters, testimonials, galleries and the lightbox.

## Photos, fonts and credits

Photographs and clips come from Pexels and were downloaded and optimised locally: 86 photographs from 71 photographers at 1600 / 1000 / 640 px in AVIF and WebP, and 5 clips re-encoded to H.264 at 1600px wide with poster frames. Sources, authors and licences are listed in **[ASSET-CREDITS.md](ASSET-CREDITS.md)**, generated from `media-credits.json` and `public/media/video/sources.json` by `node scripts/make-credits.mjs`.

- **Photographs and video**: Pexels, under the [Pexels licence](https://www.pexels.com/license/) — free for commercial use, no attribution required, no reselling the unmodified files as stock. I credit them anyway so each file can be traced.
- **Fonts**: Syne, Manrope and Kalam from Google Fonts, all under the [SIL Open Font License 1.1](https://openfontlicense.org/). The `.woff2` files in `public/fonts` are the latin subsets, self-hosted so the site makes no third-party requests at runtime in fixture mode. In Sanity mode, images and videos come from `cdn.sanity.io`.

## What's simulated on purpose

- **Contact form** — validates locally, calls no endpoint, stores and logs nothing. It says clearly that nothing was sent and offers to prepare an email draft or copy the address.
- **Testimonials** — sample copy, labelled as sample, with invented names.
- **Projects, clients, studio address, phone, socials** — fictional demo content.
- **Showreel and studio clips** — Pexels stock footage, not a real studio reel.

## Things worth knowing

- **Hero wordmark** is sized by dividing the available width by the measured Syne 800 advance width for `form&field` (7.69em). Re-measure it if the display font changes.
- **Project titles** are fitted in JS by measuring overflow once per resize, because case-study names vary a lot in width.
- **Work rail** clones slides three times on desktop and once on mobile, so the DOM differs by breakpoint on purpose.
- **Two background clips have no audio and stay muted** (they're decorative). The showreel is the only clip with sound and only plays in the lightbox.
- **Breakpoints**: 992px (tablet — two-column layouts collapse, the drag carousel becomes native scroll) and 768px (phone — the hero stacks vertically, the service card moves its still behind the copy, the footer pairs its columns).
- **No analytics, cookie banner or consent flow.** The privacy page describes what actually happens: no cookies, no tracking, no third-party requests in fixture mode.
- **No backend or form endpoint.** Static hosting only.
- **Real launch content is still pending.** Fixture content is demo-labelled and `noindex`. Replace the contact email, domain, studio details, project and service copy and privacy text before launch.
- **CMS dependency advisories.** `cms/` has 17 transitive advisories in Sanity CLI/Studio tooling (details in `docs/SECURITY.md`). I haven't force-fixed them because that downgrades Sanity to v6; the CMS isn't part of the deployed site anyway.
- If Vite serves stale CSS after a big style edit, stop the server, delete `node_modules/.vite` and start again — the module graph caches inlined CSS.

## Running it locally

Node 22 LTS (`.nvmrc` and `package.json#engines` pin `22.x`) and npm.

```bash
npm ci
npm run dev            # generates all pages, then serves http://127.0.0.1:5180
npm run build          # production build into dist/
npm run preview        # serve the built bundle locally
npm run lint           # ESLint
npm run format:check
```

The dev server is pinned to `127.0.0.1:5180` with `strictPort`, so it fails instead of quietly moving to another port.

```bash
# real content from Sanity (read-only env; see .env.example)
CONTENT_SOURCE=sanity SANITY_PROJECT_ID=… SANITY_DATASET=production npm run build
```

## Sanity Studio (`cms/`)

Sanity Studio v7 with schemas for Site Settings, Navigation, Homepage, Projects, Services, About, Studios, Contact, Privacy & Credits, and Design Settings. The Studio has validation, reusable references, allowlisted Portable Text, palette-only design tokens, safe link schemes and conditional EPK fields. It's a separate npm package, so none of it ends up in the public site bundle.

- Studio, schema and migration docs: [`cms/README.md`](cms/README.md)
- `npm run migrate` builds 37 unpublished `drafts.*` documents, 86 photo images, 5 posters and 5 videos. Dry run by default, no network.
- `npm run migrate:commit` needs `cms/.env` with the project, dataset and a migration-only `SANITY_API_WRITE_TOKEN`. It uploads assets and creates the drafts, leaving existing drafts untouched; add `-- --overwrite` to replace them. Nothing is published automatically — I review and publish in the Studio.
- The account setup and migrate steps are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Deployment and security

- **Deployment** — built for Cloudflare Pages Free: repository root, build `npm run build`, output `dist`, Node 22 (`NODE_VERSION=22`), `_headers`, generated `_redirects`, custom 404, and a Sanity published-only webhook → Cloudflare Deploy Hook. The full walkthrough is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
- **Security** — [`docs/SECURITY.md`](docs/SECURITY.md) covers secrets handling, the strict CSP (`style-src 'self'`, no inline styles or scripts), HSTS and hardening headers, the contact form, what to do before wiring a real endpoint, and dependency-audit status (site: 0; `cms/`: 17 transitive advisories in Sanity tooling, not deployed with the site).
