// Static server for the production build in `dist/`, used by the Playwright
// suite. It mirrors the Cloudflare Pages behaviours the site relies on so the
// tests exercise real headers and routing rather than a plain file server:
//
//   - `_headers` rules (splats, ordered rules, repeated headers joined with
//     ", ", `! Header` detaching an earlier value)
//   - `_redirects` rules (e.g. /work/index.html -> /work/ 301)
//   - directory index files with canonical trailing-slash URLs
//   - `404.html` with a 404 status for unknown routes
//   - `_headers` / `_redirects` are configuration, not served assets
//   - RFC 9110 Range requests for media, plus HEAD
//
// Run directly: `node tests/e2e/server.mjs` (127.0.0.1:4173 by default).
import http from 'node:http'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('../../dist', import.meta.url)))
const HOST = process.env.E2E_HOST || '127.0.0.1'
const PORT = Number(process.env.E2E_PORT || 4173)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json; charset=utf-8',
}

/** Convert a `_headers` / `_redirects` URL pattern to a RegExp. */
export function patternToRegExp(pattern) {
  let source = ''
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i]
    if (ch === '*') source += '(.*)'
    else if (ch === ':' && /[A-Za-z]/.test(pattern[i + 1] || '')) {
      let name = ''
      i += 1
      while (i < pattern.length && /[A-Za-z0-9_]/.test(pattern[i])) {
        name += pattern[i]
        i += 1
      }
      i -= 1
      source += `(?<${name}>[^/]+)`
    } else source += ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${source}$`)
}

/** Parse a Cloudflare Pages `_headers` file into ordered rules. */
export function parseHeaders(text) {
  const rules = []
  let current = null
  for (const raw of String(text || '').split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue
    if (/^[\s\t]/.test(raw)) {
      if (!current) continue
      const line = raw.trim()
      // Detach syntax has no colon or value: `! Header-Name`.
      if (line.startsWith('!')) {
        current.entries.push({ detach: true, name: line.slice(1).trim().toLowerCase() })
        continue
      }
      const idx = line.indexOf(':')
      if (idx < 1) continue
      const rawName = line.slice(0, idx).trim()
      const value = line.slice(idx + 1).trim()
      current.entries.push({ detach: false, name: rawName, key: rawName.toLowerCase(), value })
    } else {
      current = { pattern: raw.trim(), re: patternToRegExp(raw.trim()), entries: [] }
      rules.push(current)
    }
  }
  return rules
}

/**
 * Apply parsed header rules to a request path the way Cloudflare Pages does:
 * in file order, repetitions joined with ", ", `! Name` removing earlier values.
 * Returns a Map keyed by lower-case header name → { name, value }.
 */
export function applyHeaderRules(rules, urlPath) {
  const out = new Map()
  for (const rule of rules) {
    if (!rule.re.test(urlPath)) continue
    for (const entry of rule.entries) {
      if (entry.detach) {
        out.delete(entry.name)
      } else if (out.has(entry.key)) {
        const prev = out.get(entry.key)
        out.set(entry.key, { name: prev.name, value: `${prev.value}, ${entry.value}` })
      } else {
        out.set(entry.key, { name: entry.name, value: entry.value })
      }
    }
  }
  return out
}

/** Parse a Cloudflare Pages `_redirects` file. */
export function parseRedirects(text) {
  const rules = []
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const [from, to, status] = line.split(/\s+/)
    if (!from || !to) continue
    rules.push({ from, to, status: Number(status) || 302, re: patternToRegExp(from) })
  }
  return rules
}

const readConfig = async () => {
  const read = async (name) => {
    try {
      return await fsp.readFile(path.join(ROOT, name), 'utf8')
    } catch {
      return ''
    }
  }
  return {
    headerRules: parseHeaders(await read('_headers')),
    redirectRules: parseRedirects(await read('_redirects')),
  }
}

const safeJoin = (rel) => {
  const target = path.resolve(ROOT, `.${rel}`)
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return null
  return target
}

const statOf = async (file) => {
  try {
    return await fsp.stat(file)
  } catch {
    return null
  }
}

function sendHeaders(res, custom, extra = {}) {
  for (const { name, value } of custom.values()) res.setHeader(name, value)
  for (const [name, value] of Object.entries(extra)) res.setHeader(name, value)
}

// Pipe a file to the response and destroy the read stream if the client
// disconnects early, so the file descriptor is not leaked.
function pipeFile(res, file, opts) {
  if (res.destroyed) return
  const stream = fs.createReadStream(file, opts)
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy())
  stream.pipe(res)
}

async function serveFile(req, res, file, { status = 200, custom, method }) {
  const stat = await statOf(file)
  if (!stat || !stat.isFile()) return false
  const ext = path.extname(file).toLowerCase()
  const type = MIME[ext] || 'application/octet-stream'
  const baseHeaders = { 'Content-Type': type, 'Accept-Ranges': 'bytes' }
  const range = req.headers.range
  if (range && status === 200) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if (m) {
      let start = m[1] === '' ? null : Number(m[1])
      let end = m[2] === '' ? null : Number(m[2])
      if (start === null && end !== null) {
        start = Math.max(0, stat.size - end)
        end = stat.size - 1
      } else if (start !== null && end === null) {
        end = stat.size - 1
      }
      if (start === null || Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        sendHeaders(res, custom, { 'Content-Range': `bytes */${stat.size}` })
        res.writeHead(416)
        res.end()
        return true
      }
      end = Math.min(end, stat.size - 1)
      sendHeaders(res, custom, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': String(end - start + 1),
      })
      res.writeHead(206)
      if (method === 'HEAD') res.end()
      else pipeFile(res, file, { start, end })
      return true
    }
  }
  sendHeaders(res, custom, { ...baseHeaders, 'Content-Length': String(stat.size) })
  res.writeHead(status)
  if (method === 'HEAD') res.end()
  else pipeFile(res, file)
  return true
}

export function createServer({ root = ROOT } = {}) {
  let configPromise = null
  const getConfig = () => {
    if (!configPromise) configPromise = root === ROOT ? readConfig() : loadConfig(root)
    return configPromise
  }

  return http.createServer(async (req, res) => {
    try {
      const method = req.method || 'GET'
      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Method Not Allowed')
        return
      }
      const url = new URL(req.url || '/', `http://${HOST}:${PORT}`)
      let pathname
      try {
        pathname = decodeURIComponent(url.pathname)
      } catch {
        pathname = url.pathname
      }
      const { headerRules, redirectRules } = await getConfig()
      const custom = applyHeaderRules(headerRules, pathname)

      // 1. `_redirects` rules take priority over static assets.
      for (const rule of redirectRules) {
        const m = rule.re.exec(pathname)
        if (!m) continue
        let to = rule.to
        if (m.groups) {
          for (const [key, value] of Object.entries(m.groups)) to = to.replace(`:${key}`, value)
        }
        custom.delete('cache-control')
        res.writeHead(rule.status, { Location: to + url.search })
        res.end()
        return
      }

      // 2. Host configuration files are never served as assets.
      if (pathname === '/_headers' || pathname === '/_redirects') {
        await serveNotFound(req, res, { custom, method, root })
        return
      }

      // 3. Directory URLs (`/work/` → /work/index.html).
      if (pathname.endsWith('/')) {
        const file = safeJoin(path.join(pathname, 'index.html'))
        if (file && (await serveFile(req, res, file, { custom, method }))) return
        await serveNotFound(req, res, { custom, method, root })
        return
      }

      // 4. Exact files.
      const file = safeJoin(pathname)
      if (file) {
        const stat = await statOf(file)
        if (stat?.isFile()) {
          await serveFile(req, res, file, { custom, method })
          return
        }
        if (stat?.isDirectory()) {
          const index = path.join(file, 'index.html')
          if (await statOf(index)) {
            // Canonical trailing-slash URL, like Cloudflare Pages' clean URLs.
            res.writeHead(308, { Location: `${pathname}/${url.search}` })
            res.end()
            return
          }
        }
      }

      // 5. Unknown route → custom 404 page with a real 404 status.
      await serveNotFound(req, res, { custom, method, root })
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(`Server error: ${err?.message || err}`)
    }
  })
}

async function loadConfig(root) {
  const read = async (name) => {
    try {
      return await fsp.readFile(path.join(root, name), 'utf8')
    } catch {
      return ''
    }
  }
  return {
    headerRules: parseHeaders(await read('_headers')),
    redirectRules: parseRedirects(await read('_redirects')),
  }
}

async function serveNotFound(req, res, { custom, method, root }) {
  const file = path.resolve(root, '404.html')
  if (await serveFile(req, res, file, { status: 404, custom, method })) return
  sendHeaders(res, custom, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.writeHead(404)
  res.end('Not Found')
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  if (!fs.existsSync(ROOT)) {
    console.error(`dist/ not found at ${ROOT}. Run "npm run build" first.`)
    process.exit(1)
  }
  const server = createServer()
  server.listen(PORT, HOST, () => {
    console.log(`E2E static server listening on http://${HOST}:${PORT} (root: ${ROOT})`)
  })
  const shutdown = () => server.close(() => process.exit(0))
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
}
