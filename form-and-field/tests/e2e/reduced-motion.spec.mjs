// prefers-reduced-motion: everything readable immediately, no auto-cycling,
// no scrub transforms, no clipped portraits, instant lightbox/navigation.
import { test, expect } from '@playwright/test'
import { gotoRoute, scrollToElement, waitForNamespace, waitForPath, watchPage } from './helpers.mjs'

test.describe('prefers-reduced-motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })

  test('home content is immediately visible, counters show final values and nothing auto-plays', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    await expect(page.locator('html')).toHaveClass(/reduced-motion/)

    const entrance = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.hero__headline > span, .hero__note, .hero__scroll, .hero__wordmark')]
      return els.map((el) => {
        const cs = getComputedStyle(el)
        return { text: el.textContent.trim().slice(0, 12), opacity: Number(cs.opacity), visibility: cs.visibility }
      })
    })
    expect(entrance.length).toBeGreaterThan(3)
    for (const item of entrance) {
      expect(item.opacity, `${item.text} opacity`).toBe(1)
      expect(item.visibility, `${item.text} visibility`).toBe('visible')
    }

    // Counters start at their final values without needing to scroll.
    const counters = await page.evaluate(() =>
      [...document.querySelectorAll('[data-count]')].map((el) => ({
        shown: el.textContent.trim(),
        target: String(Number(el.dataset.count)),
      })),
    )
    expect(counters.length).toBeGreaterThan(0)
    for (const c of counters) expect(c.shown).toBe(c.target)

    // Hero image does not cycle on its own; dots still switch manually.
    const activeIndex = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-hero-cycle] img')].findIndex((i) => i.classList.contains('is-active')),
      )
    expect(await activeIndex()).toBe(0)
    await page.waitForTimeout(2300)
    expect(await activeIndex()).toBe(0)
    await page.locator('[data-hero-dot="1"]').click()
    expect(await activeIndex()).toBe(1)

    // Featured stack and service stack do not apply scrub transforms.
    await page.evaluate(() => {
      const el = document.querySelectorAll('[data-ft-card]')[1]
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY)
    })
    await page.waitForTimeout(300)
    const ftTransform = await page
      .locator('[data-ft-card]')
      .first()
      .evaluate((el) => getComputedStyle(el).transform)
    expect(ftTransform).toBe('none')

    const stackCards = await page.locator('[data-stack-card]').evaluateAll((els) =>
      els.map((el) => ({
        transform: getComputedStyle(el).transform,
        opacity: Number(getComputedStyle(el).opacity),
        visibility: getComputedStyle(el).visibility,
      })),
    )
    for (const card of stackCards) {
      expect(card.transform).toBe('none')
      expect(card.opacity).toBe(1)
      expect(card.visibility).toBe('visible')
    }

    await watcher.expectClean()
  })

  test('testimonial portraits are never left clipped when switching quotes', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')
    await scrollToElement(page, '[data-quote]', { offset: -200, wait: 300 })

    const portraitState = () =>
      page.evaluate(() => {
        const wrap = document.querySelector('[data-quote-portrait]')
        const imgs = [...wrap.querySelectorAll('img')]
        return {
          clip: getComputedStyle(wrap).clipPath,
          active: imgs.findIndex((i) => i.classList.contains('is-active')),
          ops: imgs.map((i) => Number(getComputedStyle(i).opacity)),
        }
      })

    let state = await portraitState()
    expect(state.clip).toBe('none')
    expect(state.active).toBe(0)

    await page.locator('[data-quote-next]').click()
    state = await portraitState()
    expect(state.clip).toBe('none')
    expect(state.active).toBe(1)
    expect(state.ops[1]).toBe(1)

    const last = (await page.locator('[data-quote-dot]').count()) - 1
    await page.locator(`[data-quote-dot="${last}"]`).click()
    state = await portraitState()
    expect(state.clip).toBe('none')
    expect(state.active).toBe(last)
    expect(state.ops[last]).toBe(1)

    await watcher.expectClean()
  })

  test('lightbox opens and closes instantly, and Barba navigation swaps without the veil', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const lb = page.locator('#showreel-lightbox')
    const opener = page.locator('.nav [data-showreel-open]')
    await opener.click()
    await expect(lb).toHaveClass(/is-open/)
    await page.keyboard.press('Escape')
    await expect(lb).not.toHaveClass(/is-open/, { timeout: 3000 })
    await expect(lb).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(opener).toBeFocused()

    // Navigation: no veil cover/reveal, page content visible right away.
    const started = Date.now()
    await page.locator('.nav__link[href="/about/"]').first().click()
    await waitForPath(page, '/about/')
    await waitForNamespace(page, 'about')
    await expect(page.locator('#about-page-title')).toBeVisible()
    expect(Date.now() - started).toBeLessThan(5000)
    await expect(page.locator('.veil')).not.toHaveClass(/is-covering/)

    // Sub-page content that normally fades in is visible immediately.
    await page.locator('.nav__link[href="/work/"]').first().click()
    await waitForPath(page, '/work/')
    await expect(page.locator('[data-work]')).toHaveClass(/is-carousel/)
    await page.locator('[data-work-track] [data-slide].is-active:not([aria-hidden="true"]) a').click()
    await waitForPath(page, /\/work\/[a-z0-9-]+\/$/)
    await waitForNamespace(page, 'project')
    const heads = await page.locator('.project-section-head').evaluateAll((els) =>
      els.map((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        visibility: getComputedStyle(el).visibility,
      })),
    )
    expect(heads.length).toBeGreaterThan(0)
    for (const h of heads) {
      expect(h.opacity).toBe(1)
      expect(h.visibility).toBe('visible')
    }

    await watcher.expectClean()
  })
})
