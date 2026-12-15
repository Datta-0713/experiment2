#!/usr/bin/env node
// Migrates the site's fixture content and local media into Sanity as
// UNPUBLISHED DRAFTS (`drafts.*`). Nothing is published automatically.
//
//   node scripts/migrate.mjs              # dry run: plans everything, writes the report
//   node scripts/migrate.mjs --commit     # uploads assets + creates missing drafts
//   node scripts/migrate.mjs --commit --overwrite  # also replaces existing drafts
//
// Commit mode needs SANITY_PROJECT_ID, SANITY_DATASET and SANITY_API_WRITE_TOKEN
// (the write token is read here only, never by Studio or the site build).
// Values may also live in cms/.env (gitignored); real env vars win over it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const CMS_ROOT = path.resolve(HERE, '..')
export const DEFAULT_PROJECT_ROOT = path.resolve(CMS_ROOT, '..')
export const REPORT_PATH = path.join(CMS_ROOT, 'MIGRATION-REPORT.md')
export const API_VERSION = '2025-02-19'

const SINGLETON_IDS = {
  siteSettings: 'siteSettings',
  navigation: 'navigation',
  homepage: 'homepage',
  studioPage: 'studioPage',
  aboutPage: 'aboutPage',
  contactPage: 'contactPage',
  privacyPage: 'privacyPage',
  designSettings: 'designSettings',
}

/* ------------------------------------------------------------------ helpers */

/** Deterministic key generator for array members: `<prefix>-000`, `-001`, … */
export function keyer(prefix) {
  let n = 0
  return () => `${prefix}-${String(n++).padStart(3, '0')}`
}

export function readDotEnv(file) {
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m) continue
    let value = m[2].trim()
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1)
    }
    out[m[1]] = value
  }
  return out
}

export function photoCreditString(credit) {
  if (!credit) return ''
  const name = String(credit.name || '').trim()
  const url = String(credit.url || '').trim()
  if (name && url) return `${name} — ${url}`
  return name || url
}

export function videoAuthor(source) {
  const author = source?.author || {}
  return [author.first_name, author.last_name]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join(' ')
}

export function videoSourceUrl(source) {
  return source?.id ? `https://www.pexels.com/video/${source.id}/` : ''
}

export function videoCreditString(source) {
  const name = videoAuthor(source)
  const url = videoSourceUrl(source)
  if (name && url) return `${name} — ${url}`
  return name || url
}

/* ------------------------------------------------------------------ fixture */

export async function loadFixture(root = DEFAULT_PROJECT_ROOT) {
  const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href)
  const [site, navigation, projects, services, studios, homepage, about, contact, privacy, themes, media, photoIndex, richText] =
    await Promise.all([
      imp('src/data/site.js'),
      imp('src/data/navigation.js'),
      imp('src/data/projects.js'),
      imp('src/data/services.js'),
      imp('src/data/studios.js'),
      imp('src/data/homepage.js'),
      imp('src/data/about.js'),
      imp('src/data/contact.js'),
      imp('src/data/privacy.js'),
      imp('src/data/themes.js'),
      imp('src/data/media.js'),
      imp('src/data/photo-index.js'),
      imp('scripts/lib/rich-text.mjs'),
    ])
  const credits = JSON.parse(fs.readFileSync(path.join(root, 'media-credits.json'), 'utf8'))
  const videoSources = JSON.parse(fs.readFileSync(path.join(root, 'public/media/video/sources.json'), 'utf8'))
  return {
    root,
    SITE: site.SITE,
    MARQUEE: site.MARQUEE,
    MANIFESTO: site.MANIFESTO,
    VALUES: site.VALUES,
    TESTIMONIALS: site.TESTIMONIALS,
    TESTIMONIAL_NOTE: site.TESTIMONIAL_NOTE,
    WHY_INTRO: site.WHY_INTRO,
    NAV_LINKS: navigation.NAV_LINKS,
    FOOTER_COLUMNS: navigation.FOOTER_COLUMNS,
    PROJECTS: projects.PROJECTS,
    SERVICES: services.SERVICES,
    STUDIOS: studios.STUDIOS,
    HOMEPAGE: homepage.HOMEPAGE,
    ABOUT: about.ABOUT,
    CONTACT: contact.CONTACT,
    PRIVACY: privacy.PRIVACY,
    THEMES: themes.THEMES,
    DEFAULT_THEME: themes.DEFAULT_THEME,
    VIDEOS: media.VIDEOS,
    PHOTOS: photoIndex.PHOTOS,
    credits,
    videoSources,
    portableText: richText.stringsToPortableText,
  }
}

/* ------------------------------------------------------------------- assets */

/**
 * List every image/file asset needed by the fixture content. Assets whose
 * local file does not exist (two legacy stock ids that were never downloaded,
 * referenced by old project entries) are reported as missing and skipped —
 * nothing is invented to replace them.
 */
