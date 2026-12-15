// Security and hosting behaviour: response headers, caching rules, redirects,
// static HTML hygiene (no inline scripts/styles/handlers) and a live CSP run.
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { DIST, builtFiles, gotoRoute, scrollToElement, waitForNamespace, waitForPath, watchPage } from './helpers.mjs'

const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' https://cdn.sanity.io",
  "media-src 'self' https://cdn.sanity.io",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
]

test.describe('response headers', () => {
  test('pages, 404s and redirects carry the hardening headers', async ({ request }) => {
    for (const route of ['/', '/work/', '/contact/', '/404.html', '/this-route-does-not-exist/']) {
      const res = await request.get(route)
      const h = res.headers()
      const csp = h['content-security-policy'] || ''
      for (const directive of CSP_DIRECTIVES) expect(csp, `${route}: ${directive}`).toContain(directive)
      expect(csp).not.toContain('unsafe-inline')
      expect(csp).not.toContain('unsafe-eval')
      expect(h['strict-transport-security']).toContain('max-age=31536000')
      expect(h['strict-transport-security']).toContain('includeSubDomains')
      expect(h['x-content-type-options']).toBe('nosniff')
      expect(h['x-frame-options']).toBe('DENY')
      expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin')
      expect(h['permissions-policy']).toContain('camera=()')
      expect(h['permissions-policy']).toContain('microphone=()')
      expect(h['permissions-policy']).toContain('geolocation=()')
      expect(h['cross-origin-opener-policy']).toBe('same-origin')
      expect(h['cross-origin-resource-policy']).toBe('same-origin')
      expect(h['cache-control']).toBe('public, max-age=0, must-revalidate')
    }
  })

  test('cache rules are detached and re-set for assets, fonts, media and favicon', async ({ request }) => {
    const assets = fs.readdirSync(path.join(DIST, 'assets'))
    const js = assets.find((f) => f.endsWith('.js'))
    const css = assets.find((f) => f.endsWith('.css'))
    expect(js).toBeTruthy()
    expect(css).toBeTruthy()

    for (const file of [`/assets/${js}`, `/assets/${css}`, '/fonts/kalam-700-normal-latin.woff2']) {
      const res = await request.get(file)
      expect(res.status(), file).toBe(200)
      expect(res.headers()['cache-control'], file).toBe('public, max-age=31536000, immutable')
      expect(res.headers()['content-security-policy']).toContain("default-src 'self'")
    }

    const media = await request.get('/media/video/showreel-poster.jpg')
    expect(media.status()).toBe(200)
    expect(media.headers()['cache-control']).toBe('public, max-age=2592000, stale-while-revalidate=86400')

    const favicon = await request.get('/favicon.svg')
    expect(favicon.status()).toBe(200)
    expect(favicon.headers()['cache-control']).toBe('public, max-age=86400')
  })

  test('_headers and _redirects are configuration, not served assets', async ({ request }) => {
    for (const file of ['/_headers', '/_redirects']) {
      const res = await request.get(file)
      expect(res.status(), file).toBe(404)
      const body = await res.text()
      expect(body).not.toContain('Content-Security-Policy:')
      expect(body).not.toContain('/work/index.html')
      expect(body).toContain('This page is out of frame')
    }
  })

  test('non-canonical index.html URLs redirect to their directory URL', async ({ request }) => {
    const cases = [
      ['/index.html', '/'],
      ['/work/index.html', '/work/'],
      ['/work/nightshift/index.html', '/work/nightshift/'],
      ['/services/key-art/index.html', '/services/key-art/'],
    ]
    for (const [from, to] of cases) {
      const res = await request.get(from, { maxRedirects: 0 })
      expect(res.status(), from).toBe(301)
      expect(res.headers().location, from).toBe(to)
    }
    // Bare directory paths are normalised to the trailing-slash URL.
    const bare = await request.get('/work', { maxRedirects: 0 })
    expect([301, 308]).toContain(bare.status())
    expect(bare.headers().location).toBe('/work/')
  })

  test('unknown routes return a real 404 status with the custom page', async ({ request }) => {
    const res = await request.get('/no-such-page/')
    expect(res.status()).toBe(404)
    const body = await res.text()
    expect(body).toContain('This page is out of frame.')
    expect(body).toContain('noindex, nofollow')
    expect(res.headers()['content-type']).toContain('text/html')
  })
})

