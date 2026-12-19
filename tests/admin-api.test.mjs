// /api/admin — authentication, validation and content operations behind the
// CMS. Everything runs against the fake Supabase over real HTTP; the browser
// side tokens are HttpOnly cookies and the admin role always comes from
// Supabase Auth's app_metadata.
import test from 'node:test'
import assert from 'node:assert/strict'
import adminHandler from '../api/admin.js'
import { startFakeSupabase, TINY_PNG } from './helpers/fake-supabase.mjs'
import { seedTables, applyEnv, TEST_SITE_URL, resolvedDemoContent } from './helpers/fixtures.mjs'
import { callHandler, cookieHeader, assertHardenedCookie } from './helpers/mock-http.mjs'

const ADMIN = { email: 'admin@formandfield.studio', password: 'correct horse battery', role: 'admin' }
const EDITOR = { email: 'editor@formandfield.studio', password: 'correct horse battery', role: 'editor' }
const MP4 = Buffer.concat([
  Buffer.from([0, 0, 0, 0x18]),
  Buffer.from('ftypisom', 'latin1'),
  Buffer.from([0, 0, 2, 0]),
  Buffer.from('isomiso2avc1mp41', 'latin1'),
])
const PUBLIC_MEDIA = (fake, p) => `${fake.url}/storage/v1/object/public/media/${p}`

async function setup(t) {
  const fake = await startFakeSupabase({ tables: seedTables(), users: [ADMIN, EDITOR] })
  const restore = applyEnv({
    ...fake.env,
    SITE_URL: TEST_SITE_URL,
    VERCEL_ENV: 'production',
    SITE_INDEXING: '',
    RESEND_API_KEY: undefined,
    RESEND_FROM_EMAIL: undefined,
    VERCEL_DEPLOY_HOOK_URL: undefined,
  })
  t.after(async () => {
    restore()
    await fake.close()
  })

  async function call(body, { cookie, query, headers, method = 'POST' } = {}) {
    return callHandler(adminHandler, { method, body, query, headers: { ...(cookie ? { cookie } : {}), ...headers } })
  }

  async function signIn(user = ADMIN) {
    const res = await call({ action: 'login', email: user.email, password: user.password })
    assert.equal(res.status, 200, JSON.stringify(res.json))
    return cookieHeader(res.state.headers['set-cookie'])
  }

  return { fake, call, signIn }
}

// ---------------------------------------------------------------------------
// Authentication and session cookies
// ---------------------------------------------------------------------------

test('admin login sets HttpOnly, SameSite=Strict cookies scoped to /api', async (t) => {
  const { call } = await setup(t)
  const res = await call({ action: 'login', email: ADMIN.email, password: ADMIN.password })
  assert.equal(res.status, 200)
  assert.equal(res.json.ok, true)
  assert.equal(res.json.user.email, ADMIN.email)
  assert.equal(res.json.session, undefined, 'tokens never appear in the response body')
  assert.equal(res.json.access_token, undefined)

  const lines = res.state.headers['set-cookie']
  assert.ok(Array.isArray(lines) && lines.length === 2)
  assertHardenedCookie(assert, lines[0], { name: 'ff_admin_at' })
  assertHardenedCookie(assert, lines[1], { name: 'ff_admin_rt' })
  // The access and refresh tokens are not in any JSON the browser can read.
  for (const line of lines) assert.match(line, /Max-Age=\d+/)
  // Cookie Path=/api covers both endpoints that check the admin session; a
  // cookie scoped to /api/admin would never reach /api/publish from a browser.
  for (const line of lines) {
    assert.match(line, /;\s*Path=\/api(?:;|$)/)
    assert.ok('/api/publish'.startsWith('/api') && '/api/admin'.startsWith('/api'))
  }
})

test('non-admin accounts are refused and never receive cookies; bad passwords are 401', async (t) => {
  const { call } = await setup(t)

  const editor = await call({ action: 'login', email: EDITOR.email, password: EDITOR.password })
  assert.equal(editor.status, 403)
  assert.equal(editor.json.code, 'unauthenticated')
  assert.match(editor.json.error, /does not have admin access/)
  assert.equal(editor.state.headers['set-cookie'], undefined)

  const wrong = await call({ action: 'login', email: ADMIN.email, password: 'nope' })
  assert.equal(wrong.status, 401)
  assert.equal(wrong.state.headers['set-cookie'], undefined)

  const malformed = await call({ action: 'login', email: 'not-an-email', password: 'x' })
  assert.equal(malformed.status, 400)
})

