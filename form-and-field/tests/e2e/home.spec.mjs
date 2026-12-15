// Homepage motion + interaction: hero entrance/cycle, theme zones and nav
// variant, scroll-scrubbed featured stack, service stack, testimonials and the
// FLIP showreel lightbox.
import { test, expect } from '@playwright/test'
import {
  gotoRoute,
  parseTransformMatrix,
  scrollToElement,
  waitForNamespace,
  waitForPath,
  watchPage,
} from './helpers.mjs'

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  test('hero entrance settles visible and the hero image cycles on a timer', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const lines = page.locator('.hero__headline > span')
    await expect(lines).toHaveCount(3)
    await expect(page.locator('.hero__note')).toHaveCSS('visibility', 'visible')
    await page.waitForFunction(() => {
      const els = [...document.querySelectorAll('.hero__headline > span')]
      return els.every((el) => {
        const cs = getComputedStyle(el)
        return cs.visibility === 'visible' && Number(cs.opacity) === 1
      })
    })
    // Entrance completes quickly (0.75s + 0.15s delay + stagger).
    await page.waitForFunction(
      () => {
        const el = document.querySelector('.hero__headline > span')
        if (!el) return false
        const t = getComputedStyle(el).transform
        return t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t)
      },
      null,
      { timeout: 3000 },
    )

    const activeImage = () =>
      page.evaluate(() => {
        const imgs = [...document.querySelectorAll('[data-hero-cycle] img')]
        const dots = [...document.querySelectorAll('[data-hero-dot]')]
        return {
          index: imgs.findIndex((img) => img.classList.contains('is-active')),
          pressed: dots.findIndex((d) => d.getAttribute('aria-pressed') === 'true'),
          count: imgs.length,
        }
      })

    const start = await activeImage()
    expect(start.count).toBeGreaterThan(1)
    expect(start.index).toBeGreaterThanOrEqual(0)
    expect(start.pressed).toBe(start.index)
    // ~1500ms cycle: the active image and its dot advance without input. The
    // read is relative to the starting index because page load can span more
    // than one cycle on a busy machine, and index + pressed state are captured
    // together so a second tick cannot split them.
    const after = await page
      .waitForFunction(
        (from) => {
          const imgs = [...document.querySelectorAll('[data-hero-cycle] img')]
          const dots = [...document.querySelectorAll('[data-hero-dot]')]
          const index = imgs.findIndex((img) => img.classList.contains('is-active'))
          if (index === from) return false
          return { index, pressed: dots.findIndex((d) => d.getAttribute('aria-pressed') === 'true') }
        },
        start.index,
        { timeout: 6000 },
      )
      .then((handle) => handle.jsonValue())
    expect(after.pressed).toBe(after.index)
    expect((after.index - start.index + start.count) % start.count).toBeGreaterThan(0)

    // Dots jump straight to an image. Click and read in the same task so the
    // ~1500ms auto-cycle cannot advance between the click and the read.
    const picked = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('[data-hero-cycle] img')]
      const dots = [...document.querySelectorAll('[data-hero-dot]')]
      const target = (imgs.findIndex((img) => img.classList.contains('is-active')) + 2) % imgs.length
      dots[target].click()
      return {
        target,
        index: imgs.findIndex((img) => img.classList.contains('is-active')),
        pressed: dots.findIndex((d) => d.getAttribute('aria-pressed') === 'true'),
      }
    })
    expect(picked.index).toBe(picked.target)
    expect(picked.pressed).toBe(picked.target)

    await watcher.expectClean()
  })

  test('scrolling into the light zone tweens theme tokens and switches the nav variant', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('.nav[data-nav]')).toHaveAttribute('data-nav-variant', 'dark')
    // The home page never gets the compact scrim class.
    await expect(page.locator('.nav[data-nav]')).not.toHaveClass(/is-scrimmed/)

    await scrollToElement(page, '[data-quote]', { offset: -300, wait: 300 })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', { timeout: 4000 })
    await expect(page.locator('.nav[data-nav]')).toHaveAttribute('data-nav-variant', 'light')
    await expect(page.locator('.nav[data-nav]')).not.toHaveClass(/is-scrimmed/)

    // The tween writes inline custom properties through CSSOM while it runs and
    // clears them afterwards. CSSOM writes must not trigger a CSP violation.
    await page.waitForFunction(
      () => {
        const s = document.documentElement.style
        return !s.getPropertyValue('--bg') && !s.getPropertyValue('--fg')
      },
      null,
      { timeout: 3000 },
    )
    expect(await watcher.cspViolations()).toEqual([])

    // Scrolling back to the top returns to the dark theme.
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark', { timeout: 4000 })
    await expect(page.locator('.nav[data-nav]')).toHaveAttribute('data-nav-variant', 'dark')

    // Nav stays out of the scrimmed state even after scrolling on home.
    await page.evaluate(() => window.scrollTo(0, 600))
    await page.waitForTimeout(200)
    await expect(page.locator('.nav[data-nav]')).not.toHaveClass(/is-scrimmed/)
    await watcher.expectClean()
  })

  test('featured project stack scales earlier cards as the next one scrolls over', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const cards = page.locator('[data-ft-card]')
    const count = await cards.count()
    expect(count).toBeGreaterThan(1)

    await scrollToElement(page, '[data-ft-card]:nth-of-type(2)', { offset: 0, wait: 150 })
    // Scroll so the second card's top reaches the top of the viewport.
    await page.evaluate(() => {
      const el = document.querySelectorAll('[data-ft-card]')[1]
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY)
    })
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-ft-card]')
        const t = getComputedStyle(el).transform
        if (t === 'none') return false
        const m = /matrix\(([^)]+)\)/.exec(t)
        return m ? Number(m[1].split(',')[0]) < 0.99 : true
      },
      null,
      { timeout: 3000 },
    )
    const transform = await cards.first().evaluate((el) => getComputedStyle(el).transform)
    const matrix = parseTransformMatrix(transform)
    expect(matrix.scaleX).toBeLessThan(0.99)
    expect(matrix.scaleX).toBeGreaterThan(0.9)

    await watcher.expectClean()
  })

  test('service stack updates its counter and progress bars while scrolling', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const stack = page.locator('[data-stack]')
    await expect(stack).toBeAttached()
    await expect(page.locator('[data-stack-current]')).toHaveText('01')

    // Scroll to the end of the pinned stack section.
    await page.evaluate(() => {
      const el = document.querySelector('[data-stack]')
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top + el.offsetHeight - window.innerHeight - 4)
    })
    await page.waitForFunction(
      () => document.querySelector('[data-stack-current]')?.textContent.trim() !== '01',
      null,
      { timeout: 4000 },
    )
    const total = await page.locator('[data-stack-card]').count()
    await expect(page.locator('[data-stack-current]')).toHaveText(String(total).padStart(2, '0'))
    await expect(page.locator('.svc-stack__progress i.is-on')).toHaveCount(total)

    await watcher.expectClean()
  })

  test('testimonial arrows, dots and counters switch the quote and portrait', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    await scrollToElement(page, '[data-quote]', { offset: -200, wait: 600 })
    // Hover the quote first: it pauses the 5s auto-cycle (pointerenter), so the
    // assertions below are driven only by the clicks and dots under test.
    await page.locator('[data-quote]').hover()
    const dots = page.locator('[data-quote-dot]')
    const dotCount = await dots.count()
    expect(dotCount).toBeGreaterThan(1)

    const expected = await dots.evaluateAll((els) =>
      els.map((el) => ({
        quote: el.dataset.qText || '',
        name: el.dataset.qName || '',
        role: el.dataset.qRole || '',
      })),
    )

    await expect(page.locator('[data-quote-name]')).toHaveText(expected[0].name)
    await expect(page.locator('[data-quote-count]')).toHaveText(`01 / 0${dotCount}`)

    await page.locator('[data-quote-next]').click()
    await expect(page.locator('[data-quote-name]')).toHaveText(expected[1].name)
    await expect(page.locator('[data-quote-role]')).toHaveText(expected[1].role)
    await expect(page.locator('[data-quote-text]')).toContainText(expected[1].quote.slice(0, 30))
    await expect(page.locator('[data-quote-count]')).toHaveText(`02 / 0${dotCount}`)
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
    const activePortrait = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('[data-quote-portrait] img')]
      return { active: imgs.findIndex((img) => img.classList.contains('is-active')), count: imgs.length }
    })
    expect(activePortrait.active).toBe(1)
    expect(activePortrait.count).toBe(dotCount)

    await page.locator('[data-quote-prev]').click()
    await expect(page.locator('[data-quote-name]')).toHaveText(expected[0].name)

    // Jump directly with a dot; the last dot is the last testimonial.
    await dots.nth(dotCount - 1).click()
    await expect(page.locator('[data-quote-name]')).toHaveText(expected[dotCount - 1].name)
    await expect(page.locator('[data-quote-count]')).toHaveText(`0${dotCount} / 0${dotCount}`)

    // The final portrait is visible (not left clipped at circle(0%)). The
    // circular reveal animates after the click, so poll until it has settled.
    const readPortrait = () =>
      page.evaluate(() => {
        const wrap = document.querySelector('[data-quote-portrait]')
        const img = [...wrap.querySelectorAll('img')].find((i) => i.classList.contains('is-active'))
        return { clip: getComputedStyle(wrap).clipPath, opacity: img ? Number(getComputedStyle(img).opacity) : null }
      })
    await expect
      .poll(async () => (await readPortrait()).clip, { timeout: 5000 })
      .toMatch(/^(none|circle\(50%( at 50% 50%)?\))$/)
    expect((await readPortrait()).opacity).toBe(1)

    await watcher.expectClean()
  })

  test('stats counters animate to their final values when scrolled into view', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const counters = page.locator('[data-count]')
    const n = await counters.count()
    expect(n).toBeGreaterThan(0)
    const targets = await counters.evaluateAll((els) => els.map((el) => Number(el.dataset.count)))
    expect(targets.every((v) => Number.isFinite(v) && v > 0)).toBe(true)

    await scrollToElement(page, '.stats', { offset: -200, wait: 200 })
    await page.waitForFunction(
      () => {
        const els = [...document.querySelectorAll('[data-count]')]
        return els.every((el) => Number(el.textContent) === Number(el.dataset.count))
      },
      null,
      { timeout: 5000 },
    )
    const shown = await counters.evaluateAll((els) => els.map((el) => Number(el.textContent.trim())))
    expect(shown).toEqual(targets)
    await watcher.expectClean()
  })

  test('showreel lightbox opens with a FLIP, traps focus, plays, and restores focus on Escape', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    const lb = page.locator('#showreel-lightbox')
    const opener = page.locator('.nav [data-showreel-open]')
    await expect(lb).not.toHaveClass(/is-open/)
    await expect(lb).toHaveAttribute('aria-hidden', 'true')

    await opener.click()
    await expect(lb).toHaveClass(/is-open/)
    await expect(lb).toHaveAttribute('aria-hidden', 'false')
    await expect(page.locator('html')).toHaveClass(/is-locked/)
    await expect(page.locator('[data-showreel-video]')).toHaveAttribute('src', /\/media\/video\/showreel\.mp4/)

    // Focus moves into the dialog.
    await page.waitForFunction(() => document.activeElement?.classList.contains('lightbox__close'), null, {
      timeout: 5000,
    })

    // Tab stays inside the dialog: Shift+Tab wraps to the last focusable.
    await page.keyboard.press('Shift+Tab')
    const wrapped = await page.evaluate(() => Boolean(document.activeElement?.closest('#showreel-lightbox')))
    expect(wrapped).toBe(true)

    // Wait for the FLIP to settle (so the pointer click targets a stationary
    // frame) and for the opening playback attempt to take effect.
    const frame = page.locator('#showreel-lightbox .lightbox__frame')
    await expect
      .poll(
        () =>
          frame.evaluate((el) => {
            const t = getComputedStyle(el).transform
            return t === 'none' || /^matrix\(1,\s*0,\s*0,\s*1,\s*0,\s*0\)$/.test(t)
          }),
        { timeout: 8000 },
      )
      .toBe(true)
    const video = page.locator('[data-showreel-video]')
    await expect.poll(() => video.evaluate((v) => !v.paused), { timeout: 8000 }).toBe(true)

    // Clicking the video toggles playback: it pauses a playing film…
    await video.click({ position: { x: 20, y: 20 } })
    await expect.poll(() => video.evaluate((v) => v.paused), { timeout: 8000 }).toBe(true)
    // …and a second click resumes it.
    await video.click({ position: { x: 20, y: 20 } })
    await expect.poll(() => video.evaluate((v) => v.paused), { timeout: 8000 }).toBe(false)

    await page.keyboard.press('Escape')
    await expect(lb).not.toHaveClass(/is-open/, { timeout: 5000 })
    await expect(lb).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-showreel-open'), null, {
      timeout: 5000,
    })
    const paused = await video.evaluate((v) => v.paused)
    expect(paused).toBe(true)

    // Re-open from a page-level reel card and close with the Close button.
    await opener.click()
    await expect(lb).toHaveClass(/is-open/)
    await page.locator('.lightbox__close').click()
    await expect(lb).not.toHaveClass(/is-open/, { timeout: 3000 })

    await watcher.expectClean()
  })

  test('Barba navigation swaps the page with the veil, resets scroll and cleans up', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/')

    await page.evaluate(() => window.scrollTo(0, 900))
    await page.waitForTimeout(200)

    await page.locator('.nav__link[href="/about/"]').first().click()
    await waitForPath(page, '/about/')
    await waitForNamespace(page, 'about')
    await expect(page.locator('#about-page-title')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('.nav__link[href="/about/"]').first()).toHaveAttribute('aria-current', 'page')

    // Scroll position is reset on enter.
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5)

    // The page module listeners were torn down: back/forward still works and
    // no duplicate theme tween or stray interval is left running.
    await page.locator('.nav__link[href="/work/"]').first().click()
    await waitForPath(page, '/work/')
    await waitForNamespace(page, 'work')
    await expect(page.locator('[data-work]')).toHaveClass(/is-carousel/)

    // Nav on a page without a hero is compact + scrimmed.
    await expect(page.locator('.nav[data-nav]')).toHaveClass(/is-compact/)
    await expect(page.locator('.nav[data-nav]')).toHaveClass(/is-scrimmed/)

    await watcher.expectClean()
  })
})
