// Content model tests: the seeded site passes validation, and each class of
// breakage (missing page, missing media, bad slug, dead link, unknown project
// reference, off-palette colour) fails loudly with a useful message.
import test from 'node:test'
import assert from 'node:assert/strict'
import { resolvedDemoContent, TEST_SITE_URL } from './helpers/fixtures.mjs'
import { resolveContent, ContentResolveError } from '../scripts/lib/content/resolve.mjs'
import { validateContent, ContentValidationError, isKnownInternalRoute } from '../scripts/lib/content/validate.mjs'
import { linkedParagraphs } from '../scripts/lib/markup.mjs'

const rowsFrom = (seed) => ({
  siteSettings: structuredClone(seed.siteSettings.data),
  pages: structuredClone(seed.pages),
  projects: structuredClone(seed.projects),
  services: structuredClone(seed.services),
  media: structuredClone(seed.media),
})

const resolve = (rows, indexing = true) => resolveContent({ rows, siteUrl: TEST_SITE_URL, indexing })

function failures(content) {
  try {
    validateContent(content)
  } catch (err) {
    assert.ok(err instanceof ContentValidationError, `expected ContentValidationError, got ${err}`)
    return err.errors
  }
  assert.fail('expected content validation to fail')
}

test('seeded content resolves and validates cleanly', () => {
  const { content } = resolvedDemoContent()
  assert.doesNotThrow(() => validateContent(content))
  assert.equal(content.source, 'supabase')
  assert.equal(content.projects.length, 21)
  assert.equal(content.services.length, 8)
  assert.equal(content.indexing, true)
  assert.equal(content.site.name, 'FORM & FIELD')
})