test('admin actions require a valid admin session and reject other methods or origins', async (t) => {
  const { fake, call } = await setup(t)

  const get = await call(undefined, { method: 'GET' })
  assert.equal(get.status, 405)

  const anonymous = await call({ action: 'bootstrap' })
  assert.equal(anonymous.status, 401)
  assert.equal(anonymous.json.code, 'unauthenticated')

  const forged = await call({ action: 'bootstrap' }, { cookie: 'ff_admin_at=forged-token' })
  assert.equal(forged.status, 401)

  const editorToken = fake.sessionFor(EDITOR.email).access_token
  const asEditor = await call({ action: 'bootstrap' }, { cookie: `ff_admin_at=${editorToken}` })
  assert.equal(asEditor.status, 403)
  assert.equal(asEditor.json.code, 'unauthenticated')

  const adminCookie = await (async () => {
    const res = await call({ action: 'login', email: ADMIN.email, password: ADMIN.password })
    return cookieHeader(res.state.headers['set-cookie'])
  })()
  const crossSite = await call(
    { action: 'refresh' },
    { cookie: adminCookie, headers: { 'sec-fetch-site': 'cross-site' } },
  )
  assert.equal(crossSite.status, 403)
  const foreignOrigin = await call(
    { action: 'refresh' },
    { cookie: adminCookie, headers: { origin: 'https://attacker.example' } },
  )
  assert.equal(foreignOrigin.status, 403)

  const unknown = await call({ action: 'drop-all-tables' }, { cookie: adminCookie })
  assert.equal(unknown.status, 400)
  assert.match(unknown.json.error, /Unknown action/)
})

test('session, bootstrap and logout round-trip', async (t) => {
  const { call, signIn } = await setup(t)
  const cookie = await signIn()

  const session = await call({ action: 'session' }, { cookie })
  assert.equal(session.status, 200)
  assert.equal(session.json.user.email, ADMIN.email)
  assert.equal(session.json.user.id.startsWith('user-'), true)

  const boot = await call({ action: 'bootstrap' }, { cookie })
  assert.equal(boot.status, 200)
  const state = boot.json.state
  assert.equal(state.user.email, ADMIN.email)
  assert.equal(Object.keys(state.pages).length, 8)
  assert.equal(state.projects.length, 21)
  assert.equal(state.services.length, 8)
  assert.ok(state.media.length > 80)
  assert.ok(Object.keys(state.usage).length > 0)
  assert.equal(state.flags.emailConfigured, false)
  assert.ok(state.flags.emailMissing.length === 3)
  assert.equal(state.flags.deployHookConfigured, false)
  assert.equal(state.flags.webhookConfigured, false)
  assert.equal(state.flags.indexing, true)

  const refresh = await call({ action: 'refresh' }, { cookie })
  assert.equal(refresh.status, 200)
  assert.deepEqual(Object.keys(refresh.json).sort(), ['enquiries', 'ok', 'retirements', 'runs'])

  const logout = await call({ action: 'logout' }, { cookie })
  assert.equal(logout.status, 200)
  const cleared = logout.state.headers['set-cookie']
  assert.ok(cleared.every((line) => /Max-Age=0/.test(line) && line.startsWith('ff_admin_')))
  const after = await call({ action: 'session' }, { cookie })
  assert.equal(after.status, 401, 'the token is revoked server-side as well')
})

test('an expired access token is refreshed from the refresh cookie and the cookies are rewritten', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  for (const token of [...fake.state.sessions.keys()]) fake.state.sessions.delete(token)

  const res = await call({ action: 'session' }, { cookie })
  assert.equal(res.status, 200)
  const lines = res.state.headers['set-cookie']
  assert.ok(Array.isArray(lines) && lines.some((l) => l.startsWith('ff_admin_at=') && !l.startsWith('ff_admin_at=;')))
  assertHardenedCookie(
    assert,
    lines.find((l) => l.startsWith('ff_admin_at=')),
    { name: 'ff_admin_at' },
  )
})

test('forgot-password and reset-password work through Supabase Auth', async (t) => {
  const { fake, call, signIn } = await setup(t)

  const badEmail = await call({ action: 'forgot-password', email: 'nobody' })
  assert.equal(badEmail.status, 400)

  const sent = await call({ action: 'forgot-password', email: 'Admin@FormAndField.Studio' })
  assert.equal(sent.status, 200)
  assert.match(sent.json.message, /If that email belongs to an admin account/)
  const recover = fake.state.gotrue.find((g) => g.path === 'recover')
  assert.ok(recover, 'GoTrue recover was called')
  assert.equal(recover.body.email, 'admin@formandfield.studio')
  assert.equal(recover.body.redirect_to, `${TEST_SITE_URL}/admin/`)
  // GoTrue reads the destination from the redirect_to query parameter, so it
  // must be there as well as in the body, encoded.
  const recoverQuery = new URLSearchParams(recover.query)
  assert.equal(recoverQuery.get('redirect_to'), `${TEST_SITE_URL}/admin/`)
  assert.match(recover.query, /redirect_to=https%3A%2F%2F/)

  const short = await call({ action: 'reset-password', password: 'short', accessToken: 'x' })
  assert.equal(short.status, 400)
  const noToken = await call({ action: 'reset-password', password: 'a long enough new password' })
  assert.equal(noToken.status, 400)
  const invalid = await call({ action: 'reset-password', password: 'a long enough new password', accessToken: 'bogus' })
  assert.equal(invalid.status, 400)
  assert.match(invalid.json.error, /expired or is invalid/)

  const recovery = fake.sessionFor(ADMIN.email)
  const ok = await call({
    action: 'reset-password',
    password: 'a long enough new password',
    accessToken: recovery.access_token,
  })
  assert.equal(ok.status, 200)
  assert.match(ok.json.message, /Password updated/)

  // The new password now works for sign-in, the old one does not.
  const oldLogin = await call({ action: 'login', email: ADMIN.email, password: ADMIN.password })
  assert.equal(oldLogin.status, 401)
  const newLogin = await call({ action: 'login', email: ADMIN.email, password: 'a long enough new password' })
  assert.equal(newLogin.status, 200)

  // Unused helper import guard: the normal sign-in still works for the seeded password in other tests.
  assert.equal(typeof signIn, 'function')
})

