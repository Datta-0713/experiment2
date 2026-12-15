// Responsive matrix: every core route at the six target viewports.
// Asserts the page boots cleanly, does not scroll horizontally, keeps its
// primary heading visible, and shows the right navigation for the breakpoint.
import { test, expect } from '@playwright/test'
import { CORE_ROUTES, VIEWPORTS, gotoRoute, horizontalScrollState, scrollToElement, watchPage } from './helpers.mjs'

const EXTRA_ROUTES = ['/work/nightshift/', '/work/cold-open/', '/services/key-art/', '/404.html']
const MOBILE_MAX = 991

for (const vp of VIEWPORTS) {
  test.describe(`${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    for (const route of [...CORE_ROUTES, ...EXTRA_ROUTES]) {
      test(`${route} renders without overflow or errors`, async ({ page }) => {
        const watcher = await watchPage(page)
        const response = await gotoRoute(page, route)
        // /404.html exists as a real file, so requesting it directly returns
        // 200 (Cloudflare Pages behaviour); unknown paths return 404 with that
        // page's body, which the security/SEO suites assert separately.
        expect(response?.status()).toBe(200)

        await expect(page.locator('main#main')).toBeVisible()
        await expect(page.locator('h1').first()).toBeVisible()
        await expect(page.locator('body')).not.toHaveClass(/no-js/)

        const scroll = await horizontalScrollState(page)
        expect(scroll.canScroll, 'page must not scroll horizontally').toBe(0)
        expect(scroll.clientWidth).toBe(scroll.innerWidth)

        // Navigation matches the breakpoint: burger on small screens, mega links on large.
        const burger = page.locator('[data-menu-toggle]')
        const links = page.locator('.nav__links')
        if (vp.width <= MOBILE_MAX) {
          await expect(burger).toBeVisible()
          await expect(links).toBeHidden()
        } else {
          await expect(links).toBeVisible()
          await expect(burger).toBeHidden()
        }

        // Scroll to the footer to exercise lazy modules and check the page still has no errors.
        await scrollToElement(page, '.footer', { wait: 350 })
        const after = await horizontalScrollState(page)
        expect(after.canScroll).toBe(0)

        await watcher.expectClean()
      })
    }
  })
}

test.describe('mobile menu fits small screens', () => {
  test.use({ viewport: { width: 360, height: 800 } })

  test('drawer links and email stay inside the viewport', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')
    await page.locator('[data-menu-toggle]').click()
    const menu = page.locator('#mobile-menu')
    await expect(menu).toHaveClass(/is-open/)
    const boxes = await page.evaluate(() => {
      const els = [...document.querySelectorAll('#mobile-menu a')]
      return els.map((el) => {
        const r = el.getBoundingClientRect()
        return { left: r.left, right: r.right, text: el.textContent.trim() }
      })
    })
    expect(boxes.length).toBeGreaterThan(2)
    for (const box of boxes) {
      expect(box.left, `${box.text} left edge`).toBeGreaterThanOrEqual(-1)
      expect(box.right, `${box.text} right edge`).toBeLessThanOrEqual(361)
    }
    await watcher.expectClean()
  })
})
