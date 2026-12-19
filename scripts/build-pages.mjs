// Static page generator. Runs before `vite dev` / `vite build` so every route
// exists as real HTML (Barba then takes over for in-site navigation).
//
// Content comes from Supabase only (scripts/lib/content): missing credentials,
// missing rows or invalid content stop the build loudly. There is no local
// fallback. Set SITE_INDEXING=true|false to override the environment default.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent, loadEnvFile } from './lib/content/index.mjs'
import { writeMetaFiles, routePathForFile } from './build-meta.mjs'
import { imageUrl } from './lib/markup.mjs'
import { shell } from './templates/shell.mjs'
import { homePage } from './templates/home.mjs'
import { workPage } from './templates/work.mjs'
import { projectPage } from './templates/project.mjs'
import { servicesPage, servicePage } from './templates/services.mjs'
import { studiosPage, aboutPage, contactPage, privacyPage, notFoundPage } from './templates/pages.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
// Local builds can keep SITE_URL and the Supabase credentials in the root
// .env; on Vercel the real environment variables are used (they win anyway).
loadEnvFile(root)
const content = await loadContent({ env: process.env })
const { site, projects, services } = content
const homeTheme = content.design?.defaultTheme || 'dark'

const pages = []
const coverImage = (img) => imageUrl(img, 1200)

pages.push({
  file: 'index.html',
  title: '',
  description: site.seo?.defaultDescription || site.description,
  theme: homeTheme,
  namespace: 'home',
  navMode: 'auto',
  page: 'home',
  ogImage: coverImage(content.homepage.hero.images[0]),
  content: homePage(content),
})

pages.push({
  file: 'work/index.html',
  title: 'Work',
  description: content.work.metaDescription,
  theme: 'dark',
  namespace: 'work',
  page: 'work',
  content: workPage(content),
})

for (const p of projects) {
  pages.push({
    file: `work/${p.slug}/index.html`,
    title: p.title,
    description: p.summary,
    theme: 'dark',
    namespace: 'project',
    page: 'project',
    ogImage: coverImage(p.cover),
    content: projectPage(content, p),
  })
}

pages.push({
  file: 'services/index.html',
  title: content.servicesIndex.title,
  description: content.servicesIndex.metaDescription,
  theme: 'berry',
  namespace: 'services',
  page: 'services',
  content: servicesPage(content),
})

for (const s of services) {
  pages.push({
    file: `services/${s.slug}/index.html`,
    title: s.title,
    description: s.description,
    theme: 'berry',
    namespace: 'service',
    page: 'service',
    ogImage: coverImage(s.hero),
    content: servicePage(content, s),
  })
}

pages.push({
  file: 'studios/index.html',
  title: 'Studios',
  description: content.studios.hero.copy,
  theme: 'studios',
  namespace: 'studios',
  page: 'studios',
  ogImage: coverImage(content.studios.hero.image),
  content: studiosPage(content),
})

pages.push({
  file: 'about/index.html',
  title: 'About',
  description: content.about.lede,
  theme: 'dark',
  namespace: 'about',
  page: 'about',
  content: aboutPage(content),
})

pages.push({
  file: 'contact/index.html',
  title: 'Contact',
  description: content.contact.intro,
  theme: 'dark',
  namespace: 'contact',
  page: 'contact',
  content: contactPage(content),
})

pages.push({
  file: 'privacy/index.html',
  title: content.privacy.title,
  description: content.privacy.metaDescription,
  theme: 'light',
  namespace: 'privacy',
  page: 'privacy',
  content: privacyPage(content),
})

pages.push({
  file: '404.html',
  title: 'Page not found',
  description: content.notFound.metaDescription,
  theme: 'dark',
  namespace: 'error',
  navMode: 'always',
  page: 'error',
  noindex: true,
  content: notFoundPage(content),
})

for (const page of pages) {
  page.path = routePathForFile(page.file)
}

let count = 0
for (const page of pages) {
  const out = path.join(root, page.file)
  await fs.mkdir(path.dirname(out), { recursive: true })
  const html = shell(content, {
    title: page.title,
    description: page.description,
    theme: page.theme,
    namespace: page.namespace,
    navMode: page.navMode || 'always',
    page: page.page,
    path: page.path,
    noindex: page.noindex,
    ogImage: page.ogImage,
    content: page.content,
  })
  await fs.writeFile(out, html, 'utf8')
  count += 1
}

await writeMetaFiles({ content, pages, root })

// Remove route HTML left behind by earlier builds (e.g. a project/service that
// was renamed or removed in the CMS). Vite treats every index.html it finds as
// an entry, so stale files would otherwise stay in dist/ and git forever.
// Everything outside generated routes is protected: public/admin/index.html,
// API sources, migrations, seed scripts and tests are never touched. These
// infrastructure exclusions apply to the repository root only, so a generated
// route with the same name further down (work/admin/index.html) is still
// pruned when that project is unpublished or renamed.
const PROTECTED_TOP_LEVEL = new Set([
  'dist',
  'public',
  'src',
  'scripts',
  'media',
  'tests',
  'docs',
  'api',
  'server',
  'supabase',
  'admin',
])
// Never descend into these at any depth.
const SKIP_ANYWHERE = new Set(['node_modules'])

async function pruneStaleRoutes(dir, emitted, isRoot = true) {
  let removed = 0
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || (entry.isDirectory() && SKIP_ANYWHERE.has(entry.name))) continue
    if (entry.isDirectory() && isRoot && PROTECTED_TOP_LEVEL.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      removed += await pruneStaleRoutes(full, emitted, false)
      // Only directories emptied by pruning are removed; public/admin etc. are skipped above.
      const rest = await fs.readdir(full).catch(() => ['keep'])
      if (!rest.length) await fs.rmdir(full)
    } else if (entry.name === 'index.html' && !isRoot && !emitted.has(path.resolve(full))) {
      await fs.rm(full, { force: true })
      removed += 1
    }
  }
  return removed
}

const emitted = new Set(pages.map((page) => path.resolve(root, page.file)))
const pruned = await pruneStaleRoutes(root, emitted)

console.log(
  `pages: ${count} (supabase${content.indexing ? '' : ', noindex'}) -> ${path.relative(process.cwd(), root) || '.'}${pruned ? ` (pruned ${pruned} stale route${pruned === 1 ? '' : 's'})` : ''}`,
)