test('every image and video in resolved content carries a Supabase source URL', () => {
  const { content } = resolvedDemoContent()
  const cover = content.projects[0].cover
  assert.equal(cover.source, 'supabase')
  assert.match(cover.url, /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/media\//)
  assert.equal(content.homepage.zoom.media.source, 'supabase')
  assert.ok(content.homepage.zoom.media.poster.url)
  assert.ok(content.site.showreel.src)
})

test('a missing page row stops resolution and names the page', () => {
  const { seed } = resolvedDemoContent()
  const rows = rowsFrom(seed)
  rows.pages = rows.pages.filter((p) => p.page !== 'contact')
  assert.throws(
    () => resolve(rows),
    (err) => err instanceof ContentResolveError && /"contact"/.test(err.message),
  )
})

test('missing media references are collected and listed together', () => {
  const { seed } = resolvedDemoContent()
  const rows = rowsFrom(seed)
  const homepage = rows.pages.find((p) => p.page === 'homepage')
  const key = homepage.data.hero.images[0]
  rows.media = rows.media.filter((m) => m.key !== key)
  assert.throws(
    () => resolve(rows),
    (err) =>
      err instanceof ContentResolveError &&
      err.message.includes(key) &&
      err.message.includes('homepage.hero.images[0]'),
  )
})

test('a video without its poster image is rejected', () => {
  const { seed } = resolvedDemoContent()
  const rows = rowsFrom(seed)
  const video = rows.media.find((m) => m.key === 'video-showreel')
  rows.media = rows.media.filter((m) => m.key !== video.meta.posterKey)
  assert.throws(
    () => resolve(rows),
    (err) => err instanceof ContentResolveError && err.message.includes('poster'),
  )
})

test('invalid or duplicate slugs fail validation', () => {
  const { content } = resolvedDemoContent()
  const bad = structuredClone(content)
  bad.projects[0].slug = 'Not A Slug'
  const errors = failures(bad)
  assert.ok(errors.some((e) => e.startsWith('projects[0].slug') && e.includes('invalid slug')))

  const dup = structuredClone(content)
  dup.services[1].slug = dup.services[0].slug
  assert.ok(failures(dup).some((e) => e.includes('duplicate slug')))
})

test('navigation links to pages, projects or services that do not exist fail validation', () => {
  const { content } = resolvedDemoContent()
  const missingProject = structuredClone(content)
  missingProject.navigation.links[0].href = '/work/not-a-real-project/'
  const errors = failures(missingProject)
  assert.ok(errors.some((e) => e.startsWith('navigation.links[0].href')))

  const missingService = structuredClone(content)
  missingService.navigation.footerColumns[1].links[0].href = '/services/ghost/'
  assert.ok(failures(missingService).some((e) => e.startsWith('navigation.footerColumns[1].links[0].href')))

  const stillPublished = structuredClone(content)
  stillPublished.navigation.footerColumns[0].links.push({ label: 'Nightshift', href: '/work/nightshift/' })
  stillPublished.projects = stillPublished.projects.filter((p) => p.slug !== 'nightshift')
  assert.ok(failures(stillPublished).some((e) => e.startsWith('navigation.footerColumns[0].links[4].href')))
})

test('footer links may be external https URLs but never script URLs', () => {
  const { content } = resolvedDemoContent()
  const ok = structuredClone(content)
  ok.navigation.footerColumns[0].links.push({ label: 'Journal', href: 'https://journal.example.org/notes' })
  assert.doesNotThrow(() => validateContent(ok))

  const bad = structuredClone(content)
  bad.navigation.footerColumns[0].links.push({ label: 'Bad', href: 'javascript:alert(1)' })
  assert.ok(failures(bad).some((e) => e.includes('footerColumns[0].links[4].href')))
})

test('featured project references must exist', () => {
  const { content } = resolvedDemoContent()
  const home = structuredClone(content)
  home.homepage.featured.slugs[0] = 'ghost-project'
  assert.ok(failures(home).some((e) => e.startsWith('homepage.featured.slugs[0]') && e.includes('ghost-project')))

  const service = structuredClone(content)
  service.services[0].featured[0] = 'ghost-project'
  assert.ok(failures(service).some((e) => e.startsWith('services[0].featured[0]')))
})

test('themes are limited to the approved palette and known theme names', () => {
  const { content } = resolvedDemoContent()
  const offPalette = structuredClone(content)
  offPalette.design.themes.dark.bg = '#ff00ff'
  assert.ok(failures(offPalette).some((e) => e.startsWith('design.themes.dark.bg') && e.includes('palette')))

  const unknownDefault = structuredClone(content)
  unknownDefault.design.defaultTheme = 'neon'
  assert.ok(failures(unknownDefault).some((e) => e.startsWith('design.defaultTheme')))
})

test('required copy cannot be blanked out, but optional fields may be empty', () => {
  const { content } = resolvedDemoContent()
  const blank = structuredClone(content)
  blank.homepage.hero.note = '   '
  assert.ok(failures(blank).some((e) => e.startsWith('homepage.hero.note')))

  const optional = structuredClone(content)
  for (const note of optional.site.studioNotes) note.supporting = ''
  optional.contact.form.fields.name.placeholder = ''
  assert.doesNotThrow(() => validateContent(optional))
})

test('linkedParagraphs links known routes and leaves any other bracket syntax as escaped text', () => {
  const html = linkedParagraphs([
    'To ask a question about this policy, use the [contact form](/contact/).',
    '[ext](https://evil.example/) [proto](//evil.example/) [js](javascript:alert(1)) [admin](/admin/) [gone](/work/unknown/)',
    '[<b>bold</b>](/work/)',
    '',
  ])
  // The privacy page's contact reference becomes a real link.
  assert.ok(html.includes('<a href="/contact/">contact form</a>'))
  // Unknown or external targets are never turned into anchors.
  assert.equal((html.match(/<a /g) || []).length, 2, 'only the two known internal routes are linked')
  for (const target of ['evil.example', 'javascript:', '/admin/', '/work/unknown/']) {
    assert.ok(!html.includes(`href="${target}`), `${target} must not be linked`)
  }
  // Link labels are escaped: markup in a label shows as text, never as tags.
  assert.ok(html.includes('<a href="/work/">&lt;b&gt;bold&lt;/b&gt;</a>'))
  assert.ok(!html.includes('<b>'))
  // Ordinary copy passes through as a plain paragraph.
  assert.ok(
    html.startsWith('<p>To ask a question about this policy, use the <a href="/contact/">contact form</a>.</p>'),
  )
  assert.equal(linkedParagraphs(['']), '')
})

test('isKnownInternalRoute understands static routes, work and service pages only', () => {
  const projects = new Set(['nightshift'])
  const services = new Set(['key-art'])
  assert.equal(isKnownInternalRoute('/', projects, services), true)
  assert.equal(isKnownInternalRoute('/work/', projects, services), true)
  assert.equal(isKnownInternalRoute('/work/nightshift/', projects, services), true)
  assert.equal(isKnownInternalRoute('/services/key-art/', projects, services), true)
  assert.equal(isKnownInternalRoute('/work/unknown/', projects, services), false)
  assert.equal(isKnownInternalRoute('/admin/', projects, services), false)
  assert.equal(isKnownInternalRoute('//evil.example/', projects, services), false)
  assert.equal(isKnownInternalRoute('https://example.com/', projects, services), false)
  assert.equal(isKnownInternalRoute('/work/nightshift/../admin/', projects, services), false)
  assert.equal(isKnownInternalRoute('javascript:alert(1)', projects, services), false)
})
