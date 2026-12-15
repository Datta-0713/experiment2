# LxL Creative — Complete Clone Analysis Report

Live site: https://www.lxlcreative.co.uk/
Local clone: `original-clone/site/` served by `serve.py` on port **8917** (http://localhost:8917/)
Analysis date: 14 Dec 2026. Everything below was read from the actual delivered code in the clone (HTML, both CSS files, the custom JS bundle, all library files), not from memory or guesswork. Where something could not be obtained, it is marked **NOT LOCAL**.

---

## 1. What the site is

A Webflow-built marketing/portfolio site for **LxL Creative**, a creative/production agency (key art, editorial, EPK, social campaigns, unit photography, activations, creative direction, shoot production). 36 pages:

| Group | Pages |
|---|---|
| Core | Home, Work index, Services index, LxL Studios, About, Contact, Privacy Policy (7) |
| Work case studies (21) | bake-off, beauty-and-the-geek-nl, britains-got-talent, fear, funny-woman, hakken-over-de-sloot, malice, mary-and-george, maxton-hall, molly-mae-behind-it-all, my-fault-your-fault-london, passenger, rivals, sas-rogue-heroes, steal, the-day-of-the-jackal, the-death-of-bunny-munro, the-grand-tour, the-iris-affair, the-split-barcelona, the-summit-de |
| Service pages (8) | activations, creative-direction, editorial, epk, key-art, shoot-production, social-campaigns, unit |

All content (project lists, case-study galleries, testimonials) is baked into the HTML at publish time by Webflow CMS — there is no runtime CMS/API call on the client except Finsweet list helpers (below).

## 2. Technology stack (verified from files on disk)

| Layer | Technology | Evidence in clone |
|---|---|---|
| Page builder / CMS | **Webflow** (exported static site) | `webflow.shared.b3cf6bc85.min.css` (1178 rules), `webflow.schunk.8cc0adda2730e173.js`, `webflow.751e0867.148dc658e77a3916.js`, classes like `w-nav`, `w-dyn-items`, `w-richtext` |
| Routing / page transitions | **Barba.js** `@barba/core@2.10.3` | `barba.umd.min.js`; `barba.init({debug:false, timeout:7000, preventRunning:true, transitions:[{name:"default", sync:true, once, leave, enter}]})` |
| Smooth scroll | **Lenis 1.3.17** | `lenis.js`; `new Lenis({lerp:.165, wheelMultiplier:1.25})`, driven by gsap.ticker, `gsap.ticker.lagSmoothing(0)`, stopped/started around transitions and drags |
| Animation engine | **GSAP 3.15** + plugins | gsap, ScrollTrigger, CustomEase, DrawSVGPlugin, InertiaPlugin, Draggable, Observer, Flip, SplitText, ScrollToPlugin — all registered in one call |
| Site-wide JS framework aid | **Finsweet Attributes v2** | `attributes.js` + 12 chunk files; "list" module used (filter/sort/paginate helpers), nav nest-targets filled from CMS lists |
| Theme system | **Lumos theme-collector** (Finsweet/Lumos) | `theme-collector.js` (4.6 KB) exposes `colorThemes.getTheme(name)`; bundle animates `body` background/foreground vars per theme |
| Custom interactions | **Odyn bundle** `cdn.odyn.dev/auto/shdd/bundle.js` (92.5 KB) + `staging/shdd/bundle.css` (110 KB) | The site's own code — all feature modules in §6. Minified, **no source map** |
| Video | **Bunny CDN HLS** + hls.js 1.6.11 | Playlists at `vz-c0fa1f6d-a21.b-cdn.net/<id>/playlist.m3u8`; bundle lazy-loads hls.js from jsDelivr only when a player initializes |
| jQuery | jQuery 3.5.1 (Webflow dependency) | Localized copy of the Webflow-hosted file |
| Fonts | Owners Wide 500/700, Scribo Rough Pro, Manrope 500/600 | 5 `.woff2` files local; `@font-face` in Webflow CSS |

Everything above is **fully local in the clone** except the HLS video streams themselves (§9).

## 3. Local file inventory (measured)

- **36 HTML pages** — 114–228 KB each (home is largest at 228 KB).
- **Assets**: 312 `.avif` images (32.1 MB), 9 `.jpg`, 3 `.png`, 1 `.svg`, 5 `.woff2` fonts.
- **JS**: 30 files + jQuery (0.9 MB total) — every library + the custom Odyn bundle + hls.js (536 KB, downloaded locally; the bundle still references the jsDelivr URL unless you repoint it).
- **CSS**: 2 files — Webflow main CSS (230 KB, 1178 rules) + Odyn bundle CSS (110 KB). The Odyn CSS is what styles the custom cursor, transition veil, toasts, stacking cards, mini-showreel lightbox, etc.
- Original untouched HTML captures kept separately in `original-clone/pages/` with `_manifest.json`.

## 4. Design system (from the Webflow CSS variables)

Fluid, clamp-based system: `--site--viewport-min:20` to `--site--viewport-max:160` scales font sizes and spacing continuously between phone and widescreen.

| Token | Value | Used for |
|---|---|---|
| `--swatch--dark` | `#27201d` | Main dark background / text on light |
| `--swatch--light` | `#fcf2bd` | Cream (hero wordmark "creative", light sections) |
| `--swatch--brand` | `#ff5121` | Orange-red brand accent (logo script, buttons) |
| `--swatch--berry` | `#760021` / `--berry-accent #62001b` | "Berry" page theme |
| `--swatch--sky` | `#e2f2fd` | Pale blue theme |
| `--swatch--studios` | `#055dff` | LxL Studios blue theme |

Four page themes exist in the bundle's theme map: **dark, light, berry, studios** — each maps to a nav variant (`dark`/`light`) and a Barba transition name (`default` / `studios`). As you scroll, `body` colours tween (`.6s`, ease none) when a `[data-animate-theme-to]` section crosses centre-screen, and the nav theme flips inside `[data-nav-theme]` zones.

Typography: Owners Wide (bold display, all-caps headlines), Scribo Rough Pro (the handwritten orange LxL script logo), Manrope (body/UI). Hero line on home: "Real craft. Real people. Real results." with the giant cream "creative" wordmark.

## 5. Global architecture — how every page is built

Every page shares the same shell, then page-specific sections:

1. **Head**: Webflow CSS + Odyn CSS, fonts, meta/OG tags, title.
2. **Transition veil** (`[data-transition-wrap]`, `<svg>` paths): covers the screen during Barba page changes — the big diagonal cream slash seen mid-transition. Its `data-transition-theme` is set from the *destination* page theme.
3. **Nav** (`nav_wrap`): logo (script-word variants swapped by `[data-nav-logo-trigger]`/`[data-nav-logo-variant]`), links Work / Services / LxL Studios / About / Contact, mega-dropdown panels (`[data-nav-dropdown]` with bg + items), mobile nav with accordions (`[data-nav-mobile-accordion-*]`), and a "Watch showreel" pill that drives the **mini-showreel lightbox** (fixed-position flying player — see §6).
4. **Footer**: big CTA "Got a production coming up? Let's do something great together.", nav columns, socials (Instagram/LinkedIn), current year (`[data-current-year]`), privacy link. Footer is also filled by Finsweet nest-targets from the nav collections.
5. **Scripts at end of body**: Finsweet → jQuery → Webflow chunks → Barba → Lenis → GSAP suite → Lumos theme-collector → Odyn `bundle.js`. The Odyn bundle is the *only* custom code; Webflow's own JS does not contain the site's animations.

**Barba lifecycle** (from bundle):
- `once` (first load): init Lenis (`at()`), draw-line, dropdowns, nav toggle, cursor; then intro timeline `tt()`: scroll reset, `De()`/`Fe()` hero setups, and `[data-enter-item]` elements animate `yPercent:25, autoAlpha:0 → 0/1`, `.75s`, ease `osmo`, stagger `.05`, starting at `.15s` (skipped entirely under `prefers-reduced-motion`).
- Sync mode: `leave` runs the veil wipe while the next page loads; `enter` reveals; `afterEnter` re-runs the full feature init (`et()`) scoped to the new container, refreshes ScrollTrigger, restarts Lenis. `[data-barba-update]` elements in the new HTML sync aria attributes into the persistent nav.
- ScrollTrigger cleanup on leave: all triggers inside the old container are killed to prevent leaks.
- `history.scrollRestoration="manual"`; scroll snaps to top on every enter (`Me()`).

**Custom eases** (global GSAP defaults: ease `osmo`, duration `.6`):
- `osmo` = `0.625, 0.05, 0, 1` (cubic-bezier) — used nearly everywhere.
- `jump` = bounce-ish path `M0,0 C0.35,1.5 0.6,1 1,1`.

**Entrance/reveal system**: `[data-enter-item]` (page-enter stagger), `[data-draw-line]` (animated SVG scribble underline, injected path), `[data-draw-svg]` + `[data-draw-svg-duration/start/reverse]` (DrawSVG scroll reveals), `[data-bg-zoom-init]` (the home hero image-explosion zoom section), `[data-image-cycle]` (scroll-progress-driven image crossfade stack), `[data-animate-theme-to]` / `[data-bg-zoom-*]` zone system.

## 6. Feature modules — the Odyn bundle's init registry

The bundle's `et()` function checks for elements and initialises each present feature. Complete list, with how each works:

| Hook | Module | Behaviour (actual parameters) |
|---|---|---|
| `[data-cursor]` | Custom cursor (`Ht`) | Desktop-only (`hover:hover, pointer:fine`); GSAP `quickTo` x/y `.4s power3.out`; `[data-cursor-hover]` zones → `data-cursor="active"` / `"active-edge"` near right viewport edge; `"drag"` state set by drag strips |
| `[data-nav-dropdowns]` | Mega menu (`gt`) | ≥768px only; hover intent 90ms in / 150ms out, `.4s` animation; heights pre-measured by temporarily unhiding panels; background panel + items staggered |
| `[data-nav-toggle]` | Mobile menu (`pt`) | Toggle button, accordion panels |
| `[data-draw-line]` | Scribble underline (`ft`) | Injects a 310×40 hand-drawn SVG path under headlines, DrawSVG reveal |
| `[data-hero-swap]` | Home hero | Cycles 3 hero images (1500ms interval), pre-loads next (8s timeout, lazy `data-src/srcset` promotion), hover preloads rest on fine pointers |
| `[data-bunny-player-init]` | Video player (`xt`) | Lazy-loads hls.js, sets up Bunny HLS with `maxBufferLength:10`, custom play/pause/mute (`[data-player-control]`, `data-player-muted`, `data-player-activated` states) |
| `[data-bunny-background-init]` | Background video (`wt`) | Same HLS pipeline, muted ambient video behind sections |
| `[data-mute-toggle]` | Mute switch (`bt`) | Sliding dot `.3s osmo`, synced via MutationObserver to player muted state |
| `[data-mini-showreel-*]` | Showreel lightbox (`Pt`) | The masterstroke: clicking "Watch showreel" clones the inline player into a fixed lightbox, FLIP-animates it from a thumbnail-sized rect to full safe-area size (`expo.inOut`, `power4`), placeholder reserves layout space; close reverses it |
| `[data-cms-next]` | Next-project pager (`Dt`) | Takes first item of the next CMS list instance, optionally loops (`data-cms-next-loop="true"`) — powers "Next project" on case studies |
| `[data-featured]` | Featured projects (`Tt`) | Stacked-cards carousel: shows 4 cards, each further card offset `y = index*8px`, `scale = 1-index*0.05`, progress bar; auto-advance + manual controls |
| `[data-feature-pills-init]` | Service pills (`Lt`) | Pill filter row linked to featured showcase |
| `[data-stacking-cards-init]` | Stacking cards (`Ge`) | Scroll-scrubbed card stack; per-breakpoint rotate/x/y arrays from `data-stacking-cards-{desktop,tablet,mobile}-*` attributes; kills triggers on breakpoint change |
| `[data-media-stack]` | Media stack (`Et`) | Cards with optional Flip front/back faces (click to flip, keyboard accessible) |
| `[data-testimonial-wrap]` | Testimonials (`kt`) | Slider with circular clip-path reveal (`circle(0%→50% at 50% 50%)`), SplitText line animations, pagination buttons w/ aria-labels, autoplay from `data-testimonial-duration` (default 5000ms), current/total counters |
| `[data-multi-image]` / `[data-image-cycle]` | Image stacks (`St`) | Crossfade driven by ScrollTrigger progress (mobile band `bottom 30%`, desktop `bottom 60%`) |
| `[data-team-cycle]` | Team photos (`Bt`) | Rapid 500ms image cycling on hover/focus (desktop) or in-view (touch) |
| `[data-bg-zoom-init]` | Zoom section (`Ce`) | Pinned image scales up as you scroll between start/end markers; dark overlay + controls fade phases; ≥992px only |
| `[data-momentum-hover]` | Magnetic hover (`Ft`) | Pointer-velocity → inertia throw on `[data-momentum-hover-target]`: velocity ×30, rotation from cross-product clamped ±60°…(±1080 clamp on x/y), resistance 200 |
| `[data-video-on-hover]` | Hover video (`zt`) | Desktop: plays on mouseenter, pauses+resets 200ms after leave. Touch: IntersectionObserver ≥50% visible |
| `[data-copy-clipboard]` | Copy email (`Ot`) | Click/Enter/Space → `navigator.clipboard.writeText`; sets `data-copy-clipboard-state="copied"/"error"` for 2s; visually-hidden aria-live status span announces result |
| `[data-drag]` / drag strips | Work/service galleries | GSAP Draggable: `type:"x"`, bounds = scrollWidth−viewport, `edgeResistance:.85`, `dragResistance:.05`, Inertia on, native touch scrolling off; freezes Lenis while dragging; disabled ≤767px; `data-cursor="drag"`; 200ms-debounced resize re-init |
| `[data-toast-wrap]` | Toasts (`qt`) | Toast container used by copy actions etc. |
| `[data-current-year]`, `[data-draw]`, `[data-cursor-zone]`, `[data-nav-logo-trigger]`, `[data-animate-theme-to]`, `[data-nav-theme]` | Misc | Year auto-fill; hand-drawn stroke animations; hover zones for cursor states; logo variant swap; scroll-driven theme tweens (above) |

Global: `prefers-reduced-motion` is respected everywhere (reveals become instant sets, cycles disabled). Breakpoints used in JS: 992px (desktop features), 768px (dropdowns, drag ≤767 off).

## 7. Page-by-page structure

**Shared shell** (all 36 pages): transition veil, nav with dropdowns + mini-showreel pill, footer CTA, cursor element, toast wrap. Section counts below are `<section>` elements.

- **Home** (`home.html`, 8 sections, 39 imgs, 2 videos): dark hero with cycling image (`data-hero-swap`) + "Real craft. Real people. Real results." + giant cream "creative"; services overview ("Our services"); selected work header ("Discover some of our favourite projects") with featured showcase; drag-strip galleries; testimonials; bg-zoom section; Bunny HLS videos `8904ac88…` and `dadb6b65…` (the latter is also the site-wide background player used on About/Contact).
- **Work index** (`work.html`, 1 section, 27 imgs): CMS list of all 21 projects with Finsweet list hooks; drag strip + grid.
- **Work case studies ×21** (3–6 sections, ~30–39 imgs each): hero image swap header, meta block (Client / Services / Location), gallery stacks, image-cycle sections, media-stack cards, testimonials, "Next project" (`data-cms-next`). Videos on Bake Off, Fear, Steal (3 videos), Split Barcelona.
- **Services index** (`services.html`, 2 sections): "One team. Every shot. The whole campaign." + service cards (Key Art, Social Campaigns, Unit, …).
- **Service pages ×8** (1–2 sections, 12–27 imgs): H1 = service name, "Featured" showcase (`data-featured`), feature pills, related work; EPK and Social Campaigns pages embed extra Bunny videos (2 and 3).
- **LxL Studios** (`lxl-studios.html`, 4 sections, 34 imgs, 6 videos): blue `studios` theme, brand/music/culture positioning, service stack, KAPPA case blocks; 5 unique Bunny streams.
- **About** (3 sections, 16 imgs): team names (Lis Clucas, Lily Duffield…) with team-cycle photos, background video.
- **Contact** (3 sections, 17 imgs): "Let's do something great together", "Based in SoHo. Working everywhere.", copy-email clipboard module, studios block.
- **Privacy** (1 section): plain rich text.

## 8. Videos — inventory

16 unique Bunny HLS playlists referenced across the clone (53 player instances total; most pages reuse the site-wide background stream `dadb6b65-15da-4d76-b48d-adb2b9879d62`):

Home ×2, LxL Studios ×5, EPK ×2, Social Campaigns ×3, Bake Off, Fear, Steal, Split Barcelona ×1 each, plus the shared background stream on every page. **No MP4 files exist locally — see §9.**

## 9. What is NOT local (the honest gaps)

1. **Video files**: only the `.m3u8` playlist URLs are in the HTML; the actual video segments stream from Bunny CDN at runtime. Downloading/mirroring all segments would mean fetching each playlist + every `.ts`/`.m4s` segment (hundreds of files per video, likely 10s–100s of MB total). Not done — flagged for your decision.
2. **Social links** (Instagram/LinkedIn, 72 refs) — intentionally external links, correct as-is.
3. **One poster image** differs: the original showreel thumbnail returned HTTP 403 from Webflow's CDN, so that single file is a fetched placeholder (picsum) at the same local path.
4. **SRI hashes stripped**: 144 `integrity` attributes were removed from clone pages. Necessary because rewritten local files can't match the original CDN hashes; the live site's copies remain untouched.
5. **hls.js still loads from jsDelivr by URL** inside the bundle (hardcoded `https://cdn.jsdelivr.net/npm/hls.js@1.6.11/dist/hls.min.js`). The file is downloaded locally (§3) but the bundle will fetch the CDN copy unless repointed — needs internet once per session, then cached.

## 10. Known clone quirks (for the independent build)

- Space/`&`-in-filename images were percent-encoded; the local server decodes them correctly (verified 200s).
- The custom bundle is minified with mangled names (`Vt`, `Ce`, `kt`…) — `bundle.pretty.js` in the clone root is a beautified copy for reading; logic above was extracted from it.
- Webflow's exported HTML is heavily nested divs with utility classes; the clone keeps that structure 1:1.

## 11. How an independent implementation would be derived from this

When you're ready: rebuild as a clean static site (any stack) reusing the *patterns*, not the files — Barba sync transitions + veil, Lenis (lerp .165), GSAP with the `osmo` ease as default, theme-tweening body, sticky states via data-attributes, Draggable strips with Inertia, the flying showreel lightbox, HLS via hls.js. Replace: brand name/logo/copy, all imagery, colour tokens, fonts. Keep: layout rhythm, section order, interaction parameters documented in §6.

---
*Companion files: `structure.json` (per-page inventory), `bundle.pretty.js` (readable bundle), `research/REFERENCE-REPORT.md`, `research/ASSET-INVENTORY.md`.*
