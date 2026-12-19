// One-time seed source: turns src/data/* and photo-index.js into database rows
// shaped exactly like the Supabase tables. Only scripts/seed-supabase.mjs and the
// tests import this file; the site build never falls back to it.
import { SITE, MARQUEE, VALUES, STUDIO_NOTES, WHY_INTRO } from '../../../src/data/site.js'
import { NAV_LINKS, FOOTER_COLUMNS } from '../../../src/data/navigation.js'
import { PROJECTS } from '../../../src/data/projects.js'
import { SERVICES, SERVICE_CATEGORIES } from '../../../src/data/services.js'
import { STUDIOS } from '../../../src/data/studios.js'
import { HOMEPAGE } from '../../../src/data/homepage.js'
import { ABOUT } from '../../../src/data/about.js'
import { CONTACT } from '../../../src/data/contact.js'
import { PRIVACY } from '../../../src/data/privacy.js'
import { THEMES, DEFAULT_THEME } from '../../../src/data/themes.js'
import { PHOTOS } from '../../../src/data/photo-index.js'
import { VIDEOS } from '../../../src/data/media.js'

// Photographs used as decorative card images (quote carousel portraits, studio
// note thumbnails, CTA reel) that are not referenced by content JSON directly.
const CARD_PHOTOS = [3062541, 19612612, 31236094, 29852852, 12311572, 38197025, 30496625, 33354103]

const EXTRA_VIDEO_META = {
  showreel: { label: 'Studio showreel', meta: 'Sound on', portrait: false, autoplay: false },
  epk: { label: 'Behind-the-scenes film', meta: 'BTS · 00:40', portrait: false, autoplay: false },
  social: { label: 'Vertical social film', meta: '9:16', portrait: true, autoplay: true },
  crowd: { label: 'Live crowd film', meta: 'Live · 00:20', portrait: false, autoplay: false },
  zoom: { label: 'Studio film', meta: 'Studio film', portrait: false, autoplay: false },
}

export const photoKey = (id) => `photo-${id}`
export const videoKey = (name) => `video-${name}`
export const posterKey = (name) => `poster-${name}`

function videoMeta(name) {
  const meta = EXTRA_VIDEO_META[name]
  if (!meta || !VIDEOS[name]) throw new Error(`Seed references unknown video "${name}"`)
  return { ...meta, posterKey: posterKey(name) }
}

function themesForSeed() {
  return Object.fromEntries(
    Object.entries(THEMES).map(([key, t]) => [
      key,
      {
        bg: t.bg.toLowerCase(),
        fg: t.fg.toLowerCase(),
        navFg: t.navFg.toLowerCase(),
        accent: t.accent.toLowerCase(),
        surface: t.surface.toLowerCase(),
        nav: t.nav,
      },
    ]),
  )
}

export function buildSiteSettingsData() {
  return structuredClone({
    name: SITE.name,
    tagline: SITE.tagline,
    description: SITE.description,
    locality: SITE.locality,
    email: SITE.email,
    phone: SITE.phone,
    address: SITE.address,
    footerNote: SITE.footerNote,
    socials: SITE.socials,
    stats: SITE.stats,
    marquee: MARQUEE,
    values: VALUES,
    studioNotes: STUDIO_NOTES.map((n) => ({ ...n, image: photoKey(n.image) })),
    whyIntro: WHY_INTRO,
    showreel: {
      title: SITE.showreel.title,
      runtime: SITE.showreel.runtime,
      videoKey: videoKey('showreel'),
      posterKey: posterKey('showreel'),
      meta: 'Sound on',
    },
    navigation: { links: NAV_LINKS, footerColumns: FOOTER_COLUMNS },
    categories: SERVICE_CATEGORIES,
    seo: {
      homeTitle: `${SITE.name} — ${SITE.tagline}`,
      titleTemplate: `%s — ${SITE.name}`,
      defaultDescription: SITE.description,
      defaultImageKey: photoKey(HOMEPAGE.hero.images[0]),
    },
    design: { defaultTheme: DEFAULT_THEME, themes: themesForSeed() },
  })
}

