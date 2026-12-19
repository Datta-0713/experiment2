// POST /api/publish — admin only. Records a queued publish run and triggers the
// Vercel Deploy Hook. The run only becomes "building", "succeeded" or "failed"
// from verified deployment webhooks (api/webhooks/vercel.js), never from the
// button press itself.
//
// POST /api/publish with { "action": "cancel", "runId": "<id>" } closes the run
// the admin confirmed, provided it is still the newest open run and Vercel is
// not actively building it. Abandoned runs (a queued request Vercel never
// picked up, or a build whose webhook outcome never arrived) are also closed
// automatically once they are stale, so publishing can never be blocked for
// ever.
import { readJson, sendJson, isSameOrigin } from '../server/lib/http.js'
import { requireAdmin } from '../server/lib/session.js'
import { sbSelect, sbInsert, sbUpdate } from '../server/lib/supabase.js'

export const config = { api: { bodyParser: true } }

// A queued run with no deployment recorded after this long was never picked up
// by Vercel (the hook call failed or was lost); the next publish closes it.
export const STALE_QUEUED_MS = 10 * 60 * 1000
// A building run normally ends with a deployment.promoted / deployment.error
// webhook. If that webhook was never delivered the run would block publishing
// for ever, so after this long without any update it is treated as abandoned.
// It is closed as failed, never succeeded, so old media stays queued.
export const STALE_BUILDING_MS = 60 * 60 * 1000
const OPEN_FILTER = 'status=in.(queued,building)'
const enc = encodeURIComponent

async function markRun(env, id, patch) {
  try {
    const rows = await sbUpdate(env, `publish_runs?id=eq.${enc(id)}&${OPEN_FILTER}`, patch)
    return Array.isArray(rows) && rows.length > 0
  } catch (err) {
    console.error('publish: could not update run', err?.message || err)
    return false
  }
}

export function isStaleQueuedRun(run, nowMs = Date.now()) {
  if (run?.status !== 'queued' || run.deployment_id) return false
  const created = Date.parse(run.created_at || '')
  return Number.isFinite(created) && nowMs - created > STALE_QUEUED_MS
}

/** Latest update time of a run (webhook transitions bump updated_at). */
function runUpdatedAt(run) {
  const updated = Date.parse(run?.updated_at || '')
  if (Number.isFinite(updated)) return updated
  const created = Date.parse(run?.created_at || '')
  return Number.isFinite(created) ? created : NaN
}

export function isStaleBuildingRun(run, nowMs = Date.now()) {
  if (run?.status !== 'building') return false
  const updated = runUpdatedAt(run)
  return Number.isFinite(updated) && nowMs - updated > STALE_BUILDING_MS
}

const STALE_BUILDING_DETAIL =
  'Vercel stopped reporting on this deployment, so the run was closed automatically. The live state is unconfirmed; old media stays queued until a verified publish succeeds.'