// ---------------------------------------------------------------------------
// Pages and settings
// ---------------------------------------------------------------------------

test('saving a page validates it and reports field errors instead of saving', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const contact = structuredClone(fake.table('page_content').find((p) => p.page === 'contact').data)

  // Invalid: the heading is required.
  const broken = { ...contact, title: '' }
  const bad = await call({ action: 'save-page', page: 'contact', data: broken }, { cookie })
  assert.equal(bad.status, 400)
  assert.equal(bad.json.ok, false)
  assert.ok(Array.isArray(bad.json.errors) && bad.json.errors.some((e) => e.startsWith('contact.title')))
  assert.equal(fake.table('page_content').find((p) => p.page === 'contact').data.title, contact.title)

  // Invalid shape entirely.
  const notObj = await call({ action: 'save-page', page: 'contact', data: 'nope' }, { cookie })
  assert.equal(notObj.status, 400)
  const unknownPage = await call({ action: 'save-page', page: 'pricing', data: contact }, { cookie })
  assert.equal(unknownPage.status, 400)

  // Valid edit is persisted.
  const next = { ...contact, title: 'Let’s work together.' }
  const good = await call({ action: 'save-page', page: 'contact', data: next }, { cookie })
  assert.equal(good.status, 200)
  assert.match(good.json.message, /Publish the website/)
  assert.equal(fake.table('page_content').find((p) => p.page === 'contact').data.title, 'Let’s work together.')
})

test('saving settings rejects off-palette colours and persists valid changes', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const settings = structuredClone(fake.table('site_settings')[0].data)

  const offPalette = structuredClone(settings)
  offPalette.design.themes.dark.bg = '#ff00ff'
  const bad = await call({ action: 'save-settings', data: offPalette }, { cookie })
  assert.equal(bad.status, 400)
  assert.ok(bad.json.errors.some((e) => e.startsWith('design.themes.dark.bg')))
  assert.notEqual(fake.table('site_settings')[0].data.design.themes.dark.bg, '#ff00ff')

  const badShape = await call({ action: 'save-settings', data: [] }, { cookie })
  assert.equal(badShape.status, 400)

  const next = structuredClone(settings)
  next.footerNote = 'For projects, studio enquiries and collaborations, get in touch.'
  const good = await call({ action: 'save-settings', data: next }, { cookie })
  assert.equal(good.status, 200)
  assert.equal(fake.table('site_settings')[0].data.footerNote, next.footerNote)

  // A real CMS inbox flips the email-configured flag only when Resend is also set.
  next.email = 'studio@formandfield.studio'
  assert.equal((await call({ action: 'save-settings', data: next }, { cookie })).status, 200)
  const boot = await call({ action: 'bootstrap' }, { cookie })
  assert.equal(boot.json.state.flags.emailConfigured, false)
  assert.ok(!boot.json.state.flags.emailMissing.some((m) => m.includes('recipient')))
})

// ---------------------------------------------------------------------------
// Projects and services
// ---------------------------------------------------------------------------

test('a never-published draft saves as-is, but publishing it requires valid content', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()

  const draft = await call(
    { action: 'save-project', slug: 'WIP Project', status: 'draft', data: { title: 'Work in progress' } },
    { cookie },
  )
  assert.equal(draft.status, 400, 'slugs are lowercased but must be valid')

  const created = await call(
    { action: 'save-project', slug: 'Work-In-Progress', status: 'draft', data: { title: 'Work in progress' } },
    { cookie },
  )
  assert.equal(created.status, 200)
  assert.equal(created.json.row.slug, 'work-in-progress')
  assert.equal(created.json.row.status, 'draft')
  assert.match(created.json.message, /Draft saved/)
  const row = fake.table('projects').find((p) => p.slug === 'work-in-progress')
  assert.ok(row)
  assert.equal(row.sort_order, 22)

  // Publishing the same incomplete draft must fail validation and leave it a draft.
  const publishBad = await call(
    {
      action: 'save-project',
      id: row.id,
      slug: 'work-in-progress',
      status: 'published',
      data: { title: 'Work in progress' },
    },
    { cookie },
  )
  assert.equal(publishBad.status, 400)
  assert.ok(publishBad.json.errors.length > 0)
  assert.equal(fake.table('projects').find((p) => p.id === row.id).status, 'draft')

  // Duplicate slug is a 409.
  const dup = await call({ action: 'save-project', slug: 'nightshift', status: 'draft', data: {} }, { cookie })
  assert.equal(dup.status, 409)

  // Unknown id is a 404.
  const ghost = await call(
    { action: 'save-project', id: '00000000-0000-4000-8000-000000000000', slug: 'ghost', status: 'draft', data: {} },
    { cookie },
  )
  assert.equal(ghost.status, 404)
})

