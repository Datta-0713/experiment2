// Sanity content client + normaliser.
//
// Fetch is build-time only, over the public CDN/API, using PUBLISHED documents
// (drafts are excluded in every GROQ filter). No token is needed to read a
// public dataset. The result is normalised into the same shape as the local
// fixture content and then run through validateContent() by the loader.
import { SERVICE_CATEGORIES } from '../../../src/data/services.js'

const PUBLISHED = '!(_id in path("drafts.**"))'
const IMAGE_WIDTHS = [1600, 1000, 640]

const IMAGE_PROJECTION = `{..., "asset": asset->{_id,url,metadata{dimensions{width,height}}}}`
const VIDEO_PROJECTION = `{..., "poster": poster${IMAGE_PROJECTION}, "file": file{"asset": asset->{_id,url,extension,mimeType}}}`

export const CONTENT_QUERY = `{
  "site": *[_type == "siteSettings" && ${PUBLISHED}][0]{
    ...,
    "testimonials": testimonials[]{
      quote, name, role,
      "portrait": portrait${IMAGE_PROJECTION}
    },
    "showreel": showreel{
      title, runtime,
      "media": media${VIDEO_PROJECTION}
    }
  },
  "navigation": *[_type == "navigation" && ${PUBLISHED}][0],
  "homepage": *[_type == "homepage" && ${PUBLISHED}][0]{
    ...,
    "hero": hero{..., "images": images[]${IMAGE_PROJECTION}},
    "zoom": zoom{..., "media": media${VIDEO_PROJECTION}},
    "about": about{..., "images": images[]${IMAGE_PROJECTION}},
    "featured": featured{..., "slugs": projects[]->slug.current},
    "studiosBand": studiosBand{..., "images": images[]${IMAGE_PROJECTION}}
  },
  "studios": *[_type == "studioPage" && ${PUBLISHED}][0]{
    ...,
    "hero": hero{..., "image": image${IMAGE_PROJECTION}},
    "gallery": gallery[]{"image": image${IMAGE_PROJECTION}, caption}
  },
  "about": *[_type == "aboutPage" && ${PUBLISHED}][0]{
    ...,
    "image": image${IMAGE_PROJECTION},
    "team": team[]{"name": name, "role": role, "image": image${IMAGE_PROJECTION}}
  },
  "contact": *[_type == "contactPage" && ${PUBLISHED}][0],
  "privacy": *[_type == "privacyPage" && ${PUBLISHED}][0],
  "design": *[_type == "designSettings" && ${PUBLISHED}][0],
  "services": *[_type == "service" && ${PUBLISHED}] | order(order asc) {
    ...,
    "slug": slug.current,
    "image": image${IMAGE_PROJECTION},
    "hero": hero${IMAGE_PROJECTION},
    "featured": featured[]->slug.current
  },
  "projects": *[_type == "project" && ${PUBLISHED}] | order(order asc) {
    ...,
    "slug": slug.current,
    "cover": cover${IMAGE_PROJECTION},
    "hero": hero[]${IMAGE_PROJECTION},
    "gallery": gallery[]${IMAGE_PROJECTION},
    "epkMedia": epkMedia${VIDEO_PROJECTION},
    "socialMedia": socialMedia${VIDEO_PROJECTION}
  }
}`

export function sanityQueryUrl({ projectId, dataset, apiVersion = '2025-02-19' }) {
  return `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(CONTENT_QUERY)}`
}

function imageObject(img) {
  if (!img || typeof img !== 'object') return null
  const asset = img.asset
  const url = asset?.url || ''
  const width = Number(asset?.metadata?.dimensions?.width || 0)
  const height = Number(asset?.metadata?.dimensions?.height || 0)
  if (!url) return null
  const hotspot =
    img.hotspot && typeof img.hotspot.x === 'number' && typeof img.hotspot.y === 'number'
      ? { x: img.hotspot.x, y: img.hotspot.y }
      : null
  const widths = IMAGE_WIDTHS.filter((w) => w <= width)
  if (!widths.length && width > 0) widths.push(width)
  return {
    source: 'sanity',
    id: asset._id || '',
    url,
    width,
    height,
    widths,
    alt: typeof img.alt === 'string' ? img.alt : '',
    credit: img.credit || null,
    hotspot,
  }
}

function imageList(list) {
  return Array.isArray(list) ? list.map(imageObject) : []
}

