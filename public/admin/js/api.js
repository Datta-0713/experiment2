// Client for the CMS server endpoint. All requests are same-origin and rely
// on the HttpOnly admin session cookies set by /api/admin; no Supabase key or
// token is ever stored in browser JavaScript.

export class ApiError extends Error {
  constructor(message, { status = 0, errors = [], code = '' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.code = code
  }
}

let unauthorizedHandler = null
// Incremented whenever the signed-in session changes. A request remembers the
// epoch it was sent in, so a late 401 from an earlier session (for example a
// poll that was still in flight when the admin signed out and back in) cannot
// end the session that is active now.
let sessionEpoch = 0

export function beginSession() {
  sessionEpoch += 1
}

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

async function parse(res, startedEpoch) {
  const data = await res.json().catch(() => null)
  if (res.ok && data && data.ok) return data
  const fallback =
    res.status === 413
      ? 'That file is too large. Files must be 4 MB or smaller.'
      : `The request failed (${res.status}). Please try again.`
  const error = new ApiError(data?.error || fallback, {
    status: res.status,
    errors: Array.isArray(data?.errors) ? data.errors : [],
    code: data?.code || '',
  })
  if (res.status === 401 && unauthorizedHandler && startedEpoch === sessionEpoch) unauthorizedHandler(error)
  throw error
}

/** POST { action, ...payload } to /api/admin as JSON. */
export async function api(action, payload = {}) {
  const startedEpoch = sessionEpoch
  let res
  try {
    res = await fetch('/api/admin', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }
  return parse(res, startedEpoch)
}

/** POST raw file bytes to /api/admin?action=media-upload. */
export async function uploadMedia({
  file,
  mode = 'create',
  key = '',
  kind = '',
  alt = '',
  credit = '',
  posterKey = '',
}) {
  const startedEpoch = sessionEpoch
  const query = new URLSearchParams({
    action: 'media-upload',
    mode,
    key,
    kind,
    filename: file.name || 'upload',
    alt,
    credit,
    posterKey,
  })
  let res
  try {
    res = await fetch(`/api/admin?${query.toString()}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': file.type || 'application/octet-stream', Accept: 'application/json' },
      body: file,
    })
  } catch {
    throw new ApiError('Upload failed: could not reach the server.')
  }
  return parse(res, startedEpoch)
}

/** Trigger a Vercel deployment through /api/publish. */
export async function requestPublish() {
  const startedEpoch = sessionEpoch
  let res
  try {
    res = await fetch('/api/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }
  return parse(res, startedEpoch)
}

/**
 * Close the newest open publish request. `runId` is the run the confirmation
 * was shown for: the server refuses to close a different, newer run.
 */
export async function cancelPublish(runId) {
  const startedEpoch = sessionEpoch
  let res
  try {
    res = await fetch('/api/publish', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action: 'cancel', runId: runId || '' }),
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }
  return parse(res, startedEpoch)
}
