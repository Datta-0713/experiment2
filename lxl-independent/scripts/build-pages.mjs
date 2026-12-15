// Static page generator. Runs before `vite dev` / `vite build` so every route
// exists as real HTML (Barba then takes over for in-site navigation).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { shell } from './templates/shell.mjs'
import { homePage } from './templates/home.mjs'
import { workPage } from './templates/work.mjs'
import { projectPage } from './templates/project.mjs'
import { servicesPage, servicePage } from './templates/services.mjs'
import { studiosPage, aboutPage, contactPage, privacyPage, notFoundPage } from './templates/pages.mjs'
import { PROJECTS } from '../src/data/projects.js'
import { SERVICES } from '../src/data/services.js'
import { SITE } from '../src/data/site.js'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const pages = []

pages.push({
  file: 'index.html',
  title: '',
  description: SITE.description,
  theme: 'dark',
  namespace: 'home',
  navMode: 'auto',
  page: 'home',
  content: homePage(),
})

pages.push({
  file: 'work/index.html',
  title: 'Work',
  description: 'Selected key art, unit stills, social campaigns and EPK projects from Form & Field.',
  theme: 'dark',
  namespace: 'work',
  page: 'work',
  content: workPage(),
})

for (const p of PROJECTS) {
  pages.push({
    file: `work/${p.slug}/index.html`,
    title: p.title,
    description: p.summary,
    theme: 'dark',
    namespace: 'project',
    page: 'project',
    content: projectPage(p),
  })
}

pages.push({
  file: 'services/index.html',
  title: 'Services',
  description: 'Eight production disciplines from key art and unit stills to social campaigns and post.',
  theme: 'berry',
  namespace: 'services',
  page: 'services',
  content: servicesPage(),
})

for (const s of SERVICES) {
  pages.push({
    file: `services/${s.slug}/index.html`,
    title: s.title,
    description: s.description,
    theme: 'berry',
    namespace: 'service',
    page: 'service',
    content: servicePage(s),
  })
}

pages.push({
  file: 'studios/index.html',
  title: 'Studios',
  description: 'Daylight studio, infinity cove and green room in east London, bookable by the day.',
  theme: 'studios',
  namespace: 'studios',
  page: 'studios',
  content: studiosPage(),
})

pages.push({
  file: 'about/index.html',
  title: 'About',
  description: 'An independent creative production studio: small crews, clear scope and a finish obsession.',
  theme: 'dark',
  namespace: 'about',
  page: 'about',
  content: aboutPage(),
})

pages.push({
  file: 'contact/index.html',
  title: 'Contact',
  description: 'Briefs, dates and studio enquiries. Demo contact details for a portfolio build.',
  theme: 'dark',
  namespace: 'contact',
  page: 'contact',
  content: contactPage(),
})

pages.push({
  file: 'privacy/index.html',
  title: 'Privacy & credits',
  description: 'Privacy notes, asset credits and font licences for the Form & Field demo build.',
  theme: 'light',
  namespace: 'privacy',
  page: 'privacy',
  content: privacyPage(),
})

pages.push({
  file: '404.html',
  title: 'Page not found',
  description: 'That page is out of frame.',
  theme: 'dark',
  namespace: 'error',
  navMode: 'always',
  page: 'error',
  content: notFoundPage(),
})

let count = 0
for (const page of pages) {
  const out = path.join(root, page.file)
  await fs.mkdir(path.dirname(out), { recursive: true })
  const html = shell({
    title: page.title,
    description: page.description,
    theme: page.theme,
    namespace: page.namespace,
    navMode: page.navMode || 'always',
    page: page.page,
    content: page.content,
  })
  await fs.writeFile(out, html, 'utf8')
  count += 1
}

console.log(`pages: ${count} → ${path.relative(process.cwd(), root)}`)
