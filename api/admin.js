// /api/admin — the single server endpoint behind the private CMS.
//
// The browser never receives a Supabase key: sign-in, session refresh and all
// reads/writes happen here with the service role key. Admin identity comes
// from Supabase Auth via HttpOnly cookies (server/lib/session.js) and the
// server-controlled app_metadata.role = "admin" claim.
//
// Actions are POSTed as JSON { action, ... }. Media uploads are POSTed as raw
// bytes to /api/admin?action=media-upload&mode=create|replace.
import { readJson, readRawBody, sendJson, getHeader, isSameOrigin, HttpError } from '../server/lib/http.js'
import {
  AuthError,
  signInWithPassword,
  requestPasswordReset,
  setPasswordWithToken,
  signOutToken,
} from '../server/lib/admin-auth.js'
import {
  requireAdmin,
  readSessionTokens,
  sessionCookieHeaders,
  clearSessionCookieHeaders,
} from '../server/lib/session.js'
import {
  SupabaseConfigError,
  SupabaseRequestError,
  sbSelect,
  sbInsert,
  sbUpdate,
  sbDelete,
  sbUpsert,
  storageUpload,
  storageRemove,
} from '../server/lib/supabase.js'
import { resolveContent, ContentResolveError } from '../scripts/lib/content/resolve.mjs'
import { validateContent, ContentValidationError } from '../scripts/lib/content/validate.mjs'
import { validateUpload, safeName, MAX_UPLOAD_BYTES } from '../server/lib/media-types.js'
import { normaliseContentRows, mediaUsage } from '../server/lib/references.js'
import { assetObjectPaths } from '../server/lib/cleanup.js'
import { withCmsLock } from '../server/lib/lock.js'
import { notificationConfig } from '../server/lib/email.js'
import { EMAIL_RE } from '../server/lib/enquiries.js'

export const config = { api: { bodyParser: false } }

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PAGES = new Set(['homepage', 'about', 'studios', 'contact', 'privacy', 'services_index', 'work', 'not_found'])
// Placeholder origin used only while running the content validator in memory.
const VALIDATION_SITE_URL = 'https://content.invalid'
const enc = encodeURIComponent
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

class ValidationFailure extends Error {
  constructor(errors) {
    super(errors[0] || 'Validation failed')
    this.name = 'ValidationFailure'
    this.errors = errors
  }
}

// ---------------------------------------------------------------------------
// Data access
// ---------------------------------------------------------------------------

async function loadRows(env, { fetchImpl = fetch } = {}) {
  const [settingsRows, pages, projects, services, media] = await Promise.all([
    sbSelect(env, 'site_settings?id=eq.1&select=data', { fetchImpl }),
    sbSelect(env, 'page_content?select=page,data', { fetchImpl }),
    sbSelect(env, 'projects?select=id,slug,sort_order,status,data&order=sort_order.asc,created_at.asc', { fetchImpl }),
    sbSelect(env, 'services?select=id,slug,sort_order,status,data&order=sort_order.asc,created_at.asc', { fetchImpl }),
    sbSelect(env, 'media_assets?select=*&order=key.asc', { fetchImpl }),
  ])
  if (!Array.isArray(settingsRows) || !settingsRows.length) {
    throw new HttpError(503, 'The database has no site settings yet. Run the seed script (npm run seed) first.')
  }
  return {
    siteSettings: settingsRows[0].data,
    pages: pages || [],
    projects: projects || [],
    services: services || [],
    media: media || [],
  }
}

/**
 * Validate content exactly as the next build would see it: published projects
 * and services only. Drafts are excluded, so a half-written draft never blocks
 * saving other content and can never be referenced by a publishable page.
 */
