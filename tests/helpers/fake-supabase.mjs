// In-memory stand-in for the three Supabase services the app talks to over
// HTTP: PostgREST (/rest/v1), Storage (/storage/v1) and GoTrue (/auth/v1).
// It implements only the query shapes the app actually sends (eq / neq / in /
// is filters, select, order, limit, on_conflict upserts), so tests exercise
// the real fetch calls without needing a hosted project.
import http from 'node:http'
import crypto from 'node:crypto'

const TABLE_DEFAULTS = {
  projects: () => ({
    id: crypto.randomUUID(),
    sort_order: 0,
    status: 'draft',
    data: {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }),
  services: () => ({
    id: crypto.randomUUID(),
    sort_order: 0,
    status: 'draft',
    data: {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }),
  media_assets: () => ({
    id: crypto.randomUUID(),
    kind: 'photo',
    path: '',
    url: '',
    variants: {},
    mime: '',
    width: null,
    height: null,
    bytes: null,
    alt: '',
    credit: '',
    credit_url: '',
    meta: {},
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }),
  media_retirements: () => ({
    id: crypto.randomUUID(),
    asset_key: '',
    old_path: '',
    old_url: '',
    reason: 'replaced',
    status: 'pending',
    detail: '',
    publish_run_id: null,
    created_at: new Date().toISOString(),
    resolved_at: null,
  }),
  contact_enquiries: () => ({
    id: crypto.randomUUID(),
    name: '',
    email: '',
    company: '',
    service_slug: '',
    message: '',
    status: 'new',
    notification_status: 'not_configured',
    notification_error: '',
    created_at: new Date().toISOString(),
    read_at: null,
    replied_at: null,
  }),
  publish_runs: () => ({
    id: crypto.randomUUID(),
    status: 'queued',
    triggered_by: '',
    detail: '',
    deployment_id: '',
    deployment_url: '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    completed_at: null,
  }),
  site_settings: () => ({ id: 1, data: {}, updated_at: new Date().toISOString() }),
  page_content: () => ({ page: '', data: {}, updated_at: new Date().toISOString() }),
  cms_lock: () => ({ id: 1, holder: null, expires_at: '1970-01-01T00:00:00.000Z' }),
}

// Columns that behave like UNIQUE constraints in Postgres.
const UNIQUE = {
  projects: [['slug']],
  services: [['slug']],
  media_assets: [['key']],
  page_content: [['page']],
  site_settings: [['id']],
}
const PRIMARY_KEY = { page_content: 'page', site_settings: 'id' }

function parseFilter(col, raw) {
  const m = /^(eq|neq|in|is|lt|gte)\.(.*)$/s.exec(raw)
  if (!m) throw new Error(`fake-supabase: unsupported filter ${col}=${raw}`)
  const [, op, value] = m
  if (op === 'eq') return (row) => String(row[col]) === value
  if (op === 'neq') return (row) => String(row[col]) !== value
  // ISO-8601 UTC timestamps compare correctly as plain strings.
  if (op === 'lt') return (row) => row[col] != null && String(row[col]) < value
  if (op === 'gte') return (row) => row[col] != null && String(row[col]) >= value
  if (op === 'is')
    return (row) => (value === 'null' ? row[col] === null || row[col] === undefined : String(row[col]) === value)
  const items = value
    .replace(/^\(/, '')
    .replace(/\)$/, '')
    .split(',')
    .map((s) => s.trim().replace(/^"|"$/g, ''))
  return (row) => items.includes(String(row[col]))
}

function parseQuery(searchParams) {
  const q = { filters: [], select: '*', order: [], limit: 0, offset: 0, onConflict: '' }
  for (const [key, value] of searchParams) {
    if (key === 'select') q.select = value
    else if (key === 'order')
      q.order = value.split(',').map((part) => {
        const [col, dir] = part.split('.')
        return { col, sign: dir === 'desc' ? -1 : 1 }
      })
    else if (key === 'limit') q.limit = Number(value) || 0
    else if (key === 'offset') q.offset = Number(value) || 0
    else if (key === 'on_conflict') q.onConflict = value
    else q.filters.push(parseFilter(key, value))
  }
  return q
}

function project(row, select) {
  if (!select || select === '*') return structuredClone(row)
  const cols = select.split(',').map((c) => c.trim())
  const out = {}
  for (const col of cols) if (col in row) out[col] = structuredClone(row[col])
  return out
}

function applyQuery(rows, q) {
  let out = rows.filter((row) => q.filters.every((fn) => fn(row)))
  if (q.order.length) {
    out = out.slice().sort((a, b) => {
      for (const { col, sign } of q.order) {
        const x = a[col] ?? ''
        const y = b[col] ?? ''
        if (x < y) return -1 * sign
        if (x > y) return 1 * sign
      }
      return 0
    })
  }
  if (q.offset) out = out.slice(q.offset)
  if (q.limit) out = out.slice(0, q.limit)
  return out
}

function withDefaults(table, row) {
  const defaults = TABLE_DEFAULTS[table] ? TABLE_DEFAULTS[table]() : {}
  const out = { ...defaults }
  for (const [key, value] of Object.entries(row)) if (value !== undefined) out[key] = value
  return out
}

// True when any UNIQUE column group repeats within `rows` (Postgres would
// reject the whole statement with 23505).
function hasDuplicate(table, rows) {
  const keys = UNIQUE[table] || []
  return keys.some((cols) => {
    const seen = new Set()
    for (const row of rows) {
      const sig = JSON.stringify(cols.map((col) => row[col]))
      if (seen.has(sig)) return true
      seen.add(sig)
    }
    return false
  })
}

/**
 * @param {object} opts
 * @param {Record<string, object[]>} [opts.tables] initial rows per table
 * @param {{id?: string, email: string, password: string, role?: string, user_metadata?: object}[]} [opts.users]
 * @param {Record<string, string|Buffer>} [opts.storage] initial storage objects (path → bytes)
 */
export async function startFakeSupabase({ tables = {}, users = [], storage = {} } = {}) {
  const state = {
    tables: {},
    // Accounts carry a stable id (derived from the email when not given) so
    // later lookups find the stored record again.
    users: users.map((u) => ({ ...u, id: u.id || `user-${u.email}` })),
    storage: new Map(Object.entries(storage).map(([k, v]) => [k, Buffer.isBuffer(v) ? v : Buffer.from(v)])),
    sessions: new Map(),
    refresh: new Map(),
    requests: [],
    gotrue: [],
    failures: [],
    storageFailures: [],
    tokenCounter: 0,
  }
  for (const [name, rows] of Object.entries(tables)) state.tables[name] = rows.map((r) => structuredClone(r))

  const now = () => new Date().toISOString()
  const publicUser = (u) => ({
    id: u.id || `user-${u.email}`,
    email: u.email,
    aud: 'authenticated',
    app_metadata: { provider: 'email', ...(u.role ? { role: u.role } : {}), ...(u.app_metadata || {}) },
    user_metadata: u.user_metadata || {},
  })

  // The stored account behind a user id, so /user and token refresh return
  // current metadata (role changes) rather than the sign-in snapshot.
  function currentUser(userId, fallback) {
    return state.users.find((u) => u.id === userId) || fallback
  }

  // A login starts a new session identity; refreshing keeps the same identity
  // with a new token pair (the old refresh token stops working, as in GoTrue),
  // so logging out with the newest tokens ends the whole session.
  function issueSession(user, sessionId = crypto.randomUUID()) {
    state.tokenCounter += 1
    const session = {
      session_id: sessionId,
      user_id: user.id || `user-${user.email}`,
      access_token: `access-${state.tokenCounter}-${crypto.randomUUID().slice(0, 8)}`,
      refresh_token: `refresh-${state.tokenCounter}-${crypto.randomUUID().slice(0, 8)}`,
      token_type: 'bearer',
      expires_in: 3600,
      user: publicUser(user),
    }
    state.sessions.set(session.access_token, session)
    state.refresh.set(session.refresh_token, session)
    return session
  }

  function revokeSession(sessionId) {
    for (const map of [state.sessions, state.refresh]) {
      for (const [token, session] of map) if (session.session_id === sessionId) map.delete(token)
    }
  }

  function send(res, status, body) {
    const payload = body === undefined ? '' : JSON.stringify(body)
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(payload)
  }

  async function handleRest(req, res, url, table, raw) {
    const q = parseQuery(url.searchParams)
    state.requests.push({
      service: 'rest',
      method: req.method,
      table,
      query: url.search,
      body: raw.length ? safeJson(raw) : undefined,
    })
    const failure = state.failures.find(
      (f) => f.table === table && (!f.method || f.method === req.method) && f.times > 0,
    )
    if (failure) {
      failure.times -= 1
      return send(res, failure.status || 500, { message: 'injected failure', code: 'XX000' })
    }
    const rows = (state.tables[table] ||= [])
    if (req.method === 'GET') {
      return send(
        res,
        200,
        applyQuery(rows, q).map((row) => project(row, q.select)),
      )
    }
    if (req.method === 'POST') {
      const prefer = String(req.headers.prefer || '')
      const body = raw.length ? safeJson(raw) : []
      const incoming = (Array.isArray(body) ? body : [body]).filter(Boolean)
      const isUpsert = /resolution=(ignore|merge)-duplicates/.test(prefer) || url.searchParams.has('on_conflict')
      const conflictCols = q.onConflict ? q.onConflict.split(',') : [PRIMARY_KEY[table] || 'id']
      // Stage the whole batch first and commit only if every row passes: a
      // constraint failure rolls the request back as a whole (PostgREST runs
      // each request in one transaction), so no earlier row may be kept.
      const staged = rows.slice()
      const out = []
      for (const item of incoming) {
        if (isUpsert) {
          const index = staged.findIndex((row) => conflictCols.every((col) => row[col] === item[col]))
          if (index >= 0) {
            if (/resolution=ignore-duplicates/.test(prefer)) continue
            const merged = { ...staged[index], ...item }
            if ('updated_at' in merged) merged.updated_at = now()
            staged[index] = merged
            out.push(project(merged, q.select))
            continue
          }
        }
        const candidate = withDefaults(table, item)
        staged.push(candidate)
        out.push(project(candidate, q.select))
      }
      if (hasDuplicate(table, staged)) {
        return send(res, 409, { code: '23505', message: 'duplicate key value violates unique constraint' })
      }
      state.tables[table] = staged
      return send(res, 201, out)
    }
    if (req.method === 'PATCH') {
      const patch = raw.length ? safeJson(raw) : {}
      const matched = new Set(applyQuery(rows, q))
      const out = []
      const next = rows.map((row) => {
        if (!matched.has(row)) return row
        const merged = { ...row, ...patch }
        if ('updated_at' in merged) merged.updated_at = now()
        out.push(project(merged, q.select))
        return merged
      })
      // A PATCH that would collide with another row's unique value changes
      // nothing and answers 409, like Postgres.
      if (hasDuplicate(table, next)) {
        return send(res, 409, { code: '23505', message: 'duplicate key value violates unique constraint' })
      }
      state.tables[table] = next
      return send(res, 200, out)
    }
    if (req.method === 'DELETE') {
      const matched = applyQuery(rows, q)
      const removed = new Set(matched)
      state.tables[table] = rows.filter((row) => !removed.has(row))
      return send(
        res,
        200,
        matched.map((row) => project(row, q.select)),
      )
    }
    return send(res, 405, { message: 'method not allowed' })
  }

  // Injected storage failures: `after` calls pass first, then `times` calls fail.
  function nextStorageFailure(method) {
    const failure = state.storageFailures.find(
      (f) => (f.method || 'POST') === method && (f.times > 0 || (f.after || 0) > 0),
    )
    if (!failure) return null
    if ((failure.after || 0) > 0) {
      failure.after -= 1
      return null
    }
    failure.times -= 1
    return failure
  }

  function handleStorage(req, res, url, raw) {
    const decoded = decodeURIComponent(url.pathname)
    const publicPrefix = '/storage/v1/object/public/media/'
    const objectPrefix = '/storage/v1/object/media/'
    state.requests.push({ service: 'storage', method: req.method, path: decoded })
    if (req.method === 'GET' && decoded.startsWith(publicPrefix)) {
      const key = decoded.slice(publicPrefix.length)
      if (!state.storage.has(key)) return send(res, 404, { message: 'Object not found' })
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' })
      return res.end(state.storage.get(key))
    }
    if (decoded.startsWith(objectPrefix)) {
      const key = decoded.slice(objectPrefix.length)
      if (req.method === 'POST' || req.method === 'PUT') {
        const failure = nextStorageFailure(req.method)
        if (failure) return send(res, failure.status || 500, { message: 'injected storage failure' })
        state.storage.set(key, Buffer.from(raw))
        return send(res, 200, { Key: `media/${key}` })
      }
      if (req.method === 'DELETE') {
        const failure = nextStorageFailure(req.method)
        if (failure) return send(res, failure.status || 500, { message: 'injected storage failure' })
        if (!state.storage.has(key)) return send(res, 404, { message: 'Object not found' })
        state.storage.delete(key)
        return send(res, 200, { message: 'Successfully deleted' })
      }
    }
    return send(res, 404, { message: 'not found' })
  }

  async function handleAuth(req, res, url, raw) {
    const body = raw.length ? safeJson(raw) : {}
    const path = url.pathname.replace(/^\/auth\/v1\//, '')
    const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
    state.gotrue.push({ method: req.method, path, query: url.search, body, bearer })
    if (path === 'token' && req.method === 'POST') {
      const grant = url.searchParams.get('grant_type')
      if (grant === 'password') {
        const email = String(body.email || '').toLowerCase()
        const user = state.users.find((u) => String(u.email).toLowerCase() === email && u.password === body.password)
        if (!user) return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' })
        return send(res, 200, issueSession(user))
      }
      if (grant === 'refresh_token') {
        const previous = state.refresh.get(body.refresh_token)
        if (!previous) return send(res, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' })
        // Rotate: the presented refresh token is spent, the session identity
        // stays the same, and the stored account is read fresh.
        state.refresh.delete(body.refresh_token)
        const user = currentUser(previous.user_id, previous.user)
        return send(res, 200, issueSession(user, previous.session_id))
      }
      return send(res, 400, { error: 'unsupported_grant_type' })
    }
    if (path === 'recover' && req.method === 'POST') return send(res, 200, {})
    if (path === 'logout' && req.method === 'POST') {
      // Logging out revokes every token pair of this session (including pairs
      // issued by earlier refreshes); other sessions of the user stay valid.
      const session = state.sessions.get(bearer) || state.refresh.get(bearer)
      if (session) revokeSession(session.session_id)
      res.writeHead(204)
      return res.end()
    }
    if (path === 'user' && req.method === 'GET') {
      const session = state.sessions.get(bearer)
      if (!session) return send(res, 401, { message: 'invalid JWT: unable to parse or verify signature' })
      return send(res, 200, publicUser(currentUser(session.user_id, session.user)))
    }
    if (path === 'user' && req.method === 'PUT') {
      const session = state.sessions.get(bearer)
      if (!session) return send(res, 401, { message: 'invalid JWT' })
      // The session carries a public copy of the user; update the stored account.
      const record = state.users.find((u) => u.id === session.user_id)
      if (!record) return send(res, 404, { message: 'user not found' })
      if (typeof body.password === 'string') record.password = body.password
      return send(res, 200, publicUser(record))
    }
    return send(res, 404, { message: 'not found' })
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const raw = Buffer.concat(chunks)
      if (url.pathname.startsWith('/rest/v1/')) {
        return await handleRest(req, res, url, decodeURIComponent(url.pathname.slice('/rest/v1/'.length)), raw)
      }
      if (url.pathname.startsWith('/storage/v1/')) return handleStorage(req, res, url, raw)
      if (url.pathname.startsWith('/auth/v1/')) return await handleAuth(req, res, url, raw)
      return send(res, 404, { message: 'unknown fake-supabase route' })
    } catch (err) {
      return send(res, 500, { message: String(err?.stack || err) })
    }
  })
  // A bind failure (for example a sandbox that forbids loopback listeners)
  // emits `error` instead of calling back; surface it as a setup rejection.
  await new Promise((resolve, reject) => {
    const onError = (err) => reject(err)
    server.once('error', onError)
    server.listen(0, '127.0.0.1', () => {
      server.off('error', onError)
      resolve()
    })
  })
  const url = `http://127.0.0.1:${server.address().port}`

  return {
    url,
    state,
    env: { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key' },
    /** Rows of one table (live array; an unseeded table is created on demand). */
    table: (name) => (state.tables[name] ||= []),
    /** Make the next `times` calls to a table fail. */
    fail(table, { method, status = 500, times = 1 } = {}) {
      state.failures.push({ table, method, status, times })
    },
    failStorage({ method = 'POST', status = 500, times = 1, after = 0 } = {}) {
      state.storageFailures.push({ method, status, times, after })
    },
    /** Mint a session for an existing fake user without going through login. */
    sessionFor(email) {
      const user = state.users.find((u) => u.email === email)
      if (!user) throw new Error(`fake-supabase: no user ${email}`)
      return issueSession(user)
    },
    /** Change a fake account's fields (for example `role`) while tests run. */
    setUser(email, patch) {
      const user = state.users.find((u) => u.email === email)
      if (!user) throw new Error(`fake-supabase: no user ${email}`)
      Object.assign(user, patch)
    },
    async close() {
      server.closeAllConnections?.()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}

function safeJson(raw) {
  try {
    return JSON.parse(raw.toString('utf8'))
  } catch {
    return raw.toString('utf8')
  }
}

/** A valid 1×1 transparent PNG (67 bytes). */
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