export function buildPageRows() {
  const homepage = {
    hero: {
      images: HOMEPAGE.hero.images.map(photoKey),
      heading: { ...HOMEPAGE.hero.heading },
      note: HOMEPAGE.hero.note,
    },
    zoom: {
      eyebrow: HOMEPAGE.zoom.eyebrow,
      title: HOMEPAGE.zoom.title,
      buttonLabel: HOMEPAGE.zoom.buttonLabel,
      lines: HOMEPAGE.zoom.lines,
      videoKey: videoKey('zoom'),
      posterKey: posterKey('zoom'),
      videoLabel: 'Studio background film',
      videoMeta: 'Studio film',
    },
    services: { ...HOMEPAGE.services },
    about: { ...HOMEPAGE.about, images: HOMEPAGE.about.images.map(photoKey) },
    featured: { title: HOMEPAGE.featured.title, ctaLabel: HOMEPAGE.featured.ctaLabel, slugs: HOMEPAGE.featured.slugs },
    why: { hand: HOMEPAGE.why.hand, title: HOMEPAGE.why.title },
    studiosBand: {
      ...HOMEPAGE.studiosBand,
      images: HOMEPAGE.studiosBand.images.map(photoKey),
      badge: [...HOMEPAGE.studiosBand.badge],
    },
    cta: { ...HOMEPAGE.cta },
  }

  const about = {
    ...ABOUT,
    image: photoKey(ABOUT.image),
    story: [...ABOUT.story],
    team: ABOUT.team.map((t) => ({ ...t, image: photoKey(t.image) })),
    practice: ABOUT.practice.map((p) => ({ ...p })),
  }

  const studios = {
    ...STUDIOS,
    hero: { ...STUDIOS.hero, image: photoKey(STUDIOS.hero.image) },
    offers: STUDIOS.offers.map((o) => ({ ...o, tags: [...o.tags] })),
    specs: STUDIOS.specs.map((s) => ({ ...s })),
    gallery: STUDIOS.gallery.map((g) => ({ ...g, image: photoKey(g.image) })),
  }

  const servicesIndex = {
    hand: 'What we do',
    title: 'Services',
    lede: 'One studio, from first idea to final frame.',
    intro:
      'Photography, film and campaign content under one roof. Choose a single service or bring us in from the first idea to the final edit.',
    metaDescription:
      'Photography, film and campaign production services from Form & Field: campaign photography, social content, on-set stills, short films, editorial, events, location production and editing.',
  }

  const work = {
    metaDescription: 'Selected campaign photography, social content, on-set stills and short films from Form & Field.',
    emptyText: 'No projects in this category yet. Choose another filter.',
  }

  const notFound = {
    title: "This page isn't here.",
    text: 'The link may have changed. Head back home or take a look through the work.',
    homeLabel: 'Back to home',
    workLabel: 'See the work',
    metaDescription: "This page isn't here. Head back home or take a look through the work.",
  }

  return [
    { page: 'homepage', data: homepage },
    { page: 'about', data: structuredClone(about) },
    { page: 'studios', data: structuredClone(studios) },
    { page: 'contact', data: structuredClone(CONTACT) },
    { page: 'privacy', data: structuredClone(PRIVACY) },
    { page: 'services_index', data: servicesIndex },
    { page: 'work', data: work },
    { page: 'not_found', data: notFound },
  ]
}

export function buildProjectRows() {
  return PROJECTS.map((p, i) => ({
    slug: p.slug,
    sort_order: i + 1,
    status: 'published',
    data: {
      title: p.title,
      brand: p.brand,
      year: String(p.year),
      category: p.category,
      services: [...p.services],
      location: p.location,
      accent: p.accent,
      cover: photoKey(p.cover),
      hero: p.hero.map(photoKey),
      gallery: p.gallery.map(photoKey),
      summary: p.summary,
      statement: p.statement,
      copy: [...p.copy],
      social: p.social,
      stats: p.stats.map(([value, label]) => [String(value), label]),
      epk: Boolean(p.epk),
      epkVideo: p.epk ? videoKey(p.epkVideo) : null,
      socialVideo: videoKey(p.socialVideo),
    },
  }))
}

