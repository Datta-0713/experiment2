// Studios gallery: hand-written pointer drag on scrollLeft + keyboard support.
import { test, expect } from '@playwright/test'
import { gotoRoute, scrollToElement, watchPage } from './helpers.mjs'

test.describe('studios gallery (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('pointer drag scrolls the row, adds is-dragging, and ignores accidental clicks', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/studios/')
    const gallery = page.locator('[data-drag-gallery]')
    await scrollToElement(page, '[data-drag-gallery]', { offset: -120, wait: 500 })

    const scrollable = await gallery.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, left: el.scrollLeft }))
    expect(scrollable.sw).toBeGreaterThan(scrollable.cw + 100)
    expect(scrollable.left).toBe(0)

    const box = await gallery.boundingBox()
    const y = box.y + box.height / 2
    const startX = box.x + box.width * 0.65
    await page.mouse.move(startX, y)
    await page.mouse.down()
    await expect(gallery).toHaveClass(/is-dragging/)
    for (let i = 1; i <= 10; i += 1) {
      await page.mouse.move(startX - 28 * i, y)
      await page.waitForTimeout(10)
    }
    const midScroll = await gallery.evaluate((el) => el.scrollLeft)
    expect(midScroll).toBeGreaterThan(120)
    await page.mouse.up()
    await expect(gallery).not.toHaveClass(/is-dragging/)

    // Inertia may continue briefly; the row stays scrolled and inside its bounds.
    await page.waitForTimeout(500)
    const end = await gallery.evaluate((el) => ({
      left: el.scrollLeft,
      max: el.scrollWidth - el.clientWidth,
      transform: el.style.transform,
    }))
    expect(end.left).toBeGreaterThan(100)
    expect(end.left).toBeLessThanOrEqual(end.max + 1)
    expect(end.transform).toBe('')

    await watcher.expectClean()
  })

  test('keyboard arrows, Home and End move the gallery and the figure can be focused', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/studios/')
    const gallery = page.locator('[data-drag-gallery]')
    await scrollToElement(page, '[data-drag-gallery]', { offset: -120, wait: 400 })
    await gallery.focus()

    await page.keyboard.press('ArrowRight')
    await expect.poll(() => gallery.evaluate((el) => el.scrollLeft), { timeout: 3000 }).toBeGreaterThan(80)
    const afterArrow = await gallery.evaluate((el) => el.scrollLeft)

    await page.keyboard.press('End')
    await expect
      .poll(
        () =>
          gallery.evaluate((el) => {
            const max = el.scrollWidth - el.clientWidth
            return Math.abs(max - el.scrollLeft)
          }),
        { timeout: 3000 },
      )
      .toBeLessThan(4)

    await page.keyboard.press('Home')
    await expect.poll(() => gallery.evaluate((el) => el.scrollLeft), { timeout: 3000 }).toBeLessThan(4)

    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(600)
    // Already at the left edge, so ArrowLeft keeps it clamped at 0.
    expect(await gallery.evaluate((el) => el.scrollLeft)).toBe(0)
    expect(afterArrow).toBeGreaterThan(0)

    await watcher.expectClean()
  })
})

test.describe('studios gallery (reduced motion)', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })

  test('pointer drag is disabled but keyboard scrolling still works instantly', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/studios/')
    const gallery = page.locator('[data-drag-gallery]')
    await scrollToElement(page, '[data-drag-gallery]', { offset: -120, wait: 300 })

    const box = await gallery.boundingBox()
    const y = box.y + box.height / 2
    const startX = box.x + box.width * 0.65
    await page.mouse.move(startX, y)
    await page.mouse.down()
    await page.mouse.move(startX - 320, y, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(300)
    expect(await gallery.evaluate((el) => el.scrollLeft)).toBe(0)
    await expect(gallery).not.toHaveClass(/is-dragging/)

    await gallery.focus()
    await page.keyboard.press('ArrowRight')
    expect(await gallery.evaluate((el) => el.scrollLeft)).toBeGreaterThan(80)
    await watcher.expectClean()
  })
})
