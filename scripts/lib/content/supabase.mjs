// Reads content rows from Supabase over its REST API at build time. Uses the
// server-only service role key; the key never reaches the browser bundle.

export class ContentSourceError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ContentSourceError'
  }
}

const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/i

/**
 * The service role key travels in every request, so plain http is only
 * accepted for a local Supabase on loopback; remote hosts must use https.
 */
export function isAllowedSupabaseUrl(parsed) {
  if (parsed.protocol === 'https:') return true
  return parsed.protocol === 'http:' && LOOPBACK_HOST.test(parsed.hostname)
}

export function readSupabaseEnv(env = process.env) {
  const url = String(env.SUPABASE_URL || '')
    .trim()
    .replace(/\/$/, '')
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  const problems = []
  if (!url) problems.push('SUPABASE_URL is not set')
  else {
    try {
      const parsed = new URL(url)
      if (!isAllowedSupabaseUrl(parsed)) {
        problems.push('SUPABASE_URL must use https:// (http is only allowed for a local Supabase on localhost)')
      }
    } catch {
      problems.push('SUPABASE_URL is not a valid URL')
    }
  }
  if (!key) problems.push('SUPABASE_SERVICE_ROLE_KEY is not set')
  if (problems.length) {
    throw new ContentSourceError(
      `Supabase content source is not configured: ${problems.join('; ')}. ` +
        'The build reads published content from Supabase only and has no local fallback.',
    )
  }
  return { url, key }
}

export async function supabaseSelect(env, path, { fetchImpl = fetch } = {}) {
  const { url, key } = readSupabaseEnv(env)
  const res = await fetchImpl(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' },
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new ContentSourceError(`Supabase request failed (${res.status}) for ${path}: ${body.slice(0, 200)}`)
  }
  return res.json()
}

const MEDIA_PAGE_SIZE = 1000

/**
 * Read every row of a table by paging with limit/offset. Supabase caps a single
 * response (1,000 rows by default), so a table that grows past one page would
 * otherwise silently lose rows. `path` must already include an `order=` so
 * pages are stable.
 */
export async function supabaseSelectAll(env, path, { fetchImpl = fetch, pageSize = MEDIA_PAGE_SIZE } = {}) {
  const all = []
  const sep = path.includes('?') ? '&' : '?'
  for (let offset = 0; ; offset += pageSize) {
    const page = await supabaseSelect(env, `${path}${sep}limit=${pageSize}&offset=${offset}`, { fetchImpl })
    if (!Array.isArray(page)) {
      throw new ContentSourceError(`Supabase returned an unexpected response for ${path}`)
    }
    all.push(...page)
    if (page.length < pageSize) return all
  }
}

/** Fetch every table the build needs. Published rows only unless includeDrafts. */
export async function fetchContentRows(env, { includeDrafts = false, fetchImpl = fetch } = {}) {
  const statusFilter = includeDrafts ? '' : '&status=eq.published'
  const [siteSettings, pages, projects, services, media] = await Promise.all([
    supabaseSelect(env, 'site_settings?id=eq.1&select=id,data', { fetchImpl }),
    supabaseSelect(env, 'page_content?select=page,data', { fetchImpl }),
    supabaseSelect(
      env,
      `projects?select=slug,sort_order,status,data&order=sort_order.asc,created_at.asc${statusFilter}`,
      {
        fetchImpl,
      },
    ),
    supabaseSelect(
      env,
      `services?select=slug,sort_order,status,data&order=sort_order.asc,created_at.asc${statusFilter}`,
      {
        fetchImpl,
      },
    ),
    supabaseSelectAll(
      env,
      'media_assets?select=key,kind,path,url,variants,mime,width,height,bytes,alt,credit,credit_url,meta&order=key.asc',
      { fetchImpl },
    ),
  ])
  if (!Array.isArray(siteSettings) || !siteSettings.length) {
    throw new ContentSourceError('Supabase has no site_settings row (id = 1). Run the seed script first.')
  }
  return { siteSettings: siteSettings[0].data, pages, projects, services, media }
}
