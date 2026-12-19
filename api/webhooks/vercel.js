// POST /api/webhooks/vercel — Vercel deployment webhook.
//
// The signature (x-vercel-signature = HMAC-SHA1 hex of the raw body) is
// verified before anything is trusted. The production deployment's created
// event links the newest open publish run to that deployment; only its
// promotion to production (deployment.promoted) marks the run succeeded, and
// only then are replaced media that nothing references any more cleaned up.
// Failed, unverified or unrelated events never delete anything.
//
// The Vercel webhook must be subscribed to deployment.created,
// deployment.promoted, deployment.error and deployment.canceled.
import { readRawBody, sendJson, getHeader, HttpError } from '../../server/lib/http.js'
import { verifyVercelSignature, applyDeploymentEvent } from '../../server/lib/webhook.js'

export const config = { api: { bodyParser: false } }

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' })
  }
  const env = process.env
  const secret = String(env.VERCEL_WEBHOOK_SECRET || '').trim()
  if (!secret) {
    return sendJson(res, 503, { ok: false, error: 'Webhook secret is not configured.' })
  }

  let raw
  try {
    raw = await readRawBody(req, { maxBytes: 1024 * 1024 })
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 400
    return sendJson(res, status, { ok: false, error: err.message })
  }

  const signature = getHeader(req, 'x-vercel-signature')
  if (!verifyVercelSignature(raw, signature, secret)) {
    return sendJson(res, 401, { ok: false, error: 'Invalid webhook signature.' })
  }

  let event
  try {
    event = JSON.parse(raw.toString('utf8'))
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Webhook body is not valid JSON.' })
  }

  try {
    const result = await applyDeploymentEvent(env, event)
    return sendJson(res, 200, { ok: true, ...result })
  } catch (err) {
    console.error('vercel webhook: processing failed', err?.message || err)
    return sendJson(res, 500, { ok: false, error: 'Webhook could not be processed.' })
  }
}