test('editing a published entry re-validates the published view; unpublishing a referenced entry is blocked', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const nightshift = fake.table('projects').find((p) => p.slug === 'nightshift')

  const next = structuredClone(nightshift.data)
  next.title = 'Nightshift — Updated'
  const good = await call(
    { action: 'save-project', id: nightshift.id, slug: 'nightshift', status: 'published', data: next },
    { cookie },
  )
  assert.equal(good.status, 200)
  assert.equal(fake.table('projects').find((p) => p.id === nightshift.id).data.title, 'Nightshift — Updated')

  // Invalid published edit is rejected.
  const broken = structuredClone(nightshift.data)
  broken.cover = 'photo-does-not-exist'
  const bad = await call(
    { action: 'save-project', id: nightshift.id, slug: 'nightshift', status: 'published', data: broken },
    { cookie },
  )
  assert.equal(bad.status, 400)

  // Unpublishing nightshift would break the homepage's featured list.
  const unpublish = await call(
    { action: 'save-project', id: nightshift.id, slug: 'nightshift', status: 'draft', data: nightshift.data },
    { cookie },
  )
  assert.equal(unpublish.status, 400)
  assert.ok(unpublish.json.errors.some((e) => e.includes('nightshift')))
  assert.equal(fake.table('projects').find((p) => p.id === nightshift.id).status, 'published')
})

test('deleting an entry referenced by published content is blocked; an unreferenced draft can be deleted', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()

  const referenced = fake.table('projects').find((p) => p.slug === 'nightshift')
  const blocked = await call({ action: 'delete-project', id: referenced.id }, { cookie })
  assert.equal(blocked.status, 400)
  assert.ok(blocked.json.errors.some((e) => e.includes('nightshift')))
  assert.ok(fake.table('projects').some((p) => p.id === referenced.id))

  // Services are linked from the site footer, so they cannot be deleted either.
  const service = fake.table('services').find((s) => s.slug === 'key-art')
  const blockedService = await call({ action: 'delete-service', id: service.id }, { cookie })
  assert.equal(blockedService.status, 400)
  assert.ok(
    blockedService.json.errors.some((e) => e.startsWith('navigation.footerColumns[1].links[0].href')),
    'the footer service link reports the missing service',
  )

  // A fresh draft is not referenced anywhere and can be removed.
  const draft = await call({ action: 'save-service', slug: 'temp-service', status: 'draft', data: {} }, { cookie })
  assert.equal(draft.status, 200)
  const id = draft.json.row.id
  const removed = await call({ action: 'delete-service', id }, { cookie })
  assert.equal(removed.status, 200)
  assert.ok(!fake.table('services').some((s) => s.id === id))

  const badId = await call({ action: 'delete-project', id: 'not-a-uuid' }, { cookie })
  assert.equal(badId.status, 400)
})

test('reordering writes sequential sort_order values and rejects stale or partial lists', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const ids = fake.table('services').map((s) => s.id)
  const reversed = ids.slice().reverse()

  const res = await call({ action: 'reorder-services', ids: reversed }, { cookie })
  assert.equal(res.status, 200)
  for (const [index, id] of reversed.entries()) {
    assert.equal(fake.table('services').find((s) => s.id === id).sort_order, index + 1)
  }

  const partial = await call({ action: 'reorder-services', ids: reversed.slice(1) }, { cookie })
  assert.equal(partial.status, 409)
  const unknown = await call(
    { action: 'reorder-services', ids: [...reversed.slice(1), '00000000-0000-4000-8000-000000000000'] },
    { cookie },
  )
  assert.equal(unknown.status, 409)
  const malformed = await call({ action: 'reorder-projects', ids: ['x'] }, { cookie })
  assert.equal(malformed.status, 400)

  // A duplicate id would write one row twice and leave another untouched.
  const duplicated = await call(
    { action: 'reorder-services', ids: [reversed[0], reversed[0], ...reversed.slice(2)] },
    { cookie },
  )
  assert.equal(duplicated.status, 409)
  assert.equal(
    fake.table('services').find((s) => s.id === reversed[0]).sort_order,
    1,
    'the rejected request changed nothing',
  )
})

// ---------------------------------------------------------------------------
// Media library
// ---------------------------------------------------------------------------

