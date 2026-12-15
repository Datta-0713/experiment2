// Explicit local fixture content (demo mode). Everything here comes from
// src/data/*.js and public/media — the same sample content the Sanity migration
// uploads as unpublished drafts. Never used as a silent fallback for Sanity.
import { SITE, MARQUEE, MANIFESTO, VALUES, TESTIMONIALS, TESTIMONIAL_NOTE, WHY_INTRO } from '../../../src/data/site.js'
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
import { stringsToPortableText } from '../rich-text.mjs'

// A handful of legacy project entries reference stock ids that were never
// downloaded (they are absent from photo-index.js). The original build omitted
// those images; skip them here too rather than inventing new media.
export function fixtureImage(id, alt) {
  const meta = PHOTOS[id]
  if (!meta) return null
  return {
    source: 'fixture-photo',
    id: String(id),
    width: meta.w,
    height: meta.h,
    widths: meta.widths,
    alt: alt ?? meta.alt,
    credit: meta.credit,
  }
}

function fixtureImages(ids, alt) {
  return ids.map((id) => fixtureImage(id, alt)).filter(Boolean)
}

function localImage(url, width, height, alt = '') {
  return { source: 'local', url, width, height, alt, widths: [] }
}

function fixtureVideo(key, { label, meta, portrait, autoplay } = {}) {
  const v = VIDEOS[key]
  if (!v) throw new Error(`Unknown fixture video key "${key}"`)
  return {
    source: 'fixture',
    src: v.src,
    poster: localImage(v.poster, v.posterWidth, v.posterHeight),
    label: label || v.title || 'Studio film',
    meta: meta ?? v.meta ?? 'Sound on',
    portrait: portrait ?? v.portrait ?? false,
    autoplay: autoplay ?? v.autoplay ?? false,
  }
}

export function buildFixtureContent({ siteUrl }) {
  const projects = PROJECTS.map((p) => ({
    ...p,
    year: String(p.year),
    cover: fixtureImage(p.cover),
    hero: fixtureImages(p.hero),
    gallery: fixtureImages(p.gallery),
    copy: stringsToPortableText(p.copy),
    epk: Boolean(p.epk),
    epkMedia: p.epk && p.epkVideo ? fixtureVideo(p.epkVideo, { label: `${p.title} behind-the-scenes film` }) : null,
    socialMedia: fixtureVideo(p.socialVideo, {
      label: `${p.title} vertical social film`,
      meta: '9:16',
      portrait: true,
      autoplay: true,
    }),
  }))

  const services = SERVICES.map((s) => ({
    ...s,
    image: fixtureImage(s.image),
    hero: fixtureImage(s.hero),
    copy: stringsToPortableText(s.copy),
  }))

  const showreelVideo = fixtureVideo('showreel', { label: 'Studio showreel', meta: 'Sound on' })

  // Deep-copy shared data-module values so a caller mutating the returned
  // content (tests, normalisers) can never leak into the next build.
  return structuredClone({
    source: 'fixture',
    isDemo: true,
    siteUrl,
    site: {
      name: SITE.name,
      legal: SITE.legal,
      email: SITE.email,
      phone: SITE.phone,
      addressLines: SITE.addressLines,
      studioNote: SITE.studioNote,
      tagline: SITE.tagline,
      description: SITE.description,
      locality: SITE.locality,
      socials: SITE.socials,
      stats: SITE.stats,
      marquee: MARQUEE,
      manifesto: MANIFESTO,
      values: VALUES,
      testimonials: TESTIMONIALS.map((t) => ({ ...t, portrait: fixtureImage(t.portrait) })),
      testimonialNote: TESTIMONIAL_NOTE,
      whyIntro: WHY_INTRO,
      demoBuild: true,
      showreel: {
        title: SITE.showreel.title,
        runtime: SITE.showreel.runtime,
        ...showreelVideo,
      },
    },
    navigation: {
      links: NAV_LINKS.map((l) => ({ ...l })),
      footerColumns: FOOTER_COLUMNS.map((c) => ({ ...c, links: c.links.map((l) => ({ ...l })) })),
    },
    homepage: {
      hero: {
        images: HOMEPAGE.hero.images.map((id) => fixtureImage(id)),
        heading: HOMEPAGE.hero.heading,
        note: HOMEPAGE.hero.note,
        scrollLabel: HOMEPAGE.hero.scrollLabel,
      },
      zoom: {
        ...HOMEPAGE.zoom,
        media: fixtureVideo('zoom', { label: 'Studio background film', meta: 'Studio film' }),
      },
      services: HOMEPAGE.services,
      about: {
        ...HOMEPAGE.about,
        images: HOMEPAGE.about.images.map((id) => fixtureImage(id)),
      },
      featured: HOMEPAGE.featured,
      why: HOMEPAGE.why,
      studiosBand: {
        ...HOMEPAGE.studiosBand,
        images: HOMEPAGE.studiosBand.images.map((id) => fixtureImage(id)),
      },
      cta: HOMEPAGE.cta,
    },
    categories: SERVICE_CATEGORIES,
    projects,
    services,
    studios: {
      ...STUDIOS,
      hero: { ...STUDIOS.hero, image: fixtureImage(STUDIOS.hero.image) },
      gallery: STUDIOS.gallery.map((g) => ({ ...g, image: fixtureImage(g.image) })),
    },
    about: {
      ...ABOUT,
      story: stringsToPortableText(ABOUT.story),
      image: fixtureImage(ABOUT.image),
      team: ABOUT.team.map((t) => ({ ...t, image: fixtureImage(t.image, `Portrait of ${t.name}`) })),
    },
    contact: CONTACT,
    privacy: {
      title: PRIVACY.title,
      updated: PRIVACY.updated,
      sections: PRIVACY.sections.map((s) => ({
        heading: s.heading,
        body: stringsToPortableText(s.body),
      })),
    },
    design: {
      defaultTheme: DEFAULT_THEME,
      themes: Object.fromEntries(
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
      ),
    },
  })
}
