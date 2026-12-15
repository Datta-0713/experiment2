// Contact form: honest local validation + mailto draft (never claims to send),
// copy-address button, and no network submission.
import { test, expect } from '@playwright/test'
import { gotoRoute, scrollToElement, watchPage } from './helpers.mjs'
import { buildFixtureContent } from '../../scripts/lib/content/fixture.mjs'

const fixture = buildFixtureContent({ siteUrl: 'https://form-and-field.pages.dev' })
const email = fixture.site.email

test.describe('contact form', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('is not wired to any endpoint and says plainly that nothing was sent', async ({ page }) => {
    const watcher = await watchPage(page)
    const posts = []
    page.on('request', (req) => {
      if (req.method() !== 'GET' && req.method() !== 'HEAD') posts.push(`${req.method()} ${req.url()}`)
    })
    await gotoRoute(page, '/contact/')
    await scrollToElement(page, '[data-contact-form]', { offset: -160, wait: 400 })

    const form = page.locator('[data-contact-form]')
    // No action / method: there is nothing for a native submit to post to.
    expect(await form.getAttribute('action')).toBeNull()
    expect(await form.getAttribute('method')).toBeNull()
    // The static copy states the form is not connected.
    await expect(form).toContainText(/not connected/i)
    await expect(form).toContainText(/nothing is transmitted or stored/i)

    await page.locator('#cf-name').fill('Ada Lovelace')
    await page.locator('#cf-email').fill('ada@example.com')
    await page.locator('#cf-company').fill('Analytical Engines')
    await page.locator('#cf-service').selectOption('key-art')
    await page.locator('#cf-message').fill('We need a launch film for a new title in the spring.')

    const urlBefore = page.url()
    await form.locator('button[type="submit"]').click()

    const status = page.locator('[data-form-status]')
    await expect(status).toContainText('Nothing was sent')
    await expect(status).toContainText('not connected')
    await expect(status).not.toContainText(/thank you|we will be in touch|message sent|submitted/i)

    const link = page.locator('[data-form-draft-link]')
    await expect(link).toHaveText(fixture.contact.form.emailLinkLabel)
    const href = await link.getAttribute('href')
    expect(href.startsWith(`mailto:${email}?subject=`)).toBe(true)
    const query = new URLSearchParams(href.split('?')[1])
    expect(query.get('subject')).toContain('Ada Lovelace')
    const body = query.get('body')
    expect(body).toContain('Name: Ada Lovelace')
    expect(body).toContain('Email: ada@example.com')
    expect(body).toContain('Company: Analytical Engines')
    expect(body).toContain(`Service: ${fixture.services.find((s) => s.slug === 'key-art').title}`)
    expect(body).toContain('We need a launch film for a new title in the spring.')

    // Submitting never navigates or posts anywhere.
    expect(page.url()).toBe(urlBefore)
    expect(posts, `unexpected non-GET requests: ${posts.join(', ')}`).toEqual([])

    await watcher.expectClean()
  })

  test('validates required fields, email format and clears errors as the visitor types', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/contact/')
    await scrollToElement(page, '[data-contact-form]', { offset: -160, wait: 400 })

    const form = page.locator('[data-contact-form]')
    const status = page.locator('[data-form-status]')
    await form.locator('button[type="submit"]').click()

    await expect(status).toContainText(fixture.contact.form.submitError)
    await expect(page.locator('.field__error')).toHaveCount(3)
    const name = page.locator('#cf-name')
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toBeFocused()
    await expect(name).toHaveAttribute('aria-describedby', /-error$/)
    expect(await page.locator('[data-form-draft-link]').count()).toBe(0)

    // Typing fixes the field live and removes its error.
    await name.fill('Ada')
    await expect(name).not.toHaveAttribute('aria-invalid')
    await expect(page.locator('.field__error').filter({ hasText: fixture.contact.form.fields.name.error })).toHaveCount(
      0,
    )

    await page.locator('#cf-email').fill('ada@')
    await page.locator('#cf-message').fill('A complete sentence about the project.')
    await form.locator('button[type="submit"]').click()
    await expect(page.locator('.field__error')).toHaveCount(1)
    await expect(page.locator('.field__error')).toHaveText(fixture.contact.form.fields.email.invalid)
    await expect(page.locator('#cf-email')).toHaveAttribute('aria-invalid', 'true')

    // Blur validates a filled field; the error clears while typing a valid value.
    await page.locator('#cf-email').fill('ada@example.com')
    await page.locator('#cf-email').blur()
    await expect(page.locator('.field__error').filter({ hasText: /./ })).toHaveCount(0)
    await form.locator('button[type="submit"]').click()
    await expect(page.locator('[data-form-draft-link]')).toHaveCount(1)

    await watcher.expectClean()
  })

  test('copy address button reports success to assistive tech', async ({ page, context }) => {
    const watcher = await watchPage(page)
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await gotoRoute(page, '/contact/')
    // Clipboard writes need the document focused; with parallel workers the
    // browser can have handed focus elsewhere.
    await page.bringToFront()
    await scrollToElement(page, '.contact-hero', { offset: -100, wait: 300 })

    const copy = page.locator('[data-copy-email]')
    const originalLabel = (await copy.textContent()).trim()
    await copy.click()
    const status = page.locator('[data-form-status]')
    // Read both label and status in one poll: they are set together and both
    // reset after the 1.8s confirmation timeout.
    await expect
      .poll(
        () =>
          page.evaluate(() => ({
            button: document.querySelector('[data-copy-email]')?.textContent.trim() || '',
            status: document.querySelector('[data-form-status]')?.textContent.trim() || '',
          })),
        { timeout: 5000 },
      )
      .toEqual({ button: 'Copied', status: 'Email address copied to the clipboard.' })
    const clipboard = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))
    if (clipboard) expect(clipboard).toBe(email)

    // The label and status reset after the confirmation timeout.
    await expect(copy).toHaveText(originalLabel, { timeout: 4000 })
    await expect(status).toHaveText('')
    await watcher.expectClean()
  })
})

test.describe('contact page (mobile)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('form fields are usable and the draft flow works on a phone', async ({ page }) => {
    const watcher = await watchPage(page)
    await gotoRoute(page, '/contact/')
    await scrollToElement(page, '[data-contact-form]', { offset: -80, wait: 300 })

    await page.locator('#cf-name').fill('Grace Hopper')
    await page.locator('#cf-email').fill('grace@example.com')
    await page.locator('#cf-message').fill('A short film about compilers, shot over two days.')
    await page.locator('[data-contact-form] button[type="submit"]').click()
    await expect(page.locator('[data-form-draft-link]')).toBeVisible()
    expect(await page.evaluate(() => window.scrollX)).toBe(0)
    await watcher.expectClean()
  })
})
