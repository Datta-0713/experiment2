// POST /api/contact — the enquiry form endpoint. The enquiry must be saved in
// Supabase before success is reported, email problems are recorded on the row
// and never lose a saved enquiry, and placeholders never receive email.
import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/contact.js'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { seedTables, applyEnv, jsonResponse, TEST_SITE_URL } from './helpers/fixtures.mjs'
import { callHandler, stubFetch } from './helpers/mock-http.mjs'

let ipCounter = 0
const nextIp = () => `203.0.113.${++ipCounter}`

async function setup(t, { settingsEmail } = {}) {
  const tables = seedTables()
  if (settingsEmail !== undefined) tables.site_settings[0].data.email = settingsEmail
  const fake = await startFakeSupabase({ tables })
  const restore = applyEnv({
    ...fake.env,
    SITE_URL: TEST_SITE_URL,
    RESEND_API_KEY: undefined,
    RESEND_FROM_EMAIL: undefined,
    RESEND_FROM_NAME: undefined,
  })
  t.after(async () => {
    restore()
    await fake.close()
  })
  return fake
}

const VALID = {
  name: 'Asha Rao',
  email: 'Asha@Example.org',
  company: 'Kite Studio',
  service: 'key-art',
  message: 'We are launching a new collection and need campaign photography in Mumbai.',
}

async function submit(fake, body, { ip = nextIp(), headers = {} } = {}) {
  return callHandler(handler, {
    method: 'POST',
    body,
    headers: { 'x-forwarded-for': ip, 'content-type': 'application/json', ...headers },
  })
}

const stubResend = (impl) => stubFetch('https://api.resend.com', impl)

test('only POST is accepted and cross-site requests are refused', async (t) => {
  const fake = await setup(t)
  const get = await callHandler(handler, { method: 'GET' })
  assert.equal(get.status, 405)
  assert.equal(get.headers.allow, 'POST')

  const crossSite = await submit(fake, VALID, { headers: { 'sec-fetch-site': 'cross-site' } })
  assert.equal(crossSite.status, 403)
  const foreignOrigin = await submit(fake, VALID, { headers: { origin: 'https://evil.example' } })
  assert.equal(foreignOrigin.status, 403)
  assert.equal(fake.table('contact_enquiries').length, 0)

  // The site's own origin and requests without an Origin header are allowed.
  const sameOrigin = await submit(fake, VALID, { headers: { origin: TEST_SITE_URL } })
  assert.equal(sameOrigin.status, 200)
})

test('the honeypot field silently accepts and stores nothing', async (t) => {
  const fake = await setup(t)
  const res = await submit(fake, { ...VALID, website: 'https://spam.example' })
  assert.equal(res.status, 200)
  assert.deepEqual(res.json, { ok: true })
  assert.equal(fake.table('contact_enquiries').length, 0)
})

test('invalid submissions return field errors and are not stored', async (t) => {
  const fake = await setup(t)
  const res = await submit(fake, {
    name: 'A',
    email: 'not-an-email',
    company: 'x'.repeat(200),
    service: 'ghost-service',
    message: 'too short',
  })
  assert.equal(res.status, 400)
  assert.equal(res.json.ok, false)
  assert.match(res.json.message, /highlighted fields/)
  for (const field of ['name', 'email', 'company', 'service', 'message']) {
    assert.ok(res.json.errors[field], `expected an error for ${field}`)
  }
  assert.equal(fake.table('contact_enquiries').length, 0)

  const missingAll = await submit(fake, {})
  assert.equal(missingAll.status, 400)
  assert.equal(fake.table('contact_enquiries').length, 0)
})

test('oversized bodies are rejected before anything is stored', async (t) => {
  const fake = await setup(t)
  const res = await submit(fake, { ...VALID, message: 'x'.repeat(17 * 1024) })
  assert.equal(res.status, 413)
  assert.equal(fake.table('contact_enquiries').length, 0)

  const notJson = await callHandler(handler, {
    method: 'POST',
    body: 'name=Asha',
    headers: { 'x-forwarded-for': nextIp(), 'content-type': 'application/x-www-form-urlencoded' },
  })
  assert.equal(notJson.status, 400)
})

test('a valid enquiry is saved first; without Resend it is stored as not_configured', async (t) => {
  const fake = await setup(t)
  const resend = stubResend(() => jsonResponse({ id: 'unused' }))
  try {
    const res = await submit(fake, VALID)
    assert.equal(res.status, 200)
    assert.deepEqual(res.json, { ok: true })
    assert.equal(resend.calls.length, 0, 'placeholder inbox never receives email')

    const rows = fake.table('contact_enquiries')
    assert.equal(rows.length, 1)
    const row = rows[0]
    assert.equal(row.name, 'Asha Rao')
    assert.equal(row.email, 'asha@example.org')
    assert.equal(row.company, 'Kite Studio')
    assert.equal(row.service_slug, 'key-art')
    assert.match(row.message, /campaign photography/)
    assert.equal(row.status, 'new')
    assert.equal(row.notification_status, 'not_configured')
    assert.match(row.notification_error, /RESEND_API_KEY/)
    assert.ok(row.id && row.created_at)
  } finally {
    resend.restore()
  }
})