export function buildServiceRows() {
  return SERVICES.map((s, i) => ({
    slug: s.slug,
    sort_order: i + 1,
    status: 'published',
    data: {
      title: s.title,
      hand: s.hand,
      short: s.short,
      description: s.description,
      statement: s.statement,
      copy: [...s.copy],
      image: photoKey(s.image),
      hero: photoKey(s.hero),
      deliverables: [...s.deliverables],
      tags: [...s.tags],
      meta: { ...s.meta },
      featured: [...s.featured],
    },
  }))
}

// Every media key the seeded content refers to, resolved to a media_assets row.
export function buildMediaRows(storageBase) {
  const base = storageBase.replace(/\/$/, '')
  const refs = new Set(CARD_PHOTOS.map(photoKey))
  const text = JSON.stringify({
    settings: buildSiteSettingsData(),
    pages: buildPageRows(),
    projects: buildProjectRows(),
    services: buildServiceRows(),
  })
  for (const match of text.matchAll(/"(photo|video|poster)-([a-z0-9-]+)"/g)) refs.add(`${match[1]}-${match[2]}`)
  // A video row points at its poster through meta.posterKey, which never
  // appears as a literal in the content JSON, so add the poster alongside it.
  for (const key of [...refs]) {
    if (key.startsWith('video-')) refs.add(posterKey(key.slice('video-'.length)))
  }

  const rows = []
  const seenVideos = new Set()
  for (const key of [...refs].sort()) {
    if (key.startsWith('photo-')) {
      const id = key.slice('photo-'.length)
      const meta = PHOTOS[id]
      if (!meta) throw new Error(`Seed content references photo ${id}, which is missing from photo-index.js`)
      const widths = [...meta.widths]
      rows.push({
        key,
        kind: 'photo',
        path: `photos/${id}`,
        url: `${base}/photos/${id}-${widths[0]}.webp`,
        variants: {
          widths,
          avif: widths.map((w) => ({ w, url: `${base}/photos/${id}-${w}.avif` })),
          webp: widths.map((w) => ({ w, url: `${base}/photos/${id}-${w}.webp` })),
        },
        mime: 'image/webp',
        width: meta.w,
        height: meta.h,
        bytes: null,
        alt: meta.alt || '',
        credit: meta.credit?.name || '',
        credit_url: meta.credit?.url || '',
        meta: {},
      })
    } else if (key.startsWith('poster-')) {
      const name = key.slice('poster-'.length)
      const video = VIDEOS[name]
      if (!video) throw new Error(`Seed content references poster "${name}" with no matching video`)
      rows.push({
        key,
        kind: 'photo',
        path: `video/${name}-poster.jpg`,
        url: `${base}/video/${name}-poster.jpg`,
        variants: {},
        mime: 'image/jpeg',
        width: video.posterWidth,
        height: video.posterHeight,
        bytes: null,
        alt: '',
        credit: '',
        credit_url: '',
        meta: {},
      })
    } else {
      const name = key.slice('video-'.length)
      const video = VIDEOS[name]
      if (!video) throw new Error(`Seed content references unknown video "${name}"`)
      const meta = videoMeta(name)
      if (name === 'showreel') {
        meta.title = SITE.showreel.title
        meta.runtime = SITE.showreel.runtime
      }
      seenVideos.add(name)
      rows.push({
        key,
        kind: 'video',
        path: `video/${name}.mp4`,
        url: `${base}/video/${name}.mp4`,
        variants: {},
        mime: 'video/mp4',
        width: null,
        height: null,
        bytes: null,
        alt: meta.label,
        credit: '',
        credit_url: '',
        meta,
      })
    }
  }
  return rows
}

/** All seed rows for one upload pass. `storageBase` is the public `media` bucket URL. */
export function buildSeed({ storageBase }) {
  return {
    siteSettings: { id: 1, data: buildSiteSettingsData() },
    pages: buildPageRows(),
    projects: buildProjectRows(),
    services: buildServiceRows(),
    media: buildMediaRows(storageBase),
  }
}
