import { PHOTOS } from '../../src/data/photo-index.js'

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const srcset = (id, ext, widths) =>
  widths.map((w) => `/media/photos/${id}-${w}.${ext} ${w}w`).join(', ')

/** Responsive <picture> for a licensed photo id. */
export function photo(id, opts = {}) {
  const meta = PHOTOS[id]
  if (!meta) return ''
  const {
    alt = meta.alt,
    sizes = '100vw',
    loading = 'lazy',
    cls = '',
    widths = meta.widths,
    priority = false,
    className = '',
  } = opts
  const ws = widths.filter((w) => meta.widths.includes(w))
  const list = ws.length ? ws : meta.widths
  const largest = list[list.length - 1]
  // `className` styles the <picture> wrapper; `cls` goes on the <img> so state
  // classes like `is-active` match the image selectors.
  const wrapAttr = className ? ` class="${className}"` : ''
  const imgAttr = cls ? ` class="${cls}"` : ''
  return `<picture${wrapAttr}><source type="image/avif" srcset="${srcset(id, 'avif', list)}" sizes="${sizes}"><img${imgAttr} src="/media/photos/${id}-${largest}.webp" srcset="${srcset(id, 'webp', list)}" sizes="${sizes}" width="${meta.w}" height="${meta.h}" alt="${esc(alt)}" loading="${priority ? 'eager' : loading}" decoding="async"${priority ? ' fetchpriority="high"' : ''}></picture>`
}

export const icon = {
  arrowNE: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-5-5 5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 12H5m5-5-5 5 5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>`,
  mute: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-1.5 5 9m0-9-5 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12 0a4 4 0 0 1 0 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m14 6-6 6 6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m10 6 6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  drag: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16M4 12l4-4m-4 4 4 4m12-4-4-4m4 4-4 4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  tick: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 13 4 4L19 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
}

export function wordmark(cls = '') {
  return `<span class="brandmark ${cls}">form<span class="amp" aria-hidden="true">&amp;</span>field</span>`
}
