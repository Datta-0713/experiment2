// Media cleanup after a successful deployment.
//
// Replacing or deleting media never removes the old binary straight away: the
// live site keeps using it until the next deployment succeeds. The old path is
// queued in `media_retirements` and only removed once a verified Vercel
// webhook reports that the deployment built with the new content has been
// promoted to production and nothing references the old file any more. A
// failed deployment leaves the queue untouched, so the old binaries stay
// available.
import { sbSelect, sbUpdate, storageRemove, storagePathFromUrl } from './supabase.js'
import { normaliseContentRows, referencedKeys } from './references.js'

/**
 * Every storage object a media_assets row currently points at. Only URLs into
 * this project's media bucket count; an external URL is never a local object.
 */
export function assetObjectPaths(row, env = process.env) {
  const paths = new Set()
  const add = (p) => {
    if (p) paths.add(p)
  }
  const variants = row?.variants || {}
  add(storagePathFromUrl(row?.url, env))
  for (const list of [variants.webp, variants.avif]) {
    if (Array.isArray(list)) for (const item of list) add(storagePathFromUrl(item?.url, env))
  }
  // Single-file uploads store a real object path; the seeded photo rows keep a
  // base key ("photos/<id>") that is not itself a file and is ignored here.
  // Uploaded rows only ever store object paths the server generated itself.
  if (typeof row?.path === 'string' && /^uploads\//.test(row.path) && /\.[a-z0-9]+$/i.test(row.path)) {
    add(row.path)
  }
  return paths
}

// `detail` is a JSON object { paths, note }: paths is what cleanup still has to
// remove (so a retry after a partial failure knows every object), note is the
// human-readable outcome shown in the CMS.
function detailWith(paths, note) {
  return JSON.stringify({ paths, note: String(note || '').slice(0, 300) })
}

/** Storage object paths recorded on a retirement row. */
export function retirementPaths(retirement) {
  const paths = new Set()
  try {
    const detail = JSON.parse(retirement?.detail || '{}')
    if (Array.isArray(detail.paths)) for (const p of detail.paths) if (typeof p === 'string' && p) paths.add(p)
  } catch {
    // detail is plain text (for example a cleanup note); fall back to old_path
  }
  if (typeof retirement?.old_path === 'string' && retirement.old_path) paths.add(retirement.old_path)
  return [...paths]
}

/**
 * Decide what to do with each pending retirement.
 *   keep   → every listed file is still the live binary of a media row, or
 *            content still points at the asset key while its row is gone
 *   delete → remove the listed files that no media row points at; the asset is
 *            either replaced or no longer referenced by any content
 *
 * Every path is checked against the live ones, not just `old_path`: a
 * retirement may list several objects (variants), and any of them could have
 * become live again since the queue entry was written. Live files are never
 * part of a delete plan; they are simply left alone.
 */
export function planRetirements({ retirements = [], mediaRows = [], contentKeys = new Set(), env = process.env } = {}) {
  const livePaths = new Set()
  const rowKeys = new Set()
  for (const row of mediaRows) {
    rowKeys.add(row.key)
    for (const p of assetObjectPaths(row, env)) livePaths.add(p)
  }
  return retirements
    .filter((r) => r.status === 'pending')
    .map((r) => {
      const paths = retirementPaths(r)
      const removable = paths.filter((p) => !livePaths.has(p))
      if (!removable.length) {
        return {
          id: r.id,
          assetKey: r.asset_key,
          action: 'keep',
          reason: 'The old file is still the live binary for this asset.',
          paths,
        }
      }
      if (contentKeys.has(r.asset_key) && !rowKeys.has(r.asset_key)) {
        return {
          id: r.id,
          assetKey: r.asset_key,
          action: 'keep',
          reason: 'Content still references this asset but its library row is missing.',
          paths,
        }
      }
      const leftAlone = paths.length - removable.length
      return {
        id: r.id,
        assetKey: r.asset_key,
        action: 'delete',
        reason: leftAlone
          ? 'No content or media row uses the old file; files still in use were left alone.'
          : 'No content or media row uses the old file.',
        paths: removable,
      }
    })
}

