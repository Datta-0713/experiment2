// The build reads Supabase only. These tests cover the loud failures (missing
// or invalid SITE_URL, legacy CONTENT_SOURCE, missing Supabase credentials,
// REST errors, missing rows) and a successful load against a fake Supabase
// REST endpoint, including the published-only filter.
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadContent, resolveSiteUrl, resolveIndexing, SiteConfigError } from '../scripts/lib/content/index.mjs'
import { readSupabaseEnv, ContentSourceError } from '../scripts/lib/content/supabase.mjs'
import { resolveContent, ContentResolveError } from '../scripts/lib/content/resolve.mjs'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { demoSeed, seedTables, DEMO_STORAGE_BASE, TEST_SITE_URL } from './helpers/fixtures.mjs'

const baseEnv = { SITE_URL: TEST_SITE_URL }

test('SITE_URL must be a real https origin', () => {
  assert.equal(resolveSiteUrl({ SITE_URL: 'https://formandfield.example/' }), 'https://formandfield.example')
  for (const bad of [
    '',
    'formandfield.example',
    'http://formandfield.example',
    'https://localhost:3000',
    'https://127.0.0.1',
    'https://127.0.0.2',
    'https://127.255.255.254',
    'https://0.0.0.0',
    'https://[::1]',
    'https://studio.localhost',
    'https://formandfield.example/path',
    'https://formandfield.example/?q=1',
  ]) {
    const env = { SITE_URL: bad }
    if (bad === '') delete env.SITE_URL
    assert.throws(() => resolveSiteUrl(env), SiteConfigError, `should reject ${JSON.stringify(bad)}`)
  }
})

test('indexing follows the deployment environment with an explicit override', () => {
  assert.equal(resolveIndexing({ VERCEL_ENV: 'production' }), true)
  assert.equal(resolveIndexing({ VERCEL_ENV: 'preview' }), false)
  assert.equal(resolveIndexing({}), false)
  assert.equal(resolveIndexing({ VERCEL_ENV: 'production', SITE_INDEXING: 'false' }), false)
  assert.equal(resolveIndexing({ VERCEL_ENV: 'preview', SITE_INDEXING: 'true' }), true)
  assert.equal(resolveIndexing({ VERCEL_ENV: 'production', SITE_INDEXING: 'yes' }), true)
})

