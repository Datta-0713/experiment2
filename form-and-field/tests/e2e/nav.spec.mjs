// Navigation: hover-intent mega menu on desktop, modal drawer on mobile
// (focus trap, Escape, focus restore, scroll lock) and breakpoint changes.
import { test, expect } from '@playwright/test'
import { gotoRoute, waitForPath, watchPage } from './helpers.mjs'

test.describe('mega menu (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('opens on hover intent, closes on leave and Escape, and supports keyboard focus', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const items = page.locator('[data-mega-item]')
    const count = await items.count()
    expect(count).toBeGreaterThanOrEqual(1)
    const item = items.first()
    const trigger = item.locator('[data-mega-trigger]')
    const panel = item.locator('[data-mega-panel]')

    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toBeHidden()

    // Hover opens after the short intent delay, not instantly.
    const triggerBox = await trigger.boundingBox()
    await page.mouse.move(triggerBox.x + triggerBox.width / 2, triggerBox.y + triggerBox.height / 2)
    await expect(item).toHaveClass(/is-open/, { timeout: 1500 })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(panel).toBeVisible()

    // Moving away closes after the leave delay.
    await page.mouse.move(triggerBox.x + triggerBox.width / 2, 600)
    await expect(item).not.toHaveClass(/is-open/, { timeout: 1500 })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    // Keyboard focus opens immediately; Escape closes and returns focus to the trigger.
    await trigger.focus()
    await expect(item).toHaveClass(/is-open/)
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(item).not.toHaveClass(/is-open/)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()

    // Only one mega item is open at a time. Focus never left the trigger, so
    // reopen it the way a keyboard user would: Enter/Space activates it.
    if (count > 1) {
      await page.keyboard.press('Enter')
      await expect(item).toHaveClass(/is-open/)
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await items.nth(1).locator('[data-mega-trigger]').focus()
      await expect(items.nth(1)).toHaveClass(/is-open/)
      await expect(item).not.toHaveClass(/is-open/)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('Escape')
    }

    // Navigating through a mega link closes the panel and lands on the target.
    // (The second item was closed with Escape above, so focus is still on its
    // trigger; Enter on the first item's trigger opens that panel again.)
    await trigger.focus()
    if (!(await item.evaluate((el) => el.classList.contains('is-open')))) await page.keyboard.press('Enter')
    await expect(item).toHaveClass(/is-open/)
    const link = panel.locator('a.mega__link').first()
    await link.click()
    await waitForPath(page, /\/(work|services)\/$/)
    await expect(item).not.toHaveClass(/is-open/)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await watcher.expectClean()
  })
})

test.describe('mobile drawer', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  const isInsideMenu = (page) => page.evaluate(() => Boolean(document.activeElement?.closest('#mobile-menu')))

  test('traps focus, locks scroll, closes with Escape and restores focus to the trigger', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const burger = page.locator('[data-menu-toggle]')
    const menu = page.locator('#mobile-menu')

    // Closed state: inert, aria-hidden, not focusable.
    await expect(menu).toHaveAttribute('aria-hidden', 'true')
    await expect(menu).toHaveAttribute('inert', '')
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(burger).toHaveText('Menu')

    await burger.click()
    await expect(menu).toHaveClass(/is-open/)
    await expect(menu).toHaveAttribute('aria-hidden', 'false')
    await expect(menu).not.toHaveAttribute('inert', '')
    await expect(burger).toHaveAttribute('aria-expanded', 'true')
    await expect(burger).toHaveText('Close')
    await expect(page.locator('html')).toHaveClass(/is-locked/)

    // Initial focus lands on the first link inside the dialog.
    await page.waitForFunction(() => Boolean(document.activeElement?.closest('#mobile-menu')), null, { timeout: 1500 })
    const firstFocus = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#mobile-menu a[href]')]
      return { isFirst: document.activeElement === items[0], total: items.length }
    })
    expect(firstFocus.isFirst).toBe(true)
    expect(firstFocus.total).toBeGreaterThan(2)

    // Shift+Tab from the first item wraps to the last item inside the menu.
    await page.keyboard.press('Shift+Tab')
    expect(await isInsideMenu(page)).toBe(true)
    const atLast = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#mobile-menu a[href]')]
      return document.activeElement === items[items.length - 1]
    })
    expect(atLast).toBe(true)

    // Tab from the last item wraps back to the first.
    await page.keyboard.press('Tab')
    expect(await isInsideMenu(page)).toBe(true)
    const atFirst = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#mobile-menu a[href]')]
      return document.activeElement === items[0]
    })
    expect(atFirst).toBe(true)

    // Tab several times: focus never escapes the dialog.
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press('Tab')
      expect(await isInsideMenu(page), `Tab #${i + 1} must stay inside the drawer`).toBe(true)
    }

    // Escape closes, unlocks scrolling and returns focus to the burger.
    await page.keyboard.press('Escape')
    await expect(menu).not.toHaveClass(/is-open/)
    await expect(menu).toHaveAttribute('aria-hidden', 'true')
    await expect(menu).toHaveAttribute('inert', '')
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(burger).toHaveText('Menu')
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(burger).toBeFocused()

    // Toggling with the button also restores focus.
    await burger.click()
    await expect(menu).toHaveClass(/is-open/)
    await page.locator('[data-menu-toggle]').click()
    await expect(menu).not.toHaveClass(/is-open/)
    await expect(burger).toBeFocused()

    await watcher.expectClean()
  })

  test('closes when a link is followed and when the viewport grows to desktop', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')
    const burger = page.locator('[data-menu-toggle]')
    const menu = page.locator('#mobile-menu')

    await burger.click()
    await expect(menu).toHaveClass(/is-open/)
    await menu.locator('a[href="/about/"]').click()
    await waitForPath(page, '/about/')
    await expect(menu).not.toHaveClass(/is-open/)
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#about-page-title')).toBeVisible()

    // Opening again and resizing to desktop closes the drawer and unlocks scroll.
    await burger.click()
    await expect(menu).toHaveClass(/is-open/)
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(menu).not.toHaveClass(/is-open/, { timeout: 1500 })
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(page.locator('.nav__links')).toBeVisible()

    await watcher.expectClean()
  })
})