function videoObject(video) {
  if (!video || typeof video !== 'object') return null
  return {
    source: 'sanity',
    src: video.file?.asset?.url || '',
    poster: imageObject(video.poster),
    label: typeof video.label === 'string' ? video.label : '',
    meta: typeof video.meta === 'string' ? video.meta : '',
    portrait: Boolean(video.portrait),
    autoplay: Boolean(video.autoplay),
  }
}

const array = (v) => (Array.isArray(v) ? v : [])
const text = (v) => (typeof v === 'string' ? v : '')
const bool = (v) => Boolean(v)

function normaliseSite(doc) {
  const d = doc || {}
  const showreel = d.showreel || {}
  return {
    name: text(d.name),
    legal: text(d.legal),
    email: text(d.email),
    phone: text(d.phone),
    addressLines: array(d.addressLines).map(text),
    studioNote: text(d.studioNote),
    tagline: text(d.tagline),
    description: text(d.description),
    locality: text(d.locality),
    socials: array(d.socials).map((s) => ({ label: text(s?.label), href: text(s?.href) })),
    stats: array(d.stats).map((s) => ({ value: Number(s?.value), suffix: text(s?.suffix), label: text(s?.label) })),
    marquee: array(d.marquee).map(text),
    manifesto: array(d.manifesto).map(text),
    values: array(d.values).map((v) => ({ title: text(v?.title), body: text(v?.body) })),
    testimonials: array(d.testimonials).map((t) => ({
      quote: text(t?.quote),
      name: text(t?.name),
      role: text(t?.role),
      portrait: imageObject(t?.portrait),
    })),
    testimonialNote: text(d.testimonialNote),
    whyIntro: text(d.whyIntro),
    // Keep the raw boolean (or undefined) so validateContent rejects a missing
    // or malformed launch switch instead of silently coercing it to false.
    demoBuild: typeof d.demoBuild === 'boolean' ? d.demoBuild : undefined,
    showreel: {
      title: text(showreel.title),
      runtime: text(showreel.runtime),
      ...(videoObject(showreel.media) || {}),
    },
  }
}

function normaliseNavigation(doc) {
  const d = doc || {}
  return {
    links: array(d.links).map((l) => ({
      label: text(l?.label),
      href: text(l?.href).trim(),
      ...(l?.mega ? { mega: l.mega } : {}),
    })),
    footerColumns: array(d.footerColumns).map((c) => ({
      title: text(c?.title),
      links: array(c?.links).map((l) => ({ label: text(l?.label), href: text(l?.href).trim() })),
    })),
  }
}

function normaliseParts(parts) {
  return array(parts).map((p) => ({
    text: text(p?.text),
    ...(p?.hand ? { hand: true } : {}),
    ...(p?.em ? { em: true } : {}),
  }))
}

function normaliseHomepage(doc) {
  const d = doc || {}
  const hero = d.hero || {}
  const heading = hero.heading || {}
  const zoom = d.zoom || {}
  const services = d.services || {}
  const about = d.about || {}
  const featured = d.featured || {}
  const why = d.why || {}
  const studiosBand = d.studiosBand || {}
  const cta = d.cta || {}
  return {
    hero: {
      images: imageList(hero.images),
      heading: { before: text(heading.before), hand: text(heading.hand), after: text(heading.after) },
      note: text(hero.note),
      scrollLabel: text(hero.scrollLabel),
    },
    zoom: {
      eyebrow: text(zoom.eyebrow),
      title: normaliseParts(zoom.title),
      buttonLabel: text(zoom.buttonLabel),
      lines: array(zoom.lines).map(text),
      media: videoObject(zoom.media),
    },
    services: { hand: text(services.hand), title: text(services.title) },
    about: {
      hand: text(about.hand),
      title: text(about.title),
      ledes: array(about.ledes).map(text),
      ctaLabel: text(about.ctaLabel),
      badge: text(about.badge),
      images: imageList(about.images),
    },
    featured: {
      title: normaliseParts(featured.title),
      ctaLabel: text(featured.ctaLabel),
      slugs: array(featured.slugs).filter((s) => typeof s === 'string' && s),
    },
    why: { hand: text(why.hand), title: normaliseParts(why.title) },
    studiosBand: {
      eyebrow: text(studiosBand.eyebrow),
      titleHand: text(studiosBand.titleHand),
      title: text(studiosBand.title),
      copy: text(studiosBand.copy),
      ctaLabel: text(studiosBand.ctaLabel),
      images: imageList(studiosBand.images),
      badge: array(studiosBand.badge).map(text),
    },
    cta: {
      hand: text(cta.hand),
      title: text(cta.title),
      note: text(cta.note),
      briefLabel: text(cta.briefLabel),
      servicesLabel: text(cta.servicesLabel),
    },
  }
}

