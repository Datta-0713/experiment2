// Minimal request/response doubles for calling the Vercel API handlers
// directly from node:test. Handlers read the raw request stream, so the mock
// request is a Readable with `method`, `headers`, `query` and `socket`.
import { Readable } from 'node:stream'

export function mockReq({ method = 'POST', body, headers = {}, query, url = '/api/test' } = {}) {
  let chunks = []
  if (Buffer.isBuffer(body)) chunks = [body]
  else if (typeof body === 'string') chunks = [Buffer.from(body, 'utf8')]
  else if (body !== undefined) chunks = [Buffer.from(JSON.stringify(body), 'utf8')]
  const req = Readable.from(chunks)
  req.method = method
  req.headers = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]))
  req.query = query
  req.url = url
  req.socket = { remoteAddress: '127.0.0.1' }
  return req
}

export function mockRes() {
  const state = { status: 0, headers: {}, body: '', ended: false }
  const res = {
    statusCode: 200,
    setHeader(key, value) {
      state.headers[key.toLowerCase()] = value
    },
    getHeader(key) {
      return state.headers[key.toLowerCase()]
    },
    removeHeader(key) {
      delete state.headers[key.toLowerCase()]
    },
    end(chunk) {
      if (chunk !== undefined && chunk !== null) {
        state.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      }
      state.status = res.statusCode
      state.ended = true
    },
  }
  return {
    res,
    state,
    get status() {
      return state.status || res.statusCode
    },
    get headers() {
      return state.headers
    },
    get text() {
      return state.body
    },
    get json() {
      try {
        return JSON.parse(state.body)
      } catch {
        return null
      }
    },
    get cookies() {
      const raw = state.headers['set-cookie']
      return (Array.isArray(raw) ? raw : raw ? [raw] : []).map((line) => line.split(';')[0])
    },
  }
}

/** Turn Set-Cookie lines into a Cookie request header value. */
export function cookieHeader(setCookieHeader) {
  const lines = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : []
  return lines
    .map((line) => line.split(';')[0])
    .filter((pair) => !pair.endsWith('='))
    .join('; ')
}

/** Invoke a handler with a JSON body and return the mock response. */
export async function callHandler(handler, { method = 'POST', body, headers = {}, query } = {}) {
  const out = mockRes()
  await handler(mockReq({ method, body, headers, query }), out.res)
  return out
}

/**
 * Replace global fetch so calls to one URL prefix are handled locally while
 * everything else (e.g. the fake Supabase server) still goes out over HTTP.
 */
export function stubFetch(prefix, handler) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.startsWith(prefix)) {
      calls.push({ url, init })
      return handler(url, init)
    }
    return original(input, init)
  }
  return {
    calls,
    restore() {
      globalThis.fetch = original
    },
  }
}

/** True when a Cookie header produced by the API carries every required attribute. */
export function assertHardenedCookie(assert, line, { name, path = '/api' }) {
  assert.ok(line.startsWith(`${name}=`), `cookie should start with ${name}=`)
  assert.match(line, /;\s*HttpOnly/i)
  assert.match(line, /;\s*SameSite=Strict/i)
  assert.ok(line.includes(`Path=${path}`), `cookie should be scoped to Path=${path}`)
}
