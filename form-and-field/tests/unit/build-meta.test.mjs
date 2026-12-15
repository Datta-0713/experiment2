import { describe, expect, it } from 'vitest'
import {
  buildRedirects,
  buildRobots,
  buildSitemap,
  buildThemeOverrides,
  routePathForFile,
} from '../../scripts/build-meta.mjs'
import { buildFixtureContent } from '../../scripts/lib/content/fixture.mjs'
import { shell } from '../../scripts/templates/shell.mjs'

const content = buildFixtureContent({ siteUrl: 'https://studio.example' })

const pages = [
  { file: 'index.html', path: '/' },
  { file: 'work/index.html', path: '/work/' },
  { file: 'work/nightshift/index.html', path: '/work/nightshift/' },
  { file: '404.html', path: '/404.html', noindex: true },
  { file: 'draft/index.html', path: '/draft/', noindex: true },
]

describe('route paths', () => {
  it('maps emitted files to canonical directory URLs', () => {
    expect(routePathForFile('index.html')).toBe('/')
    expect(routePathForFile('work/index.html')).toBe('/work/')
    expect(routePathForFile('services/key-art/index.html')).toBe('/services/key-art/')
    expect(routePathForFile('404.html')).toBe('/404.html')
  })
})

describe('sitemap and robots', () => {
  it('emits an empty sitemap and a full disallow for demo/noindex builds', () => {
    const xml = buildSitemap(content, pages, { lastmod: '2026-12-15' })
    expect(xml).toContain('<urlset')
    expect(xml).not.toContain('<url>')
    expect(buildRobots(content)).toContain('Disallow: /')
    expect(buildRobots(content)).not.toContain('Allow: /')
  })

  it('lists only indexable published routes in a live build', () => {
    const live = { ...content, isDemo: false }
    const livePages = pages.map((p) => ({ ...p }))
    livePages.push({ file: 'services/index.html', path: '/services/' })
    const xml = buildSitemap(live, livePages, { lastmod: '2026-12-15' })
    expect(xml).toContain('<loc>https://studio.example/</loc>')
    expect(xml).toContain('<loc>https://studio.example/work/</loc>')
    expect(xml).toContain('<loc>https://studio.example/work/nightshift/</loc>')
    expect(xml).toContain('<loc>https://studio.example/services/</loc>')
    expect(xml).not.toContain('/404.html')
    expect(xml).not.toContain('/draft/')
    const robots = buildRobots(live)
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Sitemap: https://studio.example/sitemap.xml')
    expect(robots).not.toContain('Disallow: /')
  })
})

describe('redirects', () => {
  it('maps every non-404 html file to its canonical directory URL', () => {
    const redirects = buildRedirects(pages)
    expect(redirects).toContain('/index.html / 301')
    expect(redirects).toContain('/work/index.html /work/ 301')
    expect(redirects).toContain('/work/nightshift/index.html /work/nightshift/ 301')
    expect(redirects).not.toContain('404.html')
    const rules = redirects.split('\n').filter((l) => l && !l.startsWith('#'))
    expect(rules).toHaveLength(4)
  })
})

describe('theme overrides', () => {
  it('emits no CSS rules when the palette matches the defaults', () => {
    const css = buildThemeOverrides(content)
    expect(css).toContain('Using default palette tokens')
    expect(css).not.toContain('{')
  })

  it('emits CSS custom properties only for changed allowlisted tokens', () => {
    const changed = structuredClone(content)
    changed.design.themes.berry.accent = '#145fe8'
    changed.design.themes.studios.surface = '#fffefa'
    const css = buildThemeOverrides(changed)
    expect(css).toContain("html[data-theme='berry']")
    expect(css).toContain('--accent: #145fe8;')
    expect(css).toContain("html[data-theme='studios']")
    expect(css).toContain('--surface: #fffefa;')
    expect(css).not.toContain("html[data-theme='dark']")
    expect(css).not.toMatch(/<style|javascript:/)
  })
})

describe('page shell metadata', () => {
  const base = {
    title: 'Work',
    description: 'Selected projects from Form & Field.',
    theme: 'dark',
    namespace: 'work',
    navMode: 'always',
    page: 'work',
    path: '/work/',
    content: '<main id="main"><h1>Work</h1></main>',
  }

  it('renders unique SEO/OG/Twitter metadata for a page', () => {
    const html = shell(content, base)
    expect(html).toContain('<title>Work — Form &amp; Field</title>')
    expect(html).toContain('<meta name="description" content="Selected projects from Form &amp; Field." />')
    expect(html).toContain('<link rel="canonical" href="https://studio.example/work/" />')
    expect(html).toContain('<meta property="og:url" content="https://studio.example/work/" />')
    expect(html).toContain(
      '<meta property="og:image" content="https://studio.example/media/video/showreel-poster.jpg" />',
    )
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1" />')
    expect(html).toContain('class="no-js"')
    expect(html).toContain('data-barba-namespace="work"')
    expect(html).not.toMatch(/\sstyle="/)
    expect(html).not.toMatch(/<style[\s>]/)
  })

  it('marks demo builds and explicitly noindexed pages noindex, nofollow', () => {
    const demo = shell(content, base)
    expect(demo).toContain('<meta name="robots" content="noindex, nofollow" />')
    const live = { ...content, isDemo: false }
    expect(shell(live, base)).toContain('<meta name="robots" content="index, follow" />')
    expect(shell(live, { ...base, noindex: true, page: 'error' })).toContain(
      '<meta name="robots" content="noindex, nofollow" />',
    )
  })

  it('escapes page content and never injects raw HTML from metadata', () => {
    const html = shell(content, {
      ...base,
      title: '<script>alert(1)</script>',
      description: '" onload="alert(1)',
    })
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&quot; onload=&quot;alert(1)')
  })
})
