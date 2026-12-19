// Content validation. Runs on the resolved Supabase content before any page is
// generated (and on every CMS save), so a broken or incomplete record fails
// loudly instead of shipping half-empty pages.

const PALETTE_ALLOWLIST = [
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
// Shape check only: placeholder .example addresses are allowed in CMS settings.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const THEME_KEYS = ['dark', 'light', 'berry', 'studios']
// Internal paths never carry backslashes, whitespace or control characters;
// https URLs are validated by parsing them with the URL constructor.
const INTERNAL_PATH = /^\/(?!\/)[^\s\\\p{Cc}]*$/u

export const STATIC_ROUTES = ['/', '/work/', '/services/', '/studios/', '/about/', '/contact/', '/privacy/']

function isHttpsUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/** Internal links must point at a real page: a static route, a project or a service. */
export function isKnownInternalRoute(href, projectSlugs = new Set(), serviceSlugs = new Set()) {
  if (typeof href !== 'string' || !INTERNAL_PATH.test(href)) return false
  const clean = href.split(/[?#]/)[0]
  if (STATIC_ROUTES.includes(clean)) return true
  const project = /^\/work\/([a-z0-9-]+)\/$/.exec(clean)
  if (project) return projectSlugs.has(project[1])
  const service = /^\/services\/([a-z0-9-]+)\/$/.exec(clean)
  if (service) return serviceSlugs.has(service[1])
  return false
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
  const isObj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  const str = (value, path, { min = 1, max = 0 } = {}) => {
    if (typeof value !== 'string' || value.trim().length < min) {
      err(path, 'expected a non-empty string')
      return false
    }
    if (max && value.length > max) {
      err(path, `must be under ${max} characters`)
      return false
    }
    return true
  }
  // Optional copy: empty string or missing is allowed and simply renders nothing.
  const optionalStr = (value, path) => {
    if (value === undefined || value === null) return true
    if (typeof value !== 'string') {
      err(path, 'expected a string (may be empty)')
      return false
    }
    return true
  }
  const list = (value, path, { min = 1, max = 0, item = null } = {}) => {
    if (!Array.isArray(value)) {
      err(path, 'expected a list')
      return false
    }
    if (value.length < min) err(path, `expected at least ${min} item${min === 1 ? '' : 's'}`)
    if (max && value.length > max) err(path, `expected at most ${max} items`)
    if (item) value.forEach((v, i) => item(v, `${path}[${i}]`))
    return true
  }
  const longText = (v, path, opts) => str(v, path, { max: 5000, ...opts })

  const image = (img, path) => {
    if (!isObj(img)) return err(path, 'expected an image')
    if (img.source !== 'supabase') err(`${path}.source`, 'unknown image source')
    if (!isHttpsUrl(String(img.url || ''))) err(`${path}.url`, 'image needs an https URL')
    if (typeof img.alt !== 'string')
      err(`${path}.alt`, 'image needs an alt string (may be empty for decorative images)')
  }
  const video = (v, path) => {
    if (!isObj(v)) return err(path, 'expected a video object')
    if (!isHttpsUrl(String(v.src || ''))) err(`${path}.src`, 'video needs an https URL')
    image(v.poster, `${path}.poster`)
    str(v.label, `${path}.label`)
    if (typeof v.meta !== 'string') err(`${path}.meta`, 'expected string')
    if (typeof v.portrait !== 'boolean') err(`${path}.portrait`, 'expected boolean')
    if (typeof v.autoplay !== 'boolean') err(`${path}.autoplay`, 'expected boolean')
  }
  const parts = (items, path) => {
    if (!Array.isArray(items) || !items.length) return err(path, 'expected at least one text part')
    items.forEach((part, i) => {
      if (!isObj(part)) return err(`${path}[${i}]`, 'expected an object')
      const allowed = new Set(['text', 'hand', 'em'])
      for (const key of Object.keys(part)) if (!allowed.has(key)) err(`${path}[${i}]`, `disallowed property "${key}"`)
      if (typeof part.text !== 'string' || !part.text.trim()) err(`${path}[${i}].text`, 'expected non-empty string')
      for (const key of ['hand', 'em'])
        if (key in part && typeof part[key] !== 'boolean') err(`${path}[${i}].${key}`, 'expected boolean')
    })
  }
  const heading = (obj, path) => {
    if (!isObj(obj)) return err(path, 'expected an object with hand and title')
    str(obj.hand, `${path}.hand`)
    str(obj.title, `${path}.title`)
  }
  const pair = (obj, path) => {
    if (!isObj(obj)) return err(path, 'expected { value, label }')
    str(String(obj.value ?? ''), `${path}.value`, { max: 80 })
    str(obj.label, `${path}.label`, { max: 80 })
  }
  const closing = (obj, path) => {
    if (!isObj(obj)) return err(path, 'expected { title, hand }')
    str(obj?.title, `${path}.title`)
    str(obj?.hand, `${path}.hand`)
  }

  if (content.source !== 'supabase') err('source', 'must be "supabase"')
  if (!isHttpsUrl(content.siteUrl))
    err('siteUrl', 'must be an https URL without whitespace, backslashes or control characters')
  if (typeof content.indexing !== 'boolean') err('indexing', 'expected boolean')

  // ---- Site settings ------------------------------------------------------
  const site = content.site || {}
  for (const key of ['name', 'phone', 'tagline', 'description', 'locality', 'address', 'footerNote', 'whyIntro']) {
    str(site[key], `site.${key}`, { max: 600 })
  }
  if (!EMAIL.test(site.email || '')) err('site.email', 'not a valid email address')
  list(site.socials, 'site.socials', {
    min: 1,
    max: 8,
    item: (s, p) => {
      str(s?.label, `${p}.label`)
      if (!isHttpsUrl(s?.href)) err(`${p}.href`, 'must be an https URL')
    },
  })
  list(site.stats, 'site.stats', {
    min: 1,
    max: 4,
    item: (s, p) => {
      str(String(s?.value ?? ''), `${p}.value`, { max: 8 })
      str(s?.label, `${p}.label`)
      optionalStr(s?.body, `${p}.body`)
    },
  })
  list(site.marquee, 'site.marquee', { min: 4, max: 16, item: (m, p) => str(m, p, { max: 80 }) })
  list(site.values, 'site.values', {
    min: 1,
    max: 6,
    item: (v, p) => {
      str(v?.title, `${p}.title`)
      str(v?.body, `${p}.body`)
    },
  })
  list(site.studioNotes, 'site.studioNotes', {
    min: 1,
    max: 6,
    item: (n, p) => {
      str(n?.quote, `${p}.quote`)
      str(n?.label, `${p}.label`)
      optionalStr(n?.supporting, `${p}.supporting`)
      image(n?.image, `${p}.image`)
    },
  })
  if (!isObj(site.showreel)) err('site.showreel', 'expected object')
  else {
    str(site.showreel.title, 'site.showreel.title')
    str(site.showreel.runtime, 'site.showreel.runtime')
    video(site.showreel, 'site.showreel')
  }
  if (!isObj(site.seo)) err('site.seo', 'expected object')
  else {
    str(site.seo.homeTitle, 'site.seo.homeTitle', { max: 120 })
    str(site.seo.titleTemplate, 'site.seo.titleTemplate', { max: 120 })
    if (!String(site.seo.titleTemplate || '').includes('%s')) err('site.seo.titleTemplate', 'must contain %s')
    str(site.seo.defaultDescription, 'site.seo.defaultDescription', { max: 320 })
    image(site.seo.defaultImage, 'site.seo.defaultImage')
  }

  // ---- Projects and services (slugs first: nav links reference them) ------
  const projectSlugs = new Set()
  list(content.projects, 'projects', { min: 1, max: 60 })
  ;(content.projects || []).forEach((p, i) => {
    const base = `projects[${i}]`
    if (!SLUG.test(p?.slug || '')) err(`${base}.slug`, 'invalid slug')
    else if (projectSlugs.has(p.slug)) err(`${base}.slug`, `duplicate slug "${p.slug}"`)
    projectSlugs.add(p?.slug)
  })
  const serviceSlugs = new Set()
  list(content.services, 'services', { min: 1, max: 24 })
  ;(content.services || []).forEach((s, i) => {
    const base = `services[${i}]`
    if (!SLUG.test(s?.slug || '')) err(`${base}.slug`, 'invalid slug')
    else if (serviceSlugs.has(s.slug)) err(`${base}.slug`, `duplicate slug "${s.slug}"`)
    serviceSlugs.add(s?.slug)
  })

  // ---- Navigation and footer links ---------------------------------------
  const nav = content.navigation || {}
  list(nav.links, 'navigation.links', {
    min: 1,
    max: 7,
    item: (l, p) => {
      str(l?.label, `${p}.label`)
      if (!isKnownInternalRoute(l?.href, projectSlugs, serviceSlugs))
        err(`${p}.href`, 'must link to an existing page on this site (e.g. /work/, a project or a service)')
      if (l?.mega && !['work', 'services'].includes(l.mega)) err(`${p}.mega`, 'must be work or services')
    },
  })
  list(nav.footerColumns, 'navigation.footerColumns', {
    min: 1,
    max: 4,
    item: (c, p) => {
      str(c?.title, `${p}.title`)
      if (!Array.isArray(c?.links) || !c.links.length) err(`${p}.links`, 'expected links')
      ;(c?.links || []).forEach((l, j) => {
        str(l?.label, `${p}.links[${j}].label`)
        if (!isKnownInternalRoute(l?.href, projectSlugs, serviceSlugs) && !isHttpsUrl(l?.href))
          err(`${p}.links[${j}].href`, 'must link to an existing page or an https URL')
      })
    },
  })

  // ---- Categories ---------------------------------------------------------
  const categorySlugs = new Set()
  if (!Array.isArray(content.categories) || content.categories.length < 2) err('categories', 'expected category list')
  ;(content.categories || []).forEach((c, i) => {
    if (!SLUG.test(c?.slug || '')) err(`categories[${i}].slug`, 'invalid slug')
    if (categorySlugs.has(c?.slug)) err(`categories[${i}].slug`, 'duplicate slug')
    categorySlugs.add(c?.slug)
    str(c?.label, `categories[${i}].label`)
  })
  if (!categorySlugs.has('all')) err('categories', 'must include an "all" category')
  if (!categorySlugs.has('key-art')) err('categories', 'must include the "key-art" category for the work menu')

  // ---- Projects -----------------------------------------------------------
  ;(content.projects || []).forEach((p, i) => {
    const base = `projects[${i}]`
    for (const key of ['title', 'brand', 'location', 'accent', 'summary', 'statement', 'social'])
      str(p?.[key], `${base}.${key}`)
    str(String(p?.year ?? ''), `${base}.year`, { max: 4 })
    if (!categorySlugs.has(p?.category)) err(`${base}.category`, `unknown category "${p?.category}"`)
    list(p?.services, `${base}.services`, { min: 1, max: 4, item: (s, q) => str(s, q) })
    image(p?.cover, `${base}.cover`)
    list(p?.hero, `${base}.hero`, { min: 1, max: 4, item: (img, q) => image(img, q) })
    list(p?.gallery, `${base}.gallery`, { min: 1, max: 8, item: (img, q) => image(img, q) })
    list(p?.copy, `${base}.copy`, { min: 1, max: 5, item: (c, q) => longText(c, q, { min: 10 }) })
    list(p?.stats, `${base}.stats`, {
      min: 1,
      max: 4,
      item: (s, q) => {
        if (!Array.isArray(s) || s.length !== 2) err(q, 'expected [value, label]')
        else {
          str(String(s[0]), `${q}[0]`, { max: 40 })
          str(s[1], `${q}[1]`, { max: 60 })
        }
      },
    })
    if (typeof p?.epk !== 'boolean') err(`${base}.epk`, 'expected boolean')
    if (p?.epk === true) {
      if (!p.epkMedia) err(`${base}.epkVideo`, 'required when epk is true')
      else video(p.epkMedia, `${base}.epkMedia`)
    } else if (p?.epkMedia) {
      err(`${base}.epkVideo`, 'must be empty when epk is false')
    }
    if (!p?.socialMedia) err(`${base}.socialVideo`, 'required (per-project social clip)')
    else video(p.socialMedia, `${base}.socialMedia`)
  })

  // ---- Services -----------------------------------------------------------
  ;(content.services || []).forEach((s, i) => {
    const base = `services[${i}]`
    for (const key of ['title', 'hand', 'short', 'description', 'statement']) str(s?.[key], `${base}.${key}`)
    image(s?.image, `${base}.image`)
    image(s?.hero, `${base}.hero`)
    list(s?.copy, `${base}.copy`, { min: 1, max: 5, item: (c, q) => longText(c, q, { min: 10 }) })
    list(s?.deliverables, `${base}.deliverables`, { min: 3, max: 8, item: (d, q) => str(d, q, { max: 120 }) })
    list(s?.tags, `${base}.tags`, { min: 1, max: 6, item: (t, q) => str(t, q, { max: 40 }) })
    for (const key of ['typical', 'team', 'delivery']) str(s?.meta?.[key], `${base}.meta.${key}`, { max: 80 })
    list(s?.featured, `${base}.featured`, {
      min: 1,
      max: 6,
      item: (slug, q) => {
        if (!projectSlugs.has(slug)) err(q, `unknown project slug "${slug}"`)
      },
    })
  })

  // ---- Homepage -----------------------------------------------------------
  const home = content.homepage || {}
  list(home.hero?.images, 'homepage.hero.images', { min: 2, max: 8, item: (img, q) => image(img, q) })
  for (const key of ['before', 'hand', 'after']) str(home.hero?.heading?.[key], `homepage.hero.heading.${key}`)
  str(home.hero?.note, 'homepage.hero.note')
  str(home.zoom?.eyebrow, 'homepage.zoom.eyebrow')
  parts(home.zoom?.title, 'homepage.zoom.title')
  str(home.zoom?.buttonLabel, 'homepage.zoom.buttonLabel')
  list(home.zoom?.lines, 'homepage.zoom.lines', { min: 1, max: 8, item: (l, q) => str(l, q, { max: 40 }) })
  if (home.zoom?.media) video(home.zoom.media, 'homepage.zoom.media')
  else err('homepage.zoom.media', 'required')
  heading(home.services, 'homepage.services')
  str(home.about?.hand, 'homepage.about.hand')
  str(home.about?.title, 'homepage.about.title')
  list(home.about?.ledes, 'homepage.about.ledes', { min: 1, max: 4, item: (l, q) => longText(l, q) })
  str(home.about?.ctaLabel, 'homepage.about.ctaLabel')
  str(home.about?.badge, 'homepage.about.badge')
  list(home.about?.images, 'homepage.about.images', { min: 1, max: 5, item: (img, q) => image(img, q) })
  parts(home.featured?.title, 'homepage.featured.title')
  str(home.featured?.ctaLabel, 'homepage.featured.ctaLabel')
  list(home.featured?.slugs, 'homepage.featured.slugs', {
    min: 1,
    max: 8,
    item: (slug, q) => {
      if (!projectSlugs.has(slug)) err(q, `unknown project slug "${slug}"`)
    },
  })
  str(home.why?.hand, 'homepage.why.hand')
  parts(home.why?.title, 'homepage.why.title')
  str(home.studiosBand?.eyebrow, 'homepage.studiosBand.eyebrow')
  str(home.studiosBand?.titleHand, 'homepage.studiosBand.titleHand')
  str(home.studiosBand?.title, 'homepage.studiosBand.title')
  str(home.studiosBand?.copy, 'homepage.studiosBand.copy')
  str(home.studiosBand?.ctaLabel, 'homepage.studiosBand.ctaLabel')
  list(home.studiosBand?.images, 'homepage.studiosBand.images', { min: 2, max: 2, item: (img, q) => image(img, q) })
  list(home.studiosBand?.badge, 'homepage.studiosBand.badge', {
    min: 1,
    max: 4,
    item: (b, q) => str(b, q, { max: 40 }),
  })
  for (const key of ['hand', 'title', 'note', 'briefLabel', 'servicesLabel'])
    str(home.cta?.[key], `homepage.cta.${key}`)

  // ---- Services index page -------------------------------------------------
  const sIndex = content.servicesIndex || {}
  for (const key of ['hand', 'title', 'lede', 'intro', 'metaDescription']) str(sIndex[key], `servicesIndex.${key}`)

  // ---- Work and 404 pages ----------------------------------------------------
  for (const key of ['metaDescription', 'emptyText']) str(content.work?.[key], `work.${key}`)
  for (const key of ['title', 'text', 'homeLabel', 'workLabel', 'metaDescription'])
    str(content.notFound?.[key], `notFound.${key}`)

  // ---- Studios page ---------------------------------------------------------
  const studios = content.studios || {}
  str(studios.eyebrow, 'studios.eyebrow')
  str(studios.hero?.title, 'studios.hero.title')
  str(studios.hero?.hand, 'studios.hero.hand')
  str(studios.hero?.copy, 'studios.hero.copy')
  str(studios.hero?.badge, 'studios.hero.badge')
  image(studios.hero?.image, 'studios.hero.image')
  list(studios.hero?.facts, 'studios.hero.facts', { min: 1, max: 4, item: (f, q) => pair(f, q) })
  for (const key of ['spacesHeading', 'galleryHeading', 'hireHeading']) heading(studios[key], `studios.${key}`)
  str(studios.spacesHeading?.note, 'studios.spacesHeading.note')
  str(studios.galleryHeading?.note, 'studios.galleryHeading.note')
  list(studios.offers, 'studios.offers', {
    min: 1,
    max: 6,
    item: (o, q) => {
      for (const key of ['num', 'title', 'body']) str(o?.[key], `${q}.${key}`)
      list(o?.tags, `${q}.tags`, { min: 1, max: 5, item: (t, r) => str(t, r, { max: 40 }) })
    },
  })
  list(studios.specs, 'studios.specs', { min: 1, max: 6, item: (f, q) => pair(f, q) })
  list(studios.gallery, 'studios.gallery', {
    min: 1,
    max: 8,
    item: (g, q) => {
      image(g?.image, `${q}.image`)
      str(g?.caption, `${q}.caption`)
    },
  })
  for (const key of ['bookingNote', 'hireTerms', 'hireButtonLabel', 'contactButtonLabel'])
    str(studios[key], `studios.${key}`)
  closing(studios.closing, 'studios.closing')

  // ---- About page -------------------------------------------------------------
  const about = content.about || {}
  for (const key of ['eyebrowSuffix', 'titleHand', 'title', 'lede', 'intro', 'storyTitle', 'teamNote'])
    str(about[key], `about.${key}`)
  image(about.image, 'about.image')
  list(about.story, 'about.story', { min: 1, max: 6, item: (p, q) => longText(p, q, { min: 10 }) })
  for (const key of ['teamHeading', 'practiceHeading']) heading(about[key], `about.${key}`)
  list(about.team, 'about.team', {
    min: 1,
    max: 12,
    item: (t, q) => {
      str(t?.name, `${q}.name`)
      str(t?.role, `${q}.role`)
      image(t?.image, `${q}.image`)
    },
  })
  list(about.practice, 'about.practice', {
    min: 1,
    max: 8,
    item: (p, q) => {
      str(p?.title, `${q}.title`)
      str(p?.body, `${q}.body`)
    },
  })
  closing(about.closing, 'about.closing')

  // ---- Contact page -------------------------------------------------------------
  const contact = content.contact || {}
  for (const key of ['eyebrow', 'titleHand', 'title', 'intro', 'emailLabel', 'followLabel', 'note']) {
    str(contact[key], `contact.${key}`)
  }
  for (const key of [
    'submitLabel',
    'sendingLabel',
    'success',
    'submitError',
    'networkError',
    'rateLimited',
    'emailNote',
  ]) {
    str(contact.form?.[key], `contact.form.${key}`)
  }
  for (const field of ['name', 'email', 'company', 'service', 'message']) {
    str(contact.form?.fields?.[field]?.label, `contact.form.fields.${field}.label`)
    str(contact.form?.fields?.[field]?.error, `contact.form.fields.${field}.error`)
  }
  str(contact.form?.fields?.email?.invalid, 'contact.form.fields.email.invalid')
  str(contact.form?.fields?.message?.tooLong, 'contact.form.fields.message.tooLong')
  optionalStr(contact.form?.fields?.name?.placeholder, 'contact.form.fields.name.placeholder')
  optionalStr(contact.form?.fields?.email?.placeholder, 'contact.form.fields.email.placeholder')
  optionalStr(contact.form?.fields?.company?.placeholder, 'contact.form.fields.company.placeholder')
  optionalStr(contact.form?.fields?.message?.placeholder, 'contact.form.fields.message.placeholder')
  for (const key of ['placeholder', 'notSure', 'studioHire']) {
    str(contact.form?.fields?.service?.[key], `contact.form.fields.service.${key}`)
  }
  closing(contact.closing, 'contact.closing')

  // ---- Privacy page ----------------------------------------------------------------
  const privacy = content.privacy || {}
  str(privacy.title, 'privacy.title')
  str(privacy.updated, 'privacy.updated')
  str(privacy.metaDescription, 'privacy.metaDescription')
  list(privacy.sections, 'privacy.sections', {
    min: 1,
    max: 12,
    item: (s, q) => {
      str(s?.heading, `${q}.heading`)
      list(s?.body, `${q}.body`, { min: 1, max: 8, item: (p, r) => longText(p, r, { min: 5 }) })
    },
  })

  // ---- Design settings (allowlisted tokens only) ----------------------------------------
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