function validatePublishedView(rows) {
  const view = {
    siteSettings: rows.siteSettings,
    pages: rows.pages.map(({ page, data }) => ({ page, data })),
    projects: rows.projects
      .filter((p) => p.status === 'published')
      .map(({ slug, sort_order, status, data }) => ({ slug, sort_order, status, data })),
    services: rows.services
      .filter((s) => s.status === 'published')
      .map(({ slug, sort_order, status, data }) => ({ slug, sort_order, status, data })),
    media: rows.media,
  }
  let content
  try {
    content = resolveContent({ rows: view, siteUrl: VALIDATION_SITE_URL, indexing: false })
  } catch (err) {
    if (err instanceof ContentResolveError) throw new ValidationFailure(String(err.message).split('\n'))
    throw err
  }
  validateContent(content)
}

async function buildState(env, user, { fetchImpl = fetch } = {}) {
  const rows = await loadRows(env, { fetchImpl })
  const [retirements, enquiries, runs] = await Promise.all([
    sbSelect(env, 'media_retirements?select=*&order=created_at.desc&limit=200', { fetchImpl }),
    sbSelect(env, 'contact_enquiries?select=*&order=created_at.desc&limit=300', { fetchImpl }),
    sbSelect(env, 'publish_runs?select=*&order=created_at.desc&limit=15', { fetchImpl }),
  ])
  const usage = mediaUsage(normaliseContentRows(rows))
  const email = notificationConfig(env, rows.siteSettings.email)
  const hook = String(env.VERCEL_DEPLOY_HOOK_URL || '')
  return {
    user,
    settings: rows.siteSettings,
    pages: Object.fromEntries(rows.pages.map((p) => [p.page, p.data])),
    projects: rows.projects,
    services: rows.services,
    media: rows.media,
    usage: Object.fromEntries(usage),
    retirements: retirements || [],
    enquiries: enquiries || [],
    runs: runs || [],
    flags: {
      emailConfigured: email.configured,
      emailMissing: email.missing,
      deployHookConfigured: /^https:\/\//i.test(hook),
      webhookConfigured: Boolean(String(env.VERCEL_WEBHOOK_SECRET || '').trim()),
      siteUrl: String(env.SITE_URL || ''),
      indexing: env.VERCEL_ENV === 'production' || String(env.SITE_INDEXING || '').toLowerCase() === 'true',
    },
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' })
  }
  const env = process.env
  if (!isSameOrigin(req, env)) return sendJson(res, 403, { ok: false, error: 'Request origin not allowed.' })
  try {
    return await route(req, res, env)
  } catch (err) {
    return sendError(res, err)
  }
}

function sendError(res, err) {
  if (err instanceof AuthError) {
    const status = err.status || 401
    return sendJson(res, status, {
      ok: false,
      error: err.message,
      code: status === 401 || status === 403 ? 'unauthenticated' : undefined,
    })
  }
  if (err instanceof ValidationFailure) {
    return sendJson(res, 400, {
      ok: false,
      error: 'Some fields need attention before this can be saved.',
      errors: err.errors,
    })
  }
  if (err instanceof ContentValidationError) {
    return sendJson(res, 400, {
      ok: false,
      error: 'Some fields need attention before this can be saved.',
      errors: err.errors,
    })
  }
  if (err instanceof HttpError) return sendJson(res, err.status, { ok: false, error: err.message })
  if (err instanceof SupabaseConfigError) {
    console.error('admin: supabase not configured')
    return sendJson(res, 503, {
      ok: false,
      error: 'The CMS is not connected to Supabase yet. Check the server environment variables.',
    })
  }
  if (err instanceof SupabaseRequestError) {
    console.error('admin: supabase request failed', err.message)
    if (err.status === 409)
      return sendJson(res, 409, { ok: false, error: 'That value is already in use. Choose a different slug.' })
    return sendJson(res, 502, { ok: false, error: 'The database request failed. Nothing was saved; please try again.' })
  }
  console.error('admin: unexpected error', err)
  return sendJson(res, 500, { ok: false, error: 'Something went wrong on the server. Please try again.' })
}

