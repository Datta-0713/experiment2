// Shared helpers for the Playwright suite.
import { expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveSiteUrl } from '../../scripts/lib/content/index.mjs'

export const DIST = path.resolve(fileURLToPath(new URL('../../dist', import.meta.url)))
// Same resolution/normalisation as the build, so a custom SITE_URL set for
// `npm run test:e2e` (which builds first with the same env) is honoured.
export const SITE_URL = resolveSiteUrl(process.env)

export const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'tablet-landscape-1024x768', width: 1024, height: 768 },
  { name: 'tablet-portrait-768x1024', width: 768, height: 1024 },
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'phone-360x800', width: 360, height: 800 },
]

export const CORE_ROUTES = ['/', '/work/', '/services/', '/studios/', '/about/', '/contact/', '/privacy/']

/** All generated HTML pages in `dist/` (including the 404 page), as URL paths. */
export function builtFiles() {
  const out = []
  const walk = (dir, rel = '') => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${rel}${entry.name}/`)
      else if (entry.name === 'index.html' || entry.name === '404.html') {
        out.push({ file: path.join(dir, entry.name), path: entry.name === '404.html' ? '/404.html' : `/${rel}` })
      }
    }
  }
  walk(DIST)
  return out.sort((a, b) => a.path.localeCompare(b.path))
}

export function readDistFile(rel) {
  return fs.readFileSync(path.join(DIST, rel), 'utf8')
}

/**
 * Record console errors, uncaught page errors and CSP violations for a page.
 * Call before the first navigation. `expectClean()` asserts all are empty.
 */
export async function watchPage(page) {
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  await page.addInitScript(() => {
    window.__cspViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  const cspViolations = () =>
    page.evaluate(() => window.__cspViolations || []).catch(() => ['page closed before CSP check'])
  const expectClean = async () => {
    expect(errors, `console/page errors:\n${errors.join('\n')}`).toEqual([])
    expect(await cspViolations(), 'Content-Security-Policy violations').toEqual([])
  }
  return { errors, cspViolations, expectClean }
}

/** Wait until the JS layer has taken over and webfonts have settled. */
export async function waitForReady(page) {
  await page.waitForFunction(() => !document.documentElement.classList.contains('no-js'))
  await page.waitForFunction(() => document.fonts.status === 'loaded').catch(() => {})
}

/** Navigate to a route in the production build and wait for the page layer. */
export async function gotoRoute(page, route) {
  const response = await page.goto(route, { waitUntil: 'load' })
  await waitForReady(page)
  return response
}

/**
 * Wait until the address bar shows `pathname`. Barba navigates with the
 * History API (no document load), so `page.waitForURL` can miss the event on a
 * busy machine and hang even though the URL already changed; polling the
 * location inside the page is race-free.
 */
export async function waitForPath(page, matcher, timeout = 15_000) {
  await page.waitForFunction(
    (m) => {
      const p = window.location.pathname
      if (typeof m === 'string') return p === m
      return new RegExp(m.source, m.flags).test(p)
    },
    matcher,
    { timeout },
  )
}

/**
 * Wait until a Barba transition has fully settled on `namespace`: the old
 * container is removed and exactly one container (the new page) remains.
 * During a transition two containers coexist, so asserting the attribute on
 * the first `[data-barba="container"]` would be a race.
 */
export async function waitForNamespace(page, namespace, timeout = 15_000) {
  await page.waitForFunction(
    (ns) => {
      const all = [...document.querySelectorAll('[data-barba="container"]')]
      return all.length === 1 && all[0].dataset.barbaNamespace === ns
    },
    namespace,
    { timeout },
  )
}

/**
 * True when the document cannot be scrolled horizontally. Root CSS uses
 * `overflow-x: clip`, so decorative off-canvas tracks are allowed; what must
 * never happen is a horizontally scrollable page.
 */
export async function horizontalScrollState(page) {
  return page.evaluate(() => {
    window.scrollTo(9999, window.scrollY)
    const canScroll = window.scrollX
    window.scrollTo(0, window.scrollY)
    return { canScroll, innerWidth: window.innerWidth, clientWidth: document.documentElement.clientWidth }
  })
}

/** Scroll an element so its top sits at `offset` of the viewport, then settle. */
export async function scrollToElement(page, selector, { offset = 0, wait = 500 } = {}) {
  await page.evaluate(
    ({ sel, off }) => {
      const el = document.querySelector(sel)
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY + off
      window.scrollTo(0, top)
    },
    { sel: selector, off: offset },
  )
  await page.waitForTimeout(wait)
}

/** Read the matrix scale/translate Y of an inline GSAP transform. */
export function parseTransformMatrix(transform) {
  if (!transform || transform === 'none') return { scaleX: 1, scaleY: 1, translateX: 0, translateY: 0 }
  const m = /matrix\(([^)]+)\)/.exec(transform)
  if (!m) {
    const m3 = /matrix3d\(([^)]+)\)/.exec(transform)
    if (!m3) return { scaleX: 1, scaleY: 1, translateX: 0, translateY: 0 }
    const v = m3[1].split(',').map(Number)
    return { scaleX: v[0], scaleY: v[5], translateX: v[12], translateY: v[13] }
  }
  const v = m[1].split(',').map(Number)
  return { scaleX: v[0], scaleY: v[3], translateX: v[4], translateY: v[5] }
}
