// Project case studies: EPK gating, per-project media labels, hero thumbnail
// crossfades, title fitting and clean Barba transitions between projects.
import { test, expect } from '@playwright/test'
import { gotoRoute, scrollToElement, waitForNamespace, waitForPath, watchPage } from './helpers.mjs'
import { PROJECTS } from '../../src/data/projects.js'

const epkProject = PROJECTS.find((p) => p.epk)
const nonEpkProject = PROJECTS.find((p) => !p.epk)

test.describe('project pages', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('EPK section renders only for projects with epk enabled', async ({ page }) => {
    const watcher = await watchPage(page)

    await gotoRoute(page, `/work/${epkProject.slug}/`)
    await expect(page.locator('[data-project]')).toBeVisible()
    await expect(page.locator('.project-media-block--epk')).toHaveCount(1)
    await expect(page.locator('#epk-title')).toHaveCount(1)
    const epkVideo = page.locator('.project-media-block--epk video')
    await expect(epkVideo).toHaveCount(1)
    await expect(epkVideo).toHaveAttribute('aria-label', `${epkProject.title} behind-the-scenes film`)
    const epkSrc = await page.locator('.project-media-block--epk [data-video]').getAttribute('data-src')
    expect(epkSrc).toBe(`/media/video/${epkProject.epkVideo}.mp4`)

    await gotoRoute(page, `/work/${nonEpkProject.slug}/`)
    await expect(page.locator('[data-project]')).toBeVisible()
    await expect(page.locator('.project-media-block--epk')).toHaveCount(0)
    await expect(page.locator('#epk-title')).toHaveCount(0)
    await expect(page.locator('.project-media-block--epk video')).toHaveCount(0)

    // Social clip is configured per project (own label + own source slot).
    await expect(page.locator('.project-social video')).toHaveAttribute(
      'aria-label',
      `${nonEpkProject.title} vertical social film`,
    )
    const socialSrc = await page.locator('.project-social [data-video]').getAttribute('data-src')
    expect(socialSrc).toBe(`/media/video/${nonEpkProject.socialVideo}.mp4`)

    await watcher.expectClean()
  })

  test('every project page only carries its own configured media', async ({ page }) => {
    const watcher = await watchPage(page)
    // Sample the first and last projects so clone/caching bugs would show up.
    for (const project of [PROJECTS[0], PROJECTS[PROJECTS.length - 1]]) {
      await gotoRoute(page, `/work/${project.slug}/`)
      const info = await page.evaluate(() => {
        const epk = document.querySelector('.project-media-block--epk [data-video]')
        const social = document.querySelector('.project-social [data-video]')
        const hero = [...document.querySelectorAll('[data-project-hero] img')]
        return {
          epk: epk ? { src: epk.dataset.src, label: epk.querySelector('video')?.getAttribute('aria-label') } : null,
          social: social
            ? { src: social.dataset.src, label: social.querySelector('video')?.getAttribute('aria-label') }
            : null,
          heroImgs: hero.length,
          heroAlts: hero.map((img) => img.alt),
          heroSrcs: hero.map((img) => img.getAttribute('src')),
        }
      })
      expect(info.heroImgs).toBe(project.hero.length)
      expect(info.heroAlts.length).toBe(project.hero.length)
      if (project.epk) {
        expect(info.epk).toMatchObject({
          src: `/media/video/${project.epkVideo}.mp4`,
          label: `${project.title} behind-the-scenes film`,
        })
      } else {
        expect(info.epk).toBeNull()
      }
      expect(info.social).toMatchObject({
        src: `/media/video/${project.socialVideo}.mp4`,
        label: `${project.title} vertical social film`,
      })
    }
    await watcher.expectClean()
  })

  test('hero thumbnails crossfade stills by click and arrow keys', async ({ page }) => {
    const watcher = await watchPage(page)
    const project = PROJECTS.find((p) => p.hero.length >= 3) || PROJECTS[0]
    await gotoRoute(page, `/work/${project.slug}/`)

    const heroImgs = page.locator('[data-project-hero] img')
    const thumbs = page.locator('[data-project-thumb]')
    await expect(heroImgs).toHaveCount(project.hero.length)
    await expect(thumbs).toHaveCount(project.hero.length)
    await expect(heroImgs.nth(0)).toHaveClass(/is-active/)
    await expect(thumbs.nth(0)).toHaveAttribute('aria-pressed', 'true')

    const activeIndex = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-project-hero] img')].findIndex((i) => i.classList.contains('is-active')),
      )

    await thumbs.nth(1).click()
    expect(await activeIndex()).toBe(1)
    await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(thumbs.nth(0)).toHaveAttribute('aria-pressed', 'false')

    if (project.hero.length >= 3) {
      await thumbs.nth(1).focus()
      await page.keyboard.press('ArrowRight')
      expect(await activeIndex()).toBe(2)
      await page.keyboard.press('ArrowLeft')
      expect(await activeIndex()).toBe(1)
    }

    await watcher.expectClean()
  })

  test('hero title fits its column and scrolling applies then clears the side parallax', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, `/work/${PROJECTS[0].slug}/`)

    const fit = await page.locator('.project-hero__title').evaluate((el) => {
      const cs = getComputedStyle(el)
      return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, fontSize: parseFloat(cs.fontSize) }
    })
    expect(fit.fontSize).toBeGreaterThan(10)
    expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth + 1)

    // Scroll a little so the scrub moves the side column.
    await page.evaluate(() => window.scrollTo(0, 320))
    await page.waitForTimeout(500)
    const sideDuring = await page.locator('.project-hero__side').evaluate((el) => getComputedStyle(el).transform)
    expect(sideDuring).not.toBe('none')

    // Follow "Next project" through Barba: the new page starts clean.
    const nextHref = await page.locator('.project-next').getAttribute('href')
    expect(nextHref).toMatch(/^\/work\/[a-z0-9-]+\/$/)
    await page.locator('.project-next').click()
    await waitForPath(page, nextHref)
    // Barba adds the next container before removing the current one, and both
    // project pages share the `project` namespace, so wait for the old
    // container to go (one container left whose "Next project" differs from the
    // link that was just followed).
    await page.waitForFunction(
      (prevHref) => {
        const all = [...document.querySelectorAll('[data-barba="container"]')]
        return all.length === 1 && all[0].querySelector('.project-next')?.getAttribute('href') !== prevHref
      },
      nextHref,
      { timeout: 15_000 },
    )
    await waitForNamespace(page, 'project')
    await expect(page.locator('[data-barba="container"]')).toHaveCount(1)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5)
    const sideAfter = await page.locator('.project-hero__side').evaluate((el) => getComputedStyle(el).transform)
    expect(sideAfter).toBe('none')

    await watcher.expectClean()
  })

  test('video players toggle playback and mute with accessible labels', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, `/work/${epkProject.slug}/`)

    const block = page.locator('.project-media-block--epk')
    await scrollToElement(page, '.project-media-block--epk', { offset: -120, wait: 500 })
    const video = block.locator('video')
    const toggle = block.locator('[data-video-toggle]')
    const mute = block.locator('[data-video-mute]')

    await expect(block.locator('[data-video]')).toHaveAttribute('data-src', `/media/video/${epkProject.epkVideo}.mp4`)
    await toggle.click()
    await expect.poll(() => video.evaluate((v) => !v.paused), { timeout: 4000 }).toBe(true)
    await expect(block.locator('[data-video]')).toHaveClass(/is-playing/)
    await expect(toggle).toHaveAttribute('aria-label', /Pause/)

    const mutedBefore = await video.evaluate((v) => v.muted)
    await mute.click()
    expect(await video.evaluate((v) => v.muted)).toBe(!mutedBefore)

    await toggle.click()
    await expect.poll(() => video.evaluate((v) => v.paused), { timeout: 3000 }).toBe(true)
    await watcher.expectClean()
  })
})

test.describe('project page (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('title and EPK block fit the phone without horizontal overflow', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, `/work/${epkProject.slug}/`)
    const fit = await page.locator('.project-hero__title').evaluate((el) => ({
      sw: el.scrollWidth,
      cw: el.clientWidth,
      overflow: window.scrollX,
    }))
    expect(fit.sw).toBeLessThanOrEqual(fit.cw + 1)
    expect(fit.overflow).toBe(0)
    await scrollToElement(page, '.project-media-block--epk', { offset: -80, wait: 300 })
    await expect(page.locator('.project-media-block--epk video')).toBeVisible()
    await watcher.expectClean()
  })
})
