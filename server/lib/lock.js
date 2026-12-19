// Cooperative write lock for the CMS.
//
// Saving content and deleting or replacing media each read the database,
// validate against what they read and then write. Run side by side, two
// requests can both pass validation (a page starts using an image while that
// image is being deleted) and leave a dangling reference behind. Every
// reference-sensitive mutation therefore runs under one short lease stored in
// the single `cms_lock` row: a conditional PATCH takes the lease only when it
// is free or expired and the lease is released in `finally`. An expired lease
// can always be taken over, so a crashed request never blocks the CMS for good.
//
// Expiry alone would let a slow request keep writing after another request
// took the lease over. That is prevented in the database, not here: while the
// lease is held, `runWithLease` makes every PostgREST write carry the holder in
// the `x-cms-lease` header, and statement triggers on the content and media
// tables (see the migration) reject any write whose header does not match the
// current, unexpired holder. A request that loses its lease therefore cannot
// write; its save fails and nothing is changed.
import crypto from 'node:crypto'
import { HttpError } from './http.js'
import { sbUpdate, runWithLease } from './supabase.js'

// Long enough for a 4 MB upload plus a few writes, short enough that a crashed
// request only blocks the CMS briefly.
export const LOCK_LEASE_MS = 60_000
const LEASE_FREE = '1970-01-01T00:00:00.000Z'
const enc = encodeURIComponent

export class CmsBusyError extends HttpError {
  constructor() {
    super(409, 'Another change is being saved right now. Please try again in a moment.')
    this.name = 'CmsBusyError'
  }
}

export async function withCmsLock(
  env,
  fn,
  { fetchImpl = fetch, now = () => Date.now(), leaseMs = LOCK_LEASE_MS } = {},
) {
  const holder = crypto.randomUUID()
  const startedAt = now()
  const rows = await sbUpdate(
    env,
    `cms_lock?id=eq.1&expires_at=lt.${enc(new Date(startedAt).toISOString())}`,
    { holder, expires_at: new Date(startedAt + leaseMs).toISOString() },
    { fetchImpl },
  )
  if (!Array.isArray(rows) || !rows.length) throw new CmsBusyError()
  try {
    return await runWithLease(holder, fn)
  } finally {
    await sbUpdate(env, `cms_lock?id=eq.1&holder=eq.${enc(holder)}`, { expires_at: LEASE_FREE }, { fetchImpl }).catch(
      () => {},
    )
  }
}