export function collectAssets({ fixture, root = fixture.root || DEFAULT_PROJECT_ROOT, existsSync = fs.existsSync }) {
  const { SITE, TESTIMONIALS, PROJECTS, SERVICES, STUDIOS, HOMEPAGE, ABOUT, VIDEOS, credits, videoSources } = fixture

  const usage = new Map()
  const use = (id, where) => {
    const key = String(id)
    if (!usage.has(key)) usage.set(key, [])
    usage.get(key).push(where)
  }

  TESTIMONIALS.forEach((t, i) => use(t.portrait, `siteSettings.testimonials[${i}].portrait`))
  PROJECTS.forEach((p) => {
    use(p.cover, `project:${p.slug}.cover`)
    p.hero.forEach((id, i) => use(id, `project:${p.slug}.hero[${i}]`))
    p.gallery.forEach((id, i) => use(id, `project:${p.slug}.gallery[${i}]`))
  })
  SERVICES.forEach((s) => {
    use(s.image, `service:${s.slug}.image`)
    use(s.hero, `service:${s.slug}.hero`)
  })
  use(STUDIOS.hero.image, 'studioPage.hero.image')
  STUDIOS.gallery.forEach((g, i) => use(g.image, `studioPage.gallery[${i}].image`))
  HOMEPAGE.hero.images.forEach((id, i) => use(id, `homepage.hero.images[${i}]`))
  HOMEPAGE.about.images.forEach((id, i) => use(id, `homepage.about.images[${i}]`))
  HOMEPAGE.studiosBand.images.forEach((id, i) => use(id, `homepage.studiosBand.images[${i}]`))
  use(ABOUT.image, 'aboutPage.image')
  ABOUT.team.forEach((t, i) => use(t.image, `aboutPage.team[${i}].image`))

  const images = []
  const missing = []

  for (const id of [...usage.keys()].sort()) {
    const meta = credits[id]
    const file = path.join(root, 'public', 'media', 'photos', `${id}-1600.webp`)
    if (!meta || !existsSync(file)) {
      missing.push({ id, kind: 'photo', file: `public/media/photos/${id}-1600.webp`, usage: usage.get(id).slice() })
      continue
    }
    images.push({
      key: id,
      kind: 'photo',
      file,
      filename: `${id}-1600.webp`,
      contentType: 'image/webp',
      alt: meta.alt || '',
      credit: photoCreditString(meta.credit),
      sourceId: id,
      sourceUrl: meta.credit?.url || '',
      author: meta.credit?.name || '',
      width: meta.w,
      height: meta.h,
    })
  }

  const videoKeys = new Set(['showreel', 'zoom'])
  PROJECTS.forEach((p) => {
    videoKeys.add(p.socialVideo)
    if (p.epk && p.epkVideo) videoKeys.add(p.epkVideo)
  })

  const files = []
  for (const key of [...videoKeys].sort()) {
    const video = VIDEOS[key]
    if (!video) throw new Error(`Fixture references unknown video key "${key}"`)
    const source = videoSources.find((s) => s.slot === key) || null
    const mp4 = path.join(root, 'public', 'media', 'video', `${key}.mp4`)
    const poster = path.join(root, 'public', 'media', 'video', `${key}-poster.jpg`)
    if (!existsSync(mp4)) {
      missing.push({ id: `video:${key}`, kind: 'video', file: `public/media/video/${key}.mp4`, usage: [] })
    } else {
      files.push({
        key,
        kind: 'video',
        file: mp4,
        filename: `${key}.mp4`,
        contentType: 'video/mp4',
        sourceId: source?.id ?? null,
        sourceUrl: videoSourceUrl(source),
        author: videoAuthor(source),
        credit: videoCreditString(source),
      })
    }
    if (!existsSync(poster)) {
      missing.push({ id: `video:${key}:poster`, kind: 'poster', file: `public/media/video/${key}-poster.jpg`, usage: [] })
    } else {
      images.push({
        key: `video-${key}-poster`,
        kind: 'video-poster',
        file: poster,
        filename: `${key}-poster.jpg`,
        contentType: 'image/jpeg',
        alt: source?.desc || video.label || video.title || 'Poster frame for the studio film',
        credit: videoCreditString(source),
        sourceId: source?.id ?? null,
        sourceUrl: videoSourceUrl(source),
        author: videoAuthor(source),
        width: video.posterWidth,
        height: video.posterHeight,
      })
    }
  }

  return { images, files, missing, usage }
}

/** Offline placeholders used only for dry-run documents/report. */
export function placeholderAssetIds(assetPlan) {
  return {
    images: Object.fromEntries(assetPlan.images.map((a) => [a.key, `image-PLACEHOLDER-${a.key}`])),
    files: Object.fromEntries(assetPlan.files.map((f) => [f.key, `file-PLACEHOLDER-${f.key}`])),
  }
}

/* ---------------------------------------------------------------- documents */

/**
 * Pure document builder. Given the fixture graph, credits and an asset-id map
 * (`{ images: { [key]: assetId }, files: { [key]: assetId } }`), returns the
 * unpublished draft documents plus the skipped image references.
 */
