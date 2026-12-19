// Assembles the template-facing content object from Supabase rows. Shared by
// the build (published rows) and the admin API (all rows, for draft validation).
// Missing media keys are collected and thrown together so a broken library
// stops the build with one clear list instead of rendering blank images.

export class ContentResolveError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ContentResolveError'
  }
}

export function resolveContent({ rows, siteUrl, indexing }) {
  const media = new Map((rows.media || []).map((m) => [m.key, m]))
  const missing = new Set()

  // `kind` is 'photo' for images (and video posters), 'video' for films. A key
  // that exists but has the wrong kind is reported like a missing one, so an
  // <img> can never be generated from an MP4 or a <video> from a JPEG.
  const requireRow = (key, what, kind) => {
    const row = typeof key === 'string' && key ? media.get(key) : null
    if (!row) {
      missing.add(`${what}: ${key ? `"${key}"` : 'no media key set'}`)
      return null
    }
    if (kind && row.kind !== kind) {
      missing.add(`${what}: "${key}" is a ${row.kind || 'unknown'} asset but a ${kind} is required`)
      return null
    }
    return row
  }

  const image = (key, what) => {
    const row = requireRow(key, what, 'photo')
    if (!row) return null
    const v = row.variants || {}
    const widths = Array.isArray(v.widths) ? v.widths.filter((w) => Number(w) > 0) : []
    const webp = Array.isArray(v.webp) ? v.webp : []
    const avif = Array.isArray(v.avif) ? v.avif : []
    return {
      source: 'supabase',
      key: row.key,
      url: row.url,
      width: Number(row.width) || null,
      height: Number(row.height) || null,
      widths,
      srcset: webp.length ? { webp, avif } : null,
      alt: row.alt ?? '',
      credit: row.credit || '',
    }
  }

  const video = (key, what, overrides = {}) => {
    const row = requireRow(key, what, 'video')
    if (!row) return null
    const meta = row.meta || {}
    const poster = meta.posterKey ? image(meta.posterKey, `${what}.poster`) : null
    return {
      source: 'supabase',
      key: row.key,
      src: row.url,
      poster,
      label: overrides.label || meta.label || 'Studio film',
      meta: overrides.meta || meta.meta || '',
      portrait: overrides.portrait ?? Boolean(meta.portrait),
      autoplay: overrides.autoplay ?? Boolean(meta.autoplay),
      runtime: meta.runtime || '',
      title: meta.title || '',
    }
  }

  const settings = rows.siteSettings || {}
  const pageMap = new Map((rows.pages || []).map((p) => [p.page, p.data]))
  const page = (name) => {
    const data = pageMap.get(name)
    if (!data)
      throw new ContentResolveError(
        `page_content is missing the "${name}" row. Run the seed script or save that page in the CMS.`,
      )
    return data
  }

  const site = {
    name: settings.name,
    tagline: settings.tagline,
    description: settings.description,
    locality: settings.locality,
    email: settings.email,
    phone: settings.phone,
    address: settings.address,
    footerNote: settings.footerNote,
    socials: settings.socials || [],
    stats: settings.stats || [],
    marquee: settings.marquee || [],
    values: settings.values || [],
    studioNotes: (settings.studioNotes || []).map((n, i) => ({
      quote: n.quote,
      label: n.label,
      supporting: n.supporting || '',
      image: image(n.image, `site.studioNotes[${i}].image`),
    })),
    whyIntro: settings.whyIntro,
    seo: {
      ...(settings.seo || {}),
      // The CMS stores the media key; templates need the resolved image object.
      defaultImage: settings.seo?.defaultImageKey ? image(settings.seo.defaultImageKey, 'site.seo.defaultImage') : null,
    },
    showreel: video(settings.showreel?.videoKey, 'site.showreel', {
      label: settings.showreel?.title || 'Studio showreel',
      meta: settings.showreel?.meta || 'Sound on',
    }),
  }
  site.showreel = {
    ...(site.showreel || {}),
    title: settings.showreel?.title || 'Studio showreel',
    runtime: settings.showreel?.runtime || '',
  }

  const projects = (rows.projects || []).map((row) => {
    const d = row.data || {}
    return {
      ...d,
      slug: row.slug,
      status: row.status,
      order: row.sort_order,
      year: String(d.year ?? ''),
      services: Array.isArray(d.services) ? d.services : [],
      copy: Array.isArray(d.copy) ? d.copy : [],
      stats: Array.isArray(d.stats) ? d.stats : [],
      cover: image(d.cover, `projects[${row.slug}].cover`),
      hero: (d.hero || []).map((k, j) => image(k, `projects[${row.slug}].hero[${j}]`)).filter(Boolean),
      gallery: (d.gallery || []).map((k, j) => image(k, `projects[${row.slug}].gallery[${j}]`)).filter(Boolean),
      epk: Boolean(d.epk),
      epkMedia: d.epk
        ? video(d.epkVideo, `projects[${row.slug}].epkVideo`, {
            label: `${d.title || row.slug} behind-the-scenes film`,
          })
        : null,
      socialMedia: video(d.socialVideo, `projects[${row.slug}].socialVideo`, {
        label: `${d.title || row.slug} vertical social film`,
      }),
    }
  })

  const services = (rows.services || []).map((row) => {
    const d = row.data || {}
    return {
      ...d,
      slug: row.slug,
      status: row.status,
      order: row.sort_order,
      copy: Array.isArray(d.copy) ? d.copy : [],
      deliverables: Array.isArray(d.deliverables) ? d.deliverables : [],
      tags: Array.isArray(d.tags) ? d.tags : [],
      featured: Array.isArray(d.featured) ? d.featured : [],
      meta: d.meta || {},
      image: image(d.image, `services[${row.slug}].image`),
      hero: image(d.hero, `services[${row.slug}].hero`),
    }
  })

  const hp = page('homepage')
  const homepage = {
    hero: {
      images: (hp.hero?.images || []).map((k, i) => image(k, `homepage.hero.images[${i}]`)).filter(Boolean),
      heading: { ...hp.hero?.heading },
      note: hp.hero?.note,
    },
    zoom: {
      eyebrow: hp.zoom?.eyebrow,
      title: hp.zoom?.title || [],
      buttonLabel: hp.zoom?.buttonLabel,
      lines: hp.zoom?.lines || [],
      media: video(hp.zoom?.videoKey, 'homepage.zoom.videoKey', {
        label: hp.zoom?.videoLabel || 'Studio background film',
        meta: hp.zoom?.videoMeta || 'Studio film',
      }),
    },
    services: { ...hp.services },
    about: {
      ...hp.about,
      images: (hp.about?.images || []).map((k, i) => image(k, `homepage.about.images[${i}]`)).filter(Boolean),
    },
    featured: { title: hp.featured?.title || [], ctaLabel: hp.featured?.ctaLabel, slugs: hp.featured?.slugs || [] },
    why: { hand: hp.why?.hand, title: hp.why?.title || [] },
    studiosBand: {
      ...hp.studiosBand,
      images: (hp.studiosBand?.images || [])
        .map((k, i) => image(k, `homepage.studiosBand.images[${i}]`))
        .filter(Boolean),
    },
    cta: { ...hp.cta },
  }

  const ab = page('about')
  const about = {
    ...ab,
    image: image(ab.image, 'about.image'),
    team: (ab.team || []).map((t, i) => ({ ...t, image: image(t.image, `about.team[${i}].image`) })),
  }

  const st = page('studios')
  const studios = {
    ...st,
    hero: { ...st.hero, image: image(st.hero?.image, 'studios.hero.image') },
    gallery: (st.gallery || []).map((g, i) => ({ ...g, image: image(g.image, `studios.gallery[${i}].image`) })),
  }

  const privacyPage = page('privacy')

  if (missing.size) {
    throw new ContentResolveError(
      `Content references media that is missing from the media library:\n- ${[...missing].join('\n- ')}`,
    )
  }

  return {
    source: 'supabase',
    siteUrl,
    indexing: Boolean(indexing),
    site,
    navigation: settings.navigation || { links: [], footerColumns: [] },
    categories: settings.categories || [],
    homepage,
    projects,
    services,
    servicesIndex: page('services_index'),
    work: page('work'),
    notFound: page('not_found'),
    studios,
    about,
    contact: page('contact'),
    privacy: privacyPage,
    design: settings.design || {},
  }
}