test('media metadata updates are validated', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()

  const ok = await call(
    {
      action: 'media-update',
      key: 'photo-1066171',
      alt: 'Studio portrait',
      credit: 'Pexels',
      creditUrl: 'https://www.pexels.com/photo/1066171/',
    },
    { cookie },
  )
  assert.equal(ok.status, 200)
  const row = fake.table('media_assets').find((m) => m.key === 'photo-1066171')
  assert.equal(row.alt, 'Studio portrait')
  assert.equal(row.credit, 'Pexels')
  assert.equal(row.credit_url, 'https://www.pexels.com/photo/1066171/')

  const badUrl = await call(
    { action: 'media-update', key: 'photo-1066171', creditUrl: 'javascript:alert(1)' },
    { cookie },
  )
  assert.equal(badUrl.status, 400)
  const nothing = await call({ action: 'media-update', key: 'photo-1066171' }, { cookie })
  assert.equal(nothing.status, 400)
  const missing = await call({ action: 'media-update', key: 'photo-nope', alt: 'x' }, { cookie })
  assert.equal(missing.status, 404)

  // A video's poster must be an image that exists in the library.
  const badPoster = await call(
    { action: 'media-update', key: 'video-crowd', meta: { posterKey: 'video-epk' } },
    { cookie },
  )
  assert.equal(badPoster.status, 400)
  const goodPoster = await call(
    { action: 'media-update', key: 'video-crowd', meta: { label: 'Crowd film', posterKey: 'poster-showreel' } },
    { cookie },
  )
  assert.equal(goodPoster.status, 200)
  const video = fake.table('media_assets').find((m) => m.key === 'video-crowd')
  assert.equal(video.meta.posterKey, 'poster-showreel')
  assert.equal(video.meta.label, 'Crowd film')
  assert.equal(video.meta.autoplay, false, 'unspecified flags are preserved')
})

test('deleting media in use is blocked; deleting unused media queues the file for cleanup', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const { content } = resolvedDemoContent()
  const usedKey = content.homepage.hero.images[0].key

  const blocked = await call({ action: 'media-delete', key: usedKey }, { cookie })
  assert.equal(blocked.status, 400)
  assert.ok(blocked.json.errors[0].includes(usedKey))
  assert.ok(fake.table('media_assets').some((m) => m.key === usedKey))

  const unusedPath = 'uploads/photo-unused/old.png'
  fake.state.storage.set(unusedPath, TINY_PNG)
  fake.table('media_assets').push({
    id: '55555555-5555-4555-8555-555555555555',
    key: 'photo-unused',
    kind: 'photo',
    path: unusedPath,
    url: PUBLIC_MEDIA(fake, unusedPath),
    variants: {},
    mime: 'image/png',
    width: 1,
    height: 1,
    bytes: TINY_PNG.length,
    alt: '',
    credit: '',
    credit_url: '',
    meta: {},
  })
  const removed = await call({ action: 'media-delete', key: 'photo-unused' }, { cookie })
  assert.equal(removed.status, 200)
  assert.match(removed.json.message, /deleted after the next successful publish/)
  assert.ok(!fake.table('media_assets').some((m) => m.key === 'photo-unused'))
  assert.equal(fake.state.storage.has(unusedPath), true, 'the binary is kept until a deployment succeeds')

  const retirement = fake.table('media_retirements').find((r) => r.asset_key === 'photo-unused')
  assert.ok(retirement)
  assert.equal(retirement.status, 'pending')
  assert.equal(retirement.reason, 'deleted')
  assert.equal(retirement.old_path, unusedPath)
  assert.deepEqual(JSON.parse(retirement.detail).paths, [unusedPath])

  const missing = await call({ action: 'media-delete', key: 'photo-unused' }, { cookie })
  assert.equal(missing.status, 404)
})