export function buildMigrationDocs({ fixture, assetIds }) {
  const {
    SITE,
    MARQUEE,
    MANIFESTO,
    VALUES,
    TESTIMONIALS,
    TESTIMONIAL_NOTE,
    WHY_INTRO,
    NAV_LINKS,
    FOOTER_COLUMNS,
    PROJECTS,
    SERVICES,
    STUDIOS,
    HOMEPAGE,
    ABOUT,
    CONTACT,
    PRIVACY,
    THEMES,
    DEFAULT_THEME,
    VIDEOS,
    credits,
    videoSources,
    portableText,
  } = fixture

  const skipped = []
  const imageRef = (key) => {
    const id = assetIds.images?.[key]
    if (!id) throw new Error(`No asset id for image "${key}"`)
    return { _type: 'reference', _ref: id }
  }
  const fileRef = (key) => {
    const id = assetIds.files?.[key]
    if (!id) throw new Error(`No asset id for file "${key}"`)
    return { _type: 'reference', _ref: id }
  }

  const imageValue = (id, { alt, key: fieldKey, where = '' } = {}) => {
    const sid = String(id)
    const assetId = assetIds.images?.[sid]
    const meta = credits[sid]
    if (!assetId || !meta) {
      skipped.push({ id: sid, where })
      return null
    }
    return {
      _type: 'image',
      ...(fieldKey ? { _key: fieldKey } : {}),
      asset: imageRef(sid),
      alt: alt ?? meta.alt ?? '',
      credit: photoCreditString(meta.credit),
    }
  }

  const imageArray = (ids, prefix, { altFor, where = '' } = {}) => {
    const nextKey = keyer(prefix)
    const out = []
    ids.forEach((id, i) => {
      const value = imageValue(id, {
        alt: altFor ? altFor(id, i) : undefined,
        key: nextKey(),
        where: `${where}[${i}]`,
      })
      if (value) out.push(value)
    })
    return out
  }

  const parts = (list, prefix) =>
    list.map((part, i) => {
      const p = {
        _type: 'headingPart',
        _key: `${prefix}-${String(i).padStart(3, '0')}`,
        text: part.text,
        hand: Boolean(part.hand),
      }
      if (part.em !== undefined) p.em = Boolean(part.em)
      else p.em = false
      return p
    })

  // Drafts may be written to an empty dataset before their targets exist.
  // Weak references skip Sanity's missing-target check on write; Studio
  // removes `_weak`/`_strengthenOnPublish` on publish, which then requires the
  // target to be published first.
  const reference = (type, slug, key) => ({
    _type: 'reference',
    _key: key,
    _ref: `${type}-${slug}`,
    _weak: true,
    _strengthenOnPublish: { type },
  })

  const videoValue = (key, { label, meta, portrait, autoplay, key: fieldKey } = {}) => {
    const v = VIDEOS[key]
    if (!v) throw new Error(`Fixture references unknown video key "${key}"`)
    const source = videoSources.find((s) => s.slot === key) || {}
    const posterKey = `video-${key}-poster`
    return {
      _type: 'videoAsset',
      ...(fieldKey ? { _key: fieldKey } : {}),
      file: { _type: 'file', asset: fileRef(key) },
      poster: {
        _type: 'image',
        asset: imageRef(posterKey),
        alt: source.desc || v.label || v.title || 'Poster frame for the studio film',
        credit: videoCreditString(source),
      },
      label: label || v.title || 'Studio film',
      meta: meta ?? v.meta ?? 'Sound on',
      portrait: Boolean(portrait ?? v.portrait ?? false),
      autoplay: Boolean(autoplay ?? v.autoplay ?? false),
    }
  }

  const draftId = (id) => `drafts.${id}`
  const docs = []

  /* Site settings */
  const testimonialKey = keyer('testimonial')
  docs.push({
    _id: draftId(SINGLETON_IDS.siteSettings),
    _type: 'siteSettings',
    name: SITE.name,
    legal: SITE.legal,
    email: SITE.email,
    phone: SITE.phone,
    addressLines: [...SITE.addressLines],
    studioNote: SITE.studioNote,
    tagline: SITE.tagline,
    description: SITE.description,
    locality: SITE.locality,
    socials: SITE.socials.map((s, i) => ({
      _type: 'socialLink',
      _key: `social-${String(i).padStart(3, '0')}`,
      label: s.label,
      href: s.href,
    })),
    stats: SITE.stats.map((s, i) => ({
      _type: 'stat',
      _key: `stat-${String(i).padStart(3, '0')}`,
      value: Number(s.value),
      suffix: s.suffix ?? '',
      label: s.label,
    })),
    marquee: [...MARQUEE],
    manifesto: [...MANIFESTO],
    values: VALUES.map((v, i) => ({
      _type: 'valueItem',
      _key: `value-${String(i).padStart(3, '0')}`,
      title: v.title,
      body: v.body,
    })),
    testimonials: TESTIMONIALS.map((t, i) => {
      const key = testimonialKey()
      const portrait = imageValue(t.portrait, { key: `${key}-portrait`, where: `siteSettings.testimonials[${i}].portrait` })
      if (!portrait) return null
      return { _type: 'testimonial', _key: key, quote: t.quote, name: t.name, role: t.role, portrait }
    }).filter(Boolean),
    testimonialNote: TESTIMONIAL_NOTE,
    whyIntro: WHY_INTRO,
    showreel: {
      title: SITE.showreel.title,
      runtime: SITE.showreel.runtime,
      media: videoValue('showreel', { label: 'Studio showreel', meta: 'Sound on' }),
    },
    demoBuild: true,
  })

  /* Navigation */
  docs.push({
    _id: draftId(SINGLETON_IDS.navigation),
    _type: 'navigation',
    links: NAV_LINKS.map((l, i) => ({
      _type: 'navLink',
      _key: `nav-${String(i).padStart(3, '0')}`,
      label: l.label,
      href: l.href,
      ...(l.mega ? { mega: l.mega } : {}),
    })),
    footerColumns: FOOTER_COLUMNS.map((c, i) => ({
      _type: 'footerColumn',
      _key: `col-${String(i).padStart(3, '0')}`,
      title: c.title,
      links: c.links.map((l, j) => ({
        _type: 'footerLink',
        _key: `col-${i}-link-${String(j).padStart(3, '0')}`,
        label: l.label,
        href: l.href,
      })),
    })),
  })

  /* Homepage */
  docs.push({
    _id: draftId(SINGLETON_IDS.homepage),
    _type: 'homepage',
    hero: {
      images: imageArray(HOMEPAGE.hero.images, 'hero', { where: 'homepage.hero.images' }),
      heading: {
        before: HOMEPAGE.hero.heading.before,
        hand: HOMEPAGE.hero.heading.hand,
        after: HOMEPAGE.hero.heading.after,
      },
      note: HOMEPAGE.hero.note,
      scrollLabel: HOMEPAGE.hero.scrollLabel,
    },
    zoom: {
      eyebrow: HOMEPAGE.zoom.eyebrow,
      title: parts(HOMEPAGE.zoom.title, 'zoom'),
      buttonLabel: HOMEPAGE.zoom.buttonLabel,
      lines: [...HOMEPAGE.zoom.lines],
      media: videoValue('zoom', { label: 'Studio background film', meta: 'Studio film' }),
    },
    services: { hand: HOMEPAGE.services.hand, title: HOMEPAGE.services.title },
    about: {
      hand: HOMEPAGE.about.hand,
      title: HOMEPAGE.about.title,
      ledes: [...HOMEPAGE.about.ledes],
      ctaLabel: HOMEPAGE.about.ctaLabel,
      badge: HOMEPAGE.about.badge,
      images: imageArray(HOMEPAGE.about.images, 'about', { where: 'homepage.about.images' }),
    },
    featured: {
      title: parts(HOMEPAGE.featured.title, 'featured'),
      ctaLabel: HOMEPAGE.featured.ctaLabel,
      projects: HOMEPAGE.featured.slugs.map((slug, i) =>
        reference('project', slug, `featured-${String(i).padStart(3, '0')}`),
      ),
    },
    why: {
      hand: HOMEPAGE.why.hand,
      title: parts(HOMEPAGE.why.title, 'why'),
    },
    studiosBand: {
      eyebrow: HOMEPAGE.studiosBand.eyebrow,
      titleHand: HOMEPAGE.studiosBand.titleHand,
      title: HOMEPAGE.studiosBand.title,
      copy: HOMEPAGE.studiosBand.copy,
      ctaLabel: HOMEPAGE.studiosBand.ctaLabel,
      images: imageArray(HOMEPAGE.studiosBand.images, 'band', { where: 'homepage.studiosBand.images' }),
      badge: [...HOMEPAGE.studiosBand.badge],
    },
    cta: {
      hand: HOMEPAGE.cta.hand,
      title: HOMEPAGE.cta.title,
      note: HOMEPAGE.cta.note,
      briefLabel: HOMEPAGE.cta.briefLabel,
      servicesLabel: HOMEPAGE.cta.servicesLabel,
    },
  })

  /* Projects */
  PROJECTS.forEach((p, index) => {
    const doc = {
      _id: draftId(`project-${p.slug}`),
      _type: 'project',
      title: p.title,
      slug: { _type: 'slug', current: p.slug },
      order: index,
      client: p.client,
      year: String(p.year),
      category: p.category,
      services: [...p.services],
      location: p.location,
      accent: p.accent,
      cover: imageValue(p.cover, { where: `project:${p.slug}.cover` }),
      hero: imageArray(p.hero, 'hero', { where: `project:${p.slug}.hero` }),
      gallery: imageArray(p.gallery, 'gallery', { where: `project:${p.slug}.gallery` }),
      summary: p.summary,
      statement: p.statement,
      copy: portableText(p.copy),
      stats: p.stats.map(([value, label], i) => ({
        _type: 'projectStat',
        _key: `stat-${String(i).padStart(3, '0')}`,
        value: String(value),
        label,
      })),
      epk: Boolean(p.epk),
      social: p.social,
      socialMedia: videoValue(p.socialVideo, {
        label: `${p.title} vertical social film`,
        meta: '9:16',
        portrait: true,
        autoplay: true,
      }),
    }
    if (p.epk && p.epkVideo) {
      doc.epkMedia = videoValue(p.epkVideo, { label: `${p.title} behind-the-scenes film` })
    }
    docs.push(doc)
  })

  /* Services */
  SERVICES.forEach((s, index) => {
    docs.push({
      _id: draftId(`service-${s.slug}`),
      _type: 'service',
      title: s.title,
      slug: { _type: 'slug', current: s.slug },
      order: index,
      hand: s.hand,
      short: s.short,
      description: s.description,
      statement: s.statement,
      image: imageValue(s.image, { where: `service:${s.slug}.image` }),
      hero: imageValue(s.hero, { where: `service:${s.slug}.hero` }),
      copy: portableText(s.copy),
      deliverables: [...s.deliverables],
      tags: [...s.tags],
      meta: { typical: s.meta.typical, team: s.meta.team, delivery: s.meta.delivery },
      featured: s.featured.map((slug, i) =>
        reference('project', slug, `featured-${String(i).padStart(3, '0')}`),
      ),
    })
  })

  /* Studios page */
  docs.push({
    _id: draftId(SINGLETON_IDS.studioPage),
    _type: 'studioPage',
    eyebrow: STUDIOS.eyebrow,
    hero: {
      title: STUDIOS.hero.title,
      hand: STUDIOS.hero.hand,
      copy: STUDIOS.hero.copy,
      image: imageValue(STUDIOS.hero.image, { where: 'studioPage.hero.image' }),
      badge: STUDIOS.hero.badge,
      facts: STUDIOS.hero.facts.map((f, i) => ({
        _type: 'fact',
        _key: `fact-${String(i).padStart(3, '0')}`,
        value: f.value,
        label: f.label,
      })),
    },
    spacesHeading: { ...STUDIOS.spacesHeading },
    offers: STUDIOS.offers.map((o, i) => ({
      _type: 'offer',
      _key: `offer-${String(i).padStart(3, '0')}`,
      num: o.num,
      title: o.title,
      body: o.body,
      tags: [...o.tags],
    })),
    galleryHeading: { ...STUDIOS.galleryHeading },
    specs: STUDIOS.specs.map((f, i) => ({
      _type: 'spec',
      _key: `spec-${String(i).padStart(3, '0')}`,
      value: f.value,
      label: f.label,
    })),
    gallery: STUDIOS.gallery
      .map((g, i) => {
        const image = imageValue(g.image, {
          key: `gallery-${String(i).padStart(3, '0')}-image`,
          where: `studioPage.gallery[${i}].image`,
        })
        if (!image) return null
        return {
          _type: 'galleryItem',
          _key: `gallery-${String(i).padStart(3, '0')}`,
          image,
          caption: g.caption,
        }
      })
      .filter(Boolean),
    hireHeading: { ...STUDIOS.hireHeading },
    bookingNote: STUDIOS.bookingNote,
    hireTerms: STUDIOS.hireTerms,
    hireEmailSubject: STUDIOS.hireEmailSubject,
    hireButtonLabel: STUDIOS.hireButtonLabel,
    contactButtonLabel: STUDIOS.contactButtonLabel,
    closing: { title: STUDIOS.closing.title, hand: STUDIOS.closing.hand },
  })

  /* About page */
  docs.push({
    _id: draftId(SINGLETON_IDS.aboutPage),
    _type: 'aboutPage',
    eyebrowSuffix: ABOUT.eyebrowSuffix,
    titleHand: ABOUT.titleHand,
    title: ABOUT.title,
    image: imageValue(ABOUT.image, { where: 'aboutPage.image' }),
    lede: ABOUT.lede,
    intro: ABOUT.intro,
    storyTitle: ABOUT.storyTitle,
    story: portableText(ABOUT.story),
    teamHeading: { ...ABOUT.teamHeading },
    teamNote: ABOUT.teamNote,
    team: ABOUT.team
      .map((t, i) => {
        const image = imageValue(t.image, {
          alt: `Portrait of ${t.name}`,
          key: `team-${String(i).padStart(3, '0')}-image`,
          where: `aboutPage.team[${i}].image`,
        })
        if (!image) return null
        return {
          _type: 'teamMember',
          _key: `team-${String(i).padStart(3, '0')}`,
          name: t.name,
          role: t.role,
          image,
        }
      })
      .filter(Boolean),
    practiceHeading: { ...ABOUT.practiceHeading },
    practice: ABOUT.practice.map((p, i) => ({
      _type: 'practiceItem',
      _key: `practice-${String(i).padStart(3, '0')}`,
      title: p.title,
      body: p.body,
    })),
    closing: { title: ABOUT.closing.title, hand: ABOUT.closing.hand },
  })

  /* Contact page */
  const fieldCopy = (f) => {
    const out = { label: f.label }
    for (const key of ['placeholder', 'error', 'invalid', 'notSure']) {
      if (f[key] !== undefined) out[key] = f[key]
    }
    return out
  }
  docs.push({
    _id: draftId(SINGLETON_IDS.contactPage),
    _type: 'contactPage',
    eyebrow: CONTACT.eyebrow,
    titleHand: CONTACT.titleHand,
    title: CONTACT.title,
    intro: CONTACT.intro,
    emailLabel: CONTACT.emailLabel,
    studioHireEmail: CONTACT.studioHireEmail,
    pressEmail: CONTACT.pressEmail,
    followLabel: CONTACT.followLabel,
    note: CONTACT.note,
    form: {
      submitLabel: CONTACT.form.submitLabel,
      notConnected: CONTACT.form.notConnected,
      emailLinkLabel: CONTACT.form.emailLinkLabel,
      emailNote: CONTACT.form.emailNote,
      submitError: CONTACT.form.submitError,
      fields: {
        name: fieldCopy(CONTACT.form.fields.name),
        email: fieldCopy(CONTACT.form.fields.email),
        company: fieldCopy(CONTACT.form.fields.company),
        service: fieldCopy(CONTACT.form.fields.service),
        message: fieldCopy(CONTACT.form.fields.message),
      },
    },
    closing: { title: CONTACT.closing.title, hand: CONTACT.closing.hand },
  })

  /* Privacy & credits page */
  docs.push({
    _id: draftId(SINGLETON_IDS.privacyPage),
    _type: 'privacyPage',
    title: PRIVACY.title,
    updated: PRIVACY.updated,
    sections: PRIVACY.sections.map((s, i) => ({
      _type: 'privacySection',
      _key: `section-${String(i).padStart(3, '0')}`,
      heading: s.heading,
      body: portableText(s.body),
    })),
  })

  /* Design settings (allowlisted palette tokens only) */
  docs.push({
    _id: draftId(SINGLETON_IDS.designSettings),
    _type: 'designSettings',
    defaultTheme: DEFAULT_THEME,
    themes: Object.fromEntries(
      Object.entries(THEMES).map(([key, t]) => [
        key,
        {
          bg: String(t.bg).toLowerCase(),
          fg: String(t.fg).toLowerCase(),
          navFg: String(t.navFg).toLowerCase(),
          accent: String(t.accent).toLowerCase(),
          surface: String(t.surface).toLowerCase(),
          nav: t.nav,
        },
      ]),
    ),
  })

  return { docs, skipped }
}

