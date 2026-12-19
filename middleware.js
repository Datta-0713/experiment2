// Routing middleware: adds the Content-Security-Policy header to every
// non-API response. It is built per request so the only third-party origin
// allowed for images, video and fetch is the project's own Supabase origin.
// Everything else (HSTS, frame, MIME, referrer, permissions headers) is static
// and lives in vercel.json.
import { next } from '@vercel/functions'

export const config = {
  // Every page, asset and file except the server routes under /api/.
  matcher: ['/((?!api/).*)'],
}

function originOf(raw) {
  const value = String(raw || '').trim()
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : ''
  } catch {
    return ''
  }
}

/** Build the CSP for a response. `supabaseOrigin` may be empty (no storage/media allowed then). */
export function buildCsp({ supabaseOrigin = '', secure = true } = {}) {
  const sb = supabaseOrigin || ''
  const img = ["'self'", 'data:', sb].filter(Boolean).join(' ')
  const media = ["'self'", sb].filter(Boolean).join(' ')
  const connect = ["'self'", sb].filter(Boolean).join(' ')
  const directives = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    `img-src ${img}`,
    `media-src ${media}`,
    "font-src 'self'",
    `connect-src ${connect}`,
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
  ]
  if (secure) directives.push('upgrade-insecure-requests')
  return directives.join('; ')
}

export default function middleware(request) {
  const supabaseOrigin = originOf(process.env.SUPABASE_URL)
  // Only ask browsers to upgrade requests when this response itself is served
  // over HTTPS (local previews and curl checks stay on plain HTTP).
  let secure
  try {
    secure = new URL(request.url).protocol === 'https:'
  } catch {
    // An unparseable URL is treated as secure so the header is still sent.
    secure = true
  }
  return next({
    headers: {
      'Content-Security-Policy': buildCsp({ supabaseOrigin, secure }),
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
