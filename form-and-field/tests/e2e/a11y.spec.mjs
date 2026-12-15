// Automated accessibility scans (axe-core, WCAG 2.1 A/AA) across every page
// type. Reduced motion keeps all content in its final, visible state so axe
// sees what visitors see (not the pre-entrance hidden state).
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { gotoRoute, watchPage } from './helpers.mjs'

const ROUTES = [
  '/',
  '/work/',
  '/work/nightshift/',
  '/work/cold-open/',
  '/services/',
  '/services/key-art/',
  '/studios/',
  '/about/',
  '/contact/',
  '/privacy/',
  '/404.html',
]

test.describe('axe accessibility scans', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })

  for (const route of ROUTES) {
    test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
      const watcher = await watchPage(page)
      await gotoRoute(page, route)
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const summary = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), summary: n.failureSummary })),
      }))
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
      await watcher.expectClean()
    })
  }
})

test.describe('axe accessibility scans (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })

  for (const route of ['/', '/work/', '/contact/']) {
    test(`${route} has no WCAG A/AA violations at 390px`, async ({ page }) => {
      const watcher = await watchPage(page)
      await gotoRoute(page, route)
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const summary = results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), summary: n.failureSummary })),
      }))
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
      await watcher.expectClean()
    })
  }
})