/* ------------------------------------------------------------------- report */

const DOC_TYPE_TITLES = {
  siteSettings: 'Site Settings',
  navigation: 'Navigation',
  homepage: 'Homepage',
  project: 'Project',
  service: 'Service',
  studioPage: 'Studios Page',
  aboutPage: 'About Page',
  contactPage: 'Contact Page',
  privacyPage: 'Privacy & Credits Page',
  designSettings: 'Design Settings',
}

function docLabel(doc) {
  if (doc._type === 'siteSettings') return doc.name || 'Site Settings'
  if (doc._type === 'navigation') return 'Primary nav + footer'
  if (doc._type === 'homepage') return 'Home page composition'
  if (doc._type === 'designSettings') return `Default theme: ${doc.defaultTheme}`
  if (doc._type === 'project') return `${doc.title} (${doc.year}, ${doc.category})`
  if (doc._type === 'service') return doc.title
  if (doc._type === 'studioPage') return doc.eyebrow
  if (doc._type === 'aboutPage') return doc.title
  if (doc._type === 'contactPage') return doc.title
  if (doc._type === 'privacyPage') return doc.title
  return doc.title || doc._type
}

export function renderReport({ mode, docs, assetPlan, skipped, projectRoot = DEFAULT_PROJECT_ROOT }) {
  const committed = mode === 'commit'
  const byType = new Map()
  for (const doc of docs) byType.set(doc._type, (byType.get(doc._type) || 0) + 1)
  const photos = assetPlan.images.filter((a) => a.kind === 'photo')
  const posters = assetPlan.images.filter((a) => a.kind === 'video-poster')

  const lines = []
  lines.push('# Sanity migration report')
  lines.push('')
  lines.push(
    committed
      ? '> **Status: committed.** The documents below were written to Sanity as **unpublished drafts** (`drafts.*`). Nothing was published.'
      : '> **Status: dry run.** No network calls were made and nothing was sent to Sanity. Re-run with `--commit` (and the `SANITY_*` env vars) to upload assets and create the drafts.',
  )
  lines.push('')
  lines.push('Generated by `cms/scripts/migrate.mjs` from the site fixture content, `media-credits.json` and `public/media/video/sources.json`.')
  lines.push('')
  lines.push('## Summary')
  lines.push('')
  lines.push('| Item | Count |')
  lines.push('| --- | --- |')
  lines.push(`| Documents (all drafts) | ${docs.length} |`)
  for (const [type, count] of byType) lines.push(`| ${DOC_TYPE_TITLES[type] || type} (\`${type}\`) | ${count} |`)
  lines.push(`| Photo images (${committed ? 'uploaded' : 'planned'}) | ${photos.length} |`)
  lines.push(`| Video files (${committed ? 'uploaded' : 'planned'}) | ${assetPlan.files.length} |`)
  lines.push(`| Video poster images (${committed ? 'uploaded' : 'planned'}) | ${posters.length} |`)
  lines.push(`| Skipped missing photo references | ${skipped.length} |`)
  lines.push('')

  lines.push('## Documents')
  lines.push('')
  lines.push('| Draft document id | Type | Title |')
  lines.push('| --- | --- | --- |')
  for (const doc of docs) {
    lines.push(`| \`${doc._id}\` | ${DOC_TYPE_TITLES[doc._type] || doc._type} | ${String(docLabel(doc)).replace(/\|/g, '\\|')} |`)
  }
  lines.push('')
  lines.push('All ids carry the `drafts.` prefix. References between documents (featured projects on the homepage and service pages) point at the published ids (`project-<slug>`) and are written as weak references (`_weak: true`, `_strengthenOnPublish`), so drafts save on an empty dataset before their targets are published. Publishing a referring document strengthens its references and therefore needs the target projects to be published first.')
  lines.push('')

  lines.push('## Documents per project media')
  lines.push('')
  lines.push('Each project document carries its own `epkMedia` (only when `epk` is on) and `socialMedia` object with per-project labels. The same source clip file may be reused by several sample projects (the sample content only ships five clips); editors can replace any project’s clip in Studio.')
  lines.push('')

  lines.push('## Images')
  lines.push('')
  lines.push(`Source: \`public/media/photos/<id>-1600.webp\` (largest WebP derivative). Alt text and credit strings come from \`media-credits.json\`; the credit keeps the photographer name and the Pexels source URL. Sanity serves responsive AVIF/WebP crops from the CDN at build time (\`auto=format\`, \`fit=max\`).`)
  lines.push('')
  lines.push('| Asset | Source | Photographer | Credit URL |')
  lines.push('| --- | --- | --- | --- |')
  for (const a of photos) {
    lines.push(`| \`${a.key}\` | \`${a.filename}\` | ${a.author.replace(/\|/g, '\\|')} | ${a.sourceUrl} |`)
  }
  lines.push('')

  lines.push('## Video files & posters')
  lines.push('')
  lines.push('| Slot | File | Poster | Credit | Source |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const f of assetPlan.files) {
    const p = posters.find((x) => x.key === `video-${f.key}-poster`)
    lines.push(
      `| \`${f.key}\` | \`${f.filename}\` | \`${p ? p.filename : '—'}\` | ${f.author.replace(/\|/g, '\\|')} | ${f.sourceUrl} |`,
    )
  }
  lines.push('')
  lines.push('Posters are uploaded as separate image assets with the Pexels clip description as alt text and the same author credit. `ASSET-CREDITS.md` remains the canonical credit list for the repository.')
  lines.push('')

  lines.push('## Skipped photo references')
  lines.push('')
  if (!skipped.length) {
    lines.push('Every referenced photo exists locally and is included above.')
  } else {
    lines.push('These stock photo ids are referenced by the original fixture data but have no local file (they were never downloaded into `public/media/photos`). They are skipped here exactly as the fixture build skips them; no replacement media was invented.')
    lines.push('')
    lines.push('| Photo id | Referenced from |')
    lines.push('| --- | --- |')
    for (const s of skipped) {
      lines.push(`| \`${s.id}\` | ${s.where ? s.where.replace(/\|/g, '\\|') : '—'} |`)
    }
  }
  lines.push('')

  lines.push('## What is not migrated')
  lines.push('')
  lines.push('- **Work categories** (`SERVICE_CATEGORIES`) and the customer-facing work filter list stay in code (`src/data/services.js`), because they are tied to URL query keys and page templates. Project documents store one allowlisted category slug that must match one of them.')
  lines.push('- **Pages list / routes** are still generated by `scripts/build-pages.mjs` from the documents (21 projects → `/work/<slug>/`, 8 services → `/services/<slug>/`).')
  lines.push('- **Fonts and existing local media files** remain in `public/` for the fixture mode; they can be removed from the repository only after the Sanity build has been verified with real uploaded assets.')
  lines.push('- **Write token**: never stored in documents, the Studio bundle or git. Only `cms/scripts/migrate.mjs --commit` and the CI build environment read `SANITY_API_WRITE_TOKEN` / read-only build env vars.')
  lines.push('')

  lines.push('## Next steps')
  lines.push('')
  lines.push('1. Put `SANITY_PROJECT_ID`, `SANITY_DATASET` and a migration-only `SANITY_API_WRITE_TOKEN` in `cms/.env` (or the shell). Also set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` to the same values as `SANITY_PROJECT_ID` and `SANITY_DATASET` — Studio reads only the `SANITY_STUDIO_*` names.')
  lines.push('2. Run `npm run migrate:commit` inside `cms/` (uploads assets, creates the drafts above). It is create-only: drafts that already exist under the same id are left untouched; re-run with `--overwrite` (`npm run migrate:commit -- --overwrite`) to replace them.')
  lines.push('3. Open Sanity Studio (`npm run dev` in `cms/`), review the drafts, fix any content and **Publish**. References are weak while in draft, so publish projects and services before publishing the homepage/other documents that reference them.')
  lines.push('4. **Before launch, turn off Site Settings → Launch → `demoBuild`.** The migration writes `demoBuild: true` so the first Sanity build stays `noindex`; publishing the change to `false` triggers a rebuild through the webhook.')
  lines.push('5. Build the site with `CONTENT_SOURCE=sanity`, `SANITY_PROJECT_ID`, `SANITY_DATASET` and `SITE_URL` on Cloudflare Pages.')
  lines.push('6. Add the GROQ webhook (published documents only) pointing at the Cloudflare Deploy Hook — see `form-and-field/docs/DEPLOYMENT.md`.')
  lines.push('')
  lines.push(`_Fixture root: \`${path.basename(projectRoot)}\`._`)
  lines.push('')
  return lines.join('\n')
}

