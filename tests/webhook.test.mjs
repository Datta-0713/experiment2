// Vercel deployment webhook: signatures are verified before anything is
// trusted, the production deployment's created event links the newest open
// publish run to that deployment, only promotion to production marks it
// succeeded, and only a succeeded run triggers media cleanup.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import handler from '../api/webhooks/vercel.js'
import {
  signVercelBody,
  verifyVercelSignature,
  deploymentEventState,
  applyDeploymentEvent,
} from '../server/lib/webhook.js'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { seedTables, applyEnv, jsonResponse } from './helpers/fixtures.mjs'
import { callHandler } from './helpers/mock-http.mjs'

const SECRET = 'whsec_test_secret'

function signed(raw, secret = SECRET) {
  return { 'x-vercel-signature': signVercelBody(raw, secret), 'content-type': 'application/json' }
}

// Production deployment events carry target: "production" (previews have
// target: null), which is how the webhook tells them apart.
function event(type, deployment = { id: 'dpl_1', url: 'form-and-field-abc.vercel.app', target: 'production' }) {
  return { type, payload: { deployment } }
}

test('signVercelSignature verifies HMAC-SHA1 hex digests in constant time', () => {
  const raw = Buffer.from('{"type":"deployment.ready"}')
  const sig = signVercelBody(raw, SECRET)
  assert.equal(sig, crypto.createHmac('sha1', SECRET).update(raw).digest('hex'))
  assert.equal(verifyVercelSignature(raw, sig, SECRET), true)
  assert.equal(verifyVercelSignature(raw, sig.toUpperCase(), SECRET), true)
  assert.equal(verifyVercelSignature(raw, `${sig}0`, SECRET), false)
  assert.equal(verifyVercelSignature(raw, sig, 'other-secret'), false)
  assert.equal(verifyVercelSignature(raw, '', SECRET), false)
  assert.equal(verifyVercelSignature(raw, sig, ''), false)
  assert.equal(verifyVercelSignature(Buffer.from('{"type":"deployment.error"}'), sig, SECRET), false)
})

test('deployment events map to publish-run states and stages', () => {
  const created = deploymentEventState(event('deployment.created'))
  assert.equal(created.state, 'building')
  assert.equal(created.stage, 'created')

  // A finished build is not live yet: the production deployment still has to
  // be promoted. These events keep the run "building".
  for (const type of ['deployment.ready', 'deployment.succeeded']) {
    const mapped = deploymentEventState(event(type))
    assert.equal(mapped.state, 'building', type)
    assert.equal(mapped.stage, 'built', type)
  }

  // Only promotion makes the run succeed.
  const promoted = deploymentEventState(event('deployment.promoted'))
  assert.equal(promoted.state, 'succeeded')
  assert.equal(promoted.stage, 'promoted')

  assert.equal(deploymentEventState(event('deployment.error')).state, 'failed')
  assert.equal(deploymentEventState(event('deployment.canceled')).state, 'failed')
  assert.equal(deploymentEventState({ type: 'project.created' }).state, null)
  assert.equal(deploymentEventState(null).state, null)

  const mapped = deploymentEventState({
    type: 'deployment.promoted',
    payload: { deployment: { uid: 'dpl_9', url: 'x.vercel.app' }, project: { id: 'prj_1' } },
  })
  assert.equal(mapped.deploymentId, 'dpl_9')
  assert.equal(mapped.deploymentUrl, 'https://x.vercel.app')
  assert.equal(mapped.target, '')
  assert.equal(mapped.projectId, 'prj_1')

  // The flat payload shape (deploymentId / url / target / projectId) is read too.
  const flat = deploymentEventState({
    type: 'deployment.created',
    payload: { deploymentId: 'dpl_flat', url: 'https://flat.vercel.app', target: null, projectId: 'prj_2' },
  })
  assert.equal(flat.state, 'building')
  assert.equal(flat.deploymentId, 'dpl_flat')
  assert.equal(flat.deploymentUrl, 'https://flat.vercel.app')
  assert.equal(flat.target, '', 'a null target means a preview deployment')
  assert.equal(flat.projectId, 'prj_2')

  // The deployment's own creation time is read (ms, or seconds in older
  // payloads); events without it have no usable time (NaN).
  const timed = deploymentEventState(event('deployment.promoted', { id: 'dpl_t', createdAt: 1766000000000 }))
  assert.equal(timed.deploymentCreatedAt, 1766000000000)
  const seconds = deploymentEventState(event('deployment.promoted', { id: 'dpl_s', createdAt: 1766000000 }))
  assert.equal(seconds.deploymentCreatedAt, 1766000000000)
  assert.ok(Number.isNaN(deploymentEventState(event('deployment.promoted')).deploymentCreatedAt))
})