async function route(req, res, env) {
  const query = req.query && typeof req.query === 'object' ? req.query : {}
  const queryAction = Array.isArray(query.action) ? query.action[0] : query.action || ''

  // Uploads read and write the media library, so they take the same write
  // lease as content saves and media deletion (see server/lib/lock.js).
  if (queryAction === 'media-upload') return withCmsLock(env, () => mediaUpload(req, res, env, query))

  const body = await readJson(req, { maxBytes: 512 * 1024 })
  const action = String(queryAction || body.action || '')

  // Public (session-less) actions
  if (action === 'login') return login(req, res, env, body)
  if (action === 'logout') return logout(req, res, env)
  if (action === 'forgot-password') return forgotPassword(req, res, env, body)
  if (action === 'reset-password') return resetPassword(req, res, env, body)
  if (action === 'session') {
    const user = await requireAdmin(req, res, env)
    return sendJson(res, 200, { ok: true, user })
  }

  // Everything below needs a verified admin session.
  const user = await requireAdmin(req, res, env)
  switch (action) {
    case 'bootstrap': {
      const state = await buildState(env, user)
      return sendJson(res, 200, { ok: true, state })
    }
    case 'refresh': {
      const [runs, retirements, enquiries] = await Promise.all([
        sbSelect(env, 'publish_runs?select=*&order=created_at.desc&limit=15'),
        sbSelect(env, 'media_retirements?select=*&order=created_at.desc&limit=200'),
        sbSelect(env, 'contact_enquiries?select=id,status,notification_status&order=created_at.desc&limit=300'),
      ])
      return sendJson(res, 200, {
        ok: true,
        runs: runs || [],
        retirements: retirements || [],
        enquiries: enquiries || [],
      })
    }
    // Reference-sensitive mutations run one at a time under the CMS write
    // lease, so a content save and a media deletion cannot both validate
    // against stale reads and leave a dangling media reference behind.
    case 'save-settings':
      return withCmsLock(env, () => saveSettings(res, env, body))
    case 'save-page':
      return withCmsLock(env, () => savePage(res, env, body))
    case 'save-project':
      return withCmsLock(env, () => saveEntry(res, env, body, 'projects'))
    case 'save-service':
      return withCmsLock(env, () => saveEntry(res, env, body, 'services'))
    case 'delete-project':
      return withCmsLock(env, () => deleteEntry(res, env, body, 'projects'))
    case 'delete-service':
      return withCmsLock(env, () => deleteEntry(res, env, body, 'services'))
    case 'reorder-projects':
      return withCmsLock(env, () => reorderEntries(res, env, body, 'projects'))
    case 'reorder-services':
      return withCmsLock(env, () => reorderEntries(res, env, body, 'services'))
    case 'media-update':
      return withCmsLock(env, () => mediaUpdate(res, env, body))
    case 'media-delete':
      return withCmsLock(env, () => mediaDelete(res, env, body))
    case 'enquiry-update':
      return enquiryUpdate(res, env, body)
    case 'enquiry-delete':
      return enquiryDelete(res, env, body)
    default:
      throw new HttpError(400, `Unknown action "${action}".`)
  }
}

// ---------------------------------------------------------------------------
// Session actions
// ---------------------------------------------------------------------------

async function login(req, res, env, body) {
  const email = String(body.email || '')
    .trim()
    .toLowerCase()
  const password = String(body.password || '')
  if (!EMAIL_RE.test(email) || !password) throw new HttpError(400, 'Enter your email address and password.')
  const { session, user } = await signInWithPassword(env, email, password)
  res.setHeader('Set-Cookie', sessionCookieHeaders(req, session))
  return sendJson(res, 200, { ok: true, user })
}

async function logout(req, res, env) {
  const { accessToken } = readSessionTokens(req)
  await signOutToken(env, accessToken)
  res.setHeader('Set-Cookie', clearSessionCookieHeaders(req))
  return sendJson(res, 200, { ok: true })
}