/* ---------------------------------------------------------------- execution */

export async function createCommitClient(env = process.env) {
  const projectId = String(env.SANITY_PROJECT_ID || '').trim()
  const dataset = String(env.SANITY_DATASET || '').trim()
  const token = String(env.SANITY_API_WRITE_TOKEN || '').trim()
  const missing = []
  if (!projectId) missing.push('SANITY_PROJECT_ID')
  if (!dataset) missing.push('SANITY_DATASET')
  if (!token) missing.push('SANITY_API_WRITE_TOKEN')
  if (missing.length) {
    throw new Error(`--commit needs ${missing.join(', ')}. Nothing was uploaded or written.`)
  }
  const { createClient } = await import('@sanity/client')
  return createClient({ projectId, dataset, apiVersion: API_VERSION, token, useCdn: false })
}

export async function uploadAssets(client, assetPlan, { log = () => {} } = {}) {
  const images = {}
  const files = {}
  for (const a of assetPlan.images) {
    log(`  upload image ${a.filename}`)
    const asset = await client.assets.upload('image', fs.createReadStream(a.file), {
      filename: a.filename,
      contentType: a.contentType,
    })
    if (!asset || !asset._id) throw new Error(`Upload returned no asset id for ${a.filename}`)
    images[a.key] = asset._id
  }
  for (const f of assetPlan.files) {
    log(`  upload file ${f.filename}`)
    const asset = await client.assets.upload('file', fs.createReadStream(f.file), {
      filename: f.filename,
      contentType: f.contentType,
    })
    if (!asset || !asset._id) throw new Error(`Upload returned no asset id for ${f.filename}`)
    files[f.key] = asset._id
  }
  return { images, files }
}