async function cancelQueuedRun(res, env, requestedId) {
  let open
  try {
    open = await sbSelect(env, `publish_runs?${OPEN_FILTER}&select=*&order=created_at.desc&limit=1`)
  } catch {
    return sendJson(res, 503, { ok: false, error: 'Could not check publish status. Please try again.' })
  }
  const run = Array.isArray(open) ? open[0] : null
  if (!run) {
    return sendJson(res, 409, { ok: false, error: 'There is no pending publish request to cancel.' })
  }
  // Bind the cancel to the run the confirmation was shown for: if a newer run
  // has opened since (for example a second click or another admin), refuse
  // rather than closing a request the admin never saw.
  if (!requestedId || requestedId !== run.id) {
    return sendJson(res, 409, {
      ok: false,
      code: 'run_changed',
      error:
        'The pending publish request has changed since this screen loaded. Reload the screen and check the latest state before cancelling.',
    })
  }
  const staleBuilding = run.status === 'building' && isStaleBuildingRun(run)
  if (run.status === 'building' && !staleBuilding) {
    return sendJson(res, 409, {
      ok: false,
      error: 'Vercel is already building this deployment. Wait for it to finish instead of cancelling it.',
    })
  }
  const detail = staleBuilding
    ? STALE_BUILDING_DETAIL
    : 'Cancelled before Vercel confirmed a build. If Vercel already received the request, a deployment may still finish; old media stays queued until a verified publish succeeds.'
  const updated = await markRun(env, run.id, {
    status: 'failed',
    detail,
    completed_at: new Date().toISOString(),
  })
  if (!updated) {
    return sendJson(res, 503, { ok: false, error: 'Could not cancel the publish request. Please try again.' })
  }
  return sendJson(res, 200, {
    ok: true,
    run: { ...run, status: 'failed', detail },
    message: 'Publish request cancelled. You can start a new publish now.',
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' })
  }
  const env = process.env
  if (!isSameOrigin(req, env)) return sendJson(res, 403, { ok: false, error: 'Request origin not allowed.' })

  let user
  try {
    user = await requireAdmin(req, res, env)
  } catch (err) {
    return sendJson(res, err.status || 401, { ok: false, error: err.message || 'Please sign in again.' })
  }

  let body
  try {
    body = await readJson(req, { maxBytes: 16 * 1024 })
  } catch (err) {
    return sendJson(res, err.status || 400, { ok: false, error: err.message || 'Invalid request body.' })
  }
  if (body.action === 'cancel') return cancelQueuedRun(res, env, String(body.runId || ''))

  const hook = String(env.VERCEL_DEPLOY_HOOK_URL || '').trim()
  if (!hook || !/^https:\/\//i.test(hook)) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Publishing is not configured yet. Add VERCEL_DEPLOY_HOOK_URL to the Vercel environment and redeploy.',
    })
  }
  // Without the webhook secret no deployment event can be verified, so a run
  // started here could never be confirmed as succeeded or failed.
  if (!String(env.VERCEL_WEBHOOK_SECRET || '').trim()) {
    return sendJson(res, 503, {
      ok: false,
      error:
        'Publishing is not configured yet. Add VERCEL_WEBHOOK_SECRET to the Vercel environment and redeploy so the CMS can confirm when a build succeeds.',
    })
  }

  let open
  try {
    open = await sbSelect(env, `publish_runs?${OPEN_FILTER}&select=*&order=created_at.desc&limit=20`)
  } catch (err) {
    return sendJson(res, 503, { ok: false, error: 'Could not check publish status. Please try again.' })
  }
  // Close abandoned requests (hook failed or was lost and Vercel never
  // reported a deployment, or a build whose webhook outcome never arrived) so
  // they cannot block publishing indefinitely. A recent queued run or a build
  // that is still reporting in refuses a second publish.
  const nowMs = Date.now()
  for (const run of Array.isArray(open) ? open : []) {
    const staleQueued = isStaleQueuedRun(run, nowMs)
    const staleBuilding = isStaleBuildingRun(run, nowMs)
    if (!staleQueued && !staleBuilding) {
      return sendJson(res, 409, {
        ok: false,
        error: 'A publish is already in progress. Wait for it to finish before starting another.',
      })
    }
    await markRun(env, run.id, {
      status: 'failed',
      detail: staleBuilding
        ? STALE_BUILDING_DETAIL
        : 'No deployment was reported by Vercel for this request, so it was closed automatically.',
      completed_at: new Date(nowMs).toISOString(),
    })
  }

  const now = new Date().toISOString()
  let run
  try {
    const rows = await sbInsert(env, 'publish_runs', {
      status: 'queued',
      triggered_by: user.email || user.id,
      detail: 'Deploy hook requested; waiting for Vercel to pick up the build.',
    })
    run = Array.isArray(rows) ? rows[0] : null
    if (!run?.id) throw new Error('Supabase did not return the publish run')
  } catch (err) {
    console.error('publish: could not record run', err?.message || err)
    return sendJson(res, 503, { ok: false, error: 'Could not record the publish request. Please try again.' })
  }

  try {
    const hookRes = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(10000) })
    if (!hookRes.ok) {
      // Vercel explicitly refused the request, so no build was queued.
      const detail = `Deploy hook responded with ${hookRes.status}. The website was not rebuilt.`
      await markRun(env, run.id, { status: 'failed', detail, completed_at: new Date().toISOString() })
      return sendJson(res, 502, { ok: false, error: detail, run: { ...run, status: 'failed', detail } })
    }
  } catch (err) {
    // The request may have reached Vercel before the connection failed or
    // timed out. That is not a confirmed failure: keep the run queued so a
    // deployment webhook can still complete it, and let the admin cancel the
    // request (or the stale-run cleanup close it) if no build ever starts.
    console.error('publish: deploy hook outcome unknown', err?.message || err)
    const detail =
      'Vercel did not confirm the deploy hook request in time. It stays pending: this screen updates if a deployment reports back, otherwise cancel the request and try again.'
    await markRun(env, run.id, { detail })
    return sendJson(res, 202, {
      ok: true,
      pending: true,
      run: { ...run, status: 'queued', detail },
      message: detail,
    })
  }

  return sendJson(res, 202, {
    ok: true,
    run: { ...run, status: 'queued', updated_at: now },
    message: 'Publish requested. Vercel is starting a new build; this page updates when the deployment reports back.',
  })
}
