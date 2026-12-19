// SEO + design metadata generated from the same route list as the HTML:
// sitemap.xml, robots.txt and the CSS theme token overrides. Hosting rewrites,
// headers and caching live in vercel.json.
import fs from 'node:fs/promises'
import path from 'node:path'

const THEME_KEYS = ['dark', 'light', 'berry', 'studios']
const THEME_DEFAULTS = {
  dark: { bg: '#29231f', fg: '#fbf2c7', navFg: '#fbf2c7', accent: '#f15a37', surface: '#332c27' },
  light: { bg: '#fbf2c7', fg: '#29231f', navFg: '#29231f', accent: '#f15a37', surface: '#fffefa' },
  berry: { bg: '#741b36', fg: '#fbf2c7', navFg: '#fbf2c7', accent: '#f15a37', surface: '#5e142c' },
  studios: { bg: '#e3f1f8', fg: '#29231f', navFg: '#145fe8', accent: '#145fe8', surface: '#145fe8' },
}

const xmlEscape = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function routePathForFile(file) {
  if (file === 'index.html') return '/'
  if (file === '404.html') return '/404.html'
  return `/${file.replace(/index\.html$/, '')}`
}

// Indexable public pages only: never the 404 page, never noindex entries and
// nothing at all for preview or local builds.
export function sitemapEntries(content, pages) {
  if (!content.indexing) return []
  return pages.filter((p) => !p.noindex && p.file !== '404.html' && p.page !== 'error')
}

export function buildSitemap(content, pages, { lastmod = new Date().toISOString().slice(0, 10) } = {}) {
  const urls = sitemapEntries(content, pages).map((p) => {
    const loc = `${content.siteUrl}${p.path || routePathForFile(p.file)}`
    return `  <url><loc>${xmlEscape(loc)}</loc><lastmod>${xmlEscape(lastmod)}</lastmod></url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
}

export function buildRobots(content) {
  const rules = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/`
  if (!content.indexing) {
    // Non-indexing build: crawling is allowed on purpose. Blocking it would
    // hide the `noindex, nofollow` meta tag every page carries, and a crawler
    // that cannot fetch the page may still list a linked URL. The sitemap is
    // left empty for this deployment.
    return `# Preview / non-indexing build: pages carry "noindex, nofollow" so crawlers
# that fetch them keep this deployment out of search indexes.
${rules}
`
  }
  return `${rules}

Sitemap: ${content.siteUrl}/sitemap.xml
`
}

export function buildThemeOverrides(content) {
  const blocks = []
  for (const key of THEME_KEYS) {
    const theme = content.design?.themes?.[key] || {}
    const defaults = THEME_DEFAULTS[key]
    const decls = []
    for (const [prop, token] of [
      ['bg', 'bg'],
      ['fg', 'fg'],
      ['nav-fg', 'navFg'],
      ['accent', 'accent'],
      ['surface', 'surface'],
    ]) {
      const value = String(theme[token] || '').toLowerCase()
      if (value && value !== defaults[token]) decls.push(`  --${prop}: ${value};`)
    }
    if (decls.length) blocks.push(`html[data-theme='${key}'] {\n${decls.join('\n')}\n}\n`)
  }
  const header = '/* Generated from Design Settings by scripts/build-meta.mjs. Default tokens emit no overrides. */\n'
  return blocks.length
    ? `${header}${blocks.join('\n')}`
    : `${header}/* Using default palette tokens from tokens.css. */\n`
}

export async function writeMetaFiles({ content, pages, root, lastmod, writeThemeCss = true }) {
  const publicDir = path.join(root, 'public')
  await fs.mkdir(publicDir, { recursive: true })
  await Promise.all([
    fs.writeFile(path.join(publicDir, 'sitemap.xml'), buildSitemap(content, pages, { lastmod }), 'utf8'),
    fs.writeFile(path.join(publicDir, 'robots.txt'), buildRobots(content), 'utf8'),
  ])
  if (writeThemeCss) {
    const cssPath = path.join(root, 'src/styles/theme-overrides.css')
    await fs.writeFile(cssPath, buildThemeOverrides(content), 'utf8')
  }
}
