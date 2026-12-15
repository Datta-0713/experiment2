// Work index: infinite desktop carousel (clone copies, keyboard, drag and
// modular recentring), filters, deep links, empty state and mobile fallback.
import { test, expect } from '@playwright/test'
import { gotoRoute, watchPage } from './helpers.mjs'

const TOTAL = 21

test.describe('work carousel (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('builds three copies with only the middle copy accessible and locked scroll', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    const root = page.locator('[data-work]')
    const track = page.locator('[data-work-track]')
    await expect(root).toHaveClass(/is-carousel/)
    await expect(page.locator('html')).toHaveClass(/is-locked/)
    await expect(track.locator('[data-slide]')).toHaveCount(TOTAL * 3)
    await expect(track.locator('[data-slide][aria-hidden="true"]')).toHaveCount(TOTAL * 2)
    await expect(track.locator('[data-slide] a[tabindex="-1"]')).toHaveCount(TOTAL * 2)
    await expect(track.locator('[data-slide]:not([aria-hidden="true"])')).toHaveCount(TOTAL)
    await expect(track.locator('[data-slide]:not([aria-hidden="true"]) a[tabindex="-1"]')).toHaveCount(0)

    await expect(page.locator('[data-work-count]')).toHaveText(String(TOTAL))
    await expect(page.locator('[data-work-index]')).toHaveText('01')
    // All three copies mark the same active index so the loop stays seamless;
    // exactly one of them is the accessible (middle-copy) slide.
    await expect(track.locator('[data-slide].is-active')).toHaveCount(3)
    await expect(track.locator('[data-slide]:not([aria-hidden="true"]).is-active')).toHaveCount(1)
    // The progress bar is written through CSSOM; that must be allowed by CSP.
    const barWidth = await page.locator('[data-work-bar]').evaluate((el) => el.style.width)
    expect(barWidth).not.toBe('')
    expect(parseFloat(barWidth)).toBeCloseTo((1 / TOTAL) * 100, 1)
    await watcher.expectClean()
  })

  test('filters update slides, counts, URL, aria-pressed and status text; clearing restores all', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    const track = page.locator('[data-work-track]')
    const editorial = page.locator('[data-filter="editorial"]')
    await editorial.click()

    await expect(page).toHaveURL(/\/work\/\?filter=editorial$/)
    await expect(editorial).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('[data-work-count]')).toHaveText('3')
    await expect(track.locator('[data-slide]')).toHaveCount(9)
    await expect(track.locator('[data-slide][aria-hidden="true"]')).toHaveCount(6)
    await expect(page.locator('[data-work-status]')).toContainText('Showing 3')
    await expect(page.locator('[data-work-index]')).toHaveText('01')
    await expect(page.locator('[data-work-empty]')).toBeHidden()
    await expect(page.locator('[data-work-bar]').evaluate((el) => el.style.width)).resolves.toBeTruthy()
    await expect(page.locator('[data-work]')).toHaveClass(/is-carousel/)
    await expect(page.locator('html')).toHaveClass(/is-locked/)

    // Back to all: URL query removed, full set rebuilt.
    await page.locator('[data-filter="all"]').click()
    await expect(page).toHaveURL(/\/work\/$/)
    await expect(page.locator('[data-work-count]')).toHaveText(String(TOTAL))
    await expect(track.locator('[data-slide]')).toHaveCount(TOTAL * 3)
    await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-work-status]')).toContainText(`Showing all ${TOTAL} projects`)

    await watcher.expectClean()
  })

  test('deep link ?filter=unit starts filtered and invalid values fall back to all', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/?filter=unit')
    await expect(page.locator('[data-filter="unit"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-work-count]')).toHaveText('3')
    await expect(page.locator('[data-work-track] [data-slide]')).toHaveCount(9)

    await gotoRoute(page, '/work/?filter=does-not-exist')
    await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-work-count]')).toHaveText(String(TOTAL))
    await watcher.expectClean()
  })

  test('arrow keys move between slides and wrap around the set', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    await page.locator('[data-work-stage]').focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[data-work-index]')).toHaveText('02', { timeout: 3000 })

    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[data-work-index]')).toHaveText('03', { timeout: 3000 })

    await page.keyboard.press('ArrowLeft')
    await expect(page.locator('[data-work-index]')).toHaveText('02', { timeout: 3000 })

    // The active slide is the unique focused/centred one and only in the
    // accessible copy does it carry a real link.
    const active = await page.evaluate(() => {
      const all = [...document.querySelectorAll('[data-work-track] [data-slide]')]
      const accessible = all.filter((s) => s.getAttribute('aria-hidden') !== 'true')
      const activeEls = all.filter((s) => s.classList.contains('is-active'))
      const accessibleActive = accessible.find((s) => s.classList.contains('is-active'))
      const link = accessibleActive?.querySelector('a')
      return {
        activeCount: activeEls.length,
        accessibleIndex: accessible.indexOf(accessibleActive),
        accessibleCount: accessible.length,
        accessibleActiveFound: Boolean(accessibleActive),
        accessibleHidden: accessibleActive ? accessibleActive.hasAttribute('aria-hidden') : true,
        accessibleLinkTabindex: link ? link.getAttribute('tabindex') : 'missing',
      }
    })
    expect(active.activeCount).toBe(3)
    expect(active.accessibleCount).toBe(TOTAL)
    expect(active.accessibleIndex).toBe(1)
    expect(active.accessibleActiveFound).toBe(true)
    expect(active.accessibleHidden).toBe(false)
    expect(active.accessibleLinkTabindex).toBeNull()

    await watcher.expectClean()
  })

  test('dragging far past one clone set recentres into the middle copy', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    const stage = page.locator('[data-work-stage]')
    const box = await stage.boundingBox()
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2

    // Drag left by more than two slide widths.
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    for (let i = 1; i <= 24; i += 1) {
      await page.mouse.move(cx - (1600 / 24) * i, cy)
      await page.waitForTimeout(8)
    }
    await page.mouse.up()

    // Inertia settles and the carousel recentres into the middle copy.
    await page.waitForTimeout(2200)
    const metrics = await page.evaluate(() => {
      const track = document.querySelector('[data-work-track]')
      const slides = [...track.querySelectorAll('[data-slide]')]
      const first = slides[0]
      const styles = getComputedStyle(track)
      const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0
      const step = first.getBoundingClientRect().width + gap
      const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(track).transform)
      const tx = m ? Number(m[1].split(',')[4]) : 0
      return {
        pos: -tx / step,
        hud: document.querySelector('[data-work-index]').textContent.trim(),
        n: 21,
      }
    })
    expect(metrics.pos).toBeGreaterThanOrEqual(TOTAL - 0.01)
    expect(metrics.pos).toBeLessThanOrEqual(TOTAL * 2 - 1 + 0.01)
    expect(Math.abs(metrics.pos - Math.round(metrics.pos))).toBeLessThan(0.02)
    const expectedHud = String(((Math.round(metrics.pos) - TOTAL) % TOTAL) + 1).padStart(2, '0')
    expect(metrics.hud).toBe(expectedHud)

    // A drag must not accidentally navigate; we are still on /work/.
    expect(new URL(page.url()).pathname).toBe('/work/')

    await watcher.expectClean()
  })

  test('empty category shows the empty state, releases the carousel, and recovers', async ({ page }) => {
    const watcher = await watchPage(page)

    // The fixture has no empty category, so serve a modified copy of the built
    // /work/ HTML with one extra filter button the runtime can bind to.
    await page.route('**/work/', async (route) => {
      const response = await route.fetch()
      let body = await response.text()
      const anchor = '<div class="work-filters"'
      expect(body).toContain(anchor)
      body = body.replace(
        anchor,
        '<button type="button" data-filter="empty" aria-pressed="false">Empty</button>\n    ' + anchor,
      )
      await route.fulfill({ response, body })
    })

    await gotoRoute(page, '/work/')
    const emptyBtn = page.locator('[data-filter="empty"]')
    await expect(emptyBtn).toHaveCount(1)
    await emptyBtn.click()

    const root = page.locator('[data-work]')
    const track = page.locator('[data-work-track]')
    await expect(page).toHaveURL(/\/work\/\?filter=empty$/)
    await expect(emptyBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-work-empty]')).toBeVisible()
    await expect(page.locator('[data-work-count]')).toHaveText('0')
    await expect(page.locator('[data-work-index]')).toHaveText('00')
    await expect(page.locator('[data-work-bar]')).toHaveJSProperty('style.width', '0%')
    await expect(track.locator('[data-slide]')).toHaveCount(0)
    await expect(root).not.toHaveClass(/is-carousel/)
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(page.locator('[data-work-status]')).toContainText('No projects in Empty')

    // Choosing a real category from the empty state rebuilds the carousel.
    await page.locator('[data-filter="editorial"]').click()
    await expect(page.locator('[data-work-empty]')).toBeHidden()
    await expect(page.locator('[data-work-count]')).toHaveText('3')
    await expect(track.locator('[data-slide]')).toHaveCount(9)
    await expect(root).toHaveClass(/is-carousel/)
    await expect(page.locator('html')).toHaveClass(/is-locked/)
    await expect(page.locator('[data-work-index]')).toHaveText('01')

    await watcher.expectClean()
  })

  test('focusing an off-centre slide animates it to the centre', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    // Focus the link on the third accessible-copy slide via keyboard.
    const target = page.locator('[data-work-track] [data-slide]:not([aria-hidden="true"]) a').nth(2)
    await target.focus()
    await expect(page.locator('[data-work-index]')).toHaveText('03', { timeout: 3000 })
    await watcher.expectClean()
  })
})

test.describe('work carousel (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('uses native horizontal scrolling with a single accessible copy', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/work/')

    const root = page.locator('[data-work]')
    const track = page.locator('[data-work-track]')
    const stage = page.locator('[data-work-stage]')

    await expect(root).not.toHaveClass(/is-carousel/)
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(track.locator('[data-slide]')).toHaveCount(TOTAL)
    await expect(track.locator('[data-slide][aria-hidden="true"]')).toHaveCount(0)
    await expect(track.locator('[data-slide] a[tabindex="-1"]')).toHaveCount(0)

    const scrollable = await stage.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }))
    expect(scrollable.sw).toBeGreaterThan(scrollable.cw + 100)

    await stage.evaluate((el) => {
      el.scrollLeft = el.clientWidth * 1.4
    })
    await expect(page.locator('[data-work-index]')).not.toHaveText('01', { timeout: 2000 })

    await page.locator('[data-filter="editorial"]').click()
    await expect(track.locator('[data-slide]')).toHaveCount(3)
    await expect(page.locator('[data-work-count]')).toHaveText('3')
    await expect(page.locator('[data-work-empty]')).toBeHidden()
    await watcher.expectClean()
  })
})