test('uploading a new photo validates bytes, picks a unique key and stores the file', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const upload = (bytes, { query = {}, type = 'image/png', cookie: c = cookie } = {}) =>
    callHandler(adminHandler, {
      method: 'POST',
      body: bytes,
      headers: { 'content-type': type, ...(c ? { cookie: c } : {}) },
      query: {
        action: 'media-upload',
        mode: 'create',
        kind: 'photo',
        filename: 'My Photo.png',
        alt: 'A test image',
        credit: 'Studio',
        ...query,
      },
    })

  const anonymous = await upload(TINY_PNG, { cookie: '' })
  assert.equal(anonymous.status, 401)

  const first = await upload(TINY_PNG)
  assert.equal(first.status, 200, JSON.stringify(first.json))
  assert.equal(first.json.key, 'photo-my-photo')
  const objectPath = 'uploads/photo-my-photo/my-photo.png'
  assert.equal(first.json.asset.path, objectPath)
  assert.equal(first.json.asset.url, PUBLIC_MEDIA(fake, objectPath))
  assert.equal(first.json.asset.mime, 'image/png')
  assert.equal(first.json.asset.width, 1)
  assert.equal(first.json.asset.height, 1)
  assert.equal(first.json.asset.bytes, TINY_PNG.length)
  assert.equal(first.json.asset.alt, 'A test image')
  assert.equal(first.json.asset.credit, 'Studio')
  assert.deepEqual(fake.state.storage.get(objectPath), TINY_PNG)
  // Uploaded media is never referenced by content, so it is not in any usage list.
  const boot = await call({ action: 'bootstrap' }, { cookie })
  assert.equal(boot.json.state.usage['photo-my-photo'], undefined)
  assert.ok(boot.json.state.media.some((m) => m.key === 'photo-my-photo'))

  // Same file name again gets a suffixed key instead of overwriting.
  const second = await upload(TINY_PNG)
  assert.equal(second.status, 200)
  assert.equal(second.json.key, 'photo-my-photo-1')
  assert.ok(fake.state.storage.has('uploads/photo-my-photo-1/my-photo.png'))

  // Disguised content and wrong slots are refused and nothing is stored.
  const before = fake.table('media_assets').length
  const mismatch = await upload(TINY_PNG, { type: 'image/jpeg' })
  assert.equal(mismatch.status, 415)
  assert.match(mismatch.json.error, /does not match the declared type/)
  const markup = await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), {
    query: { filename: 'x.svg' },
  })
  assert.equal(markup.status, 415)
  const empty = await upload(Buffer.alloc(0))
  assert.equal(empty.status, 400)
  const wrongSlot = await upload(TINY_PNG, {
    cookie,
    type: 'video/mp4',
    query: { kind: 'video', filename: 'clip.mp4' },
  })
  assert.equal(wrongSlot.status, 415)
  assert.equal(fake.table('media_assets').length, before)
})

test('uploading a video requires a poster image and records its metadata', async (t) => {
  const { fake, signIn } = await setup(t)
  const cookie = await signIn()
  const upload = (query) =>
    callHandler(adminHandler, {
      method: 'POST',
      body: MP4,
      headers: { 'content-type': 'video/mp4', cookie },
      query: { action: 'media-upload', mode: 'create', kind: 'video', filename: 'Launch Clip.mp4', ...query },
    })

  const noPoster = await upload({})
  assert.equal(noPoster.status, 400)
  assert.match(noPoster.json.error, /needs a poster image/)
  const videoPoster = await upload({ posterKey: 'video-epk' })
  assert.equal(videoPoster.status, 400, 'a video is not a valid poster')
  const noSuchPoster = await upload({ posterKey: 'photo-missing' })
  assert.equal(noSuchPoster.status, 400)

  const ok = await upload({ posterKey: 'poster-showreel' })
  assert.equal(ok.status, 200, JSON.stringify(ok.json))
  assert.equal(ok.json.key, 'video-launch-clip')
  const asset = ok.json.asset
  assert.equal(asset.kind, 'video')
  assert.equal(asset.mime, 'video/mp4')
  assert.equal(asset.meta.posterKey, 'poster-showreel')
  assert.equal(asset.meta.label, 'launch clip')
  assert.equal(asset.meta.portrait, false)
  assert.equal(asset.meta.autoplay, false)
  assert.equal(asset.path, 'uploads/video-launch-clip/launch-clip.mp4')
  assert.equal(fake.state.storage.has('uploads/video-launch-clip/launch-clip.mp4'), true)
})

test('if saving the media row fails the uploaded object is removed again', async (t) => {
  const { fake, signIn } = await setup(t)
  const cookie = await signIn()
  fake.fail('media_assets', { method: 'POST', status: 500 })
  const res = await callHandler(adminHandler, {
    method: 'POST',
    body: TINY_PNG,
    headers: { 'content-type': 'image/png', cookie },
    query: { action: 'media-upload', mode: 'create', kind: 'photo', filename: 'Orphan.png' },
  })
  assert.equal(res.status, 502)
  assert.equal(fake.state.storage.has('uploads/photo-orphan/orphan.png'), false, 'no orphan left in storage')
  assert.ok(!fake.table('media_assets').some((m) => m.key === 'photo-orphan'))
})

