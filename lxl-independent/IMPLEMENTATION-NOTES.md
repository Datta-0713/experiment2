# Implementation notes

Engineering companion to `README.md`: what each file does, what was verified,
and what is deliberately unfinished.

## File map

```
lxl-independent/
├─ index.html … 404.html        37 generated pages (do not hand-edit)
├─ vite.config.js               MPA entry discovery, port 5180, strictPort
├─ media-credits.json           per-photo licence record (source of truth)
├─ ASSET-CREDITS.md             generated from the above
├─ scripts/
│  ├─ build-pages.mjs           renders every route from data + templates
│  ├─ make-credits.mjs          regenerates ASSET-CREDITS.md
│  ├─ check-encoding.mjs        flags UTF-8-read-as-CP1252 mojibake
│  ├─ fetch-video.mjs           downloads + re-encodes one background clip
│  ├─ build-photos.mjs          AVIF/WebP derivatives + photo-index.js
│  ├─ fetch-videos.mjs          original bulk clip fetch
│  ├─ lib/markup.mjs            photo()/srcset()/icon helpers
│  └─ templates/                shell, home, work, project, services, pages, partials
├─ src/
│  ├─ main.js                   Barba init, veil, theme zones, module dispatch
│  ├─ lib/                      gsap registration, cleanup registry, Lenis+ST sync
│  ├─ modules/                  one module per page behaviour
│  ├─ data/                     site, projects, services, navigation, themes,
│  │                            studios, photo-index, photo-ids
│  └─ styles/                   tokens, base, layout, components, nav, home,
│                               work, project, services, pages, motion, fonts
└─ public/
   ├─ fonts/                    self-hosted woff2 (latin)
   └─ media/photos|video/       optimised derivatives + posters
```

## Module responsibilities

| Module | Owns |
| --- | --- |
| `main.js` | Barba lifecycle, diagonal veil, `initPage` dispatch by namespace, theme zones, cleanup, scroll reset, font-ready refresh |
| `theme.js` | Tweens `--bg`/`--fg`/nav colour over 0.6s; watches `[data-theme-to]` zones on scroll |
| `nav.js` | Hover-intent mega menu (90ms open / 150ms close), mobile drawer, active link, compact state, and the inner-page scrim (home keeps a bare nav) |
| `entrance.js` | Batched `yPercent`/`autoAlpha` reveals; skips entirely under reduced motion |
| `home.js` | Hero cycling, service stack scrub, about crossfade, featured stack, testimonials |
| `work.js` | Locked draggable rail, filtering + `?filter=` deep links, class-name-to-category mapping, mobile scroll-snap |
| `project.js` | Thumbnail-driven hero crossfade, title fitting, scrubbed settle |
| `services.js` | Service index rows and the in-page jump navigation |
| `gallery.js` | Drag galleries with inertia, desktop-drag-only |
| `video.js` | Deferred `data-src` loading, play/mute, posters |
| `lightbox.js` | FLIP showreel dialog, focus trap, Escape, scroll lock |
| `contact.js` | Local validation, simulated send, copy-address with fallback |
| `cursor.js`, `magnetic.js` | Custom cursor and subtle magnetic pull (pointer: fine only) |

## Things that are simulated, on purpose

- **Contact form** — validates and shows a success state; nothing is sent,
  stored or logged. The status message says so.
- **Testimonials** — sample copy, labelled as sample in the UI, with invented
  names. No real client or person is quoted.
- **Projects, clients, studios address, phone, socials** — all fictional demo
  content for a build like this.
- **Showreel and studio clips** — stock footage, not our reel.

## Verification performed

- All **37 routes** loaded in headless Chrome at 1440×900, 1366×768, 1024×768,
  768×1024, 390×844 and 360×800: no console errors, no exceptions, no
  horizontal overflow, no broken images, correct theme per route.
- Visual review of every template at desktop and phone widths.
- Interaction checks driven through the DOM: mega menu open/close and
  `aria-expanded`; showreel lightbox open → video playing → focus inside →
  Escape closes → scroll unlocked; testimonial autoplay after 5s plus manual
  next and dot jump; work filters and `?filter=key-art` deep link; contact
  form empty / bad-email / valid paths.
- `prefers-reduced-motion: reduce` emulated: nothing left hidden, service stack
  degrades to a static list, no scrubs created.
- Encoding sweep over every source file (no mojibake, no BOM).

## Known limitations

- **Hero wordmark** is sized by dividing the available width by the measured
  Syne 800 advance width for `form&field` (7.69em). If the display font is
  swapped, that divisor needs re-measuring.
- **Project titles** are fitted in JS by measuring overflow once per resize,
  because single-word case-study names vary a lot in width at a fixed scale.
- **Work rail** clones slides 3× on desktop for the infinite loop; on mobile it
  clones once and uses native scroll, so the DOM differs by breakpoint by
  design.
- **Two background clips carry no audio and are muted** — they are decorative,
  not playable media. The showreel is the only clip with sound, and it plays
  only inside the lightbox.
- **Port 5180** is hard-coded in `vite.config.js` because 5173 was occupied by
  an unrelated local project.
- Screenshots captured mid-scrub can show a transition frame; the stack was
  retimed (cards rest, then rise late) so this is rare.

## Not built

- **No CMS or API.** Content lives in `src/data/*.js` and pages are static
  until `npm run pages`.
- **No analytics, cookie banner or consent flow.** Privacy page describes the
  demo's actual behaviour: no cookies, no tracking, no third-party requests.
- **No form backend.** Wiring `contact.js` to a real endpoint is a deliberate
  next step, not an oversight.
- **No automated test suite.** Verification was scripted against headless
  Chrome (`tools/` in the parent workspace) rather than committed as project
  tests.
- **No deployment config.** `npm run build` produces a static `dist/`; hosting,
  headers and redirects are out of scope.
- Nothing was committed or pushed.

## Regenerating things

```bash
npm run pages                     # after editing templates or src/data
node scripts/make-credits.mjs     # after changing photos or clips
node scripts/check-encoding.mjs   # before committing anything
node scripts/fetch-video.mjs zoom 34677880 0.5 8   # replace a clip
```

If Vite serves stale CSS after a big style edit, stop the server, delete
`node_modules/.vite`, and start again — the module graph caches inlined CSS.
