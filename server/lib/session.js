// Admin session cookies. Tokens from Supabase Auth live in HttpOnly,
// SameSite=Strict cookies scoped to /api (so /api/admin and /api/publish both
// receive them), and browser scripts never hold a Supabase token or key.
import { verifyAdmin, ACCESS_COOKIE, REFRESH_COOKIE, ACCESS_MAX_AGE, REFRESH_MAX_AGE } from './admin-auth.js'
import { parseCookies, serializeCookie, isSecureRequest } from './http.js'

export function readSessionTokens(req) {
  const cookies = parseCookies(req)
  return { accessToken: cookies[ACCESS_COOKIE] || '', refreshToken: cookies[REFRESH_COOKIE] || '' }
}

export function sessionCookieHeaders(req, session) {
  const secure = isSecureRequest(req) || process.env.VERCEL === '1'
  const maxAge = Number(session.expires_in) > 0 ? Math.min(Number(session.expires_in), ACCESS_MAX_AGE) : ACCESS_MAX_AGE
  const headers = [serializeCookie(ACCESS_COOKIE, session.access_token, { maxAge, secure })]
  if (session.refresh_token) {
    headers.push(serializeCookie(REFRESH_COOKIE, session.refresh_token, { maxAge: REFRESH_MAX_AGE, secure }))
  }
  return headers
}

export function clearSessionCookieHeaders(req) {
  const secure = isSecureRequest(req) || process.env.VERCEL === '1'
  return [
    serializeCookie(ACCESS_COOKIE, '', { maxAge: 0, secure }),
    serializeCookie(REFRESH_COOKIE, '', { maxAge: 0, secure }),
  ]
}

/** Verify the admin session, refreshing tokens (and cookies) when needed. */
export async function requireAdmin(req, res, env, { fetchImpl = fetch } = {}) {
  const tokens = readSessionTokens(req)
  const result = await verifyAdmin(req, env, { fetchImpl, ...tokens })
  if (result.session) res.setHeader('Set-Cookie', sessionCookieHeaders(req, result.session))
  return result.user
}
