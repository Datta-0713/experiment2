# Interactions

| Interaction | Trigger | Behaviour | Notes |
|---|---|---|---|
| Page transition | route change | Orange veil covers, content swaps, veil lifts | ≈ Barba on reference |
| Hero headline | page load | Rows rise with stagger (.12s steps) | CSS/WAAPI |
| Script words | page load | Rotated Caveat overlays | Scribo on reference |
| Looping line | page load | SVG paths draw on, then off, loop via re-arm per render | ≈ DrawSVG |
| Drag strip | pointer drag / touch / ←→ keys | Momentum (velocity decay), soft edges, click suppression | ≈ Draggable + Inertia |
| Sound toggle | click | WebAudio low hum on/off, `aria-pressed` | Reference has Sound control |
| Dropdowns | click Work/Services | Panels open/close, close on outside click | Mega-menu like reference |
| Mobile menu | burger | Full-screen menu | ≤768px |
| Work filters | click chip | Grid re-renders from data, `aria-pressed` | All 8 filters verified |
| Card hover | hover | Lift + slight rotate, title colour via `.goto` | |
| Scroll reveals | scroll into view | Fade/translate in (IntersectionObserver) | ≈ ScrollTrigger reveals |
| Testimonials | auto 5.2s + dots | Rotating quotes, dot tabs | Yellow section |
| Video placeholders | Play button | Toggles play/pause state (no media files — fictional) | Honest placeholder |
| Copy email | click | Clipboard write + "Copied to clipboard!" script feedback | Fictional address |
| Reduced motion | OS setting | Animations/transitions disabled, reveals instant | |

Timing/easing values on the reference site itself were not measurable from
the REA scenario summary capture (see REFERENCE-REPORT.md "Unknowns"); the
values above are the reconstruction's own, modelled on the confirmed libraries.
