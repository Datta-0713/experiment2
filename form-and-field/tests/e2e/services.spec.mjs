// Services index: sticky scrub (rows scale/dim as the next row covers them)
// and jump-nav anchor scrolling that keeps the target clear of the fixed nav.
import { test, expect } from '@playwright/test'
import { gotoRoute, parseTransformMatrix, scrollToElement, watchPage } from './helpers.mjs'
import { buildFixtureContent } from '../../scripts/lib/content/fixture.mjs'

const fixture = buildFixtureContent({ siteUrl: 'https://form-and-field.pages.dev' })
const services = fixture.services

test.describe('services index (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('rows scrub back and dim as the following row scrolls over', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/services/')

    const rows = page.locator('[data-svc-row]')
    await expect(rows).toHaveCount(services.length)
    await expect(page.locator('.svc-jump a')).toHaveCount(services.length)

    // Scroll so the second row's top reaches the viewport top: the first row
    // is fully covered and should be scaled down and dimmed.
    await page.evaluate(() => {
      const row = document.querySelectorAll('[data-svc-row]')[1]
      window.scrollTo(0, row.getBoundingClientRect().top + window.scrollY)
    })
    await page.waitForFunction(
      () => {
        const cs = getComputedStyle(document.querySelector('[data-svc-row]'))
        const m = /^matrix\(([^,]+),/.exec(cs.transform)
        const scaleX = m ? Number(m[1]) : 1
        return Number(cs.opacity) < 0.9 && scaleX < 0.99
      },
      null,
      { timeout: 4000 },
    )
    const state = await rows.first().evaluate((el) => {
      const cs = getComputedStyle(el)
      return { transform: cs.transform, opacity: Number(cs.opacity) }
    })
    const matrix = parseTransformMatrix(state.transform)
    expect(matrix.scaleX).toBeLessThan(0.99)
    expect(matrix.scaleX).toBeGreaterThan(0.9)
    expect(state.opacity).toBeLessThan(0.9)

    await watcher.expectClean()
  })

  test('jump nav scrolls to the chosen service and updates the hash', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/services/')

    const target = services[2]
    await page.locator(`.svc-jump a[href="#${target.slug}"]`).click()
    await page.waitForFunction(
      (slug) => {
        const el = document.getElementById(slug)
        if (!el) return false
        const top = el.getBoundingClientRect().top
        const navH = document.querySelector('.nav[data-nav]')?.offsetHeight || 72
        return top > 0 && top < window.innerHeight && top <= navH + 60
      },
      target.slug,
      { timeout: 5000 },
    )
    expect(new URL(page.url()).hash).toBe(`#${target.slug}`)
    await expect(page.locator(`#${target.slug}`)).toBeInViewport()
    await watcher.expectClean()
  })

  test('service detail page renders its deliverables, meta and featured work', async ({ page }) => {
    const watcher = await watchPage(page)
    const service = services[0]
    await gotoRoute(page, `/services/${service.slug}/`)

    await expect(page.locator('[data-service]')).toBeVisible()
    await expect(page.locator('.service-hero__title')).toContainText(service.title)
    await expect(page.locator('.service-deliverables li')).toHaveCount(service.deliverables.length)
    await expect(page.locator('.service-aside')).toContainText(service.meta.typical)
    await expect(page.locator('.service-featured .featured-row')).toHaveCount(service.featured.length)
    await expect(page.locator('.nav__link[href="/services/"]').first()).toHaveAttribute('aria-current', 'page')

    // Each featured card links to its real project page.
    const hrefs = await page
      .locator('.service-featured .featured-row')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
    for (const href of hrefs) expect(href).toMatch(/^\/work\/[a-z0-9-]+\/$/)

    await scrollToElement(page, '.service-featured', { offset: -120, wait: 400 })
    await watcher.expectClean()
  })
})
