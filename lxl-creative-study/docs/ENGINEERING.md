# Engineering Notes

## Stack choice
Zero-build vanilla HTML/CSS/JS. The reference is Webflow + Barba + GSAP +
Lenis; we reimplement the *behaviours* (page veil transitions≈Barba, scroll
reveals≈ScrollTrigger, momentum drag≈Draggable/Inertia, stroke-draw line≈
DrawSVG) without copying Webflow's generated classes or bundles. No backend.

## Architecture
- `js/data.js` — single source of truth: 21 fictional projects, 8 services,
  7 Studios campaigns, testimonials, filters. Every page is data-driven.
- `js/app.js` — hash router (`#/`, `#/work`, `#/work/:slug`, `#/services`,
  `#/service/:slug`, `#/studios`, `#/about`, `#/contact`, `#/privacy`),
  page templates as functions, behaviour arming after each render.
- Poster art is generated inline as SVG (per-project hue pair, bars, moon,
  ridge, script title) — the "custom asset library" is procedural and
  original; there are no raster campaign images to license or leak.

## Key implementations
- **Drag strip:** Pointer Events with capture, velocity tracking on
  pointermove, `requestAnimationFrame` momentum decay (0.94/frame) with
  soft edge resistance; keyboard arrows when focused; click suppression
  after real drags so card links don't fire accidentally.
- **Looping line:** two SVG paths, `getTotalLength()` + stroke-dashoffset
  Web Animations (draw-on, hold, draw-off) — mirrors the reference's
  DrawSVGPlugin thread through the hero.
- **Filters:** buttons re-render the grid from project data; `aria-pressed`
  state; empty-state message.
- **Reveals:** IntersectionObserver adds `.in`; disabled under reduced motion.
- **Transitions:** orange veil scaleY cover/lift between routes.
- **Sound:** optional WebAudio oscillator hum (reference has a Sound toggle).
- **Copy-email:** Clipboard API with textarea fallback.

## Responsive / performance
Fluid `clamp()` type/spacing (reference uses 20–160rem viewport vars);
grid collapses at 1024px; mobile nav under 768px; touch drag via pointer
events; images are inline SVG (no raster payload); fonts subset via Google
Fonts with `display=swap`.
