// POST /api/publish — admin only. Pressing publish records a queued run and
// calls the Vercel Deploy Hook; it never claims the site is live. A build only
// succeeds or fails later through the verified deployment webhook.
import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/publish.js'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { seedTables, applyEnv, jsonResponse } from './helpers/fixtures.mjs'
import { callHandler, stubFetch } from './helpers/mock-http.mjs'

const HOOK = 'https://api.vercel.com/v1/integrations/deploy/prj_test/hook_test'
const WEBHOOK_SECRET = 'whsec_test_secret'
const OPEN_RUN_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

async function setup(
  t,
  { hook = HOOK, webhookSecret = WEBHOOK_SECRET, openRun = false, sessionEmail = 'admin@formandfield.studio' } = {},
) {
  const tables = seedTables()
  if (openRun) {
    // `openRun: true` seeds a build in progress; an object overrides fields
    // (for example a queued run that Vercel never picked up).
    const overrides = typeof openRun === 'object' ? openRun : {}
    tables.publish_runs.push({
      id: OPEN_RUN_ID,
      status: 'building',
      triggered_by: 'admin@formandfield.studio',
      detail: '',
      deployment_id: 'dpl_open',
      deployment_url: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      completed_at: null,
      ...overrides,
    })
  }
  const fake = await startFakeSupabase({
    tables,
    users: [
      { email: 'admin@formandfield.studio', password: 'correct horse battery', role: 'admin' },
      { email: 'editor@formandfield.studio', password: 'correct horse battery', role: 'editor' },
    ],
  })
  const restore = applyEnv({ ...fake.env, VERCEL_DEPLOY_HOOK_URL: hook, VERCEL_WEBHOOK_SECRET: webhookSecret })
  t.after(async () => {
    restore()
    await fake.close()
  })
  const cookieFor = (email) => `ff_admin_at=${fake.sessionFor(email).access_token}`
  return { fake, adminCookie: cookieFor(sessionEmail), editorCookie: cookieFor('editor@formandfield.studio') }
}

test('only POST from an admin session can publish', async (t) => {
  const { adminCookie, editorCookie } = await setup(t)

  const get = await callHandler(handler, { method: 'GET' })
  assert.equal(get.status, 405)

  const anonymous = await callHandler(handler, { method: 'POST', body: {} })
  assert.equal(anonymous.status, 401)
  assert.equal(anonymous.json.ok, false)

  const forged = await callHandler(handler, {
    method: 'POST',
    body: {},
    headers: { cookie: 'ff_admin_at=not-a-real-token' },
  })
  assert.equal(forged.status, 401)

  const editor = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: editorCookie } })
  assert.equal(editor.status, 403)
  assert.match(editor.json.error, /does not have admin access/)

  const crossSite = await callHandler(handler, {
    method: 'POST',
    body: {},
    headers: { cookie: adminCookie, 'sec-fetch-site': 'cross-site' },
  })
  assert.equal(crossSite.status, 403)
})

test('publishing without a deploy hook configured explains what is missing', async (t) => {
  const { fake, adminCookie } = await setup(t, { hook: '' })
  const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
  assert.equal(res.status, 503)
  assert.match(res.json.error, /VERCEL_DEPLOY_HOOK_URL/)
  assert.equal(fake.table('publish_runs').length, 0)

  const insecure = await setup(t, { hook: 'http://api.vercel.com/hook' })
  const res2 = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: insecure.adminCookie } })
  assert.equal(res2.status, 503)
})

test('publishing without a webhook secret is refused before a run is recorded', async (t) => {
  // Without VERCEL_WEBHOOK_SECRET no deployment event can be verified, so a
  // run would stay queued or building for ever.
  const { fake, adminCookie } = await setup(t, { webhookSecret: '' })
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 503)
    assert.match(res.json.error, /VERCEL_WEBHOOK_SECRET/)
    assert.equal(fake.table('publish_runs').length, 0)
    assert.equal(hook.calls.length, 0, 'the deploy hook must not fire when the result cannot be confirmed')
  } finally {
    hook.restore()
  }
})

