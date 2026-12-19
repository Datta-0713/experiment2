// POST /api/contact — enquiry form endpoint.
//
// Order of operations: method and origin checks → body size → honeypot →
// rate limit → validation → save to Supabase (contact_enquiries) → optional
// Resend notification → respond. Success is only reported after the enquiry is
// stored; an email problem is recorded on the row and never loses the enquiry.
import { readJson, sendJson, isSameOrigin, clientIp, HttpError } from '../server/lib/http.js'
import { sbSelect, sbInsert, sbUpdate } from '../server/lib/supabase.js'
import { validateEnquiry, enquiryRow } from '../server/lib/enquiries.js'
import { sendEnquiryNotification } from '../server/lib/email.js'
import { createRateLimiter } from '../server/lib/rate-limit.js'

export const config = { api: { bodyParser: false } }

const MAX_BODY_BYTES = 16 * 1024
const WINDOW_MS = 10 * 60 * 1000
const perIp = createRateLimiter({ windowMs: WINDOW_MS, max: 5 })
const global = createRateLimiter({ windowMs: WINDOW_MS, max: 100, maxKeys: 8 })

const UNAVAILABLE = 'The enquiry form is temporarily unavailable. Please try again in a moment.'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' })
  }
  const env = process.env
  if (!isSameOrigin(req, env)) {
    return sendJson(res, 403, { ok: false, error: 'Request origin not allowed.' })
  }

  let body
  try {
    body = await readJson(req, { maxBytes: MAX_BODY_BYTES })
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 400
    return sendJson(res, status, { ok: false, error: status === 413 ? 'Message is too long.' : 'Invalid request.' })
  }

  // Honeypot: real visitors never fill the hidden "website" field. Pretend
  // success so bots get no signal, but store nothing and send nothing.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return sendJson(res, 200, { ok: true })
  }

  const ipLimit = perIp.check(`ip:${clientIp(req)}`)
  const globalLimit = global.check('global')
  if (!ipLimit.allowed || !globalLimit.allowed) {
    res.setHeader('Retry-After', String(Math.max(ipLimit.retryAfterSec, globalLimit.retryAfterSec)))
    return sendJson(res, 429, {
      ok: false,
      error: 'Too many enquiries in a short time. Please try again in a few minutes.',
    })
  }

  // Service options and studio settings come from the database so the server
  // validates against the same list the form was rendered from.
  let services
  let settings
  try {
    const [serviceRows, settingRows] = await Promise.all([
      sbSelect(env, 'services?select=slug,data&status=eq.published'),
      sbSelect(env, 'site_settings?id=eq.1&select=data'),
    ])
    services = Array.isArray(serviceRows) ? serviceRows : []
    settings = Array.isArray(settingRows) ? settingRows[0]?.data || {} : {}
  } catch (err) {
    console.error('contact: could not load form configuration', err?.message || err)
    return sendJson(res, 503, { ok: false, error: UNAVAILABLE })
  }

  const result = validateEnquiry(body, { serviceSlugs: services.map((s) => s.slug) })
  if (!result.ok) {
    return sendJson(res, 400, { ok: false, message: 'Please check the highlighted fields.', errors: result.errors })
  }

  let saved
  try {
    const rows = await sbInsert(env, 'contact_enquiries', enquiryRow(result.value))
    saved = Array.isArray(rows) ? rows[0] : null
    if (!saved?.id) throw new Error('Supabase did not return the saved enquiry')
  } catch (err) {
    console.error('contact: could not save enquiry', err?.message || err)
    return sendJson(res, 503, { ok: false, error: UNAVAILABLE })
  }

  // The enquiry is safe in the database from here on. Notification problems
  // are recorded on the row for the studio to see in the CMS.
  try {
    const service = services.find((s) => s.slug === result.value.service)
    const serviceTitle =
      service?.data?.title ||
      (result.value.service === 'studio-hire'
        ? 'Studio hire'
        : result.value.service === 'not-sure'
          ? 'Not sure yet'
          : result.value.service)
    const mail = await sendEnquiryNotification({
      env,
      enquiry: result.value,
      serviceTitle,
      settingsEmail: settings.email,
      siteName: settings.name || 'Form & Field',
      siteUrl: String(env.SITE_URL || ''),
    })
    await sbUpdate(env, `contact_enquiries?id=eq.${encodeURIComponent(saved.id)}`, {
      notification_status: mail.status,
      notification_error: mail.error || '',
    })
  } catch (err) {
    console.error('contact: notification bookkeeping failed', err?.message || err)
  }

  return sendJson(res, 200, { ok: true })
}
