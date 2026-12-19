// Which media keys does the content actually use? Shared by the media library
// (usage display, delete guard) and the post-deploy cleanup of old binaries.

export const MEDIA_KEY = /^(?:photo|video|poster)-[a-z0-9][a-z0-9-]*$/

export const isMediaKey = (value) => typeof value === 'string' && MEDIA_KEY.test(value)

/** Collect every media key string anywhere inside a JSON value. */
export function collectMediaKeys(value, out = new Set()) {
  if (typeof value === 'string') {
    if (isMediaKey(value)) out.add(value)
    return out
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMediaKeys(item, out)
    return out
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectMediaKeys(v, out)
  }
  return out
}

/** Normalise raw Supabase rows into the shape the reference helpers expect. */
export function normaliseContentRows({
  siteSettings = null,
  pages = [],
  projects = [],
  services = [],
  media = [],
} = {}) {
  return {
    siteSettings: siteSettings || {},
    pages: pages.map((p) => ({ page: p.page, data: p.data || {} })),
    projects: projects.map((p) => ({ slug: p.slug, data: p.data || {} })),
    services: services.map((s) => ({ slug: s.slug, data: s.data || {} })),
    // Videos point at a poster image through meta.posterKey, which lives on
    // the media row rather than in page content.
    media: media.map((m) => ({ key: m.key, meta: m.meta || {} })),
  }
}

/** Set of all media keys referenced by content rows or by other media rows. */
export function referencedKeys(rows) {
  const keys = new Set()
  collectMediaKeys(rows.siteSettings, keys)
  for (const p of rows.pages) collectMediaKeys(p.data, keys)
  for (const p of rows.projects) collectMediaKeys(p.data, keys)
  for (const s of rows.services) collectMediaKeys(s.data, keys)
  for (const m of rows.media || []) if (isMediaKey(m.meta?.posterKey)) keys.add(m.meta.posterKey)
  return keys
}

const PAGE_LABELS = {
  homepage: 'Homepage',
  about: 'About page',
  studios: 'Studios page',
  contact: 'Contact page',
  privacy: 'Privacy page',
  services_index: 'Services index',
  work: 'Work page',
  not_found: '404 page',
}

/** Map of media key → list of human-readable places that use it. */
export function mediaUsage(rows) {
  const usage = new Map()
  const add = (value, label) => {
    for (const key of collectMediaKeys(value)) {
      const list = usage.get(key) || []
      if (!list.includes(label)) list.push(label)
      usage.set(key, list)
    }
  }
  add(rows.siteSettings, 'Site settings')
  for (const p of rows.pages) add(p.data, PAGE_LABELS[p.page] || `Page: ${p.page}`)
  for (const p of rows.projects) add(p.data, `Project: ${p.data?.title || p.slug}`)
  for (const s of rows.services) add(s.data, `Service: ${s.data?.title || s.slug}`)
  for (const m of rows.media || []) {
    if (isMediaKey(m.meta?.posterKey)) add(m.meta.posterKey, `Video poster: ${m.meta.label || m.key}`)
  }
  return usage
}
