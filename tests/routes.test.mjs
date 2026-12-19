// SEO, design metadata, headers and route generation. The end-to-end part runs
// the real scripts/build-pages.mjs in a throwaway copy of the project against
// the fake Supabase, so the repository itself is never touched.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  routePathForFile,
  sitemapEntries,
  buildSitemap,
  buildRobots,
  buildThemeOverrides,
} from '../scripts/build-meta.mjs'
import { buildCsp } from '../middleware.js'
import { resolvedDemoContent } from './helpers/fixtures.mjs'
import { startFakeSupabase } from './helpers/fake-supabase.mjs'
import { seedTables, TEST_SITE_URL } from './helpers/fixtures.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))

const PAGES = [
  { file: 'index.html', path: '/', page: 'home' },
  { file: 'work/index.html', path: '/work/', page: 'work' },
  { file: 'work/nightshift/index.html', path: '/work/nightshift/', page: 'project' },
  { file: 'services/index.html', path: '/services/', page: 'services' },
  { file: 'services/key-art/index.html', path: '/services/key-art/', page: 'service' },
  { file: 'studios/index.html', path: '/studios/', page: 'studios' },
  { file: 'about/index.html', path: '/about/', page: 'about' },
  { file: 'contact/index.html', path: '/contact/', page: 'contact' },
  { file: 'privacy/index.html', path: '/privacy/', page: 'privacy' },
  { file: '404.html', path: '/404.html', page: 'error', noindex: true },
]

test('routePathForFile maps output files to public URLs', () => {
  assert.equal(routePathForFile('index.html'), '/')
  assert.equal(routePathForFile('404.html'), '/404.html')
  assert.equal(routePathForFile('work/index.html'), '/work/')
  assert.equal(routePathForFile('work/nightshift/index.html'), '/work/nightshift/')
})

test('sitemap lists indexable public pages only and is empty for non-indexing builds', () => {
  const { content } = resolvedDemoContent({ indexing: true })
  const entries = sitemapEntries(content, PAGES)
  const paths = entries.map((p) => p.path)
  assert.ok(paths.includes('/'))
  assert.ok(paths.includes('/work/nightshift/'))
  assert.ok(paths.includes('/services/key-art/'))
  assert.ok(!paths.includes('/404.html'))
  assert.ok(!paths.some((p) => p.startsWith('/admin') || p.startsWith('/api')))

  const sitemap = buildSitemap(content, PAGES, { lastmod: '2026-12-18' })
  assert.match(sitemap, /<loc>https:\/\/formandfield\.example\/<\/loc>/)
  assert.match(sitemap, /<loc>https:\/\/formandfield\.example\/work\/nightshift\/<\/loc>/)
  assert.match(sitemap, /<lastmod>2026-12-18<\/lastmod>/)
  assert.ok(!sitemap.includes('404.html'))
  assert.ok(!sitemap.includes('/admin'))

  const preview = resolvedDemoContent({ indexing: false }).content
  assert.deepEqual(sitemapEntries(preview, PAGES), [])

  const noindexEntry = sitemapEntries(content, [
    ...PAGES,
    { file: 'hidden/index.html', path: '/hidden/', noindex: true },
  ])
  assert.ok(!noindexEntry.some((p) => p.path === '/hidden/'))
})

test('robots.txt blocks preview builds and keeps admin and api out of indexing', () => {
  const live = buildRobots(resolvedDemoContent({ indexing: true }).content)
  assert.match(live, /^User-agent: \*/m)
  assert.match(live, /^Allow: \/$/m)
  assert.match(live, /^Disallow: \/admin\/$/m)
  assert.match(live, /^Disallow: \/api\/$/m)
  assert.match(live, /^Sitemap: https:\/\/formandfield\.example\/sitemap\.xml$/m)

  // A non-indexing build stays crawlable so crawlers can see the noindex meta
  // tag on every page; blocking crawling would hide it. Admin and API remain
  // disallowed and no sitemap is advertised.
  const preview = buildRobots(resolvedDemoContent({ indexing: false }).content)
  assert.match(preview, /^Allow: \/$/m)
  assert.match(preview, /^Disallow: \/admin\/$/m)
  assert.match(preview, /^Disallow: \/api\/$/m)
  assert.ok(!preview.includes('Sitemap:'))
  assert.ok(!/^Disallow: \/$/m.test(preview))
})