function normaliseProject(doc) {
  const d = doc || {}
  return {
    slug: text(d.slug),
    title: text(d.title),
    client: text(d.client),
    year: text(d.year),
    category: text(d.category),
    services: array(d.services).map(text),
    location: text(d.location),
    accent: text(d.accent),
    cover: imageObject(d.cover),
    hero: imageList(d.hero),
    gallery: imageList(d.gallery),
    summary: text(d.summary),
    statement: text(d.statement),
    copy: array(d.copy),
    stats: array(d.stats).map((s) => [text(s?.value), text(s?.label)]),
    epk: bool(d.epk),
    epkMedia: bool(d.epk) ? videoObject(d.epkMedia) : null,
    social: text(d.social),
    socialMedia: videoObject(d.socialMedia),
  }
}

function normaliseService(doc) {
  const d = doc || {}
  const meta = d.meta || {}
  return {
    slug: text(d.slug),
    title: text(d.title),
    hand: text(d.hand),
    short: text(d.short),
    description: text(d.description),
    statement: text(d.statement),
    copy: array(d.copy),
    image: imageObject(d.image),
    hero: imageObject(d.hero),
    deliverables: array(d.deliverables).map(text),
    tags: array(d.tags).map(text),
    meta: { typical: text(meta.typical), team: text(meta.team), delivery: text(meta.delivery) },
    featured: array(d.featured).filter((s) => typeof s === 'string' && s),
  }
}

function normaliseStudios(doc) {
  const d = doc || {}
  const hero = d.hero || {}
  const spaces = d.spacesHeading || {}
  const galleryHeading = d.galleryHeading || {}
  const hireHeading = d.hireHeading || {}
  const closing = d.closing || {}
  return {
    eyebrow: text(d.eyebrow),
    hero: {
      title: text(hero.title),
      hand: text(hero.hand),
      copy: text(hero.copy),
      image: imageObject(hero.image),
      badge: text(hero.badge),
      facts: array(hero.facts).map((f) => ({ value: text(f?.value), label: text(f?.label) })),
    },
    spacesHeading: { hand: text(spaces.hand), title: text(spaces.title), note: text(spaces.note) },
    offers: array(d.offers).map((o) => ({
      num: text(o?.num),
      title: text(o?.title),
      body: text(o?.body),
      tags: array(o?.tags).map(text),
    })),
    galleryHeading: {
      hand: text(galleryHeading.hand),
      title: text(galleryHeading.title),
      note: text(galleryHeading.note),
    },
    specs: array(d.specs).map((f) => ({ value: text(f?.value), label: text(f?.label) })),
    gallery: array(d.gallery).map((g) => ({ image: imageObject(g?.image), caption: text(g?.caption) })),
    hireHeading: { hand: text(hireHeading.hand), title: text(hireHeading.title) },
    bookingNote: text(d.bookingNote),
    hireTerms: text(d.hireTerms),
    hireEmailSubject: text(d.hireEmailSubject),
    hireButtonLabel: text(d.hireButtonLabel),
    contactButtonLabel: text(d.contactButtonLabel),
    closing: { title: text(closing.title), hand: text(closing.hand) },
  }
}

function normaliseAbout(doc) {
  const d = doc || {}
  const teamHeading = d.teamHeading || {}
  const practiceHeading = d.practiceHeading || {}
  const closing = d.closing || {}
  return {
    eyebrowSuffix: text(d.eyebrowSuffix),
    titleHand: text(d.titleHand),
    title: text(d.title),
    image: imageObject(d.image),
    lede: text(d.lede),
    intro: text(d.intro),
    storyTitle: text(d.storyTitle),
    story: array(d.story),
    teamHeading: { hand: text(teamHeading.hand), title: text(teamHeading.title) },
    teamNote: text(d.teamNote),
    team: array(d.team).map((t) => ({ name: text(t?.name), role: text(t?.role), image: imageObject(t?.image) })),
    practiceHeading: { hand: text(practiceHeading.hand), title: text(practiceHeading.title) },
    practice: array(d.practice).map((p) => ({ title: text(p?.title), body: text(p?.body) })),
    closing: { title: text(closing.title), hand: text(closing.hand) },
  }
}