async function withOpenRun(t, { status = 'queued', deploymentId = '' } = {}) {
  const tables = seedTables()
  tables.publish_runs.push({
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    status,
    triggered_by: 'admin@formandfield.studio',
    detail: '',
    deployment_id: deploymentId,
    deployment_url: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    completed_at: null,
  })
  const fake = await startFakeSupabase({ tables })
  t.after(() => fake.close())
  const run = () => fake.table('publish_runs').find((r) => r.id === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  return { fake, run }
}

const noCleanup = { cleanupImpl: async () => assert.fail('no cleanup may run here') }

test('a created event moves the open run to building and records the deployment', async (t) => {
  const { fake, run } = await withOpenRun(t)
  const result = await applyDeploymentEvent(fake.env, event('deployment.created'), noCleanup)
  assert.equal(result.handled, true)
  assert.equal(result.status, 'building')
  assert.equal(run().status, 'building')
  assert.equal(run().deployment_id, 'dpl_1')
  assert.equal(run().deployment_url, 'https://form-and-field-abc.vercel.app')
  assert.equal(run().completed_at, null)

  // A different deployment turning up while this one is building is ignored.
  const other = await applyDeploymentEvent(
    fake.env,
    event('deployment.created', { id: 'dpl_other', url: 'other.vercel.app' }),
    noCleanup,
  )
  assert.equal(other.handled, false)
  assert.match(other.reason, /different deployment/)
  assert.equal(run().deployment_id, 'dpl_1')
})

test('a finished build stays building until the deployment is promoted, and only promotion runs cleanup', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  const calls = []

  // deployment.ready / deployment.succeeded: build done, promotion pending.
  for (const type of ['deployment.ready', 'deployment.succeeded']) {
    const built = await applyDeploymentEvent(fake.env, event(type), noCleanup)
    assert.equal(built.handled, true, type)
    assert.equal(built.status, 'building', type)
    assert.equal(run().status, 'building', `${type} must not close the run`)
    assert.equal(run().completed_at, null)
    assert.match(run().detail, /promoted to production/)
  }

  // deployment.promoted: now the deployment serves production traffic.
  const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'), {
    cleanupImpl: async (env, opts) => {
      calls.push(opts.runId)
      return { deleted: 0, kept: 0, pending: 0 }
    },
  })
  assert.equal(result.handled, true)
  assert.equal(result.status, 'succeeded')
  assert.deepEqual(calls, ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'])
  assert.equal(run().status, 'succeeded')
  assert.equal(run().detail, 'Deployment is live.')
  assert.ok(run().completed_at)

  // A duplicate promoted delivery does nothing: the run is closed.
  const again = await applyDeploymentEvent(fake.env, event('deployment.promoted'), noCleanup)
  assert.equal(again.handled, false)
})

test('a failed cleanup is reported but does not undo the succeeded run', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'), {
    cleanupImpl: async () => {
      throw new Error('storage unavailable')
    },
  })
  assert.equal(result.handled, true)
  assert.equal(result.status, 'succeeded')
  assert.match(result.cleanup.error, /storage unavailable/)
  assert.equal(run().status, 'succeeded')
})

test('an error event marks the run failed and never touches media', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  const result = await applyDeploymentEvent(fake.env, event('deployment.error'), noCleanup)
  assert.equal(result.handled, true)
  assert.equal(result.status, 'failed')
  assert.equal(run().status, 'failed')
  assert.match(run().detail, /previous deployment is still live/)
  assert.ok(run().completed_at)

  // A build that failed after finishing could not be promoted afterwards.
  const { fake: fake2, run: run2 } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  await applyDeploymentEvent(fake2.env, event('deployment.succeeded'), noCleanup)
  await applyDeploymentEvent(fake2.env, event('deployment.error'), noCleanup)
  assert.equal(run2().status, 'failed')
})