test('a successful request records a queued run, calls the hook and reports queued (not success)', async (t) => {
  const { fake, adminCookie } = await setup(t)
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({ job: { id: 'job_1', state: 'PENDING' } }, 201))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 202)
    assert.equal(res.json.ok, true)
    assert.equal(res.json.run.status, 'queued')
    assert.match(res.json.message, /Publish requested/)
    assert.equal(hook.calls.length, 1)
    assert.equal(hook.calls[0].init.method, 'POST')

    const runs = fake.table('publish_runs')
    assert.equal(runs.length, 1)
    assert.equal(runs[0].id, res.json.run.id)
    assert.equal(runs[0].status, 'queued')
    assert.equal(runs[0].triggered_by, 'admin@formandfield.studio')
    assert.equal(runs[0].completed_at, null)
  } finally {
    hook.restore()
  }
})

test('a second publish is refused while one is still queued or building', async (t) => {
  const { fake, adminCookie } = await setup(t, { openRun: true })
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 409)
    assert.match(res.json.error, /already in progress/)
    assert.equal(hook.calls.length, 0, 'the deploy hook must not be triggered twice')
    assert.equal(fake.table('publish_runs').length, 1)
  } finally {
    hook.restore()
  }
})

test('a failing deploy hook marks the run failed and tells the admin the site was not rebuilt', async (t) => {
  const { fake, adminCookie } = await setup(t)
  const hook = stubFetch('https://api.vercel.com', () => new Response('nope', { status: 500 }))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 502)
    assert.equal(res.json.ok, false)
    assert.equal(res.json.run.status, 'failed')
    assert.match(res.json.error, /Deploy hook responded with 500/)

    const run = fake.table('publish_runs')[0]
    assert.equal(run.status, 'failed')
    assert.match(run.detail, /was not rebuilt/)
    assert.ok(run.completed_at)
  } finally {
    hook.restore()
  }
})

test('an unconfirmed deploy hook call stays pending instead of claiming the site was not rebuilt', async (t) => {
  const { fake, adminCookie } = await setup(t)
  const hook = stubFetch('https://api.vercel.com', () => {
    throw new Error('The operation was aborted due to timeout')
  })
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 202)
    assert.equal(res.json.ok, true)
    assert.equal(res.json.pending, true)
    assert.match(res.json.message, /did not confirm the deploy hook request/)
    assert.doesNotMatch(res.json.message, /was not rebuilt/)

    const run = fake.table('publish_runs')[0]
    assert.equal(run.status, 'queued', 'the run stays open for the webhook to complete')
    assert.equal(run.completed_at, null)
    assert.match(run.detail, /stays pending/)

    // While it is fresh, another publish is refused rather than queued twice.
    const again = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(again.status, 409)
  } finally {
    hook.restore()
  }
})

test('a stale queued run with no deployment is closed automatically so publishing is never blocked for ever', async (t) => {
  const old = new Date(Date.now() - 30 * 60 * 1000).toISOString()
  const { fake, adminCookie } = await setup(t, { openRun: { status: 'queued', deployment_id: '', created_at: old } })
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 202)
    assert.equal(res.json.run.status, 'queued')
    assert.equal(hook.calls.length, 1)

    const runs = fake.table('publish_runs')
    assert.equal(runs.length, 2)
    const abandoned = runs.find((r) => r.id === 'cccccccc-cccc-4ccc-8ccc-cccccccccccc')
    assert.equal(abandoned.status, 'failed')
    assert.match(abandoned.detail, /closed automatically/)
    assert.ok(abandoned.completed_at)
  } finally {
    hook.restore()
  }
})

