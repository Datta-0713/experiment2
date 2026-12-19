// HTML + media helpers shared by every template. Image objects are the
// normalised shape produced by scripts/lib/content/resolve.mjs.
import { isKnownInternalRoute } from './content/validate.mjs'

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Contact details shipped as placeholders must never become working links.
export const isPlaceholderEmail = (email = '') => /(^|@)[^@]*\.example$/i.test(String(email).trim())
export const isPlaceholderPhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '')
  if (!digits) return true
  return /^0+$/.test(digits.replace(/^91/, '')) || digits.length < 6
}

function variants(img, type) {
  const list = img?.srcset?.[type]
  return Array.isArray(list) ? list.filter((v) => v && Number(v.w) > 0 && v.url) : []
}

/** Pick the best URL for a target width from the stored variants, falling back to the asset URL. */
export function imageUrl(img, targetWidth) {
  if (!img) return ''
  const list = [...variants(img, 'webp')].sort((a, b) => b.w - a.w)
  const wanted = Number(targetWidth) || 0
  if (list.length) {
    const pick = (wanted && list.find((v) => v.w <= wanted)) || list[list.length - 1]
    return pick.url
  }
  return img.url || ''
}

/** URL for a video poster image at a sensible size. */
export function posterUrl(img) {
  if (!img) return ''
  const width = Math.min(1600, Number(img.width) || 1600)
  return imageUrl(img, width)
}

function widthCandidates(img, requested) {
  const available = variants(img, 'webp')
  if (!available.length) return []
  const ws = available.map((v) => v.w)
  const wanted = (requested || []).filter((w) => ws.includes(w))
  return (wanted.length ? wanted : ws).sort((a, b) => b - a)
}

/**
 * Responsive <picture> for a normalised image object.
 * `className` styles the <picture> wrapper; `cls` goes on the <img>.
 * `widths` narrows the emitted candidates to widths that exist in the library.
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
  } = opts
  const wrapAttr = className ? ` class="${esc(className)}"` : ''
  const imgAttr = cls ? ` class="${esc(cls)}"` : ''
  const loadingAttrs = `loading="${priority ? 'eager' : loading}" decoding="async"${priority ? ' fetchpriority="high"' : ''}`
  const dims = Number(img.width) > 0 && Number(img.height) > 0 ? ` width="${img.width}" height="${img.height}"` : ''

  const list = widthCandidates(img, widths)
  if (!list.length) {
    return `<picture${wrapAttr}><img${imgAttr} src="${esc(img.url || '')}"${dims} alt="${esc(alt)}" ${loadingAttrs}></picture>`
  }

  const setFor = (type) => {
    const byWidth = new Map(variants(img, type).map((v) => [v.w, v.url]))
    return list
      .filter((w) => byWidth.has(w))
      .map((w) => `${byWidth.get(w)} ${w}w`)
      .join(', ')
  }
  const webpSet = setFor('webp')
  const avifSet = setFor('avif')
  const fallback = list[list.length - 1]
  const fallbackUrl = variants(img, 'webp').find((v) => v.w === fallback)?.url || img.url || ''
  const source = avifSet ? `<source type="image/avif" srcset="${esc(avifSet)}" sizes="${esc(sizes)}" />` : ''
  return `<picture${wrapAttr}>${source}<img${imgAttr} src="${esc(fallbackUrl)}"${webpSet ? ` srcset="${esc(webpSet)}"` : ''} sizes="${esc(sizes)}"${dims} alt="${esc(alt)}" ${loadingAttrs} /></picture>`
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

/** Plain paragraphs from a list of strings (CMS rich text is stored as plain text). */
export function paragraphs(list = []) {
  return (Array.isArray(list) ? list : [])
    .filter((p) => typeof p === 'string' && p.trim())
    .map((p) => `<p>${esc(p)}</p>`)
    .join('')
}

// An inline link written as [label](/path/) inside CMS copy, e.g. the privacy
// page's "use the [contact form](/contact/)". Only label and target are
// matched; anything outside the match stays plain escaped text.
const INLINE_LINK = /\[([^\]\n]{1,80})\]\(([^()\s]{1,200})\)/g

/**
 * Paragraphs whose text may contain internal links in `[label](/path/)` form.
 * A link is rendered only when the target is a known static route (optionally a
 * known project or service when slug sets are passed); every other target —
 * external URLs, protocol-relative paths, `javascript:` and the like — is left
 * as literal text. Labels are always escaped.
 */
export function linkedParagraphs(list = [], { projectSlugs = new Set(), serviceSlugs = new Set() } = {}) {
  return (Array.isArray(list) ? list : [])
    .filter((p) => typeof p === 'string' && p.trim())
    .map((p) => {
      let html = ''
      let last = 0
      for (const match of p.matchAll(INLINE_LINK)) {
        const [whole, label, href] = match
        if (!isKnownInternalRoute(href, projectSlugs, serviceSlugs)) continue
        html += esc(p.slice(last, match.index)) + `<a href="${esc(href)}">${esc(label)}</a>`
        last = match.index + whole.length
      }
      html += esc(p.slice(last))
      return `<p>${html}</p>`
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