/**
 * Load pending retirements, the media library and content, then execute the plan.
 *
 * `createdBefore` is the creation time of the publish run that just succeeded.
 * Only retirements queued before that moment are acted on: the build started
 * by the run read the media rows after the run was requested, so a file
 * replaced while that build was running may still be used by the deployment
 * that just went live. Retirements created after the cut-off stay pending for
 * a newer successful deployment.
 */
export async function processMediaRetirements(
  env,
  { runId = null, createdBefore = null, fetchImpl = fetch, removeImpl = storageRemove } = {},
) {
  const empty = { deleted: 0, kept: 0, pending: 0, results: [] }
  const [allRetirements, mediaRows, siteSettings, pages, projects, services] = await Promise.all([
    sbSelect(env, 'media_retirements?status=eq.pending&select=*&order=created_at.asc', { fetchImpl }),
    sbSelect(env, 'media_assets?select=key,path,url,variants,meta', { fetchImpl }),
    sbSelect(env, 'site_settings?id=eq.1&select=id,data', { fetchImpl }),
    sbSelect(env, 'page_content?select=page,data', { fetchImpl }),
    sbSelect(env, 'projects?select=slug,data', { fetchImpl }),
    sbSelect(env, 'services?select=slug,data', { fetchImpl }),
  ])
  const cutoff = createdBefore ? Date.parse(createdBefore) : NaN
  const retirements = Number.isFinite(cutoff)
    ? (allRetirements || []).filter((r) => Date.parse(r.created_at) <= cutoff)
    : allRetirements || []
  if (!retirements.length) return empty

  const media = mediaRows || []
  const contentKeys = referencedKeys(
    normaliseContentRows({
      siteSettings: Array.isArray(siteSettings) ? siteSettings[0]?.data : null,
      pages: pages || [],
      projects: projects || [],
      services: services || [],
      media,
    }),
  )
  const plan = planRetirements({ retirements, mediaRows: media, contentKeys, env })
  const results = []
  for (const item of plan) {
    const filter = `media_retirements?id=eq.${encodeURIComponent(item.id)}&status=eq.pending`
    if (item.action === 'keep') {
      await sbUpdate(
        env,
        filter,
        {
          status: 'kept',
          detail: detailWith(item.paths, item.reason),
          resolved_at: new Date().toISOString(),
          publish_run_id: runId,
        },
        { fetchImpl },
      )
      results.push({ ...item, done: 'kept' })
      continue
    }
    try {
      for (const path of item.paths) await removeImpl(env, path, { fetchImpl })
      await sbUpdate(
        env,
        filter,
        {
          status: 'deleted',
          detail: detailWith(item.paths, item.reason),
          resolved_at: new Date().toISOString(),
          publish_run_id: runId,
        },
        { fetchImpl },
      )
      results.push({ ...item, done: 'deleted' })
    } catch (err) {
      // Leave it pending so the next successful deployment retries and the CMS
      // keeps showing it as "pending cleanup" in the meantime. The path list
      // stays in `detail` so a retry still knows about every queued object
      // (including variants that failed after earlier ones were removed).
      const note = `Cleanup failed at ${new Date().toISOString()}: ${String(err?.message || err).slice(0, 200)}`
      await sbUpdate(env, filter, { detail: detailWith(item.paths, note) }, { fetchImpl }).catch(() => {})
      results.push({ ...item, done: 'pending', error: note })
    }
  }
  return {
    deleted: results.filter((r) => r.done === 'deleted').length,
    kept: results.filter((r) => r.done === 'kept').length,
    pending: results.filter((r) => r.done === 'pending').length,
    results,
  }
}
