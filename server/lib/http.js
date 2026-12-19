// Small HTTP helpers shared by the /api functions (Vercel Node runtime).
// Every function disables Vercel's body parser (config.api.bodyParser = false)
// and reads the raw stream here so size limits and signatures are checked
// against the exact bytes received.

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export function getHeader(req, name) {
  const value = req.headers?.[name.toLowerCase()]
  return Array.isArray(value) ? value.join(', ') : value || ''
}

/** Parse Cookie header into a plain object. */
export function parseCookies(req) {
  const out = {}
  const raw = getHeader(req, 'cookie')
  if (!raw) return out
  for (const part of raw.split(';')) {
    const index = part.indexOf('=')
    if (index < 1) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (!key || key in out) continue
    try {
      out[key] = decodeURIComponent(value)
    } catch {
      out[key] = value
    }
  }
  return out
}

// Admin session cookies are scoped to /api (not /): the browser sends them to
// /api/admin and /api/publish, the two endpoints that check the admin session,
// and to no page or static asset.
export function serializeCookie(name, value, { maxAge, path = '/api', secure = true } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, 'HttpOnly', 'SameSite=Strict']
  if (secure) parts.push('Secure')
  if (typeof maxAge === 'number') parts.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`)
  return parts.join('; ')
}

/** Read the raw request body with a hard byte cap. */
export async function readRawBody(req, { maxBytes = 32768 } = {}) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > maxBytes) throw new HttpError(413, 'Request body is too large.')
    return req.body
  }
  if (typeof req.body === 'string') {
    const buf = Buffer.from(req.body, 'utf8')
    if (buf.length > maxBytes) throw new HttpError(413, 'Request body is too large.')
    return buf
  }
  if (req.body && typeof req.body === 'object') {
    // Only reached if a platform already parsed the body despite the config.
    const buf = Buffer.from(JSON.stringify(req.body), 'utf8')
    if (buf.length > maxBytes) throw new HttpError(413, 'Request body is too large.')
    return buf
  }
  const declared = Number(getHeader(req, 'content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, 'Request body is too large.')
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > maxBytes) throw new HttpError(413, 'Request body is too large.')
    chunks.push(buf)
  }
  return Buffer.concat(chunks, total)
}

export async function readJson(req, { maxBytes = 32768 } = {}) {
  const raw = await readRawBody(req, { maxBytes })
  if (!raw.length) return {}
  try {
    const parsed = JSON.parse(raw.toString('utf8'))
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'Request body must be a JSON object.')
    }
    return parsed
  } catch (err) {
    if (err instanceof HttpError) throw err
    throw new HttpError(400, 'Request body is not valid JSON.')
  }
}

export function sendJson(res, status, body, headers = {}) {
  const payload = JSON.stringify(body)
  res.statusCode = status
  const all = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  }
  for (const [key, value] of Object.entries(all)) res.setHeader(key, value)
  res.end(payload)
}

export function sendEmpty(res, status, headers = {}) {
  res.statusCode = status
  for (const [key, value] of Object.entries({ 'Cache-Control': 'no-store', ...headers })) res.setHeader(key, value)
  res.end()
}

export function redirect(res, location, status = 303) {
  res.statusCode = status
  res.setHeader('Location', location)
  res.setHeader('Cache-Control', 'no-store')
  res.end()
}

export function clientIp(req) {
  const forwarded = getHeader(req, 'x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return getHeader(req, 'x-real-ip') || req.socket?.remoteAddress || 'unknown'
}

export function isSecureRequest(req) {
  return getHeader(req, 'x-forwarded-proto').split(',')[0].trim() === 'https'
}

export function hostOf(value) {
  try {
    return new URL(value).host.toLowerCase()
  } catch {
    return ''
  }
}

export function requestHost(req) {
  return (getHeader(req, 'x-forwarded-host') || getHeader(req, 'host') || '').split(',')[0].trim().toLowerCase()
}

/**
 * Same-origin check for state-changing requests. Browsers always send Origin
 * on cross-origin POSTs; Sec-Fetch-Site is checked when present. Requests
 * without an Origin header (curl, server-to-server webhooks) pass this check
 * and still need a valid admin session or signature where that applies.
 */
export function isSameOrigin(req, env = process.env) {
  const fetchSite = getHeader(req, 'sec-fetch-site')
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return false
  const origin = getHeader(req, 'origin')
  if (!origin) return true
  const host = hostOf(origin)
  if (!host) return false
  const allowed = new Set([requestHost(req), hostOf(env.SITE_URL)].filter(Boolean))
  return allowed.has(host)
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
