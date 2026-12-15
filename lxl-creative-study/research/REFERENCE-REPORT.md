# LxL Creative — Reference Investigation Report

**Reference site:** https://www.lxlcreative.co.uk/ (attribution: original design/content © LxL Creative)
**Method:** REA (Reverse Engineering Agent) browser tools verified and invoked, plus direct
inspection of the publicly delivered HTML/CSS/JS. This is a private educational study.
Raw captures live in `research/raw/` (home, work, services, studios, about, contact,
steal, sas, malice HTML + main.css).

## REA verification (Phase 0)

- REA MCP server reachable; `rea.list_browser_targets` succeeded against
  `http://127.0.0.1:9222` (Chrome/159, protocol 1.3). Evidence
  `ev_4ff40e7c5b5c8b8c9a3343b5d8615731a4d7a1fe67b5fa1551a26d94e2588d10`.
- `rea.capture_browser_scenario` (launch mode, Chrome executable) loaded
  https://www.lxlcreative.co.uk/ — Evidence `ev_5507b9ea01e784647f89a6dd1215e91074b4be04593a0bb833208409907bcdf9`;
  origin confirmed, step completed, cleanup terminated owned process.
- Limitation (honest): REA launch-mode scenario captured URL/step outcomes; richer
  DOM/screenshot artifacts and per-viewport timing figures were NOT obtained from REA.
  Fine-grained facts below (colours, fonts, scripts, copy) come from the site's own
  publicly delivered CSS/HTML, cross-checked against the brief — labelled *observed*.
  Drag timing/easing figures are *inferred* from the loaded libraries, not measured.

## Confirmed technology (observed in delivered HTML)

| Layer | Confirmed | Evidence |
|---|---|---|
| CMS/rendering | Webflow (`webflow.*.js`, `*.webflow.shared.*.css`, `data-wf-*`) | script/link tags |
| Page transitions | Barba.js (`@barba/core@2.10.3`) | CDN script |
| Smooth scroll | Lenis (`lenis@1.3.17`) | CDN script |
| Animation | GSAP 3.15 + ScrollTrigger, DrawSVGPlugin, Draggable, InertiaPlugin, Flip, SplitText, Observer, CustomEase, ScrollTo | CDN scripts |
| Extras | Finsweet Attributes, Odyn bundle, Lumos theme-collector | CDN scripts |
| Media CDN | Webflow CDN (`cdn.prod.website-files.com`), AVIF with `-p-500/800/1080/1600` responsive variants | asset URLs |

Not retrieved (and not attempted): backend source, CMS credentials, private endpoints.

## Design system (observed in main.css)

Swatches:
- `--swatch--dark` `#27201d` (chocolate-brown base)
- `--swatch--light` `#fcf2bd` (warm cream)
- `--swatch--brand` `#ff5121` (orange accent)
- `--swatch--berry` `#760021`, `--swatch--berry-accent` `#62001b` (Services world)
- `--swatch--sky` `#e2f2fd`, `--swatch--studios` `#055dff` (Studios world)
- white `#fff`; 20% mixes for borders.

Fonts (@font-face, all `font-display:swap`):
- **Owners Wide** 500/700 — display/headings (own files; portfolio version substitutes Archivo Expanded/Libre Franklin bold wide).
- **Scribo** (ScriboRoughPro-Regular) — handwritten script overlays (portfolio substitute: Caveat).
- **Manrope** 500/600 — body/UI (portfolio version uses Manrope from Google Fonts — same family).

Type scale is fluid `clamp()` between viewport 20rem–160rem, e.g. display-accent
2.25rem→10.463rem, h1 1.75→3.537rem; line-heights small .9 / medium 1 / large 1.2 /
huge 1.4; letter-spacing tight −.03em. Radii: small .5rem, main .75rem, round pill 100vw.
12-column grid, gutter .75rem, margins clamp 1.25→3.037rem, section space up to ~18rem.

## Pages & content (observed)

- **Home:** nav (Work, Services▾, LxL Studios, LxL Creative, About, Contact) with
  mega-dropdowns (featured work: Steal/SAS Rogue Heroes/Malice; service list; Studios
  vs Creative split panels). Hero "Real craft. Real people. Real results." with a
  looping line graphic threading through the composition and a **Drag** project strip.
  Sections: intro ("Sound"), services showcase, about teaser, featured work,
  "Why LxL" (collaborative / upfront & honest / love what we do), testimonials
  (yellow treatment), Studios promo, video, final CTA, footer.
- **Work:** "Our work", filters All/Key Art/Social Campaigns/Unit/EPK/Editorial/
  Activations/International; 21 projects (Steal … The Summit, DE). "Drag" hint present.
- **Project detail:** title, client, services, location, hero/video, grouped galleries
  by service, "Next up…" chain (wraps through all 21). Template is data-driven.
- **Services:** "One team. Every shot. The whole campaign." — Key Art, Social
  Campaigns, Unit, Shoot Production, Creative Direction, EPK, Editorial, Activations.
  Detail slugs observed: `/service/{key-art,social-campaigns,unit,epk,editorial,activations,events}`.
- **Studios:** pale-blue/royal-blue world; services Live Stream, BTS, EPK packages,
  Campaign development, Stills, AV; campaigns Kappa×Fiorentina, Kappa Beyond The Game,
  Moët & Chandon, Bombay Sapphire, Swatch, Kappa 25/26, Switch Disco.
- **About:** "From a garden shed to a creative hub in Soho…"; founders Lis Clucas &
  Lily Duffield, Co-Founder & Creative Director.
- **Contact:** "Let's do something great together." Copy-email interaction
  ("Click to copy email" → "Copied to clipboard!"), fictionalised in our version.

## Animation / interaction architecture (library-confirmed; timing inferred)

- Barba.js page transitions, Lenis smooth scroll, GSAP ScrollTrigger reveals,
  SplitText headline animation, DrawSVG looping line (the line through hero =
  SVG path drawn on, consistent with DrawSVGPlugin), Draggable + InertiaPlugin
  for the hero/work drag strips (pointer drag with momentum; "Drag" cursor hint),
  Flip for filter re-layout, Observer for scroll-direction effects, CustomEase.

## Responsive

Fluid type/spacing via clamp() across 20rem–160rem viewport vars; AVIF `srcset`
variants; mobile nav collapses. Portfolio reconstruction targets 1440×900 down to 360×800.

## Unknowns / not established

Exact easing curves/durations, drag sensitivity/inertia values, and per-viewport
pixel measurements (REA scenario default capture did not retain them); backend/CMS
internals; private source. These are marked *inferred* wherever used.
