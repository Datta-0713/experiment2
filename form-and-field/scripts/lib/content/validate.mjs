// Content validation. Runs for both fixture content and Sanity content before
// any page is generated, so a broken or incomplete document fails the build
// loudly instead of shipping half-empty pages.

export const PALETTE_ALLOWLIST = [
  '#29231f',
  '#fbf2c7',
  '#f15a37',
  '#741b36',
  '#5e142c',
  '#e3f1f8',
  '#145fe8',
  '#fffefa',
  // Surface tint already used by the dark theme cards (derived from Deep Ink).
  '#332c27',
]

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const THEME_KEYS = ['dark', 'light', 'berry', 'studios']
// Internal paths never carry backslashes, whitespace or control characters;
// https URLs are validated by parsing them with the URL constructor.
const INTERNAL_PATH = /^\/(?!\/)[^\s\\\p{Cc}]*$/u

function isHttpsUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export class ContentValidationError extends Error {
  constructor(errors) {
    const shown = errors.slice(0, 25)
    const more = errors.length > shown.length ? `\n…and ${errors.length - shown.length} more` : ''
    super(
      `Content validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):\n- ${shown.join('\n- ')}${more}`,
    )
    this.name = 'ContentValidationError'
    this.errors = errors
  }
}

export function validateContent(content) {
  const errors = []
  const err = (path, message) => errors.push(`${path}: ${message}`)
  const str = (value, path, { min = 1 } = {}) => {
    if (typeof value !== 'string' || value.trim().length < min) err(path, `expected a non-empty string`)
  }
  const isObj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

  const image = (img, path) => {
    if (!isObj(img)) return err(path, 'expected an image')
    if (!['fixture-photo', 'local', 'sanity'].includes(img.source)) err(`${path}.source`, 'unknown image source')
    if (!(Number(img.width) > 0) || !(Number(img.height) > 0)) err(path, 'image needs positive width and height')
    if (typeof img.alt !== 'string')
      err(`${path}.alt`, 'image needs an alt string (may be empty for decorative images)')
  }
  const video = (v, path) => {
    if (!isObj(v)) return err(path, 'expected a video object')
    str(v.src, `${path}.src`)
    if (!/^(\/|https:\/\/cdn\.sanity\.io\/)/.test(v.src || ''))
      err(`${path}.src`, 'video src must be a local path or Sanity CDN URL')
    image(v.poster, `${path}.poster`)
    str(v.label, `${path}.label`)
    str(v.meta, `${path}.meta`)
    if (typeof v.portrait !== 'boolean') err(`${path}.portrait`, 'expected boolean')
    if (typeof v.autoplay !== 'boolean') err(`${path}.autoplay`, 'expected boolean')
  }
  const parts = (list, path) => {
    if (!Array.isArray(list) || !list.length) return err(path, 'expected at least one text part')
    list.forEach((part, i) => {
      if (!isObj(part)) return err(`${path}[${i}]`, 'expected an object')
      const allowed = new Set(['text', 'hand', 'em'])
      for (const key of Object.keys(part)) if (!allowed.has(key)) err(`${path}[${i}]`, `disallowed property "${key}"`)
      if (typeof part.text !== 'string') err(`${path}[${i}].text`, 'expected string')
      for (const key of ['hand', 'em'])
        if (key in part && typeof part[key] !== 'boolean') err(`${path}[${i}].${key}`, 'expected boolean')
    })
  }
  const portable = (blocks, path) => {
    if (!Array.isArray(blocks) || !blocks.length) return err(path, 'expected Portable Text blocks')
    blocks.forEach((b, i) => {
      if (!isObj(b) || b._type !== 'block') return err(`${path}[${i}]`, 'expected a block')
      if (!Array.isArray(b.children) || !b.children.length) err(`${path}[${i}].children`, 'block needs children')
      if (!['normal', 'h2', 'h3', 'blockquote'].includes(b.style || 'normal'))
        err(`${path}[${i}].style`, 'unsupported block style')
    })
  }

  if (!['fixture', 'sanity'].includes(content.source)) err('source', 'must be "fixture" or "sanity"')
  if (!isHttpsUrl(content.siteUrl))
    err('siteUrl', 'must be an https URL without whitespace, backslashes or control characters')
  if (typeof content.isDemo !== 'boolean') err('isDemo', 'expected boolean')

  // Site settings
  const site = content.site || {}
  for (const key of [
    'name',
    'legal',
    'phone',
    'tagline',
    'description',
    'studioNote',
    'locality',
    'testimonialNote',
    'whyIntro',
  ]) {
    str(site[key], `site.${key}`)
  }
  if (!EMAIL.test(site.email || '')) err('site.email', 'not a valid email address')
  if (!Array.isArray(site.addressLines) || !site.addressLines.length)
    err('site.addressLines', 'expected at least one line')
  if (!Array.isArray(site.socials) || !site.socials.length) err('site.socials', 'expected at least one social link')
  ;(site.socials || []).forEach((s, i) => {
    str(s?.label, `site.socials[${i}].label`)
    if (!isHttpsUrl(s?.href)) err(`site.socials[${i}].href`, 'must be an https URL')
  })
  if (!Array.isArray(site.stats) || !site.stats.length) err('site.stats', 'expected at least one stat')
  ;(site.stats || []).forEach((s, i) => {
    if (!Number.isFinite(Number(s?.value))) err(`site.stats[${i}].value`, 'expected a number')
    str(s?.label, `site.stats[${i}].label`)
    if (typeof s?.suffix !== 'string') err(`site.stats[${i}].suffix`, 'expected string')
  })
  if (typeof site.demoBuild !== 'boolean') err('site.demoBuild', 'expected boolean')
  if (!Array.isArray(site.marquee) || site.marquee.length < 4) err('site.marquee', 'expected at least four words')
  ;(site.marquee || []).forEach((m, i) => str(m, `site.marquee[${i}]`))
  if (!Array.isArray(site.manifesto) || !site.manifesto.length) err('site.manifesto', 'expected paragraphs')
  if (!Array.isArray(site.values) || !site.values.length) err('site.values', 'expected at least one value')
  ;(site.values || []).forEach((v, i) => {
    str(v?.title, `site.values[${i}].title`)
    str(v?.body, `site.values[${i}].body`)
  })
  if (!Array.isArray(site.testimonials) || !site.testimonials.length)
    err('site.testimonials', 'expected at least one testimonial')
  ;(site.testimonials || []).forEach((t, i) => {
    str(t?.quote, `site.testimonials[${i}].quote`)
    str(t?.name, `site.testimonials[${i}].name`)
    str(t?.role, `site.testimonials[${i}].role`)
    image(t?.portrait, `site.testimonials[${i}].portrait`)
  })
  if (!isObj(site.showreel)) err('site.showreel', 'expected object')
  else {
    str(site.showreel.title, 'site.showreel.title')
    str(site.showreel.runtime, 'site.showreel.runtime')
    video(site.showreel, 'site.showreel')
  }

  // Navigation
  const nav = content.navigation || {}
  if (!Array.isArray(nav.links) || !nav.links.length) err('navigation.links', 'expected links')
  ;(nav.links || []).forEach((l, i) => {
    str(l?.label, `navigation.links[${i}].label`)
    if (!INTERNAL_PATH.test(l?.href || ''))
      err(`navigation.links[${i}].href`, 'must be an internal path starting with /')
    if (l?.mega && !['work', 'services'].includes(l.mega))
      err(`navigation.links[${i}].mega`, 'must be work or services')
  })
  if (!Array.isArray(nav.footerColumns) || !nav.footerColumns.length)
    err('navigation.footerColumns', 'expected columns')
  ;(nav.footerColumns || []).forEach((c, i) => {
    str(c?.title, `navigation.footerColumns[${i}].title`)
    if (!Array.isArray(c?.links) || !c.links.length) err(`navigation.footerColumns[${i}].links`, 'expected links')
    ;(c?.links || []).forEach((l, j) => {
      str(l?.label, `navigation.footerColumns[${i}].links[${j}].label`)
      if (!INTERNAL_PATH.test(l?.href || '') && !isHttpsUrl(l?.href))
        err(`navigation.footerColumns[${i}].links[${j}].href`, 'must be an internal path or https URL')
    })
  })

  // Categories
  if (!Array.isArray(content.categories) || content.categories.length < 2) err('categories', 'expected category list')
  const categorySlugs = new Set()
  ;(content.categories || []).forEach((c, i) => {
    if (!SLUG.test(c?.slug || '')) err(`categories[${i}].slug`, 'invalid slug')
    if (categorySlugs.has(c?.slug)) err(`categories[${i}].slug`, 'duplicate slug')
    categorySlugs.add(c?.slug)
    str(c?.label, `categories[${i}].label`)
  })
  if (!categorySlugs.has('all')) err('categories', 'must include an "all" category')

  // Projects
  const projectSlugs = new Set()
  if (!Array.isArray(content.projects) || !content.projects.length) err('projects', 'expected projects')
  ;(content.projects || []).forEach((p, i) => {
    const base = `projects[${i}]`
    if (!SLUG.test(p?.slug || '')) err(`${base}.slug`, 'invalid slug')
    if (projectSlugs.has(p?.slug)) err(`${base}.slug`, `duplicate slug "${p.slug}"`)
    projectSlugs.add(p?.slug)
    for (const key of ['title', 'client', 'year', 'category', 'location', 'accent', 'summary', 'statement', 'social'])
      str(p?.[key], `${base}.${key}`)
    if (!categorySlugs.has(p?.category)) err(`${base}.category`, `unknown category "${p?.category}"`)
    if (!Array.isArray(p?.services) || !p.services.length)
      err(`${base}.services`, 'expected at least one service label')
    image(p?.cover, `${base}.cover`)
    if (!Array.isArray(p?.hero) || !p.hero.length) err(`${base}.hero`, 'expected hero images')
    ;(p?.hero || []).forEach((img, j) => image(img, `${base}.hero[${j}]`))
    if (!Array.isArray(p?.gallery) || !p.gallery.length) err(`${base}.gallery`, 'expected gallery images')
    ;(p?.gallery || []).forEach((img, j) => image(img, `${base}.gallery[${j}]`))
    portable(p?.copy, `${base}.copy`)
    if (!Array.isArray(p?.stats) || !p.stats.length) err(`${base}.stats`, 'expected project stats')
    ;(p?.stats || []).forEach((s, j) => {
      if (!Array.isArray(s) || s.length !== 2) err(`${base}.stats[${j}]`, 'expected [value, label]')
      else {
        str(String(s[0]), `${base}.stats[${j}][0]`)
        str(s[1], `${base}.stats[${j}][1]`)
      }
    })
    if (typeof p?.epk !== 'boolean') err(`${base}.epk`, 'expected boolean')
    if (p?.epk === true) {
      if (!p.epkMedia) err(`${base}.epkMedia`, 'required when epk is true')
      else video(p.epkMedia, `${base}.epkMedia`)
    } else if (p?.epkMedia) {
      err(`${base}.epkMedia`, 'must be empty when epk is false')
    }
    if (!p?.socialMedia) err(`${base}.socialMedia`, 'required (per-project social clip)')
    else video(p.socialMedia, `${base}.socialMedia`)
  })

  // Services
  const serviceSlugs = new Set()
  if (!Array.isArray(content.services) || !content.services.length) err('services', 'expected services')
  ;(content.services || []).forEach((s, i) => {
    const base = `services[${i}]`
    if (!SLUG.test(s?.slug || '')) err(`${base}.slug`, 'invalid slug')
    if (serviceSlugs.has(s?.slug)) err(`${base}.slug`, `duplicate slug "${s.slug}"`)
    serviceSlugs.add(s?.slug)
    for (const key of ['title', 'hand', 'short', 'description', 'statement']) str(s?.[key], `${base}.${key}`)
    image(s?.image, `${base}.image`)
    image(s?.hero, `${base}.hero`)
    portable(s?.copy, `${base}.copy`)
    if (!Array.isArray(s?.deliverables) || !s.deliverables.length) err(`${base}.deliverables`, 'expected deliverables')
    ;(s?.deliverables || []).forEach((d, j) => str(d, `${base}.deliverables[${j}]`))
    if (!Array.isArray(s?.tags) || !s.tags.length) err(`${base}.tags`, 'expected tags')
    ;(s?.tags || []).forEach((t, j) => str(t, `${base}.tags[${j}]`))
    for (const key of ['typical', 'team', 'delivery']) str(s?.meta?.[key], `${base}.meta.${key}`)
    if (!Array.isArray(s?.featured) || !s.featured.length)
      err(`${base}.featured`, 'expected at least one featured project')
    ;(s?.featured || []).forEach((slug, j) => {
      if (!projectSlugs.has(slug)) err(`${base}.featured[${j}]`, `unknown project slug "${slug}"`)
    })
  })

  // Homepage
  const home = content.homepage || {}
  if (!Array.isArray(home.hero?.images) || home.hero.images.length < 2)
    err('homepage.hero.images', 'expected at least two hero images')
  ;(home.hero?.images || []).forEach((img, i) => image(img, `homepage.hero.images[${i}]`))
  for (const key of ['before', 'hand', 'after']) str(home.hero?.heading?.[key], `homepage.hero.heading.${key}`)
  str(home.hero?.note, 'homepage.hero.note')
  str(home.hero?.scrollLabel, 'homepage.hero.scrollLabel')
  str(home.zoom?.eyebrow, 'homepage.zoom.eyebrow')
  parts(home.zoom?.title, 'homepage.zoom.title')
  str(home.zoom?.buttonLabel, 'homepage.zoom.buttonLabel')
  if (!Array.isArray(home.zoom?.lines) || !home.zoom.lines.length) err('homepage.zoom.lines', 'expected lines')
  if (home.zoom?.media) video(home.zoom.media, 'homepage.zoom.media')
  else err('homepage.zoom.media', 'required')
  str(home.services?.hand, 'homepage.services.hand')
  str(home.services?.title, 'homepage.services.title')
  str(home.about?.hand, 'homepage.about.hand')
  str(home.about?.title, 'homepage.about.title')
  if (!Array.isArray(home.about?.ledes) || !home.about.ledes.length) err('homepage.about.ledes', 'expected ledes')
  str(home.about?.ctaLabel, 'homepage.about.ctaLabel')
  str(home.about?.badge, 'homepage.about.badge')
  if (!Array.isArray(home.about?.images) || home.about.images.length < 1)
    err('homepage.about.images', 'expected images')
  ;(home.about?.images || []).forEach((img, i) => image(img, `homepage.about.images[${i}]`))
  parts(home.featured?.title, 'homepage.featured.title')
  str(home.featured?.ctaLabel, 'homepage.featured.ctaLabel')
  if (!Array.isArray(home.featured?.slugs) || !home.featured.slugs.length)
    err('homepage.featured.slugs', 'expected project slugs')
  ;(home.featured?.slugs || []).forEach((slug, i) => {
    if (!projectSlugs.has(slug)) err(`homepage.featured.slugs[${i}]`, `unknown project slug "${slug}"`)
  })
  str(home.why?.hand, 'homepage.why.hand')
  parts(home.why?.title, 'homepage.why.title')
  str(home.studiosBand?.eyebrow, 'homepage.studiosBand.eyebrow')
  str(home.studiosBand?.titleHand, 'homepage.studiosBand.titleHand')
  str(home.studiosBand?.title, 'homepage.studiosBand.title')
  str(home.studiosBand?.copy, 'homepage.studiosBand.copy')
  str(home.studiosBand?.ctaLabel, 'homepage.studiosBand.ctaLabel')
  ;(home.studiosBand?.images || []).forEach((img, i) => image(img, `homepage.studiosBand.images[${i}]`))
  if ((home.studiosBand?.images || []).length !== 2) err('homepage.studiosBand.images', 'expected exactly two images')
  if (!Array.isArray(home.studiosBand?.badge) || !home.studiosBand.badge.length)
    err('homepage.studiosBand.badge', 'expected badge words')
  for (const key of ['hand', 'title', 'note', 'briefLabel', 'servicesLabel'])
    str(home.cta?.[key], `homepage.cta.${key}`)

  // Studios page
  const studios = content.studios || {}
  str(studios.eyebrow, 'studios.eyebrow')
  str(studios.hero?.title, 'studios.hero.title')
  str(studios.hero?.hand, 'studios.hero.hand')
  str(studios.hero?.copy, 'studios.hero.copy')
  str(studios.hero?.badge, 'studios.hero.badge')
  image(studios.hero?.image, 'studios.hero.image')
  if (!Array.isArray(studios.hero?.facts) || !studios.hero.facts.length) err('studios.hero.facts', 'expected facts')
  for (const key of ['spacesHeading', 'galleryHeading', 'hireHeading']) {
    str(studios[key]?.hand, `studios.${key}.hand`)
    str(studios[key]?.title, `studios.${key}.title`)
  }
  str(studios.spacesHeading?.note, 'studios.spacesHeading.note')
  str(studios.galleryHeading?.note, 'studios.galleryHeading.note')
  ;(studios.offers || []).forEach((o, i) => {
    for (const key of ['num', 'title', 'body']) str(o?.[key], `studios.offers[${i}].${key}`)
    if (!Array.isArray(o?.tags) || !o.tags.length) err(`studios.offers[${i}].tags`, 'expected tags')
  })
  if (!(studios.offers || []).length) err('studios.offers', 'expected offers')
  if (!(studios.specs || []).length) err('studios.specs', 'expected specs')
  if (!(studios.gallery || []).length) err('studios.gallery', 'expected gallery images')
  ;(studios.gallery || []).forEach((g, i) => {
    image(g?.image, `studios.gallery[${i}].image`)
    str(g?.caption, `studios.gallery[${i}].caption`)
  })
  for (const key of ['bookingNote', 'hireTerms', 'hireEmailSubject', 'hireButtonLabel', 'contactButtonLabel']) {
    str(studios[key], `studios.${key}`)
  }
  str(studios.closing?.title, 'studios.closing.title')
  str(studios.closing?.hand, 'studios.closing.hand')

  // About page
  const about = content.about || {}
  for (const key of ['eyebrowSuffix', 'titleHand', 'title', 'lede', 'intro', 'storyTitle', 'teamNote'])
    str(about[key], `about.${key}`)
  image(about.image, 'about.image')
  portable(about.story, 'about.story')
  for (const key of ['teamHeading', 'practiceHeading']) {
    str(about[key]?.hand, `about.${key}.hand`)
    str(about[key]?.title, `about.${key}.title`)
  }
  if (!(about.team || []).length) err('about.team', 'expected team members')
  ;(about.team || []).forEach((t, i) => {
    str(t?.name, `about.team[${i}].name`)
    str(t?.role, `about.team[${i}].role`)
    image(t?.image, `about.team[${i}].image`)
  })
  if (!(about.practice || []).length) err('about.practice', 'expected practice items')
  str(about.closing?.title, 'about.closing.title')
  str(about.closing?.hand, 'about.closing.hand')

  // Contact page
  const contact = content.contact || {}
  for (const key of [
    'eyebrow',
    'titleHand',
    'title',
    'intro',
    'emailLabel',
    'studioHireEmail',
    'pressEmail',
    'followLabel',
    'note',
  ]) {
    str(contact[key], `contact.${key}`)
  }
  if (!EMAIL.test(contact.studioHireEmail || '')) err('contact.studioHireEmail', 'invalid email')
  if (!EMAIL.test(contact.pressEmail || '')) err('contact.pressEmail', 'invalid email')
  for (const key of ['submitLabel', 'notConnected', 'emailLinkLabel', 'emailNote', 'submitError'])
    str(contact.form?.[key], `contact.form.${key}`)
  for (const field of ['name', 'email', 'message']) {
    str(contact.form?.fields?.[field]?.label, `contact.form.fields.${field}.label`)
    str(contact.form?.fields?.[field]?.error, `contact.form.fields.${field}.error`)
  }
  str(contact.closing?.title, 'contact.closing.title')
  str(contact.closing?.hand, 'contact.closing.hand')

  // Privacy page
  const privacy = content.privacy || {}
  str(privacy.title, 'privacy.title')
  str(privacy.updated, 'privacy.updated')
  if (!Array.isArray(privacy.sections) || !privacy.sections.length) err('privacy.sections', 'expected sections')
  ;(privacy.sections || []).forEach((s, i) => {
    str(s?.heading, `privacy.sections[${i}].heading`)
    portable(s?.body, `privacy.sections[${i}].body`)
  })

  // Design settings (allowlisted tokens only)
  const design = content.design || {}
  if (!THEME_KEYS.includes(design.defaultTheme))
    err('design.defaultTheme', 'must be one of dark, light, berry, studios')
  for (const key of THEME_KEYS) {
    const t = design.themes?.[key]
    if (!isObj(t)) {
      err(`design.themes.${key}`, 'missing theme')
      continue
    }
    for (const token of ['bg', 'fg', 'navFg', 'accent', 'surface']) {
      const value = String(t?.[token] || '').toLowerCase()
      if (!PALETTE_ALLOWLIST.includes(value))
        err(`design.themes.${key}.${token}`, `"${t?.[token]}" is not an allowlisted palette token`)
    }
    if (!['dark', 'light', 'studios'].includes(t?.nav))
      err(`design.themes.${key}.nav`, 'nav variant must be dark, light or studios')
  }

  if (errors.length) throw new ContentValidationError(errors)
  return true
}