test('preview, staging, other-project and other-deployment events never move a publish run', async (t) => {
  const { fake, run } = await withOpenRun(t)
  const env = { ...fake.env, VERCEL_DEPLOY_HOOK_URL: 'https://api.vercel.com/v1/integrations/deploy/prj_ours/hook' }

  // A preview deployment finishing while our run is still queued is ignored.
  const preview = await applyDeploymentEvent(
    env,
    event('deployment.created', { id: 'dpl_preview', url: 'feat-x.vercel.app', target: null }),
    noCleanup,
  )
  assert.equal(preview.handled, false)
  assert.match(preview.reason, /not for a production deployment/)
  const staging = await applyDeploymentEvent(
    env,
    event('deployment.created', { id: 'dpl_stage', url: 'stage.vercel.app', target: 'staging' }),
    noCleanup,
  )
  assert.equal(staging.handled, false)
  assert.equal(run().status, 'queued')
  assert.equal(run().deployment_id, '')

  // A production event for a different Vercel project is ignored when the
  // deploy hook tells us which project this site belongs to.
  const otherProject = await applyDeploymentEvent(
    env,
    {
      type: 'deployment.created',
      payload: { deployment: { id: 'dpl_x', target: 'production' }, project: { id: 'prj_other' } },
    },
    noCleanup,
  )
  assert.equal(otherProject.handled, false)
  assert.match(otherProject.reason, /different Vercel project/)
  assert.equal(run().status, 'queued')

  // Our production deployment is picked up...
  const ours = await applyDeploymentEvent(
    env,
    {
      type: 'deployment.created',
      payload: {
        deployment: { id: 'dpl_ours', url: 'ours.vercel.app', target: 'production' },
        project: { id: 'prj_ours' },
      },
    },
    noCleanup,
  )
  assert.equal(ours.handled, true)
  assert.equal(run().deployment_id, 'dpl_ours')

  // ...and from then on only that deployment can complete the run.
  const otherDeployment = await applyDeploymentEvent(
    env,
    {
      type: 'deployment.promoted',
      payload: {
        deployment: { id: 'dpl_other', url: 'other.vercel.app', target: 'production' },
        project: { id: 'prj_ours' },
      },
    },
    noCleanup,
  )
  assert.equal(otherDeployment.handled, false)
  assert.match(otherDeployment.reason, /different deployment/)
  const noId = await applyDeploymentEvent(
    env,
    { type: 'deployment.promoted', payload: { target: 'production' } },
    noCleanup,
  )
  assert.equal(noId.handled, false)
  assert.equal(run().status, 'building')
  assert.equal(run().deployment_id, 'dpl_ours')
})

test('a completion event for some other deployment cannot claim a newer unbound run', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'queued' })
  // An old production build finishing after a new publish was requested.
  for (const type of ['deployment.promoted', 'deployment.succeeded', 'deployment.ready', 'deployment.error']) {
    const result = await applyDeploymentEvent(
      fake.env,
      event(type, { id: 'dpl_old', url: 'old.vercel.app', target: 'production' }),
      noCleanup,
    )
    assert.equal(result.handled, false, type)
    assert.match(result.reason, /not linked to this deployment/, type)
  }
  assert.equal(run().status, 'queued')
  assert.equal(run().deployment_id, '')
  assert.equal(run().completed_at, null)

  // Only the created event of a production deployment may bind the run.
  const missingId = await applyDeploymentEvent(
    fake.env,
    { type: 'deployment.created', payload: { target: 'production' } },
    noCleanup,
  )
  assert.equal(missingId.handled, false)
  assert.match(missingId.reason, /does not identify a deployment/)
  assert.equal(run().deployment_id, '')
})

