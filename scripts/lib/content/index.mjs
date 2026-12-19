// Content loading for the static build. Supabase is the only source: missing
// credentials, an unreachable project, missing rows, missing media or invalid
// content all stop the build with an error. There is no local-JSON fallback.
import fs from 'node:fs'
import path from 'node:path'
import { fetchContentRows } from './supabase.mjs'
import { resolveContent } from './resolve.mjs'
import { validateContent } from './validate.mjs'

export class SiteConfigError extends Error {
  constructor(message) {
    super(message)
    this.name = 'SiteConfigError'
  }
}

// Minimal KEY=VALUE parser for Node versions that predate process.loadEnvFile
// (20.12 / 21.7). Quotes are stripped; existing environment variables win.
function parseEnvFile(text) {
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line)
    if (!match) continue
    let value = match[2]
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
    else value = value.replace(/\s+#.*$/, '').trim()
    if (process.env[match[1]] === undefined) process.env[match[1]] = value
  }
}

/** Load `.env` from the project root when present. Real env vars win. */
export function loadEnvFile(root) {
  const file = path.join(root, '.env')
  if (!fs.existsSync(file)) return false
  try {
    if (typeof process.loadEnvFile === 'function') process.loadEnvFile(file)
    else parseEnvFile(fs.readFileSync(file, 'utf8'))
    return true
  } catch (err) {
    throw new SiteConfigError(`Could not read ${file}: ${err.message}`)
  }
}

/** SITE_URL is required: an https origin with no trailing slash, never a local host. */
export function resolveSiteUrl(env = process.env) {
  const raw = String(env.SITE_URL || '').trim()
  if (!raw) {
    throw new SiteConfigError('SITE_URL is not set. Set it to the public https origin, e.g. https://your-domain.com')
  }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    throw new SiteConfigError(`SITE_URL is not a valid URL: "${raw}"`)
  }
  if (parsed.protocol !== 'https:') throw new SiteConfigError('SITE_URL must use https://')
  // The whole IPv4 loopback block (127.0.0.0/8), not just 127.0.0.1, plus
  // localhost names, the unspecified address and IPv6 loopback.
  const host = parsed.hostname.toLowerCase()
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '0.0.0.0' ||
    host === '[::]' ||
    host === '[::1]' ||
    /^127(?:\.\d{1,3}){3}$/.test(host)
  ) {
    throw new SiteConfigError('SITE_URL must be the real public origin, not localhost')
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new SiteConfigError('SITE_URL must be an origin only (no path, query or trailing slash)')
  }
  return parsed.origin
}

/**
 * Indexing is a deployment-environment decision:
 *   Vercel production             → indexable
 *   Vercel preview / local build  → noindex, nofollow
 * SITE_INDEXING=true|false overrides it for explicit build checks.
 */
export function resolveIndexing(env = process.env) {
  const flag = String(env.SITE_INDEXING || '')
    .trim()
    .toLowerCase()
  if (flag === 'true') return true
  if (flag === 'false') return false
  return env.VERCEL_ENV === 'production'
}

function rejectLegacyContentSource(env) {
  const legacy = String(env.CONTENT_SOURCE || '')
    .trim()
    .toLowerCase()
  if (legacy && legacy !== 'supabase') {
    throw new SiteConfigError(
      `CONTENT_SOURCE="${env.CONTENT_SOURCE}" is no longer supported. Content is read from Supabase only; remove the variable.`,
    )
  }
}

/** Load, resolve and validate content. `includeDrafts` is only for admin validation. */
export async function loadContent({ env = process.env, includeDrafts = false, fetchImpl = fetch } = {}) {
  rejectLegacyContentSource(env)
  const siteUrl = resolveSiteUrl(env)
  const indexing = resolveIndexing(env)
  const rows = await fetchContentRows(env, { includeDrafts, fetchImpl })
  const content = resolveContent({ rows, siteUrl, indexing })
  validateContent(content)
  return content
}
