// Shared fixtures: the seed content used for Supabase, plus env helpers.
import crypto from 'node:crypto'
import { buildSeed } from '../../scripts/lib/content/seed.mjs'
import { resolveContent } from '../../scripts/lib/content/resolve.mjs'

export const DEMO_STORAGE_BASE = 'https://demo.supabase.co/storage/v1/object/public/media'
export const TEST_SITE_URL = 'https://formandfield.example'

/** Seed content object with demo storage URLs (matches what `npm run seed` uploads). */
export function demoSeed() {
  return buildSeed({ storageBase: DEMO_STORAGE_BASE })
}

export function resolvedDemoContent({ indexing = true, siteUrl = TEST_SITE_URL } = {}) {
  const seed = demoSeed()
  const content = resolveContent({
    rows: {
      siteSettings: seed.siteSettings.data,
      pages: seed.pages,
      projects: seed.projects,
      services: seed.services,
      media: seed.media,
    },
    siteUrl,
    indexing,
  })
  return { seed, content }
}

/** Shape a seed into fake-Supabase table rows (ids and timestamps added). */
export function seedTables(seed = demoSeed()) {
  const now = new Date().toISOString()
  return {
    site_settings: [{ id: 1, data: structuredClone(seed.siteSettings.data), updated_at: now }],
    page_content: seed.pages.map((p) => ({ page: p.page, data: structuredClone(p.data), updated_at: now })),
    projects: seed.projects.map((p) => ({
      id: crypto.randomUUID(),
      ...structuredClone(p),
      created_at: now,
      updated_at: now,
    })),
    services: seed.services.map((s) => ({
      id: crypto.randomUUID(),
      ...structuredClone(s),
      created_at: now,
      updated_at: now,
    })),
    media_assets: seed.media.map((m) => ({
      id: crypto.randomUUID(),
      ...structuredClone(m),
      created_at: now,
      updated_at: now,
    })),
    media_retirements: [],
    contact_enquiries: [],
    publish_runs: [],
    // The single row that carries the CMS write lease (see server/lib/lock.js).
    cms_lock: [{ id: 1, holder: null, expires_at: '1970-01-01T00:00:00.000Z' }],
  }
}

/** Set env vars for one test file and return a restore function. */
export function applyEnv(vars) {
  const saved = new Map()
  for (const [key, value] of Object.entries(vars)) {
    saved.set(key, Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined)
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  return () => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

/** JSON Response helper for stubbed fetch implementations. */
export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}