test('once another handler changes the run, a late event does not report success or start cleanup', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  // The handler reads a snapshot where the run is still building. Before its
  // conditional PATCH reaches the database, the run is already finished (by a
  // duplicate delivery or a concurrent failure), so the PATCH matches no row.
  for (const finalStatus of ['succeeded', 'failed']) {
    run().status = 'building'
    run().completed_at = null
    const fetchImpl = async (url, init = {}) => {
      if (init.method === 'PATCH' && String(url).includes('/rest/v1/publish_runs')) {
        await fetch(`${fake.url}/rest/v1/publish_runs?id=eq.${run().id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
          body: JSON.stringify({ status: finalStatus, completed_at: new Date().toISOString() }),
        })
      }
      return fetch(url, init)
    }
    const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'), { fetchImpl, ...noCleanup })
    assert.equal(result.handled, false, finalStatus)
    assert.match(result.reason, /changed while this event was being applied/)
    assert.equal(run().status, finalStatus)
    assert.ok(run().completed_at, 'the other handler’s completion time is kept')
  }
})

test('cleanup after a successful deployment only removes files retired before the run was requested', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  const runCreated = new Date()
  run().created_at = runCreated.toISOString()
  const before = new Date(runCreated.getTime() - 60_000).toISOString()
  const after = new Date(runCreated.getTime() + 60_000).toISOString()

  for (const [id, key, at] of [
    ['11111111-1111-4111-8111-111111111111', 'photo-retired-before', before],
    ['22222222-2222-4222-8222-222222222222', 'photo-retired-during', after],
  ]) {
    const storagePath = `uploads/${key}/old.png`
    fake.state.storage.set(storagePath, Buffer.from('old'))
    fake.table('media_retirements').push({
      id,
      asset_key: key,
      old_path: storagePath,
      old_url: `${fake.url}/storage/v1/object/public/media/${storagePath}`,
      reason: 'replaced',
      status: 'pending',
      detail: JSON.stringify({ paths: [storagePath] }),
      created_at: at,
    })
  }

  // Real cleanup against the fake database, triggered by the promotion.
  const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'))
  assert.equal(result.status, 'succeeded')
  assert.equal(result.cleanup.deleted, 1)

  const retiredBefore = fake.table('media_retirements').find((r) => r.asset_key === 'photo-retired-before')
  const retiredDuring = fake.table('media_retirements').find((r) => r.asset_key === 'photo-retired-during')
  assert.equal(retiredBefore.status, 'deleted')
  assert.equal(retiredDuring.status, 'pending', 'a replacement queued while the build ran waits for a newer publish')
  assert.equal(fake.state.storage.has('uploads/photo-retired-before/old.png'), false)
  assert.equal(
    fake.state.storage.has('uploads/photo-retired-during/old.png'),
    true,
    'the deployment that just went live may still serve this file',
  )
})

test('a promotion that overtakes its created event still completes the run once', async (t) => {
  const { fake, run } = await withOpenRun(t)
  const runCreated = Date.parse(run().created_at)
  const production = { id: 'dpl_fast', url: 'fast.vercel.app', target: 'production', createdAt: runCreated + 4000 }

  // An older production deployment promoted late (a rollback, a previous
  // build) never claims a newer publish request.
  const old = await applyDeploymentEvent(
    fake.env,
    event('deployment.promoted', { ...production, id: 'dpl_old', createdAt: runCreated - 10 * 60 * 1000 }),
    noCleanup,
  )
  assert.equal(old.handled, false)
  assert.equal(run().status, 'queued')

  // A deployment with no creation time cannot prove it belongs to this request.
  const noTime = { id: production.id, url: production.url, target: production.target }
  const unknown = await applyDeploymentEvent(fake.env, event('deployment.promoted', noTime), noCleanup)
  assert.equal(unknown.handled, false)
  assert.equal(run().status, 'queued')

  // A preview promotion never claims a run.
  const preview = await applyDeploymentEvent(
    fake.env,
    event('deployment.promoted', { ...production, target: null }),
    noCleanup,
  )
  assert.equal(preview.handled, false)
  assert.equal(run().status, 'queued')
  assert.equal(run().deployment_id, '')

  // Out-of-order pair: deployment.promoted arrives first, deployment.created
  // only afterwards. The promotion claims the run and cleanup runs once.
  let cleanups = 0
  const promoted = await applyDeploymentEvent(fake.env, event('deployment.promoted', production), {
    cleanupImpl: async () => {
      cleanups += 1
      return { deleted: 1, kept: 0, pending: 0, results: [] }
    },
  })
  assert.equal(promoted.handled, true)
  assert.equal(promoted.status, 'succeeded')
  assert.equal(cleanups, 1)
  assert.equal(run().status, 'succeeded')
  assert.equal(run().deployment_id, 'dpl_fast')
  assert.ok(run().completed_at)

  // The late created event finds no open run and changes nothing; cleanup
  // does not run a second time.
  const late = await applyDeploymentEvent(fake.env, event('deployment.created', production), {
    cleanupImpl: async () => assert.fail('cleanup must not run twice'),
  })
  assert.equal(late.handled, false)
  assert.equal(run().status, 'succeeded')
  assert.equal(cleanups, 1)
})

test('events are ignored when there is no open publish run', async (t) => {
  const fake = await startFakeSupabase({ tables: seedTables() })
  t.after(() => fake.close())
  const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'), noCleanup)
  assert.deepEqual(result, { handled: false, reason: 'No queued or building publish run to update.' })

  // A finished run is left untouched by a later event.
  fake.table('publish_runs').push({
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    status: 'succeeded',
    detail: 'Deployment is live.',
    created_at: new Date().toISOString(),
  })
  const again = await applyDeploymentEvent(fake.env, event('deployment.error'), noCleanup)
  assert.equal(again.handled, false)
  assert.equal(fake.table('publish_runs')[0].status, 'succeeded')
})

test('the webhook handler rejects bad signatures and missing secrets before doing any work', async (t) => {
  const { fake, run } = await withOpenRun(t)
  const createdRaw = Buffer.from(JSON.stringify(event('deployment.created')))
  const promotedRaw = Buffer.from(JSON.stringify(event('deployment.promoted')))
  const restore = applyEnv({ ...fake.env, VERCEL_WEBHOOK_SECRET: SECRET })
  t.after(restore)

  const get = await callHandler(handler, { method: 'GET' })
  assert.equal(get.status, 405)

  const forged = await callHandler(handler, {
    method: 'POST',
    body: createdRaw,
    headers: signed(createdRaw, 'wrong-secret'),
  })
  assert.equal(forged.status, 401)
  assert.equal(run().status, 'queued', 'unverified events change nothing')

  const unsigned = await callHandler(handler, {
    method: 'POST',
    body: createdRaw,
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(unsigned.status, 401)

  // Correctly signed but malformed JSON: 400, still nothing changed.
  const badRaw = Buffer.from('not json at all')
  const badJson = await callHandler(handler, { method: 'POST', body: badRaw, headers: signed(badRaw) })
  assert.equal(badJson.status, 400)
  assert.equal(run().status, 'queued')

  // A promotion for a deployment this run never saw is not trusted.
  const early = await callHandler(handler, { method: 'POST', body: promotedRaw, headers: signed(promotedRaw) })
  assert.equal(early.status, 200)
  assert.equal(early.json.handled, false)
  assert.equal(run().status, 'queued')

  const restoreNoSecret = applyEnv({ VERCEL_WEBHOOK_SECRET: '' })
  const noSecret = await callHandler(handler, { method: 'POST', body: createdRaw, headers: signed(createdRaw) })
  restoreNoSecret()
  assert.equal(noSecret.status, 503)

  // Genuine signed events are accepted and applied against the fake database.
  const created = await callHandler(handler, { method: 'POST', body: createdRaw, headers: signed(createdRaw) })
  assert.equal(created.status, 200)
  assert.equal(created.json.ok, true)
  assert.equal(run().status, 'building')

  const builtRaw = Buffer.from(JSON.stringify(event('deployment.succeeded')))
  const built = await callHandler(handler, { method: 'POST', body: builtRaw, headers: signed(builtRaw) })
  assert.equal(built.status, 200)
  assert.equal(run().status, 'building', 'a finished build is not live until promoted')

  const promoted = await callHandler(handler, { method: 'POST', body: promotedRaw, headers: signed(promotedRaw) })
  assert.equal(promoted.status, 200)
  assert.equal(promoted.json.status, 'succeeded')
  assert.equal(run().status, 'succeeded')
})

test('stubbed cleanup is not needed when no retirements exist', async (t) => {
  const { fake, run } = await withOpenRun(t, { status: 'building', deploymentId: 'dpl_1' })
  // Uses the real processMediaRetirements against the fake Supabase (no rows).
  const result = await applyDeploymentEvent(fake.env, event('deployment.promoted'))
  assert.equal(result.status, 'succeeded')
  assert.deepEqual(result.cleanup, { deleted: 0, kept: 0, pending: 0, results: [] })
  assert.equal(run().status, 'succeeded')
})

test('jsonResponse helper is a plain fetch Response', async () => {
  const res = jsonResponse({ ok: true }, 202)
  assert.equal(res.status, 202)
  assert.deepEqual(await res.json(), { ok: true })
})