test('the studio-hire and not-sure enquiry options are accepted', async (t) => {
  const fake = await setup(t)
  for (const service of ['studio-hire', 'not-sure']) {
    const res = await submit(fake, { ...VALID, service })
    assert.equal(res.status, 200, service)
  }
  assert.deepEqual(
    fake.table('contact_enquiries').map((r) => r.service_slug),
    ['studio-hire', 'not-sure'],
  )
})

test('with a verified sender and a real inbox, Resend is called and the row is marked sent', async (t) => {
  const fake = await setup(t, { settingsEmail: 'hello@formandfield.studio' })
  const restore = applyEnv({ RESEND_API_KEY: 're_live_key', RESEND_FROM_EMAIL: 'website@formandfield.studio' })
  const resend = stubResend(() => jsonResponse({ id: 'email_1' }))
  try {
    const res = await submit(fake, VALID)
    assert.equal(res.status, 200)
    assert.equal(resend.calls.length, 1)
    const payload = JSON.parse(resend.calls[0].init.body)
    assert.deepEqual(payload.to, ['hello@formandfield.studio'])
    assert.equal(payload.reply_to, 'asha@example.org')
    assert.match(payload.subject, /New enquiry — Asha Rao · Campaign Photography/)
    assert.equal(resend.calls[0].init.headers.Authorization, 'Bearer re_live_key')

    const row = fake.table('contact_enquiries')[0]
    assert.equal(row.notification_status, 'sent')
    assert.equal(row.notification_error, '')
  } finally {
    resend.restore()
    restore()
  }
})

test('a placeholder inbox in settings never receives email even when Resend is configured', async (t) => {
  const fake = await setup(t, { settingsEmail: 'hello@formandfield.example' })
  const restore = applyEnv({ RESEND_API_KEY: 're_live_key', RESEND_FROM_EMAIL: 'website@formandfield.studio' })
  const resend = stubResend(() => jsonResponse({ id: 'unused' }))
  try {
    const res = await submit(fake, VALID)
    assert.equal(res.status, 200)
    assert.equal(resend.calls.length, 0)
    const row = fake.table('contact_enquiries')[0]
    assert.equal(row.notification_status, 'not_configured')
    assert.match(row.notification_error, /placeholder/)
  } finally {
    resend.restore()
    restore()
  }
})

test('a Resend rejection is stored on the enquiry; the enquiry is still saved and the visitor sees success', async (t) => {
  const fake = await setup(t, { settingsEmail: 'hello@formandfield.studio' })
  const restore = applyEnv({ RESEND_API_KEY: 're_live_key', RESEND_FROM_EMAIL: 'website@formandfield.studio' })
  const resend = stubResend(() => jsonResponse({ message: 'The domain is not verified.' }, 403))
  try {
    const res = await submit(fake, VALID)
    assert.equal(res.status, 200)
    assert.deepEqual(res.json, { ok: true })
    const row = fake.table('contact_enquiries')[0]
    assert.equal(row.notification_status, 'failed')
    assert.match(row.notification_error, /Resend rejected the message \(403\)/)
    assert.match(row.notification_error, /domain is not verified/)
  } finally {
    resend.restore()
    restore()
  }
})

test('if the database save fails, the response is a retryable 503 and no email is sent', async (t) => {
  const fake = await setup(t, { settingsEmail: 'hello@formandfield.studio' })
  const restore = applyEnv({ RESEND_API_KEY: 're_live_key', RESEND_FROM_EMAIL: 'website@formandfield.studio' })
  const resend = stubResend(() => jsonResponse({ id: 'unused' }))
  try {
    fake.fail('contact_enquiries', { method: 'POST', status: 500 })
    const res = await submit(fake, VALID)
    assert.equal(res.status, 503)
    assert.equal(res.json.ok, false)
    assert.match(res.json.error, /temporarily unavailable/)
    assert.equal(resend.calls.length, 0, 'never email an enquiry that was not saved')
    assert.equal(fake.table('contact_enquiries').length, 0)
  } finally {
    resend.restore()
    restore()
  }
})

test('if the form configuration cannot be read the endpoint returns 503', async (t) => {
  const fake = await setup(t)
  fake.fail('site_settings', { method: 'GET', status: 500 })
  const res = await submit(fake, VALID)
  assert.equal(res.status, 503)
  assert.equal(fake.table('contact_enquiries').length, 0)
})

test('more than five submissions from one address in the window are rate limited', async (t) => {
  const fake = await setup(t)
  const ip = nextIp()
  for (let i = 0; i < 5; i += 1) {
    const res = await submit(fake, { ...VALID, name: `Visitor ${i}` }, { ip })
    assert.equal(res.status, 200, `submission ${i + 1}`)
  }
  const blocked = await submit(fake, VALID, { ip })
  assert.equal(blocked.status, 429)
  assert.equal(blocked.json.ok, false)
  assert.ok(Number(blocked.headers['retry-after']) > 0)
  assert.equal(fake.table('contact_enquiries').length, 5)

  // Another address is unaffected.
  const other = await submit(fake, VALID, { ip: nextIp() })
  assert.equal(other.status, 200)
})