test('Supabase credentials are required and named when missing', () => {
  assert.throws(
    () => readSupabaseEnv({}),
    (err) =>
      err instanceof ContentSourceError &&
      /SUPABASE_URL/.test(err.message) &&
      /SUPABASE_SERVICE_ROLE_KEY/.test(err.message),
  )
  assert.throws(
    () => readSupabaseEnv({ SUPABASE_URL: 'not a url', SUPABASE_SERVICE_ROLE_KEY: 'k' }),
    ContentSourceError,
  )
  assert.deepEqual(readSupabaseEnv({ SUPABASE_URL: 'https://abc.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'k' }), {
    url: 'https://abc.supabase.co',
    key: 'k',
  })
  // The service role key must never travel over plain http to a remote host;
  // only a local Supabase on loopback may use http.
  for (const remote of ['http://abc.supabase.co', 'http://10.0.0.5:8000']) {
    assert.throws(
      () => readSupabaseEnv({ SUPABASE_URL: remote, SUPABASE_SERVICE_ROLE_KEY: 'k' }),
      (err) => err instanceof ContentSourceError && /must use https/.test(err.message),
      remote,
    )
  }
  for (const local of ['http://127.0.0.1:54321', 'http://localhost:54321', 'http://[::1]:54321']) {
    assert.equal(readSupabaseEnv({ SUPABASE_URL: local, SUPABASE_SERVICE_ROLE_KEY: 'k' }).url, local)
  }
})

test('loadContent fails loudly without credentials instead of using local data', async () => {
  await assert.rejects(() => loadContent({ env: { ...baseEnv } }), ContentSourceError)
  await assert.rejects(
    () => loadContent({ env: { ...baseEnv, SUPABASE_URL: 'https://abc.supabase.co' } }),
    ContentSourceError,
  )
})

test('a legacy CONTENT_SOURCE switch is rejected', async () => {
  await assert.rejects(
    () => loadContent({ env: { ...baseEnv, CONTENT_SOURCE: 'fixture' } }),
    (err) => err instanceof SiteConfigError && /CONTENT_SOURCE/.test(err.message),
  )
})

test('loadContent reads published content from Supabase and hides drafts', async (t) => {
  const seed = demoSeed()
  const tables = seedTables(seed)
  const draft = structuredClone(tables.projects[0])
  draft.id = '00000000-0000-4000-8000-000000000001'
  draft.slug = 'draft-project'
  draft.status = 'draft'
  draft.sort_order = 99
  draft.data.title = 'Draft Project'
  tables.projects.push(draft)

  const fake = await startFakeSupabase({ tables })
  t.after(() => fake.close())
  const env = { ...baseEnv, ...fake.env, VERCEL_ENV: 'production' }

  const content = await loadContent({ env })
  assert.equal(content.indexing, true)
  assert.equal(content.projects.length, 21)
  assert.ok(!content.projects.some((p) => p.slug === 'draft-project'))
  assert.equal(content.services.length, 8)
  assert.equal(content.site.name, 'FORM & FIELD')
  assert.equal(content.source, 'supabase')

  const withDrafts = await loadContent({ env, includeDrafts: true })
  assert.equal(withDrafts.projects.length, 22)
  assert.ok(withDrafts.projects.some((p) => p.slug === 'draft-project'))

  const preview = await loadContent({ env: { ...env, VERCEL_ENV: 'preview' } })
  assert.equal(preview.indexing, false)

  // Each load reads all five tables; only the includeDrafts call skips the
  // published-only filter on projects.
  const restCalls = fake.state.requests.filter((r) => r.service === 'rest')
  assert.equal(restCalls.length, 15)
  const projectCalls = restCalls.filter((r) => r.table === 'projects')
  assert.equal(projectCalls.length, 3)
  assert.equal(projectCalls.filter((r) => r.query.includes('status=eq.published')).length, 2)
})

test('the media library is read page by page so rows past the first 1,000 are not lost', async (t) => {
  const tables = seedTables()
  const seeded = tables.media_assets.length
  for (let i = 0; i < 1005; i += 1) {
    tables.media_assets.push({
      id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      key: `zz-extra-${String(i).padStart(4, '0')}`,
      kind: 'photo',
      path: `photos/extra-${i}`,
      url: `${DEMO_STORAGE_BASE}/photos/extra-${i}.webp`,
      variants: {},
      mime: 'image/webp',
      width: 100,
      height: 100,
      bytes: null,
      alt: '',
      credit: '',
      credit_url: '',
      meta: {},
    })
  }
  const fake = await startFakeSupabase({ tables })
  t.after(() => fake.close())
  const env = { ...baseEnv, ...fake.env, VERCEL_ENV: 'production' }

  await loadContent({ env })
  const mediaCalls = fake.state.requests.filter((r) => r.service === 'rest' && r.table === 'media_assets')
  assert.equal(mediaCalls.length, 2, 'two pages are fetched for more than 1,000 rows')
  assert.match(mediaCalls[0].query, /limit=1000&offset=0/)
  assert.match(mediaCalls[1].query, /limit=1000&offset=1000/)
  assert.match(mediaCalls[0].query, /order=key\.asc/, 'pages must be requested in a stable order')
  assert.ok(seeded + 1005 > 1000)
})

test('a media key of the wrong kind is reported instead of rendering the wrong element', () => {
  const seed = demoSeed()
  const rows = {
    siteSettings: seed.siteSettings.data,
    pages: seed.pages,
    projects: structuredClone(seed.projects),
    services: seed.services,
    media: structuredClone(seed.media),
  }
  const coverKey = rows.projects[0].data.cover
  const row = rows.media.find((m) => m.key === coverKey)
  assert.equal(row.kind, 'photo')
  row.kind = 'video' // an MP4 where an <img> is expected

  assert.throws(
    () => resolveContent({ rows, siteUrl: TEST_SITE_URL, indexing: true }),
    (err) =>
      err instanceof ContentResolveError &&
      err.message.includes(coverKey) &&
      /is a video asset but a photo is required/.test(err.message),
  )

  // A video slot pointing at a photo is rejected the same way.
  const rows2 = {
    siteSettings: seed.siteSettings.data,
    pages: seed.pages,
    projects: seed.projects,
    services: structuredClone(seed.services),
    media: structuredClone(seed.media),
  }
  const videoKeyUsed = rows2.projects.find((p) => p.data.epkVideo)?.data.epkVideo
  assert.ok(videoKeyUsed, 'the seed includes a project film')
  rows2.media.find((m) => m.key === videoKeyUsed).kind = 'photo'
  assert.throws(
    () => resolveContent({ rows: rows2, siteUrl: TEST_SITE_URL, indexing: true }),
    (err) =>
      err instanceof ContentResolveError &&
      err.message.includes(videoKeyUsed) &&
      /is a photo asset but a video is required/.test(err.message),
  )
})

test('a Supabase error or an empty database stops the build', async (t) => {
  const fake = await startFakeSupabase({ tables: seedTables() })
  t.after(() => fake.close())
  const env = { ...baseEnv, ...fake.env }

  fake.fail('projects', { status: 500 })
  await assert.rejects(
    () => loadContent({ env }),
    (err) => err instanceof ContentSourceError && /\(500\)/.test(err.message),
  )

  const empty = await startFakeSupabase({ tables: { ...seedTables(), site_settings: [] } })
  t.after(() => empty.close())
  await assert.rejects(
    () => loadContent({ env: { ...baseEnv, ...empty.env } }),
    (err) => err instanceof ContentSourceError && /no site_settings row/.test(err.message),
  )
})