function normaliseContact(doc) {
  const d = doc || {}
  const form = d.form || {}
  const fields = form.fields || {}
  const field = (name) => {
    const f = fields[name] || {}
    return {
      label: text(f.label),
      ...(f.placeholder !== undefined ? { placeholder: text(f.placeholder) } : {}),
      ...(f.error !== undefined ? { error: text(f.error) } : {}),
      ...(f.invalid !== undefined ? { invalid: text(f.invalid) } : {}),
      ...(f.notSure !== undefined ? { notSure: text(f.notSure) } : {}),
    }
  }
  const closing = d.closing || {}
  return {
    eyebrow: text(d.eyebrow),
    titleHand: text(d.titleHand),
    title: text(d.title),
    intro: text(d.intro),
    emailLabel: text(d.emailLabel),
    studioHireEmail: text(d.studioHireEmail),
    pressEmail: text(d.pressEmail),
    followLabel: text(d.followLabel),
    note: text(d.note),
    form: {
      submitLabel: text(form.submitLabel),
      notConnected: text(form.notConnected),
      emailLinkLabel: text(form.emailLinkLabel),
      emailNote: text(form.emailNote),
      submitError: text(form.submitError),
      fields: {
        name: field('name'),
        email: field('email'),
        company: field('company'),
        service: field('service'),
        message: field('message'),
      },
    },
    closing: { title: text(closing.title), hand: text(closing.hand) },
  }
}

function normalisePrivacy(doc) {
  const d = doc || {}
  return {
    title: text(d.title),
    updated: text(d.updated),
    sections: array(d.sections).map((s) => ({ heading: text(s?.heading), body: array(s?.body) })),
  }
}

const THEME_KEYS = ['dark', 'light', 'berry', 'studios']

function normaliseDesign(doc) {
  const d = doc || {}
  const themes = d.themes || {}
  const out = {}
  for (const key of THEME_KEYS) {
    const t = themes[key] || {}
    out[key] = {
      bg: text(t.bg).toLowerCase(),
      fg: text(t.fg).toLowerCase(),
      navFg: text(t.navFg).toLowerCase(),
      accent: text(t.accent).toLowerCase(),
      surface: text(t.surface).toLowerCase(),
      nav: text(t.nav),
    }
  }
  return { defaultTheme: text(d.defaultTheme), themes: out }
}

/** Turn the raw Sanity response into the normalised content object. */
export function normaliseSanityContent(result, { siteUrl }) {
  const r = result || {}
  const site = normaliseSite(r.site)
  return {
    source: 'sanity',
    isDemo: site.demoBuild,
    siteUrl,
    site,
    navigation: normaliseNavigation(r.navigation),
    homepage: normaliseHomepage(r.homepage),
    categories: SERVICE_CATEGORIES.map((c) => ({ ...c })),
    projects: array(r.projects).map(normaliseProject),
    services: array(r.services).map(normaliseService),
    studios: normaliseStudios(r.studios),
    about: normaliseAbout(r.about),
    contact: normaliseContact(r.contact),
    privacy: normalisePrivacy(r.privacy),
    design: normaliseDesign(r.design),
  }
}

export async function fetchSanityContent({ projectId, dataset, apiVersion, siteUrl, fetchImpl = fetch }) {
  if (!projectId || !/^[a-z0-9-]+$/.test(projectId)) {
    throw new Error('CONTENT_SOURCE=sanity requires SANITY_PROJECT_ID (lowercase letters, digits, hyphens)')
  }
  if (!dataset || !/^[a-z0-9_-]+$/.test(dataset)) {
    throw new Error('CONTENT_SOURCE=sanity requires SANITY_DATASET (e.g. "production")')
  }
  const url = sanityQueryUrl({ projectId, dataset, apiVersion })
  const res = await fetchImpl(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`Sanity query failed (${res.status} ${res.statusText})${body ? `: ${body.slice(0, 300)}` : ''}`)
  }
  const payload = await res.json()
  if (!payload || typeof payload !== 'object' || !('result' in payload)) {
    throw new Error('Sanity query returned an unexpected payload')
  }
  return normaliseSanityContent(payload.result, { siteUrl })
}
