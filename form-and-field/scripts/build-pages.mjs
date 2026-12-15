// Static page generator. Runs before `vite dev` / `vite build` so every route
// exists as real HTML (Barba then takes over for in-site navigation).
//
// Content comes from scripts/lib/content:
//   CONTENT_SOURCE=fixture (default demo) or CONTENT_SOURCE=sanity (published
//   Sanity documents, fetched at build time; fails loudly, never falls back).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from './lib/content/index.mjs'
import { writeMetaFiles, routePathForFile } from './build-meta.mjs'
import { imageUrl } from './lib/markup.mjs'
import { shell } from './templates/shell.mjs'
import { homePage } from './templates/home.mjs'
import { workPage } from './templates/work.mjs'
import { projectPage } from './templates/project.mjs'
import { servicesPage, servicePage } from './templates/services.mjs'
import { studiosPage, aboutPage, contactPage, privacyPage, notFoundPage } from './templates/pages.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const content = await loadContent({ env: process.env })
const { site, projects, services } = content
const homeTheme = content.design?.defaultTheme || 'dark'

const pages = []
const coverImage = (img) => imageUrl(img, 1200)

pages.push({
  file: 'index.html',
  title: '',
  description: site.description,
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
  description: 'Selected key art, unit stills, social campaigns and EPK projects from Form & Field.',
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
  title: 'Services',
  description: 'Production disciplines from key art and unit stills to social campaigns and post.',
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
  title: 'Privacy & credits',
  description: 'Privacy notes, asset credits and font licences for the Form & Field demo build.',
  theme: 'light',
  namespace: 'privacy',
  page: 'privacy',
  content: privacyPage(content),
})

pages.push({
  file: '404.html',
  title: 'Page not found',
  description:
    'That page is out of frame. It may have moved, or the link may be old. Head back to Form & Field or browse the work archive.',
  theme: 'dark',
  namespace: 'error',
  navMode: 'always',
  page: 'error',
  noindex: true,
  content: notFoundPage(),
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
const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'public',
  'src',
  'scripts',
  'tests',
  'cms',
  'docs',
  'tools',
  'media-raw-video',
  'test-results',
])

async function pruneStaleRoutes(dir, emitted) {
  let removed = 0
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || (entry.isDirectory() && SKIP_DIRS.has(entry.name))) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      removed += await pruneStaleRoutes(full, emitted)
      const rest = await fs.readdir(full)
      if (!rest.length) await fs.rmdir(full)
    } else if (entry.name === 'index.html' && !emitted.has(path.resolve(full))) {
      await fs.rm(full, { force: true })
      removed += 1
    }
  }
  return removed
}

const emitted = new Set(pages.map((page) => path.resolve(root, page.file)))
const pruned = await pruneStaleRoutes(root, emitted)

console.log(
  `pages: ${count} (${content.source}${content.isDemo ? ', demo/noindex' : ''}) -> ${path.relative(process.cwd(), root) || '.'}${pruned ? ` (pruned ${pruned} stale route${pruned === 1 ? '' : 's'})` : ''}`,
)
