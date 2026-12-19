// One-time (and re-runnable) seeding of the Supabase project from the local
// seed source: uploads the media files in ./media to the `media` storage
// bucket and inserts the site settings, page copy, projects, services and
// media metadata rows.
//
//   npm run seed -- --dry-run     show what would be uploaded/inserted
//   npm run seed                  upload files and insert missing rows
//   npm run seed -- --force       also overwrite existing content rows
//   npm run seed -- --skip-upload insert rows only (binaries already uploaded)
//
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (environment or .env).
// Existing rows are left alone unless --force is given, so re-running the
// script never overwrites edits made in the CMS.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnvFile } from './lib/content/index.mjs'
import { readSupabaseEnv } from './lib/content/supabase.mjs'
import { sbSelect, sbUpsert, storageUpload } from '../server/lib/supabase.js'
import { withCmsLock } from '../server/lib/lock.js'
import { buildSeed } from './lib/content/seed.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const args = new Set(process.argv.slice(2))
const dryRun = args.has('--dry-run')
const force = args.has('--force')
const skipUpload = args.has('--skip-upload')

function log(...parts) {
  console.log('[seed]', ...parts)
}

function fail(message) {
  console.error(`[seed] ERROR: ${message}`)
  process.exitCode = 1
}

async function mapLimit(items, limit, worker) {
  let index = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index
      index += 1
      await worker(items[current], current)
    }
  })
  await Promise.all(runners)
}

async function main() {
  loadEnvFile(root)
  const env = process.env
  const { url } = readSupabaseEnv(env)
  const storageBase = `${url}/storage/v1/object/public/media`
  const seed = buildSeed({ storageBase })

  // ---- Which files need uploading? -------------------------------------------
  const uploads = []
  const missing = []
  const requireFile = async (relPath, contentType, body) => {
    const full = path.join(root, 'media', relPath)
    try {
      const stat = await fs.stat(full)
      uploads.push({ relPath, full, contentType, body, bytes: stat.size })
    } catch {
      missing.push(relPath)
    }
  }
  for (const row of seed.media) {
    if (row.key.startsWith('photo-')) {
      const id = row.key.slice('photo-'.length)
      for (const width of row.variants.widths || []) {
        await requireFile(`photos/${id}-${width}.webp`, 'image/webp', `photos/${id}-${width}.webp`)
        await requireFile(`photos/${id}-${width}.avif`, 'image/avif', `photos/${id}-${width}.avif`)
      }
    } else if (row.key.startsWith('poster-')) {
      await requireFile(row.path, 'image/jpeg', row.path)
    } else if (row.key.startsWith('video-')) {
      await requireFile(row.path, 'video/mp4', row.path)
    }
  }
  const totalBytes = uploads.reduce((sum, u) => sum + u.bytes, 0)

  log(
    `rows: 1 site settings, ${seed.pages.length} pages, ${seed.projects.length} projects, ${seed.services.length} services, ${seed.media.length} media assets`,
  )
  log(`files: ${uploads.length} to upload (${(totalBytes / 1024 / 1024).toFixed(1)} MB) -> ${storageBase}/...`)
  if (missing.length)
    log(
      `missing local files (rows still inserted, upload the binaries later): ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', …' : ''}`,
    )

  if (dryRun) {
    for (const sample of uploads.slice(0, 6))
      log(`  would upload media/${sample.relPath} (${sample.contentType}, ${(sample.bytes / 1024).toFixed(0)} KB)`)
    if (uploads.length > 6) log(`  …and ${uploads.length - 6} more`)
    log('dry run: nothing was sent to Supabase')
    return
  }

  // ---- 1. Upload binaries ------------------------------------------------------
  if (!skipUpload && uploads.length) {
    let done = 0
    await mapLimit(uploads, 6, async (item) => {
      const bytes = await fs.readFile(item.full)
      await storageUpload(env, item.body, bytes, item.contentType)
      done += 1
      if (done % 40 === 0 || done === uploads.length) log(`uploaded ${done}/${uploads.length} files`)
    })
  } else {
    log('skipping file uploads')
  }

  // ---- 2. Metadata rows (insert-only unless --force) ---------------------------
  // The content and media tables only accept writes made under the CMS write
  // lease (server/lib/lock.js and the cms_require_lease trigger in the
  // migration), so seeding takes the same lock the CMS uses. A generous lease
  // covers writing every row in one go; if the CMS is busy the seed stops and
  // can simply be run again.
  await withCmsLock(
    env,
    async () => {
      const upsert = async (table, rows, onConflict) => {
        const list = Array.isArray(rows) ? rows : [rows]
        const saved = await sbUpsert(env, table, list, { onConflict, ignoreDuplicates: !force })
        const count = Array.isArray(saved) ? saved.length : 0
        log(
          `${table}: ${force ? 'wrote' : 'inserted'} ${count} of ${list.length} row${list.length === 1 ? '' : 's'}${count < list.length && !force ? ' (existing rows kept)' : ''}`,
        )
      }

      // Dependencies first: projects and services before pages (homepage and
      // services_index reference their slugs).
      const existingProjects = await sbSelect(env, 'projects?select=slug')
      const existingServices = await sbSelect(env, 'services?select=slug')
      const projectSlugs = new Set(seed.projects.map((p) => p.slug))
      const serviceSlugs = new Set(seed.services.map((s) => s.slug))

      await upsert('media_assets', seed.media, 'key')
      await upsert('services', seed.services, 'slug')
      await upsert('projects', seed.projects, 'slug')
      await upsert('site_settings', seed.siteSettings, 'id')

      if (force) {
        await upsert('page_content', seed.pages, 'page')
      } else {
        // Page copy is inserted only when that page row does not exist yet.
        const existingPages = new Set((await sbSelect(env, 'page_content?select=page')).map((p) => p.page))
        const newPages = seed.pages.filter((p) => !existingPages.has(p.page))
        if (newPages.length) await upsert('page_content', newPages, 'page')
        else log('page_content: all pages already exist (use --force to overwrite)')
      }

      log(
        `done. database before this run: ${existingProjects.length} projects, ${existingServices.length} services (seed defines ${projectSlugs.size} and ${serviceSlugs.size}).`,
      )
    },
    { leaseMs: 5 * 60_000 },
  )
}

main().catch((err) => {
  fail(err?.message || String(err))
})
