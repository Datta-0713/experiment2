// Admin authentication against Supabase Auth (GoTrue).
//
// The browser never sees a Supabase key: the CMS posts its email/password to
// /api/admin?action=login, which exchanges them server-side and stores the
// resulting tokens in HttpOnly, SameSite=Strict cookies scoped to /api.
// Every admin request is re-verified against GoTrue, and the admin role is
// read from the server-controlled app_metadata.role claim only.
import { supabaseConfig, serviceHeaders, SupabaseRequestError } from './supabase.js'

export const ACCESS_COOKIE = 'ff_admin_at'
export const REFRESH_COOKIE = 'ff_admin_rt'
export const ACCESS_MAX_AGE = 60 * 60 // seconds; refreshed on demand
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30

export class AuthError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'AuthError'
    this.status = status
  }
}

export function isAdminUser(user) {
  return Boolean(user && user.app_metadata && user.app_metadata.role === 'admin')
}

async function gotrue(env, path, { method = 'GET', body, token, accessToken, fetchImpl = fetch } = {}) {
  const { url } = supabaseConfig(env)
  const headers = serviceHeaders(env, { Accept: 'application/json' })
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const res = await fetchImpl(`${url}/auth/v1/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text().catch(() => '')
  let data
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // Non-JSON bodies (e.g. an HTML error page from a proxy) are treated as empty.
    data = null
  }
  return { ok: res.ok, status: res.status, data, text }
}

/** Fetch the user for an access token. Returns null when the token is not valid. */
export async function getUserForToken(env, accessToken, { fetchImpl = fetch } = {}) {
  if (!accessToken) return null
  const res = await gotrue(env, 'user', { token: accessToken, fetchImpl })
  if (!res.ok || !res.data?.id) return null
  return res.data
}

export async function signInWithPassword(env, email, password, { fetchImpl = fetch } = {}) {
  const res = await gotrue(env, 'token?grant_type=password', {
    method: 'POST',
    body: { email, password },
    fetchImpl,
  })
  if (!res.ok || !res.data?.access_token) {
    const message = String(res.data?.error_description || res.data?.msg || res.data?.error || '')
    if (res.status === 400 || res.status === 401)
      throw new AuthError(401, 'That email and password do not match an account.')
    if (res.status === 429) throw new AuthError(429, 'Too many sign-in attempts. Please wait a moment and try again.')
    throw new AuthError(502, `Sign-in is unavailable right now${message ? ` (${message})` : ''}.`)
  }
  const user = await getUserForToken(env, res.data.access_token, { fetchImpl })
  if (!isAdminUser(user)) throw new AuthError(403, 'This account does not have admin access to the CMS.')
  return { session: res.data, user }
}

export async function refreshSession(env, refreshToken, { fetchImpl = fetch } = {}) {
  if (!refreshToken) return null
  const res = await gotrue(env, 'token?grant_type=refresh_token', {
    method: 'POST',
    body: { refresh_token: refreshToken },
    fetchImpl,
  })
  if (!res.ok || !res.data?.access_token) return null
  const user = await getUserForToken(env, res.data.access_token, { fetchImpl })
  if (!isAdminUser(user)) return null
  return { session: res.data, user }
}

export async function requestPasswordReset(env, email, redirectTo, { fetchImpl = fetch } = {}) {
  // GoTrue reads the recovery destination from the redirect_to query parameter
  // (a JSON body field is not enough on every version). It is sent both ways;
  // the destination is the CMS on SITE_URL, which must be listed under
  // Authentication → URL Configuration → Redirect URLs in Supabase.
  const query = redirectTo ? `recover?redirect_to=${encodeURIComponent(redirectTo)}` : 'recover'
  const body = redirectTo ? { email, redirect_to: redirectTo } : { email }
  const res = await gotrue(env, query, { method: 'POST', body, fetchImpl })
  // 429 is worth surfacing; other failures are not revealed to avoid account enumeration.
  if (res.status === 429) throw new AuthError(429, 'Too many reset requests. Please wait a moment and try again.')
  return true
}

export async function setPasswordWithToken(env, accessToken, password, { fetchImpl = fetch } = {}) {
  const res = await gotrue(env, 'user', { method: 'PUT', body: { password }, token: accessToken, fetchImpl })
  if (!res.ok) throw new AuthError(400, 'This reset link has expired or is invalid. Request a new one and try again.')
  return true
}

export async function signOutToken(env, accessToken, { fetchImpl = fetch } = {}) {
  if (!accessToken) return
  try {
    await gotrue(env, 'logout', { method: 'POST', token: accessToken, fetchImpl })
  } catch {
    // Best effort: the browser cookies are cleared regardless.
  }
}

/**
 * Verify the admin session on an incoming request.
 * Returns { user, session } where `session` is present when the tokens were
 * refreshed and the cookies should be rewritten. Throws AuthError otherwise.
 */
export async function verifyAdmin(req, env, { fetchImpl = fetch, accessToken = '', refreshToken = '' } = {}) {
  let user = await getUserForToken(env, accessToken, { fetchImpl })
  let session = null

  if (!user && refreshToken) {
    const refreshed = await refreshSession(env, refreshToken, { fetchImpl })
    if (refreshed) {
      session = refreshed.session
      user = refreshed.user
    }
  }
  if (!user) throw new AuthError(401, 'Your session has ended. Please sign in again.')
  if (!isAdminUser(user)) throw new AuthError(403, 'This account does not have admin access to the CMS.')
  return { user: { id: user.id, email: user.email || '' }, session }
}

export { SupabaseRequestError }
