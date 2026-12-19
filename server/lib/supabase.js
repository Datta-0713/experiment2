// Minimal Supabase REST + Storage client for the server routes. Only the
// service role key is used and it never leaves the server. No SDK dependency
// keeps the /api bundles small and free of npm version drift.
import { AsyncLocalStorage } from 'node:async_hooks'

export class SupabaseConfigError extends Error {
  constructor(message) {
    super(message)
    this.name = 'SupabaseConfigError'
  }
}

export class SupabaseRequestError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'SupabaseRequestError'
    this.status = status
  }
}

export const STORAGE_BUCKET = 'media'

// The service role key is sent with every request, so plain http is accepted
// only for a local Supabase on loopback; any remote host must use https.
const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/i

export function isAllowedSupabaseUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''))
    if (parsed.protocol === 'https:') return true
    return parsed.protocol === 'http:' && LOOPBACK_HOST.test(parsed.hostname)
  } catch {
    return false
  }
}

export function supabaseConfig(env = process.env) {
  const url = String(env.SUPABASE_URL || '')
    .trim()
    .replace(/\/$/, '')
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  if (!url || !key) {
    throw new SupabaseConfigError(
      'Supabase is not configured: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.',
    )
  }
  if (!isAllowedSupabaseUrl(url)) {
    throw new SupabaseConfigError(
      'SUPABASE_URL must be an https:// address (http is only allowed for a local Supabase on localhost).',
    )
  }
  return { url, key }
}

export function serviceHeaders(env, extra = {}) {
  const { key } = supabaseConfig(env)
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra }
}

async function parseResponse(res) {
  // A failed body read (connection dropped mid-response) rejects on purpose:
  // callers must not mistake it for a completed empty response.
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// The CMS write lease (server/lib/lock.js) is carried through async calls so
// every PostgREST write made inside withCmsLock() sends the lease holder in the
// x-cms-lease header. Database triggers on the content and media tables reject
// writes that do not come from the current, unexpired lease holder.
const leaseStore = new AsyncLocalStorage()

export function runWithLease(holder, fn) {
  return leaseStore.run(holder, fn)
}

export function currentLease() {
  return leaseStore.getStore() || ''
}

/** Call PostgREST. `path` is relative to /rest/v1/, e.g. "projects?select=*". */
export async function sbRequest(env, { method = 'GET', path, body, prefer, headers = {}, fetchImpl = fetch }) {
  const { url } = supabaseConfig(env)
  const lease = currentLease()
  const init = {
    method,
    headers: serviceHeaders(env, {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
      ...(lease ? { 'x-cms-lease': lease } : {}),
      ...headers,
    }),
  }
  if (body !== undefined) init.body = JSON.stringify(body)
  const res = await fetchImpl(`${url}/rest/v1/${path}`, init)
  const data = await parseResponse(res)
  if (!res.ok) {
    const detail = typeof data === 'string' ? data : JSON.stringify(data)
    throw new SupabaseRequestError(
      res.status,
      `Supabase ${method} ${path.split('?')[0]} failed (${res.status}): ${String(detail).slice(0, 300)}`,
    )
  }
  return data
}

export const sbSelect = (env, path, opts = {}) => sbRequest(env, { ...opts, method: 'GET', path })

export const sbInsert = (env, table, row, opts = {}) =>
  sbRequest(env, { ...opts, method: 'POST', path: table, body: row, prefer: 'return=representation' })

export const sbUpdate = (env, path, patch, opts = {}) =>
  sbRequest(env, { ...opts, method: 'PATCH', path, body: patch, prefer: 'return=representation' })

export const sbUpsert = (env, table, row, { onConflict, ignoreDuplicates = false, ...opts } = {}) =>
  sbRequest(env, {
    ...opts,
    method: 'POST',
    path: `${table}${onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : ''}`,
    body: row,
    prefer: `resolution=${ignoreDuplicates ? 'ignore' : 'merge'}-duplicates,return=representation`,
  })

export const sbDelete = (env, path, opts = {}) =>
  sbRequest(env, { ...opts, method: 'DELETE', path, prefer: 'return=representation' })

/** Public URL for an object in the media bucket. */
export function storagePublicUrl(env, objectPath) {
  const { url } = supabaseConfig(env)
  const clean = String(objectPath || '')
    .replace(/^\/+/, '')
    .split('/')
    .map(encodeURIComponent)
    .join('/')
  return `${url}/storage/v1/object/public/${STORAGE_BUCKET}/${clean}`
}

/** Upload (or overwrite) one object in the media bucket. */
export async function storageUpload(env, objectPath, bytes, contentType, { fetchImpl = fetch } = {}) {
  const { url } = supabaseConfig(env)
  const clean = String(objectPath).replace(/^\/+/, '')
  const path = clean.split('/').map(encodeURIComponent).join('/')
  const res = await fetchImpl(`${url}/storage/v1/object/${STORAGE_BUCKET}/${path}`, {
    method: 'POST',
    headers: serviceHeaders(env, {
      'Content-Type': contentType,
      'x-upsert': 'true',
      'Cache-Control': '31536000',
    }),
    body: bytes,
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new SupabaseRequestError(
      res.status,
      `Storage upload failed for ${clean} (${res.status}): ${text.slice(0, 200)}`,
    )
  }
  return { path: clean, url: storagePublicUrl(env, clean) }
}

/** Remove one object. Missing objects count as removed so cleanup can finish. */
export async function storageRemove(env, objectPath, { fetchImpl = fetch } = {}) {
  const { url } = supabaseConfig(env)
  const clean = String(objectPath).replace(/^\/+/, '')
  if (!clean) return true
  const path = clean.split('/').map(encodeURIComponent).join('/')
  const res = await fetchImpl(`${url}/storage/v1/object/${STORAGE_BUCKET}/${path}`, {
    method: 'DELETE',
    headers: serviceHeaders(env),
  })
  if (res.ok || res.status === 404) return true
  const text = await res.text().catch(() => '')
  throw new SupabaseRequestError(
    res.status,
    `Storage delete failed for ${clean} (${res.status}): ${text.slice(0, 200)}`,
  )
}

/**
 * Storage object path for a public media URL, or '' when the URL does not point
 * at this project's media bucket. The configured bucket URL is required as the
 * prefix: a URL on any other host (even one that happens to contain "/media/")
 * is not ours to delete, so it never becomes a removal path.
 */
export function storagePathFromUrl(url, env = process.env) {
  const base = String(env?.SUPABASE_URL || '')
    .trim()
    .replace(/\/$/, '')
  if (!base) return ''
  const prefix = `${base}/storage/v1/object/public/${STORAGE_BUCKET}/`
  const text = String(url || '')
  if (!text.startsWith(prefix)) return ''
  const rest = text.slice(prefix.length).split(/[?#]/)[0]
  if (!rest) return ''
  try {
    return rest
      .split('/')
      .map((part) => decodeURIComponent(part))
      .join('/')
  } catch {
    return rest
  }
}