/**
 * Video files and poster frames are required content: a missing one must stop
 * the migration (before any upload) instead of silently producing documents
 * that point at absent assets. Only the legacy missing photo ids are skippable.
 */
export function assertRequiredAssets(assetPlan) {
  const missing = assetPlan.missing.filter((m) => m.kind !== 'photo')
  if (missing.length) {
    const list = missing.map((m) => `${m.file} (${m.id})`).join(', ')
    throw new Error(`Missing required media file(s): ${list}. Nothing was uploaded or written.`)
  }
}

export async function commitDocs(client, docs, { log = () => {}, batchSize = 10, overwrite = false } = {}) {
  for (let i = 0; i < docs.length; i += batchSize) {
    const slice = docs.slice(i, i + batchSize)
    const tx = client.transaction()
    for (const doc of slice) {
      // Create-only by default so a re-run never silently overwrites edits made
      // to existing drafts; replacing needs an explicit `--overwrite`.
      if (overwrite) tx.createOrReplace(doc)
      else tx.createIfNotExists(doc)
      log(`  draft ${doc._id}${overwrite ? ' (replace)' : ''}`)
    }
    await tx.commit()
  }
}

export async function runMigration({
  root = DEFAULT_PROJECT_ROOT,
  cmsRoot = CMS_ROOT,
  env = process.env,
  commit = false,
  overwrite = false,
  client = null,
  log = () => {},
  writeReport = true,
  reportPath = path.join(cmsRoot, 'MIGRATION-REPORT.md'),
} = {}) {
  const fixture = await loadFixture(root)
  const assetPlan = collectAssets({ fixture, root })
  assertRequiredAssets(assetPlan)
  const missingIds = new Set(assetPlan.missing.filter((m) => m.kind === 'photo').map((m) => m.id))
  if (missingIds.size) {
    log(`Note: ${missingIds.size} referenced photo id(s) have no local file and will be skipped (see report).`)
  }

  let assetIds = placeholderAssetIds(assetPlan)
  let sanity = client
  if (commit) {
    sanity = sanity || (await createCommitClient(env))
    assetIds = await uploadAssets(sanity, assetPlan, { log })
  }

  const { docs, skipped } = buildMigrationDocs({ fixture, assetIds })

  if (commit) await commitDocs(sanity, docs, { log, overwrite })

  const report = renderReport({ mode: commit ? 'commit' : 'dry-run', docs, assetPlan, skipped, projectRoot: root })
  if (writeReport) {
    fs.mkdirSync(path.dirname(reportPath), { recursive: true })
    fs.writeFileSync(reportPath, report, 'utf8')
  }
  return { mode: commit ? 'commit' : 'dry-run', docs, assetPlan, skipped, assetIds, report, reportPath }
}

