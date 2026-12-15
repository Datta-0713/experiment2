// Content source resolution for the static build.
//
// Two explicit modes, never an implicit fallback:
//   CONTENT_SOURCE=fixture (default) → local sample content from src/data/*.
//     Builds are marked demo: pages get noindex and robots.txt disallows all.
//   CONTENT_SOURCE=sanity → fetch PUBLISHED Sanity documents and normalise
//     them. Missing env vars or an empty/failed fetch throws and stops the
//     build. There is no silent fallback to fixtures.
import { buildFixtureContent } from './fixture.mjs'
import { fetchSanityContent } from './sanity.mjs'
import { validateContent } from './validate.mjs'

export const DEFAULT_SITE_URL = 'https://form-and-field.pages.dev'

export function resolveContentMode(env = process.env) {
  const raw = (env.CONTENT_SOURCE || '').trim().toLowerCase()
  if (!raw || raw === 'fixture' || raw === 'demo') return 'fixture'
  if (raw === 'sanity') return 'sanity'
  throw new Error(`CONTENT_SOURCE must be "fixture" or "sanity" (got "${env.CONTENT_SOURCE}")`)
}

export function resolveSiteUrl(env = process.env) {
  const raw = String(env.SITE_URL || DEFAULT_SITE_URL).trim()
  const candidate = raw.replace(/\/+$/, '')
  const fail = () => {
    throw new Error(`SITE_URL must be an https origin without a path (got "${raw}")`)
  }
  if (!candidate || /[\\\s\p{Cc}]/u.test(candidate)) fail()
  let url
  try {
    url = new URL(candidate)
  } catch {
    fail()
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname && url.pathname !== '/') ||
    url.origin === 'null'
  ) {
    fail()
  }
  return url.origin
}

export async function loadContent({ env = process.env, fetchImpl = fetch } = {}) {
  const mode = resolveContentMode(env)
  const siteUrl = resolveSiteUrl(env)

  if (mode === 'fixture') {
    const content = buildFixtureContent({ siteUrl })
    validateContent(content)
    return content
  }

  const content = await fetchSanityContent({
    projectId: (env.SANITY_PROJECT_ID || '').trim(),
    dataset: (env.SANITY_DATASET || '').trim(),
    apiVersion: (env.SANITY_API_VERSION || '2025-02-19').trim(),
    siteUrl,
    fetchImpl,
  })
  validateContent(content)
  return content
}