test('replacing media updates the row at once but queues the old file for post-deploy cleanup', async (t) => {
  const { fake, signIn } = await setup(t)
  const cookie = await signIn()
  const replace = (key, bytes, type) =>
    callHandler(adminHandler, {
      method: 'POST',
      body: bytes,
      headers: { 'content-type': type, cookie },
      query: { action: 'media-upload', mode: 'replace', key, filename: 'replacement.png' },
    })

  // The seed points at the demo storage origin; in a real project these URLs
  // live in the configured bucket. Point this row at the fake bucket so the
  // queued paths are the ones cleanup would actually remove.
  const seeded = fake.table('media_assets').find((m) => m.key === 'photo-1066171')
  const inBucket = (p) => PUBLIC_MEDIA(fake, p)
  seeded.url = inBucket('photos/1066171-1600.webp')
  for (const item of [...seeded.variants.webp, ...seeded.variants.avif]) {
    item.url = inBucket(item.url.replace('https://demo.supabase.co/storage/v1/object/public/media/', ''))
  }
  const before = structuredClone(seeded)
  const ok = await replace('photo-1066171', TINY_PNG, 'image/png')
  assert.equal(ok.status, 200, JSON.stringify(ok.json))
  assert.match(ok.json.message, /Replaced\. The live website keeps the old file/)

  const row = fake.table('media_assets').find((m) => m.key === 'photo-1066171')
  assert.match(row.path, /^uploads\/photo-1066171\/\d+-replacement\.png$/)
  assert.equal(row.url, PUBLIC_MEDIA(fake, row.path))
  assert.deepEqual(row.variants, {})
  assert.equal(row.mime, 'image/png')
  assert.equal(row.width, 1)
  assert.equal(row.height, 1)
  assert.equal(row.bytes, TINY_PNG.length)
  assert.equal(row.alt, before.alt, 'alt text and credits survive a replacement')
  assert.equal(fake.state.storage.has(row.path), true)

  const retirement = fake.table('media_retirements').find((r) => r.asset_key === 'photo-1066171')
  assert.ok(retirement)
  assert.equal(retirement.status, 'pending')
  assert.equal(retirement.reason, 'replaced')
  assert.equal(retirement.old_url, before.url)
  const oldPaths = JSON.parse(retirement.detail).paths
  assert.ok(oldPaths.includes('photos/1066171-1600.webp'))
  assert.ok(oldPaths.includes('photos/1066171-1600.avif'))
  assert.ok(oldPaths.includes('photos/1066171-1000.webp'))

  // Wrong kind for the slot and unknown keys are refused without touching the row.
  const wrongKind = await replace('photo-1066171', MP4, 'video/mp4')
  assert.equal(wrongKind.status, 415)
  const missing = await replace('photo-nope', TINY_PNG, 'image/png')
  assert.equal(missing.status, 404)
})

test('a replacement that cannot be saved is undone: no new file and no stray retirement are left behind', async (t) => {
  const { fake, signIn } = await setup(t)
  const cookie = await signIn()
  const key = 'photo-1066171'
  const before = structuredClone(fake.table('media_assets').find((m) => m.key === key))
  const retirementsFor = () => fake.table('media_retirements').filter((r) => r.asset_key === key)
  const replace = () =>
    callHandler(adminHandler, {
      method: 'POST',
      body: TINY_PNG,
      headers: { 'content-type': 'image/png', cookie },
      query: { action: 'media-upload', mode: 'replace', key, filename: 'replacement.png' },
    })

  const retireRequests = (method) =>
    fake.state.requests.filter((r) => r.service === 'rest' && r.table === 'media_retirements' && r.method === method)

  // The media row update fails after the new object was uploaded. The
  // replacement is always queued for cleanup first, so this attempt reaches
  // the retirement insert and must withdraw that row again.
  fake.fail('media_assets', { method: 'PATCH', status: 500 })
  const rowFailure = await replace()
  assert.equal(rowFailure.status, 502)
  assert.equal(retireRequests('POST').length, 1, 'the retirement is inserted before the row update')
  assert.equal(retireRequests('POST')[0].body.asset_key, key)
  assert.equal(retireRequests('DELETE').length, 1, 'the queued retirement is deleted again after the failed update')
  assert.match(retireRequests('DELETE')[0].query, /status=eq\.pending/)
  const uploadedAfterRowFailure = [...fake.state.storage.keys()].filter((p) => p.startsWith(`uploads/${key}/`))
  assert.deepEqual(uploadedAfterRowFailure, [], 'the uploaded replacement object is removed again')
  assert.deepEqual(retirementsFor(), [], 'the queued retirement is withdrawn with the failed replacement')
  const unchanged = fake.table('media_assets').find((m) => m.key === key)
  assert.equal(unchanged.path, before.path)
  assert.equal(unchanged.url, before.url)
  assert.equal(fake.table('cms_lock')[0].expires_at, '1970-01-01T00:00:00.000Z', 'the write lease is released')

  // The retirement insert itself fails: the request stops there and nothing
  // is changed.
  const postsBefore = retireRequests('POST').length
  fake.fail('media_retirements', { method: 'POST', status: 500 })
  const queueFailure = await replace()
  assert.equal(queueFailure.status, 502)
  assert.equal(retireRequests('POST').length, postsBefore + 1, 'the second attempt reaches the retirement insert')
  const uploadedAfterQueueFailure = [...fake.state.storage.keys()].filter((p) => p.startsWith(`uploads/${key}/`))
  assert.deepEqual(uploadedAfterQueueFailure, [], 'the uploaded replacement object is removed again')
  assert.equal(fake.table('media_assets').find((m) => m.key === key).path, before.path)
  assert.deepEqual(retirementsFor(), [])
})

