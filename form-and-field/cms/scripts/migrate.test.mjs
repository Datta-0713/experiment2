import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  DEFAULT_PROJECT_ROOT,
  assertRequiredAssets,
  buildMigrationDocs,
  collectAssets,
  createCommitClient,
  loadFixture,
  placeholderAssetIds,
  readDotEnv,
  runMigration,
} from './migrate.mjs'
// The same validator + normaliser the site build uses, so the round-trip test
// below proves the migrated draft shape passes the real build gate.
import { normaliseSanityContent } from '../../scripts/lib/content/sanity.mjs'
import { validateContent } from '../../scripts/lib/content/validate.mjs'

const fixture = await loadFixture(DEFAULT_PROJECT_ROOT)
const assetPlan = collectAssets({ fixture })
const assetIds = placeholderAssetIds(assetPlan)
const { docs, skipped } = buildMigrationDocs({ fixture, assetIds })

/* ------------------------------------------------------- GROQ emulation */

const cdnUrl = (ref, kind) =>
  `https://cdn.sanity.io/${kind === 'file' ? 'files' : 'images'}/test/production/${encodeURIComponent(ref)}.${kind === 'file' ? 'mp4' : 'webp'}`

const imageProjection = (img) =>
  img
    ? {
        ...img,
        asset: {
          _id: img.asset._ref,
          url: cdnUrl(img.asset._ref, 'image'),
          metadata: { dimensions: { width: 1600, height: 1000 } },
        },
      }
    : null

const videoProjection = (video) =>
  video
    ? {
        ...video,
        poster: imageProjection(video.poster),
        file: {
          asset: {
            _id: video.file.asset._ref,
            url: cdnUrl(video.file.asset._ref, 'file'),
            extension: 'mp4',
            mimeType: 'video/mp4',
          },
        },
      }
    : null

const slugOfRef = (ref, type) => String(ref._ref || '').replace(new RegExp(`^${type}-`), '')

/** Emulate the GROQ projections in scripts/lib/content/sanity.mjs. */
function simulateGroqResult(documents) {
  const byType = (type) => documents.filter((d) => d._type === type)
  const one = (type) => byType(type)[0] || null
  const site = one('siteSettings')
  const home = one('homepage')
  const studios = one('studioPage')
  const about = one('aboutPage')
  return {
    site: site
      ? {
          ...site,
          testimonials: site.testimonials.map((t) => ({ ...t, portrait: imageProjection(t.portrait) })),
          showreel: {
            ...site.showreel,
            media: videoProjection(site.showreel.media),
          },
        }
      : null,
    navigation: one('navigation'),
    homepage: home
      ? {
          ...home,
          hero: { ...home.hero, images: home.hero.images.map(imageProjection) },
          zoom: { ...home.zoom, media: videoProjection(home.zoom.media) },
          about: { ...home.about, images: home.about.images.map(imageProjection) },
          featured: {
            ...home.featured,
            slugs: home.featured.projects.map((r) => slugOfRef(r, 'project')),
          },
          studiosBand: {
            ...home.studiosBand,
            images: home.studiosBand.images.map(imageProjection),
          },
        }
      : null,
    studios: studios
      ? {
          ...studios,
          hero: { ...studios.hero, image: imageProjection(studios.hero.image) },
          gallery: studios.gallery.map((g) => ({ image: imageProjection(g.image), caption: g.caption })),
        }
      : null,
    about: about
      ? {
          ...about,
          image: imageProjection(about.image),
          team: about.team.map((t) => ({ name: t.name, role: t.role, image: imageProjection(t.image) })),
        }
      : null,
    contact: one('contactPage'),
    privacy: one('privacyPage'),
    design: one('designSettings'),
    services: byType('service').map((s) => ({
      ...s,
      slug: s.slug.current,
      image: imageProjection(s.image),
      hero: imageProjection(s.hero),
      featured: s.featured.map((r) => slugOfRef(r, 'project')),
    })),
    projects: byType('project').map((p) => ({
      ...p,
      slug: p.slug.current,
      cover: imageProjection(p.cover),
      hero: p.hero.map(imageProjection),
      gallery: p.gallery.map(imageProjection),
      epkMedia: videoProjection(p.epkMedia),
      socialMedia: videoProjection(p.socialMedia),
    })),
  }
}

