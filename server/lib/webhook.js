// Vercel deployment webhook verification and publish-run state transitions.
//
// A publish run moves queued → building when Vercel reports the production
// deployment being created, and only becomes succeeded when that deployment is
// promoted to production (deployment.promoted). A finished build that is not
// promoted yet keeps the run open, so media cleanup never starts early. Failed
// or canceled deployments close the run as failed and never delete anything.
//
// Vercel does not guarantee webhook delivery order. When deployment.promoted
// arrives before deployment.created, the promotion may claim an unlinked run
// itself — but only if it is for a production deployment whose own creation
// time (deployment.createdAt) is not earlier than the publish request.
import crypto from 'node:crypto'
import { sbSelect, sbUpdate } from './supabase.js'
import { processMediaRetirements } from './cleanup.js'

/** Vercel signs webhook bodies with HMAC-SHA1 and sends the hex digest in x-vercel-signature. */
export function signVercelBody(rawBody, secret) {
  return crypto.createHmac('sha1', secret).update(rawBody).digest('hex')
}

export function verifyVercelSignature(rawBody, signature, secret) {
  if (!secret || !signature) return false
  const expected = Buffer.from(signVercelBody(rawBody, secret), 'utf8')
  const given = Buffer.from(String(signature).trim().toLowerCase(), 'utf8')
  if (expected.length !== given.length) return false
  try {
    return crypto.timingSafeEqual(expected, given)
  } catch {
    return false
  }
}

/**
 * Project id (prj_…) embedded in a Vercel Deploy Hook URL, or '' when the URL
 * does not have the usual shape. Used to ignore signed events from other
 * projects in the same Vercel account.
 */
export function projectIdFromDeployHook(hookUrl) {
  const match = /\/deploy\/(prj_[A-Za-z0-9]+)\//.exec(String(hookUrl || ''))
  return match ? match[1] : ''
}

/**
 * Map a Vercel webhook event to the publish-run state it implies. Vercel has
 * shipped two payload shapes (nested `deployment` / `project` objects and flat
 * `deploymentId` / `target` / `projectId` fields), so both are read.
 *
 * `stage` says which event it was:
 *   created  → the build was queued; this is the only event that may link a run
 *              to a deployment
 *   built    → the build finished, but the deployment does not serve production
 *              traffic until it is promoted: the run stays "building"
 *   promoted → the production deployment is live: the run may succeed
 *   failed   → error or cancel
 */
export function deploymentEventState(event) {
  const type = String(event?.type || '')
  const payload = event?.payload || {}
  const deployment = payload.deployment || {}
  const deploymentId = String(deployment.id || deployment.uid || payload.deploymentId || '')
  const rawUrl = deployment.url || payload.url || ''
  const deploymentUrl = rawUrl ? `https://${String(rawUrl).replace(/^https?:\/\//, '')}` : ''
  // "production", "staging" or "" when the deployment is a preview (target is
  // null) or the payload does not say.
  const rawTarget = deployment.target !== undefined ? deployment.target : payload.target
  const target = rawTarget == null ? '' : String(rawTarget).toLowerCase()
  const projectId = String(payload.project?.id || deployment.projectId || payload.projectId || '')
  // The deployment's own creation time (epoch ms, or seconds in older
  // payloads). Never the event time: a late-delivered event for an old
  // deployment must not look new.
  const rawCreated = Number(deployment.createdAt)
  const deploymentCreatedAt =
    Number.isFinite(rawCreated) && rawCreated > 0 ? (rawCreated < 1e12 ? rawCreated * 1000 : rawCreated) : NaN
  const base = { deploymentId, deploymentUrl, target, projectId, type, deploymentCreatedAt }
  if (type === 'deployment.created') return { state: 'building', stage: 'created', ...base }
  if (type === 'deployment.ready' || type === 'deployment.succeeded')
    return { state: 'building', stage: 'built', ...base }
  if (type === 'deployment.promoted') return { state: 'succeeded', stage: 'promoted', ...base }
  if (type === 'deployment.error' || type === 'deployment.canceled')
    return { state: 'failed', stage: 'failed', ...base }
  return { state: null, stage: '', ...base }
}

const enc = encodeURIComponent

/** Conditional update that reports whether this call actually changed the row. */
async function transition(env, filter, patch, fetchImpl) {
  const rows = await sbUpdate(env, filter, patch, { fetchImpl })
  return Array.isArray(rows) && rows.length > 0
}

const STALE = { handled: false, reason: 'The publish run changed while this event was being applied.' }

// Small tolerance between the admin's click and Vercel stamping the deployment.
const CLAIM_SKEW_MS = 2 * 60 * 1000

/**
 * Can a promotion event claim a run that has not been linked to a deployment
 * yet? Only for a production deployment created no earlier than the publish
 * request itself (so an older deployment being promoted late — a rollback or
 * a previous build — can never complete a newer run), and only when Vercel
 * reports that creation time.
 */
function promotionCanClaimRun(mapped, run) {
  if (mapped.stage !== 'promoted' || mapped.target !== 'production' || !mapped.deploymentId) return false
  const runCreated = Date.parse(run?.created_at || '')
  if (!Number.isFinite(runCreated) || !Number.isFinite(mapped.deploymentCreatedAt)) return false
  return mapped.deploymentCreatedAt >= runCreated - CLAIM_SKEW_MS
}