async function forgotPassword(req, res, env, body) {
  const email = String(body.email || '')
    .trim()
    .toLowerCase()
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter the email address of your admin account.')
  const siteUrl = String(env.SITE_URL || '')
    .trim()
    .replace(/\/+$/, '')
  if (!/^https:\/\//i.test(siteUrl)) {
    throw new HttpError(503, 'Password reset needs SITE_URL to be set to the public https address of this site.')
  }
  await requestPasswordReset(env, email, `${siteUrl}/admin/`)
  return sendJson(res, 200, {
    ok: true,
    message: 'If that email belongs to an admin account, a reset link is on its way. Check your inbox and spam folder.',
  })
}

async function resetPassword(req, res, env, body) {
  const password = String(body.password || '')
  const accessToken = String(body.accessToken || '')
  if (password.length < 10) throw new HttpError(400, 'Choose a password with at least 10 characters.')
  if (password.length > 200) throw new HttpError(400, 'That password is too long.')
  if (!accessToken)
    throw new HttpError(400, 'The reset link is missing its token. Open the link from your email again.')
  await setPasswordWithToken(env, accessToken, password)
  return sendJson(res, 200, { ok: true, message: 'Password updated. You can sign in with your new password now.' })
}

// ---------------------------------------------------------------------------
// Content actions
// ---------------------------------------------------------------------------

async function saveSettings(res, env, body) {
  if (!isObj(body.data)) throw new HttpError(400, 'Settings payload must be an object.')
  const rows = await loadRows(env)
  const candidate = { ...rows, siteSettings: body.data }
  validatePublishedView(candidate)
  await sbUpsert(env, 'site_settings', { id: 1, data: body.data }, { onConflict: 'id' })
  return sendJson(res, 200, { ok: true, message: 'Saved. Publish the website to make these changes live.' })
}

async function savePage(res, env, body) {
  const page = String(body.page || '')
  if (!PAGES.has(page)) throw new HttpError(400, 'Unknown page.')
  if (!isObj(body.data)) throw new HttpError(400, 'Page payload must be an object.')
  const rows = await loadRows(env)
  const nextPages = rows.pages.some((p) => p.page === page)
    ? rows.pages.map((p) => (p.page === page ? { ...p, data: body.data } : p))
    : [...rows.pages, { page, data: body.data }]
  // Saving a page always validates the published view it belongs to.
  validatePublishedView({ ...rows, pages: nextPages })
  await sbUpsert(env, 'page_content', { page, data: body.data }, { onConflict: 'page' })
  return sendJson(res, 200, { ok: true, message: 'Saved. Publish the website to make these changes live.' })
}

const TABLES = {
  projects: { label: 'project', idKey: 'projects', reorderAction: 'reorder-projects' },
  services: { label: 'service', idKey: 'services', reorderAction: 'reorder-services' },
}

async function saveEntry(res, env, body, table) {
  const meta = TABLES[table]
  const id = String(body.id || '')
  const slug = String(body.slug || '')
    .trim()
    .toLowerCase()
  const status = body.status === 'published' ? 'published' : 'draft'
  if (!SLUG_RE.test(slug) || slug.length > 80) {
    throw new HttpError(
      400,
      'The slug can only use lowercase letters, numbers and single hyphens (for example "night-shift").',
    )
  }
  if (!isObj(body.data)) throw new HttpError(400, 'Content payload must be an object.')
  const rows = await loadRows(env)
  const list = rows[table]
  const idx = id ? list.findIndex((row) => row.id === id) : -1
  if (id && idx < 0) throw new HttpError(404, `That ${meta.label} no longer exists. Reload the CMS.`)
  if (list.some((row, i) => i !== idx && row.slug === slug)) {
    throw new HttpError(409, `The slug "${slug}" is already used by another ${meta.label}.`)
  }
  const sortOrder = idx >= 0 ? list[idx].sort_order : Math.max(0, ...list.map((row) => row.sort_order || 0)) + 1
  const fields = { slug, status, sort_order: sortOrder, data: body.data }
  const next = list.slice()
  if (idx >= 0) next[idx] = { ...next[idx], ...fields }
  else next.push({ ...fields, id: '' })
  const wasPublished = idx >= 0 && list[idx].status === 'published'
  // Only the published view matters to the build: a draft that has never been
  // published is saved as-is, while publishing (or unpublishing) must leave a
  // valid site behind.
  if (status === 'published' || wasPublished) validatePublishedView({ ...rows, [table]: next })

  const saved = idx >= 0 ? await sbUpdate(env, `${table}?id=eq.${enc(id)}`, fields) : await sbInsert(env, table, fields)
  const row = Array.isArray(saved) ? saved[0] : null
  return sendJson(res, 200, {
    ok: true,
    row,
    message:
      status === 'published'
        ? 'Saved. Publish the website to make these changes live.'
        : 'Draft saved. It stays off the public website until you publish it.',
  })
}