/* ------------------------------------------------------------------ tests */

test('readDotEnv parses simple KEY=VALUE lines and ignores comments', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-env-'))
  const file = path.join(dir, '.env')
  fs.writeFileSync(
    file,
    ['# comment', 'SANITY_PROJECT_ID=abc123', 'SANITY_DATASET="production"', "QUOTED='x y'", 'EMPTY=', '', 'BAD LINE'].join('\n'),
    'utf8',
  )
  const parsed = readDotEnv(file)
  assert.equal(parsed.SANITY_PROJECT_ID, 'abc123')
  assert.equal(parsed.SANITY_DATASET, 'production')
  assert.equal(parsed.QUOTED, 'x y')
  assert.equal(parsed.EMPTY, '')
  assert.equal(readDotEnv(path.join(dir, 'missing.env')).SANITY_PROJECT_ID, undefined)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('collectAssets plans local photos, videos and posters from fixture data', () => {
  assert.equal(assetPlan.files.length, 5)
  const fileKeys = assetPlan.files.map((f) => f.key).sort()
  assert.deepEqual(fileKeys, ['crowd', 'epk', 'showreel', 'social', 'zoom'])
  const posters = assetPlan.images.filter((a) => a.kind === 'video-poster')
  assert.equal(posters.length, 5)
  const photos = assetPlan.images.filter((a) => a.kind === 'photo')
  assert.ok(photos.length >= 80, `expected many photos, got ${photos.length}`)
  for (const p of photos) {
    assert.ok(fs.existsSync(p.file), `photo file should exist: ${p.file}`)
    assert.ok(p.alt.length >= 3, `photo ${p.key} needs alt text`)
    assert.match(p.credit, / — https:\/\/www\.pexels\.com\//)
  }
  for (const f of assetPlan.files) {
    assert.ok(fs.existsSync(f.file))
    assert.match(f.credit, / — https:\/\/www\.pexels\.com\/video\//)
  }
})

test('legacy photo ids without local files are skipped and reported, not invented', () => {
  const missingIds = assetPlan.missing.map((m) => m.id).sort()
  assert.deepEqual(missingIds, ['13812367', '17042278'])
  const skippedIds = [...new Set(skipped.map((s) => s.id))].sort()
  assert.deepEqual(skippedIds, ['13812367', '17042278'])
  const where = skipped.map((s) => s.where)
  assert.ok(where.includes('project:wander.gallery[2]'))
  assert.ok(where.includes('project:paper-moon.gallery[4]'))
  assert.ok(where.includes('project:nine-lives.hero[1]'))
  // Skipped entries are omitted from the document instead of creating broken refs.
  const wander = docs.find((d) => d._id === 'drafts.project-wander')
  assert.equal(wander.gallery.length, 4)
  const nine = docs.find((d) => d._id === 'drafts.project-nine-lives')
  assert.equal(nine.hero.length, 2)
})

test('buildMigrationDocs creates 37 unpublished drafts with deterministic keys', () => {
  assert.equal(docs.length, 37)
  assert.equal(docs.filter((d) => d._type === 'project').length, 21)
  assert.equal(docs.filter((d) => d._type === 'service').length, 8)
  for (const doc of docs) {
    assert.match(doc._id, /^drafts\./, `${doc._id} must be an unpublished draft`)
  }
  for (const singleton of [
    'siteSettings',
    'navigation',
    'homepage',
    'studioPage',
    'aboutPage',
    'contactPage',
    'privacyPage',
    'designSettings',
  ]) {
    assert.ok(docs.some((d) => d._id === `drafts.${singleton}`), `missing ${singleton}`)
  }
  // Deterministic: building twice yields identical documents.
  const again = buildMigrationDocs({ fixture, assetIds }).docs
  assert.deepEqual(again, docs)
  // Keys are unique inside every array of objects.
  for (const doc of docs) {
    assertArrayKeysUnique(doc, doc._id)
  }
})

function assertArrayKeysUnique(value, pathLabel) {
  if (Array.isArray(value)) {
    const objects = value.filter((v) => v && typeof v === 'object')
    if (objects.length) {
      // Sanity requires a non-empty `_key` on every array member that is an
      // object (blocks, spans, references, nested objects). Arrays of
      // primitives (tags, address lines, …) are exempt.
      objects.forEach((v) => {
        assert.ok(
          typeof v._key === 'string' && v._key.length > 0,
          `object array member without _key at ${pathLabel}`,
        )
      })
      const keys = objects.map((v) => v._key)
      assert.equal(new Set(keys).size, keys.length, `duplicate _key in ${pathLabel}`)
    }
    value.forEach((v, i) => assertArrayKeysUnique(v, `${pathLabel}[${i}]`))
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) assertArrayKeysUnique(v, `${pathLabel}.${k}`)
  }
}

test('projects carry their own EPK and social film, gated by epk flag', () => {
  const projects = docs.filter((d) => d._type === 'project')
  for (const p of projects) {
    assert.equal(p.socialMedia._type, 'videoAsset')
    assert.equal(p.socialMedia.label, `${p.title} vertical social film`)
    assert.equal(p.socialMedia.portrait, true)
    assert.equal(p.socialMedia.autoplay, true)
    assert.equal(p.socialMedia.meta, '9:16')
    if (p.epk) {
      assert.ok(p.epkMedia, `${p.title} has epk on but no epkMedia`)
      assert.equal(p.epkMedia.label, `${p.title} behind-the-scenes film`)
    } else {
      assert.equal(p.epkMedia, undefined, `${p.title} has epk off and must not include epkMedia`)
    }
  }
  const nightshift = projects.find((p) => p.slug.current === 'nightshift')
  assert.equal(nightshift.epk, false)
  assert.equal(nightshift.epkMedia, undefined)
  const coldOpen = projects.find((p) => p.slug.current === 'cold-open')
  assert.equal(coldOpen.epk, true)
  assert.ok(coldOpen.epkMedia)
})

test('references point at published ids as weak refs while documents are drafts', () => {
  const home = docs.find((d) => d._type === 'homepage')
  assert.deepEqual(
    home.featured.projects.map((r) => r._ref),
    ['project-nightshift', 'project-ember', 'project-paper-sky', 'project-golden-hour'],
  )
  for (const r of home.featured.projects) {
    assert.equal(r._weak, true)
    assert.deepEqual(r._strengthenOnPublish, { type: 'project' })
    assert.ok(r._key)
  }
  for (const svc of docs.filter((d) => d._type === 'service')) {
    for (const r of svc.featured) {
      assert.match(r._ref, /^project-/)
      assert.equal(r._weak, true)
      assert.deepEqual(r._strengthenOnPublish, { type: 'project' })
      assert.ok(docs.some((d) => d._id === `drafts.${r._ref}`), `service references missing project ${r._ref}`)
    }
  }
})

test('migrated drafts normalise and pass the real build-time content validator', () => {
  const result = simulateGroqResult(docs)
  const content = normaliseSanityContent(result, { siteUrl: 'https://form-and-field.example' })
  assert.equal(content.source, 'sanity')
  assert.equal(content.isDemo, true)
  assert.equal(content.projects.length, 21)
  assert.equal(content.services.length, 8)
  assert.deepEqual(
    content.homepage.featured.slugs,
    ['nightshift', 'ember', 'paper-sky', 'golden-hour'],
  )
  // Sanity image/video normalisation
  const hero = content.homepage.hero.images[0]
  assert.equal(hero.source, 'sanity')
  assert.match(hero.url, /^https:\/\/cdn\.sanity\.io\/images\//)
  assert.ok(hero.width > 0 && hero.height > 0)
  assert.deepEqual(hero.widths, [1600, 1000, 640])
  const epkOff = content.projects.find((p) => p.slug === 'nightshift')
  assert.equal(epkOff.epk, false)
  assert.equal(epkOff.epkMedia, null)
  const epkOn = content.projects.find((p) => p.slug === 'cold-open')
  assert.equal(epkOn.epk, true)
  assert.match(epkOn.epkMedia.src, /^https:\/\/cdn\.sanity\.io\/files\//)
  assert.equal(epkOn.socialMedia.portrait, true)
  // Testimonials kept their portraits and alt text
  assert.equal(content.site.testimonials.length, 3)
  assert.ok(content.site.testimonials[0].portrait.alt.length > 3)
  // Team portraits got per-person alt text
  assert.ok(content.about.team.every((t) => t.image.alt === `Portrait of ${t.name}`))
  // Design tokens stay allowlisted
  assert.equal(content.design.defaultTheme, 'dark')
  assert.equal(content.design.themes.studios.nav, 'studios')
  // Same gate as the build: must not throw.
  assert.equal(validateContent(content), true)
})

test('runMigration dry run writes the report and makes no Sanity calls', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-report-'))
  const reportPath = path.join(dir, 'MIGRATION-REPORT.md')
  const explodingClient = {
    assets: {
      upload() {
        throw new Error('dry run must not touch the network')
      },
    },
    transaction() {
      throw new Error('dry run must not write documents')
    },
  }
  const res = await runMigration({ commit: false, client: explodingClient, reportPath })
  assert.equal(res.mode, 'dry-run')
  assert.equal(res.docs.length, 37)
  assert.equal(res.assetIds.images['33331668'], 'image-PLACEHOLDER-33331668')
  const report = fs.readFileSync(reportPath, 'utf8')
  assert.match(report, /Status: dry run/)
  assert.match(report, /`drafts\.homepage`/)
  assert.match(report, /`drafts\.project-nightshift`/)
  assert.match(report, /Skipped photo references/)
  assert.match(report, /`17042278`/)
  assert.match(report, /\| Video files \(planned\) \| 5 \|/)
  fs.rmSync(dir, { recursive: true, force: true })
})

function makeFakeClient() {
  const uploads = []
  const writes = []
  const methods = []
  const client = {
    assets: {
      async upload(type, stream, opts) {
        stream.resume?.()
        uploads.push({ type, filename: opts.filename, contentType: opts.contentType })
        return { _id: `${type}-FAKE-${uploads.length}` }
      },
    },
    transaction() {
      const ops = []
      return {
        createIfNotExists(doc) {
          methods.push('createIfNotExists')
          ops.push(doc)
          return this
        },
        createOrReplace(doc) {
          methods.push('createOrReplace')
          ops.push(doc)
          return this
        },
        async commit() {
          writes.push(...ops)
        },
      }
    },
  }
  return { client, uploads, writes, methods }
}

test('runMigration --commit uploads assets first and creates only missing drafts through an injected client', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-commit-'))
  const reportPath = path.join(dir, 'MIGRATION-REPORT.md')
  const { client: fakeClient, uploads, writes, methods } = makeFakeClient()
  const res = await runMigration({ commit: true, client: fakeClient, reportPath, env: {} })
  assert.equal(res.mode, 'commit')
  assert.equal(uploads.length, assetPlan.images.length + assetPlan.files.length)
  assert.equal(writes.length, 37)
  assert.equal(methods.length, 37)
  assert.ok(methods.every((m) => m === 'createIfNotExists'), 'default commit must be create-only')
  assert.ok(writes.every((d) => d._id.startsWith('drafts.')))
  // Documents now reference the uploaded fake asset ids (same ids the upload returned).
  const home = writes.find((d) => d._id === 'drafts.homepage')
  const expectedHero = res.assetIds.images[String(fixture.HOMEPAGE.hero.images[0])]
  assert.match(expectedHero, /^image-FAKE-/)
  assert.equal(home.hero.images[0].asset._ref, expectedHero)
  const showreelDoc = writes.find((d) => d._id === 'drafts.siteSettings')
  assert.equal(showreelDoc.showreel.media.file.asset._ref, res.assetIds.files.showreel)
  assert.equal(showreelDoc.showreel.media.poster.asset._ref, res.assetIds.images['video-showreel-poster'])
  assert.match(showreelDoc.showreel.media.file.asset._ref, /^file-FAKE-/)
  assert.match(showreelDoc.showreel.media.poster.asset._ref, /^image-FAKE-/)
  const report = fs.readFileSync(reportPath, 'utf8')
  assert.match(report, /Status: committed/)
  assert.doesNotMatch(report, /Status: dry run/)
  fs.rmSync(dir, { recursive: true, force: true })
})

test('runMigration --commit --overwrite replaces existing drafts when explicitly requested', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-overwrite-'))
  const reportPath = path.join(dir, 'MIGRATION-REPORT.md')
  const { client, writes, methods } = makeFakeClient()
  const res = await runMigration({ commit: true, overwrite: true, client, reportPath, env: {} })
  assert.equal(res.mode, 'commit')
  assert.equal(writes.length, 37)
  assert.equal(methods.length, 37)
  assert.ok(methods.every((m) => m === 'createOrReplace'), 'overwrite must replace existing drafts')
  fs.rmSync(dir, { recursive: true, force: true })
})

test('missing video files or posters fail the plan before any upload', () => {
  const missingVideo = collectAssets({
    fixture,
    existsSync: (file) => !String(file).endsWith(`${path.sep}zoom.mp4`),
  })
  assert.ok(missingVideo.missing.some((m) => m.kind === 'video' && m.id === 'video:zoom'))
  assert.throws(
    () => assertRequiredAssets(missingVideo),
    /public\/media\/video\/zoom\.mp4 \(video:zoom\).*Nothing was uploaded or written/,
  )
  const missingPoster = collectAssets({
    fixture,
    existsSync: (file) => !String(file).endsWith(`${path.sep}showreel-poster.jpg`),
  })
  assert.ok(missingPoster.missing.some((m) => m.kind === 'poster' && m.id === 'video:showreel:poster'))
  assert.throws(
    () => assertRequiredAssets(missingPoster),
    /public\/media\/video\/showreel-poster\.jpg \(video:showreel:poster\)/,
  )
  // Legacy missing photos remain skippable and do not trip the required-media check.
  assert.doesNotThrow(() => assertRequiredAssets(assetPlan))
})

test('createCommitClient refuses to run without the required env vars', async () => {
  await assert.rejects(() => createCommitClient({}), /SANITY_PROJECT_ID, SANITY_DATASET, SANITY_API_WRITE_TOKEN/)
  await assert.rejects(
    () => createCommitClient({ SANITY_PROJECT_ID: 'abc', SANITY_DATASET: 'production' }),
    /SANITY_API_WRITE_TOKEN/,
  )
})

test('Studio link validators parse https destinations and reject malformed ones', async () => {
  const { isHttpsUrl, isSafeLink } = await import('../schemaTypes/lib/fields.js')
  assert.equal(isHttpsUrl('https://example.com/a?b=1#c'), true)
  assert.equal(isHttpsUrl('HTTPS://EXAMPLE.COM/a'), true)
  for (const bad of [
    'https://?',
    'https://#',
    'https://',
    'https:example.com/path',
    'https:/example.com/path',
    'http://example.com',
    'https://example.com\\evil',
  ]) {
    assert.equal(isHttpsUrl(bad), false, bad)
  }
  for (const good of [
    '/work/',
    '#top',
    'mailto:hello@example.com',
    'tel:+44 20 7946 0000',
    'https://example.com/a?b=1#c',
  ]) {
    assert.equal(isSafeLink(good), true, good)
  }
  for (const bad of [
    'https://?',
    'https://#',
    'https://',
    'http://example.com',
    'https:example.com/path',
    'https:/example.com/path',
    'javascript:alert(1)',
    '/work\\evil',
    'https://example.com/path\\evil',
    '/contact/\u0000',
  ]) {
    assert.equal(isSafeLink(bad), false, bad)
  }
})