test('a queued request that was never picked up can be cancelled, but a running build cannot', async (t) => {
  const queued = await setup(t, { openRun: { status: 'queued', deployment_id: '' } })
  const editor = await callHandler(handler, {
    method: 'POST',
    body: { action: 'cancel', runId: OPEN_RUN_ID },
    headers: { cookie: queued.editorCookie },
  })
  assert.equal(editor.status, 403)

  const res = await callHandler(handler, {
    method: 'POST',
    body: { action: 'cancel', runId: OPEN_RUN_ID },
    headers: { cookie: queued.adminCookie },
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.ok, true)
  assert.equal(res.json.run.status, 'failed')
  const run = queued.fake.table('publish_runs')[0]
  assert.equal(run.status, 'failed')
  assert.match(run.detail, /Cancelled before Vercel confirmed a build/)
  assert.ok(run.completed_at)

  // Nothing open any more: cancelling again explains there is nothing to cancel.
  const none = await callHandler(handler, {
    method: 'POST',
    body: { action: 'cancel', runId: OPEN_RUN_ID },
    headers: { cookie: queued.adminCookie },
  })
  assert.equal(none.status, 409)
  assert.match(none.json.error, /no pending publish request/)

  // A deployment Vercel is already building is not cancelled from the CMS.
  const building = await setup(t, { openRun: true })
  const refused = await callHandler(handler, {
    method: 'POST',
    body: { action: 'cancel', runId: OPEN_RUN_ID },
    headers: { cookie: building.adminCookie },
  })
  assert.equal(refused.status, 409)
  assert.match(refused.json.error, /already building/)
  assert.equal(building.fake.table('publish_runs')[0].status, 'building')

  // A fresh building run is also not closed by the automatic stale-run cleanup.
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const again = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: building.adminCookie } })
    assert.equal(again.status, 409)
    assert.equal(building.fake.table('publish_runs').length, 1)
    assert.equal(hook.calls.length, 0)
  } finally {
    hook.restore()
  }
})

test('cancel is bound to the run the confirmation was shown for', async (t) => {
  const { fake, adminCookie } = await setup(t, { openRun: { status: 'queued', deployment_id: '' } })

  for (const body of [
    { action: 'cancel' },
    { action: 'cancel', runId: '' },
    { action: 'cancel', runId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' },
  ]) {
    const res = await callHandler(handler, { method: 'POST', body, headers: { cookie: adminCookie } })
    assert.equal(res.status, 409)
    assert.equal(res.json.code, 'run_changed')
    assert.match(res.json.error, /changed since this screen loaded/)
    const run = fake.table('publish_runs')[0]
    assert.equal(run.status, 'queued', 'a stale confirmation must not close the open run')
    assert.equal(run.completed_at, null)
  }
})

test('a building run whose webhook outcome never arrives can be closed once stale, and never blocks publishing', async (t) => {
  const old = new Date(Date.now() - 90 * 60 * 1000).toISOString()

  // Manual cancel of the stale run closes it as failed (never succeeded), so
  // old media stays queued for cleanup.
  const cancelled = await setup(t, {
    openRun: { status: 'building', deployment_id: 'dpl_open', created_at: old, updated_at: old },
  })
  const res = await callHandler(handler, {
    method: 'POST',
    body: { action: 'cancel', runId: OPEN_RUN_ID },
    headers: { cookie: cancelled.adminCookie },
  })
  assert.equal(res.status, 200)
  assert.equal(res.json.run.status, 'failed')
  const closed = cancelled.fake.table('publish_runs')[0]
  assert.equal(closed.status, 'failed')
  assert.match(closed.detail, /stopped reporting/)
  assert.ok(closed.completed_at)

  // The next publish also closes a stale building run automatically and starts
  // a fresh queued run instead of refusing for ever.
  const auto = await setup(t, {
    openRun: { status: 'building', deployment_id: 'dpl_open', created_at: old, updated_at: old },
  })
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const next = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: auto.adminCookie } })
    assert.equal(next.status, 202)
    assert.equal(next.json.run.status, 'queued')
    assert.equal(hook.calls.length, 1)
    const runs = auto.fake.table('publish_runs')
    assert.equal(runs.length, 2)
    const abandoned = runs.find((r) => r.id === OPEN_RUN_ID)
    assert.equal(abandoned.status, 'failed')
    assert.match(abandoned.detail, /stopped reporting/)
    assert.ok(abandoned.completed_at)
  } finally {
    hook.restore()
  }
})

test('if the publish run cannot be recorded the hook is never triggered', async (t) => {
  const { fake, adminCookie } = await setup(t)
  fake.fail('publish_runs', { method: 'POST', status: 500 })
  const hook = stubFetch('https://api.vercel.com', () => jsonResponse({}, 201))
  try {
    const res = await callHandler(handler, { method: 'POST', body: {}, headers: { cookie: adminCookie } })
    assert.equal(res.status, 503)
    assert.match(res.json.error, /Could not record the publish request/)
    assert.equal(hook.calls.length, 0)
  } finally {
    hook.restore()
  }
})