async function deleteEntry(res, env, body, table) {
  const meta = TABLES[table]
  const id = String(body.id || '')
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Missing entry id.')
  const rows = await loadRows(env)
  const list = rows[table]
  const row = list.find((r) => r.id === id)
  if (!row) throw new HttpError(404, `That ${meta.label} no longer exists.`)
  const next = list.filter((r) => r.id !== id)
  // Blocks deletion while any published page still links to this entry.
  validatePublishedView({ ...rows, [table]: next })
  await sbDelete(env, `${table}?id=eq.${enc(id)}`)
  return sendJson(res, 200, {
    ok: true,
    message: `Deleted the ${meta.label}. Publish the website to remove it from the live site.`,
  })
}

async function reorderEntries(res, env, body, table) {
  const ids = Array.isArray(body.ids) ? body.ids.map(String) : null
  if (!ids || ids.some((id) => !UUID_RE.test(id))) throw new HttpError(400, 'Missing entry ids.')
  const rows = await loadRows(env)
  const list = rows[table]
  const current = new Set(list.map((r) => r.id))
  // A permutation must name every entry exactly once: duplicates would leave
  // one entry out and write the same row twice.
  if (ids.length !== list.length || new Set(ids).size !== ids.length || ids.some((id) => !current.has(id))) {
    throw new HttpError(409, 'The list changed since it was loaded. Reload the CMS and try again.')
  }
  await Promise.all(ids.map((id, index) => sbUpdate(env, `${table}?id=eq.${enc(id)}`, { sort_order: index + 1 })))
  return sendJson(res, 200, { ok: true, message: 'Order saved. Publish the website to apply it.' })
}

// ---------------------------------------------------------------------------
// Media library
// ---------------------------------------------------------------------------