test.describe('static HTML hygiene', () => {
  test('all 37 built pages are free of inline scripts, styles, handlers and unsafe URLs', () => {
    const files = builtFiles()
    expect(files).toHaveLength(37)
    for (const { file, path: route } of files) {
      const html = fs.readFileSync(file, 'utf8')

      // Scripts only as external same-origin modules.
      const scripts = html.match(/<script\b[^>]*>/gi) || []
      expect(scripts.length, `${route} scripts`).toBeGreaterThan(0)
      for (const tag of scripts) expect(tag, `${route}: ${tag}`).toMatch(/\bsrc="\/assets\//)
      expect(html, `${route}`).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i)

      // No inline style attributes, <style> blocks or style="" anywhere.
      expect(html, `${route} style attr`).not.toMatch(/\sstyle\s*=\s*["']/i)
      expect(html, `${route} style tag`).not.toMatch(/<style[\s>]/i)

      // No inline event handlers.
      expect(html, `${route} on* handler`).not.toMatch(/\son[a-z]+\s*=\s*["']/i)

      // No javascript:/http:/data:text-html URLs in attributes.
      expect(html, `${route} unsafe URL`).not.toMatch(
        /(?:href|src|srcset|action)\s*=\s*["'](?:javascript:|http:\/\/|data:text\/html)/i,
      )

      // External links open safely.
      const anchors = html.match(/<a\b[^>]*href="https?:\/\/[^"]+"[^>]*>/gi) || []
      for (const a of anchors) expect(a, `${route}: ${a}`).toMatch(/rel="noopener/)

      // No forms posting anywhere.
      const forms = html.match(/<form\b[^>]*>/gi) || []
      for (const f of forms) {
        expect(f, `${route}: form action`).not.toMatch(/\baction=/i)
        expect(f, `${route}: form method`).not.toMatch(/\bmethod=/i)
      }
    }
  })

  test('the built output ships _headers and _redirects', () => {
    const headers = fs.readFileSync(path.join(DIST, '_headers'), 'utf8')
    expect(headers).toContain("default-src 'self'")
    expect(headers).toContain('! Cache-Control')
    const redirects = fs.readFileSync(path.join(DIST, '_redirects'), 'utf8')
    expect(redirects).toContain('/work/index.html /work/ 301')
    expect(redirects).not.toContain('404.html')
  })
})

test.describe('CSP at runtime', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('GSAP/Lenis CSSOM writes, theme tween, filters, lightbox and Barba run without violations', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    // Theme tween writes inline custom properties while scrubbing between zones.
    await scrollToElement(page, '[data-quote]', { offset: -300, wait: 200 })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 4000 })
    await page.waitForTimeout(800)
    expect(await watcher.cspViolations()).toEqual([])

    // Flip lightbox animation writes transforms.
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.locator('.nav [data-showreel-open]').click()
    await expect(page.locator('#showreel-lightbox')).toHaveClass(/is-open/)
    await page.keyboard.press('Escape')
    await expect(page.locator('#showreel-lightbox')).not.toHaveClass(/is-open/, { timeout: 3000 })

    // Work carousel writes bar width and track transforms inline.
    await page.locator('.nav__link[href="/work/"]').first().click()
    await waitForPath(page, '/work/')
    await waitForNamespace(page, 'work')
    await expect(page.locator('[data-work]')).toHaveClass(/is-carousel/)
    await page.locator('[data-filter="editorial"]').click()
    await expect(page.locator('[data-work-count]')).toHaveText('3')
    await page.waitForTimeout(300)

    // Project scrub + thumbnail crossfade (open the centred slide's project).
    await page.locator('[data-work-track] [data-slide].is-active:not([aria-hidden="true"]) a').click()
    await waitForPath(page, /\/work\/[a-z0-9-]+\/$/)
    await waitForNamespace(page, 'project')
    const thumbs = page.locator('[data-project-thumb]')
    if ((await thumbs.count()) > 1) await thumbs.nth(1).click()
    await page.waitForTimeout(400)

    expect(await watcher.cspViolations()).toEqual([])
    await watcher.expectClean()
  })
})