/* ---------------------------------------------------------------------- CLI */

const USAGE = `Usage: node scripts/migrate.mjs [--dry-run | --commit] [--overwrite]

  (default)   Plan the migration and write cms/MIGRATION-REPORT.md. No network calls.
  --commit    Upload local media and create UNPUBLISHED drafts in Sanity.
              Existing drafts with the same id are left untouched.
  --overwrite With --commit: replace existing drafts instead of leaving them as-is.
              Needs SANITY_PROJECT_ID, SANITY_DATASET, SANITY_API_WRITE_TOKEN.
`

async function main() {
  const args = process.argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE)
    return
  }
  const unknown = args.filter((a) => !['--commit', '--dry-run', '--overwrite', '--help', '-h'].includes(a))
  if (unknown.length) throw new Error(`Unknown argument(s): ${unknown.join(' ')}\n\n${USAGE}`)
  const commit = args.includes('--commit')
  const overwrite = args.includes('--overwrite')
  if (commit && args.includes('--dry-run')) throw new Error('Use either --dry-run or --commit, not both.')
  if (overwrite && !commit) throw new Error('--overwrite only applies with --commit.')
  const env = { ...readDotEnv(path.join(CMS_ROOT, '.env')), ...process.env }
  const result = await runMigration({ env, commit, overwrite, log: (line) => console.log(line) })
  console.log('')
  console.log(
    `${result.mode === 'commit' ? 'Committed' : 'Dry run'}: ${result.docs.length} drafts, ${result.assetPlan.images.length} images, ${result.assetPlan.files.length} video files, ${result.skipped.length} skipped photo reference(s).`,
  )
  console.log(`Report: ${path.relative(process.cwd(), result.reportPath) || result.reportPath}`)
  if (!commit) {
    console.log('Nothing was written to Sanity. Re-run with --commit and SANITY_PROJECT_ID / SANITY_DATASET / SANITY_API_WRITE_TOKEN to upload unpublished drafts.')
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
if (isMain) {
  main().catch((err) => {
    console.error(`Migration failed: ${err.message}`)
    process.exitCode = 1
  })
}