test('theme overrides emit nothing for the default palette and only changed tokens otherwise', () => {
  const { content } = resolvedDemoContent()
  assert.match(buildThemeOverrides(content), /Using default palette tokens/)

  const custom = structuredClone(content)
  custom.design.themes.berry.bg = '#5e142c'
  custom.design.themes.berry.accent = '#f15a37'
  const css = buildThemeOverrides(custom)
  assert.match(css, /html\[data-theme='berry'\] \{\n {2}--bg: #5e142c;\n\}/)
  assert.ok(!css.includes('--accent'), 'tokens equal to defaults are not repeated')
})

test('the CSP allows only the project Supabase origin as a third party', () => {
  const csp = buildCsp({ supabaseOrigin: 'https://abcdefghijklm.supabase.co', secure: true })
  const directives = Object.fromEntries(
    csp.split(';').map((d) => {
      const [name, ...rest] = d.trim().split(/\s+/)
      return [name, rest.join(' ')]
    }),
  )
  assert.equal(directives['default-src'], "'self'")
  assert.equal(directives['script-src'], "'self'")
  assert.equal(directives['style-src'], "'self'")
  assert.equal(directives['font-src'], "'self'")
  assert.equal(directives['frame-src'], "'none'")
  assert.equal(directives['frame-ancestors'], "'none'")
  assert.equal(directives['object-src'], "'none'")
  assert.equal(directives['base-uri'], "'self'")
  assert.equal(directives['form-action'], "'self'")
  assert.equal(directives['img-src'], "'self' data: https://abcdefghijklm.supabase.co")
  assert.equal(directives['media-src'], "'self' https://abcdefghijklm.supabase.co")
  assert.equal(directives['connect-src'], "'self' https://abcdefghijklm.supabase.co")
  assert.equal(directives['upgrade-insecure-requests'], '')

  assert.ok(!csp.includes('*'), 'no wildcard sources')
  assert.ok(!csp.includes('unsafe-eval'))
  assert.ok(!csp.includes('unsafe-inline'))
  assert.ok(!csp.includes('api.resend.com'), 'Resend is called server-side only')
  assert.ok(!csp.includes('vercel.com'))

  const noSupabase = buildCsp({ supabaseOrigin: '', secure: false })
  assert.match(noSupabase, /img-src 'self' data:;/)
  assert.ok(!noSupabase.includes('upgrade-insecure-requests'))
  assert.ok(!noSupabase.match(/https?:\/\/[^' ]/), 'without SUPABASE_URL no third-party origin is allowed')
})

test('vercel.json carries the security headers, admin rewrites and no-store rules', async () => {
  const config = JSON.parse(await fs.readFile(path.join(root, 'vercel.json'), 'utf8'))
  assert.equal(config.trailingSlash, true)
  assert.equal(config.outputDirectory, 'dist')
  assert.deepEqual(config.regions, ['bom1'])
  assert.equal(config.functions['api/*.js'].runtime, 'nodejs22.x')

  const globalHeaders = Object.fromEntries(config.headers[0].headers.map((h) => [h.key, h.value]))
  assert.match(globalHeaders['Strict-Transport-Security'], /max-age=31536000/)
  assert.equal(globalHeaders['X-Content-Type-Options'], 'nosniff')
  assert.equal(globalHeaders['X-Frame-Options'], 'DENY')
  assert.equal(globalHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin')
  assert.match(globalHeaders['Permissions-Policy'], /camera=\(\)/)
  assert.ok(!('Content-Security-Policy' in globalHeaders), 'CSP is built per request in middleware.js')

  const block = (source) => config.headers.find((h) => h.source === source)
  for (const source of ['/admin', '/admin/(.*)', '/api/(.*)']) {
    const headers = Object.fromEntries(block(source).headers.map((h) => [h.key, h.value]))
    assert.equal(headers['Cache-Control'], 'no-store', source)
    assert.equal(headers['X-Robots-Tag'], 'noindex, nofollow', source)
  }
  assert.deepEqual(
    config.rewrites.map((r) => r.source),
    ['/admin', '/admin/'],
  )
  for (const rewrite of config.rewrites) assert.equal(rewrite.destination, '/admin/index.html')

  // Cloudflare-style static files and Sanity artifacts must be gone.
  for (const gone of ['public/_headers', 'public/_redirects', 'cms', 'docs', 'sanity.config.js']) {
    await assert.rejects(() => fs.stat(path.join(root, gone)), `${gone} should not exist`)
  }
})

async function copyProject(dest) {
  const dirs = ['scripts', path.join('src', 'data'), path.join('src', 'styles'), 'public', 'api', 'supabase']
  for (const dir of dirs) {
    await fs.cp(path.join(root, dir), path.join(dest, dir), { recursive: true })
  }
  await fs.copyFile(path.join(root, 'package.json'), path.join(dest, 'package.json'))
}

function runPages(cwd, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/build-pages.mjs'], { cwd, env: { ...process.env, ...env } })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('close', (code) => resolve({ code, stdout, stderr }))
  })
}

async function exists(file) {
  try {
    await fs.stat(file)
    return true
  } catch {
    return false
  }
}

test('build-pages generates all 37 routes, sitemap and robots from Supabase and prunes stale routes safely', async (t) => {
  const fake = await startFakeSupabase({ tables: seedTables() })
  t.after(() => fake.close())
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'ff-pages-'))
  t.after(() => fs.rm(temp, { recursive: true, force: true }))
  await copyProject(temp)

  // Decoys: stale generated routes plus protected folders that happen to
  // contain index.html files. Only the stale routes may be removed.
  const decoys = [
    ['work/removed-project/index.html', false],
    // A stale generated route whose slug matches a protected top-level folder:
    // only the top-level `admin` directory is infrastructure; a project route
    // called `admin` under work/ is still pruned when the project is gone.
    ['work/admin/index.html', false],
    ['public/admin/index.html', true],
    ['api/index.html', true],
    ['supabase/index.html', true],
    ['scripts/index.html', true],
  ]
  for (const [file, keep] of decoys) {
    const full = path.join(temp, file)
    await fs.mkdir(path.dirname(full), { recursive: true })
    await fs.writeFile(full, keep ? 'protected admin/api source' : '<html>stale</html>')
    assert.equal(await exists(full), true, `decoy ${file} is in place before the build`)
  }

  const env = {
    SITE_URL: TEST_SITE_URL,
    VERCEL_ENV: 'production',
    SITE_INDEXING: '',
    SUPABASE_URL: fake.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: fake.env.SUPABASE_SERVICE_ROLE_KEY,
  }
  const run = await runPages(temp, env)
  assert.equal(run.code, 0, run.stderr || run.stdout)
  assert.match(run.stdout, /pages: 37 \(supabase\)/)

  const expected = [
    'index.html',
    'work/index.html',
    'services/index.html',
    'studios/index.html',
    'about/index.html',
    'contact/index.html',
    'privacy/index.html',
    '404.html',
  ]
  for (const file of expected) assert.ok(await exists(path.join(temp, file)), file)

  const { content } = resolvedDemoContent()
  for (const p of content.projects) assert.ok(await exists(path.join(temp, 'work', p.slug, 'index.html')), p.slug)
  for (const s of content.services) assert.ok(await exists(path.join(temp, 'services', s.slug, 'index.html')), s.slug)

  // Stale routes pruned; protected files untouched. Every decoy is checked so
  // a build that pruned nothing (or pruned too much) cannot pass.
  for (const [file, keep] of decoys) {
    assert.equal(
      await exists(path.join(temp, file)),
      keep,
      keep ? `${file} must be protected from pruning` : `${file} is a stale route and must be pruned`,
    )
  }

  // Production build: indexable, canonical URLs, admin excluded from sitemap.
  const home = await fs.readFile(path.join(temp, 'index.html'), 'utf8')
  assert.match(home, /<meta name="robots" content="index, follow"/)
  assert.match(home, /<link rel="canonical" href="https:\/\/formandfield\.example\/"/)
  assert.match(home, /property="og:url" content="https:\/\/formandfield\.example\/"/)
  assert.ok(!home.includes('form-and-field.pages.dev'))
  assert.ok(!home.includes('hero__scroll'), 'the home hero Scroll label is removed')
  assert.ok(!home.includes('class="hero__scroll"'))

  const notFound = await fs.readFile(path.join(temp, '404.html'), 'utf8')
  assert.match(notFound, /noindex/)

  const sitemap = await fs.readFile(path.join(temp, 'public/sitemap.xml'), 'utf8')
  const sitemapCount = (sitemap.match(/<url>/g) || []).length
  assert.equal(sitemapCount, 7 + 21 + 8, 'core pages (no 404) + projects + services')
  assert.ok(!sitemap.includes('404.html'))
  assert.ok(!sitemap.includes('/admin'))
  assert.ok(!sitemap.includes('/api/'))
  assert.match(sitemap, /<loc>https:\/\/formandfield\.example\/work\/nightshift\/<\/loc>/)

  const robots = await fs.readFile(path.join(temp, 'public/robots.txt'), 'utf8')
  assert.match(robots, /^Allow: \/$/m)
  assert.match(robots, /^Disallow: \/admin\/$/m)
  assert.match(robots, /^Disallow: \/api\/$/m)

  // Preview build: same pages, but noindex and a closed robots.txt + empty sitemap.
  const preview = await runPages(temp, { ...env, VERCEL_ENV: 'preview' })
  assert.equal(preview.code, 0, preview.stderr || preview.stdout)
  assert.match(preview.stdout, /pages: 37 \(supabase, noindex\)/)
  const previewHome = await fs.readFile(path.join(temp, 'index.html'), 'utf8')
  assert.match(previewHome, /<meta name="robots" content="noindex, nofollow"/)
  const previewSitemap = await fs.readFile(path.join(temp, 'public/sitemap.xml'), 'utf8')
  assert.ok(!previewSitemap.includes('<url>'))
  const previewRobots = await fs.readFile(path.join(temp, 'public/robots.txt'), 'utf8')
  assert.match(previewRobots, /^Allow: \/$/m)
  assert.match(previewRobots, /^Disallow: \/admin\/$/m)
  assert.ok(!previewRobots.includes('Sitemap:'), 'a non-indexing build never advertises a sitemap')

  // A build without Supabase credentials fails loudly and writes nothing.
  const noCreds = await runPages(temp, { ...env, SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '' })
  assert.notEqual(noCreds.code, 0)
  assert.match(noCreds.stderr + noCreds.stdout, /SUPABASE_URL/)
})

test('the generated 404 page carries the rewritten copy', async (t) => {
  const fake = await startFakeSupabase({ tables: seedTables() })
  t.after(() => fake.close())
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'ff-pages-404-'))
  t.after(() => fs.rm(temp, { recursive: true, force: true }))
  await copyProject(temp)
  const run = await runPages(temp, {
    SITE_URL: TEST_SITE_URL,
    VERCEL_ENV: 'production',
    SUPABASE_URL: fake.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: fake.env.SUPABASE_SERVICE_ROLE_KEY,
  })
  assert.equal(run.code, 0, run.stderr || run.stdout)
  const html = await fs.readFile(path.join(temp, '404.html'), 'utf8')
  assert.ok(html.includes('This page isn') && html.includes('here.'))
  assert.ok(html.includes('Back to home'))
  assert.ok(html.includes('See the work'))
})
