// HTML + media helpers shared by every template. Image objects are the
// normalised shape produced by scripts/lib/content/{fixture,sanity}.mjs.
export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const srcset = (id, ext, widths) => widths.map((w) => `/media/photos/${id}-${w}.${ext} ${w}w`).join(', ')

const DEFAULT_WIDTHS = [1600, 1000, 640]

// Hotspot coordinates are numbers in [0, 1]; keep a valid 0 (zero is a real
// focal point) and only fall back to the centre when the value is missing or
// not a finite number.
function focal(value) {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5
}

/** Sanity image CDN URL: auto=format, fit=max, sensible width; optional focal crop. */
export function imageUrl(img, targetWidth, { aspect } = {}) {
  if (!img) return ''
  if (img.source === 'fixture-photo') {
    const widths = [...(img.widths || [])].sort((a, b) => b - a)
    const wanted = Number(targetWidth) || widths[0] || 640
    const pick = widths.find((w) => w <= wanted) || widths[widths.length - 1] || wanted
    return `/media/photos/${img.id}-${pick}.webp`
  }
  if (img.source === 'local') return img.url || ''
  if (img.source === 'sanity') {
    const base = String(img.url || '').split('?')[0]
    const cap = Number(img.width) || Number(targetWidth) || 1600
    const w = Math.max(1, Math.min(Math.round(Number(targetWidth) || cap), cap))
    if (aspect && img.hotspot) {
      const h = Math.max(1, Math.round(w / aspect))
      const fx = focal(img.hotspot.x).toFixed(4)
      const fy = focal(img.hotspot.y).toFixed(4)
      return `${base}?auto=format&fit=crop&w=${w}&h=${h}&q=80&crop=focalpoint&fp-x=${fx}&fp-y=${fy}`
    }
    return `${base}?auto=format&fit=max&w=${w}&q=80`
  }
  return ''
}

/** URL for a video poster image at a sensible size. */
export function posterUrl(img) {
  if (!img) return ''
  const width = Math.min(1600, Number(img.width) || 1600)
  return imageUrl(img, width)
}

function widthCandidates(img, requested) {
  if (img.source === 'fixture-photo') {
    const available = img.widths || []
    const ws = (requested || []).filter((w) => available.includes(w))
    return ws.length ? ws : [...available]
  }
  if (img.source === 'sanity') {
    const source = requested?.length ? requested : img.widths?.length ? img.widths : DEFAULT_WIDTHS
    const cap = Number(img.width) || Number(source[0]) || 1600
    const list = [...new Set(source.map((w) => Math.max(1, Math.min(Math.round(w), cap))))].sort((a, b) => b - a)
    return list.length ? list : [cap]
  }
  return []
}

/**
 * Responsive <picture> for a normalised image object.
 * `className` styles the <picture> wrapper; `cls` goes on the <img>.
 * `aspect` is the rendered width/height ratio (number, e.g. `4 / 3`), passed
 * to the Sanity CDN for every candidate and the fallback so hotspot framing is
 * applied consistently.
 */
export function photo(img, opts = {}) {
  if (!img) return ''
  const {
    alt = img.alt ?? '',
    sizes = '100vw',
    loading = 'lazy',
    cls = '',
    widths,
    priority = false,
    className = '',
    aspect,
  } = opts
  const wrapAttr = className ? ` class="${esc(className)}"` : ''
  const imgAttr = cls ? ` class="${esc(cls)}"` : ''
  const loadingAttrs = `loading="${priority ? 'eager' : loading}" decoding="async"${priority ? ' fetchpriority="high"' : ''}`
  const dims = Number(img.width) > 0 && Number(img.height) > 0 ? ` width="${img.width}" height="${img.height}"` : ''

  if (img.source === 'fixture-photo') {
    const list = widthCandidates(img, widths)
    const fallback = list[list.length - 1]
    return `<picture${wrapAttr}><source type="image/avif" srcset="${srcset(img.id, 'avif', list)}" sizes="${esc(sizes)}"><img${imgAttr} src="/media/photos/${img.id}-${fallback}.webp" srcset="${srcset(img.id, 'webp', list)}" sizes="${esc(sizes)}"${dims} alt="${esc(alt)}" ${loadingAttrs}></picture>`
  }

  if (img.source === 'sanity') {
    const list = widthCandidates(img, widths)
    const fallback = list[list.length - 1]
    const set = list.map((w) => `${imageUrl(img, w, { aspect })} ${w}w`).join(', ')
    return `<picture${wrapAttr}><img${imgAttr} src="${esc(imageUrl(img, fallback, { aspect }))}" srcset="${esc(set)}" sizes="${esc(sizes)}"${dims} alt="${esc(alt)}" ${loadingAttrs}></picture>`
  }

  return `<picture${wrapAttr}><img${imgAttr} src="${esc(img.url || '')}"${dims} alt="${esc(alt)}" ${loadingAttrs}></picture>`
}

/** Mixed heading parts: [{text, hand?, em?}] from CMS line fields. */
export function renderParts(parts = []) {
  return (Array.isArray(parts) ? parts : [])
    .map((part) => {
      const value = esc(part?.text || '')
      if (part?.hand) return `<span class="hand">${value}</span>`
      if (part?.em) return `<em>${value}</em>`
      return value
    })
    .join('')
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
