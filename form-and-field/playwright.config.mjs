import { defineConfig } from '@playwright/test'

// End-to-end suite runs against the production build in `dist/`, served by a
// small static server that applies the same `_headers` and `_redirects` rules
// Cloudflare Pages uses (so CSP and caching are exercised for real).
// The tests use the locally installed Chrome (channel: 'chrome') — no browser
// download is needed.
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /.*\.spec\.mjs/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  // Generous per-test budget: the suite runs against real Chrome on developer
  // machines where a busy CPU can slow a local page load to several seconds.
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
    // Record a trace only when a test is retried (CI) or when explicitly
    // requested with `--trace on`. Recording every run adds a screencast that
    // can stall animation frames on slower machines and cause timing flakes.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node tests/e2e/server.mjs',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