test('deleting a poster image that a video still uses is blocked', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const video = fake.table('media_assets').find((m) => m.kind === 'video' && m.meta?.posterKey)
  assert.ok(video, 'the seed has a video with a poster image')
  const blocked = await call({ action: 'media-delete', key: video.meta.posterKey }, { cookie })
  assert.equal(blocked.status, 400)
  assert.ok(blocked.json.errors[0].includes(`Video poster: ${video.meta.label || video.key}`))
  assert.ok(fake.table('media_assets').some((m) => m.key === video.meta.posterKey))
  assert.ok(!fake.table('media_retirements').some((r) => r.asset_key === video.meta.posterKey))
})

test('content saves and media deletion share one write lease so they cannot race each other', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const lock = () => fake.table('cms_lock')[0]
  const contact = structuredClone(fake.table('page_content').find((p) => p.page === 'contact').data)
  const unusedPath = 'uploads/photo-unused/old.png'
  fake.table('media_assets').push({
    id: '55555555-5555-4555-8555-555555555555',
    key: 'photo-unused',
    kind: 'photo',
    path: unusedPath,
    url: PUBLIC_MEDIA(fake, unusedPath),
    variants: {},
    mime: 'image/png',
    meta: {},
  })

  // While another request holds the lease, neither kind of write may proceed.
  lock().holder = '99999999-9999-4999-8999-999999999999'
  lock().expires_at = new Date(Date.now() + 60_000).toISOString()
  const blockedSave = await call(
    { action: 'save-page', page: 'contact', data: { ...contact, title: 'Blocked' } },
    { cookie },
  )
  assert.equal(blockedSave.status, 409)
  assert.match(blockedSave.json.error, /Another change is being saved right now/)
  assert.equal(fake.table('page_content').find((p) => p.page === 'contact').data.title, contact.title)

  const blockedDelete = await call({ action: 'media-delete', key: 'photo-unused' }, { cookie })
  assert.equal(blockedDelete.status, 409)
  assert.ok(fake.table('media_assets').some((m) => m.key === 'photo-unused'))
  assert.ok(!fake.table('media_retirements').some((r) => r.asset_key === 'photo-unused'))
  assert.equal(lock().holder, '99999999-9999-4999-8999-999999999999', 'a refused request never steals the lease')

  // The held lease expires (the holder died): the next write takes it over.
  lock().expires_at = new Date(Date.now() - 1).toISOString()
  const saved = await call(
    { action: 'save-page', page: 'contact', data: { ...contact, title: 'After the lease expired' } },
    { cookie },
  )
  assert.equal(saved.status, 200)
  assert.equal(fake.table('page_content').find((p) => p.page === 'contact').data.title, 'After the lease expired')

  // The lease is released afterwards, including when validation rejects the request.
  const released = { holder: lock().holder, expires_at: lock().expires_at }
  assert.equal(released.expires_at, '1970-01-01T00:00:00.000Z')
  const invalid = await call({ action: 'save-page', page: 'contact', data: { ...contact, title: '' } }, { cookie })
  assert.equal(invalid.status, 400)
  assert.equal(lock().expires_at, '1970-01-01T00:00:00.000Z', 'the lease is released even when validation fails')

  const removed = await call({ action: 'media-delete', key: 'photo-unused' }, { cookie })
  assert.equal(removed.status, 200)
  assert.equal(lock().expires_at, '1970-01-01T00:00:00.000Z')
})

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

test('enquiries can be marked read or replied and deleted', async (t) => {
  const { fake, call, signIn } = await setup(t)
  const cookie = await signIn()
  const id = '66666666-6666-4666-8666-666666666666'
  fake.table('contact_enquiries').push({
    id,
    name: 'Asha Rao',
    email: 'asha@example.org',
    company: '',
    service_slug: 'studio-hire',
    message: 'Hello there, we would like to hire the studio.',
    status: 'new',
    notification_status: 'not_configured',
    notification_error: '',
    created_at: new Date().toISOString(),
    read_at: null,
    replied_at: null,
  })

  const read = await call({ action: 'enquiry-update', id, status: 'read' }, { cookie })
  assert.equal(read.status, 200)
  const row = () => fake.table('contact_enquiries').find((e) => e.id === id)
  assert.equal(row().status, 'read')
  assert.ok(row().read_at)
  assert.equal(row().replied_at, null)

  const replied = await call({ action: 'enquiry-update', id, status: 'replied' }, { cookie })
  assert.equal(replied.status, 200)
  assert.ok(row().replied_at)

  const badStatus = await call({ action: 'enquiry-update', id, status: 'spam' }, { cookie })
  assert.equal(badStatus.status, 400)
  const badId = await call({ action: 'enquiry-update', id: 'nope', status: 'read' }, { cookie })
  assert.equal(badId.status, 400)

  const boot = await call({ action: 'bootstrap' }, { cookie })
  assert.equal(boot.json.state.enquiries.length, 1)
  assert.equal(boot.json.state.enquiries[0].status, 'replied')

  const del = await call({ action: 'enquiry-delete', id }, { cookie })
  assert.equal(del.status, 200)
  assert.equal(fake.table('contact_enquiries').length, 0)
  const delBad = await call({ action: 'enquiry-delete', id: 'nope' }, { cookie })
  assert.equal(delBad.status, 400)
})
