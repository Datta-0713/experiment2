# Design System (observed from reference CSS, reimplemented)

## Colour (exact swatches from the reference stylesheet)
| Token | Value | Use |
|---|---|---|
| dark | `#27201d` | main background |
| cream | `#fcf2bd` | type on dark, light sections |
| brand | `#ff5121` | orange accent, CTAs |
| berry | `#760021` / `#62001b` | Services world |
| sky | `#e2f2fd` | Studios background |
| studios blue | `#055dff` | Studios accent |

## Typography
- Display: reference uses **Owners Wide** 500/700. Portfolio substitute:
  **Archivo** 800 (wide grotesque). Fluid `clamp()` scale, uppercase.
- Script overlays: reference **Scribo** (ScriboRoughPro). Substitute: **Caveat** 700.
- Body/UI: **Manrope** 500/600/700/800 (same family as reference).
- Display-accent up to ~10.46rem at full width; line-heights .9–1.4;
  tight letter-spacing −.03em on headings.

## Layout & components
- 12-column grid, fluid margins (1.25→3.04rem), section space up to ~18rem.
- Radii: .5rem small, .75rem main, pill (100vw) buttons/chips.
- Asymmetric editorial grids (offset columns, negative margins) for
  featured/work/project galleries; varied aspect ratios (portrait 4:5,
  wide 16:10, square).
- Colour "worlds" per section: dark home, berry services, sky/blue studios,
  yellow testimonials, cream why-us.
- Looping fine line graphic threading hero/sections (SVG stroke-draw).
- Handwritten script words overlapping oversized headlines.