/**
 * Apply a verified deployment event to the newest open publish run.
 *
 * Only a production deployment can claim a run (previews report
 * `target: null`). A run is claimed either by the created event of that
 * deployment or, when delivery is out of order, by its promotion — provided
 * the deployment's own creation time is not earlier than the publish request
 * (see promotionCanClaimRun). Claiming binds the run to the deployment id, and
 * from then on only events for the same deployment are accepted, so an older
 * build finishing late can never close a newer run. Each transition is a
 * conditional update on the deployment binding and status the handler read; if
 * another handler got there first it changes no row, and cleanup only runs for
 * the invocation whose update actually marked the run succeeded.
 */
export async function applyDeploymentEvent(
  env,
  event,
  { fetchImpl = fetch, cleanupImpl = processMediaRetirements } = {},
) {
  const mapped = deploymentEventState(event)
  if (!mapped.state) return { handled: false, reason: `Ignored event "${mapped.type || 'unknown'}".` }

  const expectedProject = projectIdFromDeployHook(env.VERCEL_DEPLOY_HOOK_URL)
  if (expectedProject && mapped.projectId && mapped.projectId !== expectedProject) {
    return { handled: false, reason: 'Event belongs to a different Vercel project.' }
  }

  const open = await sbSelect(env, 'publish_runs?status=in.(queued,building)&select=*&order=created_at.desc&limit=1', {
    fetchImpl,
  })
  const run = Array.isArray(open) ? open[0] : null
  if (!run) return { handled: false, reason: 'No queued or building publish run to update.' }

  if (run.deployment_id) {
    // The run is tied to one deployment; events for any other deployment
    // (a preview from a git push, an older build finishing late) must not
    // touch it.
    if (!mapped.deploymentId || mapped.deploymentId !== run.deployment_id) {
      return { handled: false, reason: 'Event is for a different deployment than this publish run.' }
    }
  } else {
    // An unbound run can only be claimed by the created event of a production
    // deployment, or by a promotion that overtook its created event (delivery
    // order is not guaranteed) for a production deployment created for this
    // request. A later event (a build finishing, a cancellation) for a
    // deployment this run never recorded belongs to some other build.
    if (mapped.stage !== 'created' && !promotionCanClaimRun(mapped, run)) {
      return { handled: false, reason: 'The publish run is not linked to this deployment.' }
    }
    if (mapped.target !== 'production') {
      return { handled: false, reason: 'Ignored an event that is not for a production deployment.' }
    }
    if (!mapped.deploymentId) {
      return { handled: false, reason: 'Event does not identify a deployment.' }
    }
  }

  // Only the row in the state and binding this handler read may be updated.
  const bound = run.deployment_id ? `deployment_id=eq.${enc(run.deployment_id)}` : 'deployment_id=eq.'
  const filter = `publish_runs?id=eq.${enc(run.id)}&status=in.(queued,building)&${bound}`
  const now = new Date().toISOString()
  const urlPatch = mapped.deploymentUrl && !run.deployment_url ? { deployment_url: mapped.deploymentUrl } : {}

  if (mapped.state === 'building') {
    const patch =
      mapped.stage === 'created'
        ? {
            status: 'building',
            detail: 'Vercel is building the new deployment.',
            ...(run.deployment_id ? {} : { deployment_id: mapped.deploymentId }),
            ...urlPatch,
          }
        : {
            // Build finished, promotion still pending: stay "building".
            status: 'building',
            detail: 'Vercel finished the build; waiting for the deployment to be promoted to production.',
            ...urlPatch,
          }
    const changed = await transition(env, filter, patch, fetchImpl)
    if (!changed) return STALE
    return { handled: true, runId: run.id, status: 'building' }
  }

  if (mapped.state === 'failed') {
    const changed = await transition(
      env,
      filter,
      {
        status: 'failed',
        detail:
          'Vercel reported that the deployment failed. The previous deployment is still live and replaced media has not been removed.',
        completed_at: now,
        ...urlPatch,
      },
      fetchImpl,
    )
    if (!changed) return STALE
    return { handled: true, runId: run.id, status: 'failed' }
  }

  // promoted: mark the run succeeded, then clean up old media. Cleanup errors
  // do not undo the success; the queue stays pending and is visible in the CMS.
  // When the promotion claimed an unlinked run it also binds the deployment,
  // under the same `deployment_id=eq.` condition, so only one handler can win.
  const changed = await transition(
    env,
    filter,
    {
      status: 'succeeded',
      detail: 'Deployment is live.',
      completed_at: now,
      ...(run.deployment_id ? {} : { deployment_id: mapped.deploymentId }),
      ...urlPatch,
    },
    fetchImpl,
  )
  if (!changed) return STALE
  let cleanup
  try {
    cleanup = await cleanupImpl(env, { runId: run.id, createdBefore: run.created_at, fetchImpl })
  } catch (err) {
    cleanup = { error: String(err?.message || err).slice(0, 200) }
  }
  return { handled: true, runId: run.id, status: 'succeeded', cleanup }
}
