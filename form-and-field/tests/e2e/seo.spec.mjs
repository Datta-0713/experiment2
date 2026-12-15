// SEO and crawl hygiene for the demo/fixture build: unique metadata on every
// route, canonical + OG/Twitter tags, noindex + robots disallow, empty sitemap,
// and a real 404 for unknown paths.
import { test, expect } from '@playwright/test'
import { SITE_URL, builtFiles } from './helpers.mjs'

const decode = (value = '') =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

function meta(html, attr, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`<meta\\s+${attr}="${escaped}"\\s+content="([^"]*)"\\s*/?>`, 'i')
  const m = re.exec(html) || new RegExp(`<meta\\s+content="([^"]*)"\\s+${attr}="${escaped}"`, 'i').exec(html)
  return m ? decode(m[1]) : ''
}

test.describe('metadata on every route', () => {
  test('36 pages + 404 all carry unique titles, descriptions and social tags', async ({ request }) => {
    const files = builtFiles()
    expect(files).toHaveLength(37)
    const titles = new Map()
    const descriptions = new Map()

    for (const { path: route } of files) {
      const res = await request.get(route)
      expect(res.status(), route).toBe(200)
      expect(res.headers()['content-type'], route).toContain('text/html')
      const html = await res.text()

      expect(html, `${route} lang`).toMatch(/<html\b[^>]*\blang="en"/i)
      expect(html, `${route} viewport`).toMatch(/<meta name="viewport" content="width=device-width, initial-scale=1"/i)

      const titleMatch = /<title>([^<]+)<\/title>/.exec(html)
      expect(titleMatch, `${route} title`).toBeTruthy()
      const title = decode(titleMatch[1]).trim()
      expect(title.length, `${route} title length`).toBeGreaterThan(5)
      expect(title, `${route} title suffix`).toContain('Form & Field')
      expect(titles.has(title), `duplicate title on ${route} and ${titles.get(title)}: ${title}`).toBe(false)
      titles.set(title, route)

      const description = meta(html, 'name', 'description')
      expect(description.length, `${route} description`).toBeGreaterThan(40)
      expect(
        descriptions.has(description),
        `duplicate description on ${route} and ${descriptions.get(description)}`,
      ).toBe(false)
      descriptions.set(description, route)

      const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)
      expect(canonical?.[1], `${route} canonical`).toBe(`${SITE_URL}${route}`)

      expect(meta(html, 'property', 'og:title'), `${route} og:title`).toBe(title)
      expect(meta(html, 'property', 'og:description'), `${route} og:description`).toBe(description)
      expect(meta(html, 'property', 'og:url'), `${route} og:url`).toBe(`${SITE_URL}${route}`)
      expect(meta(html, 'property', 'og:image'), `${route} og:image`).toMatch(/^https:\/\//)
      expect(meta(html, 'property', 'og:type'), `${route} og:type`).toBe('website')
      expect(meta(html, 'name', 'twitter:card'), `${route} twitter:card`).toBe('summary_large_image')
      expect(meta(html, 'name', 'twitter:title'), `${route} twitter:title`).toBe(title)
      expect(meta(html, 'name', 'twitter:description'), `${route} twitter:description`).toBe(description)
      expect(meta(html, 'name', 'twitter:image'), `${route} twitter:image`).toMatch(/^https:\/\//)
      expect(meta(html, 'name', 'theme-color'), `${route} theme-color`).toMatch(/^#[0-9a-f]{6}$/i)

      // Demo builds are explicitly excluded from indexing.
      expect(meta(html, 'name', 'robots'), `${route} robots`).toBe('noindex, nofollow')

      // Exactly one h1 per page.
      expect((html.match(/<h1\b/gi) || []).length, `${route} h1 count`).toBe(1)

      // Demo labelling is visible in the footer.
      expect(html, `${route} demo label`).toContain('demo build')
    }

    expect(titles.size).toBe(37)
    expect(descriptions.size).toBe(37)
  })
})

test.describe('crawl files', () => {
  test('robots.txt disallows everything in a demo build', async ({ request }) => {
    const res = await request.get('/robots.txt')
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/plain')
    const body = await res.text()
    expect(body).toContain('User-agent: *')
    expect(body).toContain('Disallow: /')
    expect(body).not.toContain('Sitemap:')
    expect(body).not.toMatch(/^Allow: \/$/m)
  })

  test('sitemap.xml is valid XML with no URLs in a demo build', async ({ request }) => {
    const res = await request.get('/sitemap.xml')
    expect(res.status()).toBe(200)
    const body = await res.text()
    expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(body).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(body).toContain('</urlset>')
    expect(body).not.toContain('<url>')
    expect(body).not.toContain('404')
  })

  test('unknown paths return HTTP 404 with the noindex error page', async ({ request }) => {
    for (const route of ['/missing/', '/work/does-not-exist/', '/services/nope/']) {
      const res = await request.get(route)
      expect(res.status(), route).toBe(404)
      const body = await res.text()
      expect(body).toContain('This page is out of frame.')
      expect(body).toContain('noindex, nofollow')
      expect(body).toContain('href="/work/"')
      expect(body).toContain('href="/"')
    }
  })

  test('project and service routes exist as real HTML files for every data entry', async ({ request }) => {
    const routes = builtFiles().map((f) => f.path)
    const projectRoutes = routes.filter((r) => /^\/work\/[a-z0-9-]+\/$/.test(r))
    const serviceRoutes = routes.filter((r) => /^\/services\/[a-z0-9-]+\/$/.test(r))
    expect(projectRoutes).toHaveLength(21)
    expect(serviceRoutes).toHaveLength(8)
    for (const route of ['/', '/work/', '/services/', '/studios/', '/about/', '/contact/', '/privacy/', '/404.html']) {
      expect(routes, route).toContain(route)
    }
    // Spot-check that deep links are served directly (no client-side routing needed).
    for (const route of [projectRoutes[0], projectRoutes[20], serviceRoutes[0], serviceRoutes[7]]) {
      const res = await request.get(route)
      expect(res.status(), route).toBe(200)
      expect(await res.text(), route).toContain('<main id="main">')
    }
  })
})