async function mediaUpdate(res, env, body) {
  const key = String(body.key || '')
  const rows = await sbSelect(env, `media_assets?key=eq.${enc(key)}&select=*`)
  const row = Array.isArray(rows) ? rows[0] : null
  if (!row) throw new HttpError(404, 'That media item no longer exists.')
  const patch = {}
  if ('alt' in body)
    patch.alt = String(body.alt || '')
      .trim()
      .slice(0, 300)
  if ('credit' in body)
    patch.credit = String(body.credit || '')
      .trim()
      .slice(0, 160)
  if ('creditUrl' in body) {
    const value = String(body.creditUrl || '').trim()
    if (value && !/^https:\/\//i.test(value)) throw new HttpError(400, 'The credit link must start with https://')
    patch.credit_url = value.slice(0, 400)
  }
  if (row.kind === 'video' && isObj(body.meta)) {
    const next = { ...(row.meta || {}) }
    for (const field of ['label', 'meta', 'runtime', 'title']) {
      if (typeof body.meta[field] === 'string') next[field] = body.meta[field].trim().slice(0, 120)
    }
    for (const field of ['portrait', 'autoplay']) {
      if (typeof body.meta[field] === 'boolean') next[field] = body.meta[field]
    }
    if (typeof body.meta.posterKey === 'string' && body.meta.posterKey && body.meta.posterKey !== next.posterKey) {
      const poster = await sbSelect(env, `media_assets?key=eq.${enc(body.meta.posterKey)}&select=key,kind`)
      if (!Array.isArray(poster) || poster[0]?.kind !== 'photo')
        throw new HttpError(400, 'The poster must be an image from the library.')
      next.posterKey = body.meta.posterKey
    }
    patch.meta = next
  }
  if (!Object.keys(patch).length) throw new HttpError(400, 'Nothing to update.')
  await sbUpdate(env, `media_assets?key=eq.${enc(key)}`, patch)
  return sendJson(res, 200, { ok: true, message: 'Media details saved.' })
}

async function queueRetirement(env, { key, oldPaths, oldUrl, oldPath, reason }) {
  const rows = await sbInsert(env, 'media_retirements', {
    asset_key: key,
    old_path: oldPath,
    old_url: oldUrl || '',
    reason,
    status: 'pending',
    detail: JSON.stringify({ paths: oldPaths }),
  })
  return Array.isArray(rows) ? rows[0] : null
}

async function mediaDelete(res, env, body) {
  const key = String(body.key || '')
  const rows = await loadRows(env)
  const row = rows.media.find((m) => m.key === key)
  if (!row) throw new HttpError(404, 'That media item no longer exists.')
  const usage = mediaUsage(normaliseContentRows(rows)).get(key) || []
  if (usage.length) {
    throw new ValidationFailure([
      `"${key}" is still used by: ${usage.join('; ')}. Replace it or remove it there first.`,
    ])
  }
  const paths = [...assetObjectPaths(row, env)]
  // The binary is queued for removal after the next successful deployment so
  // the live site never loses a file it may still be serving.
  await queueRetirement(env, {
    key,
    oldPaths: paths,
    oldUrl: row.url,
    oldPath: paths[0] || row.path,
    reason: 'deleted',
  })
  await sbDelete(env, `media_assets?key=eq.${enc(key)}`)
  return sendJson(res, 200, {
    ok: true,
    message: 'Removed from the library. The old file is deleted after the next successful publish.',
  })
}

function param(query, name) {
  const value = query[name]
  return String(Array.isArray(value) ? value[0] : value || '')
}

async function mediaUpload(req, res, env, query) {
  await requireAdmin(req, res, env)
  const mode = param(query, 'mode') === 'replace' ? 'replace' : 'create'
  const filename = param(query, 'filename')
  const declared = getHeader(req, 'content-type')
  const wantedKind = param(query, 'kind')

  if (mode === 'replace') {
    const key = param(query, 'key')
    const rows = await sbSelect(env, `media_assets?key=eq.${enc(key)}&select=*`)
    const row = Array.isArray(rows) ? rows[0] : null
    if (!row) throw new HttpError(404, 'That media item no longer exists.')
    let raw
    try {
      raw = await readRawBody(req, { maxBytes: MAX_UPLOAD_BYTES })
    } catch (err) {
      if (err instanceof HttpError) throw err
      throw new HttpError(400, 'The upload could not be read.')
    }
    const check = validateUpload({ bytes: raw, declaredType: declared, allowedKinds: [row.kind] })
    if (!check.ok) throw new HttpError(check.status, check.error)
    const objectPath = `uploads/${row.key}/${Date.now()}-${safeName(filename || row.key)}.${check.ext}`
    const uploaded = await storageUpload(env, objectPath, raw, check.mime)
    const oldPaths = [...assetObjectPaths(row, env)]
    // Queue the old file before the row starts pointing at the new one, so a
    // saved replacement always has its retirement record. If either write
    // fails, the request is undone: the new object is removed and the queued
    // retirement dropped. A retirement left behind by a failed undo is
    // harmless because cleanup keeps any file a media row still serves.
    let retirement
    try {
      retirement = await queueRetirement(env, {
        key: row.key,
        oldPaths,
        oldUrl: row.url,
        oldPath: oldPaths[0] || row.path,
        reason: 'replaced',
      })
      await sbUpdate(env, `media_assets?key=eq.${enc(row.key)}`, {
        path: uploaded.path,
        url: uploaded.url,
        variants: {},
        mime: check.mime,
        width: check.width,
        height: check.height,
        bytes: raw.length,
      })
    } catch (err) {
      await storageRemove(env, uploaded.path).catch(() => {})
      if (retirement?.id) {
        await sbDelete(env, `media_retirements?id=eq.${enc(retirement.id)}&status=eq.pending`).catch(() => {})
      }
      throw err
    }
    return sendJson(res, 200, {
      ok: true,
      key: row.key,
      message:
        'Replaced. The live website keeps the old file until the next publish succeeds; then it is removed automatically.',
    })
  }

  let raw
  try {
    raw = await readRawBody(req, { maxBytes: MAX_UPLOAD_BYTES })
  } catch (err) {
    if (err instanceof HttpError) throw err
    throw new HttpError(400, 'The upload could not be read.')
  }
  const allowedKinds = wantedKind === 'photo' || wantedKind === 'video' ? [wantedKind] : ['photo', 'video']
  const check = validateUpload({ bytes: raw, declaredType: declared, allowedKinds })
  if (!check.ok) throw new HttpError(check.status, check.error)

  let videoMeta = {}
  if (check.kind === 'video') {
    const posterKey = param(query, 'posterKey')
    const poster = posterKey ? await sbSelect(env, `media_assets?key=eq.${enc(posterKey)}&select=key,kind`) : []
    if (!Array.isArray(poster) || poster[0]?.kind !== 'photo') {
      throw new HttpError(400, 'A video needs a poster image. Choose one from the image library.')
    }
    videoMeta = {
      posterKey,
      label: safeName(filename || 'film').replace(/-/g, ' '),
      meta: '',
      portrait: false,
      autoplay: false,
    }
  }

  const base = `${check.kind === 'video' ? 'video' : 'photo'}-${safeName(filename || 'upload')}`.slice(0, 56)
  const existing = await sbSelect(env, 'media_assets?select=key')
  const taken = new Set((existing || []).map((r) => r.key))
  let key = base
  for (let n = 1; taken.has(key); n += 1) key = `${base}-${n}`

  const objectPath = `uploads/${key}/${safeName(filename || key)}.${check.ext}`
  const uploaded = await storageUpload(env, objectPath, raw, check.mime)
  let saved
  try {
    saved = await sbInsert(env, 'media_assets', {
      key,
      kind: check.kind,
      path: uploaded.path,
      url: uploaded.url,
      variants: {},
      mime: check.mime,
      width: check.width,
      height: check.height,
      bytes: raw.length,
      alt: param(query, 'alt').trim().slice(0, 300),
      credit: param(query, 'credit').trim().slice(0, 160),
      credit_url: '',
      meta: videoMeta,
    })
  } catch (err) {
    // Do not leave an orphaned object behind when the row could not be saved.
    await storageRemove(env, uploaded.path).catch(() => {})
    throw err
  }
  const row = Array.isArray(saved) ? saved[0] : null
  return sendJson(res, 200, { ok: true, key, asset: row, message: 'Uploaded to the media library.' })
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

async function enquiryUpdate(res, env, body) {
  const id = String(body.id || '')
  const status = String(body.status || '')
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Missing enquiry id.')
  if (!['new', 'read', 'replied'].includes(status)) throw new HttpError(400, 'Unknown enquiry status.')
  const now = new Date().toISOString()
  const patch = { status }
  if (status === 'read') patch.read_at = now
  if (status === 'replied') patch.replied_at = now
  await sbUpdate(env, `contact_enquiries?id=eq.${enc(id)}`, patch)
  return sendJson(res, 200, { ok: true })
}

async function enquiryDelete(res, env, body) {
  const id = String(body.id || '')
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Missing enquiry id.')
  await sbDelete(env, `contact_enquiries?id=eq.${enc(id)}`)
  return sendJson(res, 200, { ok: true })
}
