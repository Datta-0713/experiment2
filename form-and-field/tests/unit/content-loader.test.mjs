import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_SITE_URL, loadContent, resolveContentMode, resolveSiteUrl } from '../../scripts/lib/content/index.mjs'
import {
  CONTENT_QUERY,
  fetchSanityContent,
  normaliseSanityContent,
  sanityQueryUrl,
} from '../../scripts/lib/content/sanity.mjs'
import { ContentValidationError } from '../../scripts/lib/content/validate.mjs'

describe('content mode resolution', () => {
  it('defaults to explicit fixture mode and accepts demo as an alias', () => {
    expect(resolveContentMode({})).toBe('fixture')
    expect(resolveContentMode({ CONTENT_SOURCE: '' })).toBe('fixture')
    expect(resolveContentMode({ CONTENT_SOURCE: 'fixture' })).toBe('fixture')
    expect(resolveContentMode({ CONTENT_SOURCE: ' Fixture ' })).toBe('fixture')
    expect(resolveContentMode({ CONTENT_SOURCE: 'demo' })).toBe('fixture')
    expect(resolveContentMode({ CONTENT_SOURCE: 'sanity' })).toBe('sanity')
  })

  it('rejects unknown modes instead of guessing', () => {
    expect(() => resolveContentMode({ CONTENT_SOURCE: 'cms' })).toThrow(/CONTENT_SOURCE must be "fixture" or "sanity"/)
  })

  it('normalises SITE_URL and rejects non-https, path-bearing or decorated values', () => {
    expect(resolveSiteUrl({})).toBe(DEFAULT_SITE_URL)
    expect(resolveSiteUrl({ SITE_URL: 'https://studio.example///' })).toBe('https://studio.example')
    expect(resolveSiteUrl({ SITE_URL: 'https://STUDIO.example' })).toBe('https://studio.example')
    expect(() => resolveSiteUrl({ SITE_URL: 'http://studio.example' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://studio.example/sub' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://studio.example/?q=1' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://studio.example/#top' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://user:pass@studio.example' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://studio.example\\evil' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://studio.exa\nmple' })).toThrow(/must be an https origin/)
    expect(() => resolveSiteUrl({ SITE_URL: 'https://' })).toThrow(/must be an https origin/)
  })
})

describe('loadContent', () => {
  it('builds and validates explicit fixture content in demo/noindex mode', async () => {
    const content = await loadContent({ env: {}, fetchImpl: vi.fn() })
    expect(content.source).toBe('fixture')
    expect(content.isDemo).toBe(true)
    expect(content.siteUrl).toBe(DEFAULT_SITE_URL)
    expect(content.projects).toHaveLength(21)
  })

  it('passes a custom SITE_URL through to the fixture content', async () => {
    const content = await loadContent({ env: { SITE_URL: 'https://studio.example' } })
    expect(content.siteUrl).toBe('https://studio.example')
  })

  it('fails loudly in sanity mode when project/dataset env vars are missing (no silent fallback)', async () => {
    const fetchImpl = vi.fn()
    await expect(loadContent({ env: { CONTENT_SOURCE: 'sanity' }, fetchImpl })).rejects.toThrow(
      /requires SANITY_PROJECT_ID/,
    )
    expect(fetchImpl).not.toHaveBeenCalled()
    await expect(
      loadContent({ env: { CONTENT_SOURCE: 'sanity', SANITY_PROJECT_ID: 'abc123' }, fetchImpl }),
    ).rejects.toThrow(/requires SANITY_DATASET/)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('fails loudly when the Sanity request fails, without falling back to fixtures', async () => {
    const fetchImpl = vi.fn(async () => new Response('nope', { status: 503, statusText: 'Service Unavailable' }))
    await expect(
      loadContent({
        env: { CONTENT_SOURCE: 'sanity', SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' },
        fetchImpl,
      }),
    ).rejects.toThrow(/Sanity query failed \(503 Service Unavailable\): nope/)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('fails loudly when Sanity returns published documents that do not validate', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ result: {} }), { status: 200 }))
    await expect(
      loadContent({
        env: { CONTENT_SOURCE: 'sanity', SANITY_PROJECT_ID: 'abc123', SANITY_DATASET: 'production' },
        fetchImpl,
      }),
    ).rejects.toBeInstanceOf(ContentValidationError)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('rejects a malformed Sanity payload', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ msgs: [] }), { status: 200 }))
    await expect(
      fetchSanityContent({
        projectId: 'abc123',
        dataset: 'production',
        siteUrl: 'https://studio.example',
        fetchImpl,
      }),
    ).rejects.toThrow(/unexpected payload/)
  })
})

describe('Sanity query + normaliser', () => {
  it('only queries published documents in every filter', () => {
    expect(CONTENT_QUERY).toContain('!(_id in path("drafts.**"))')
    expect(CONTENT_QUERY).not.toContain('drafts.*][0]')
    // Every document lookup is guarded by the published predicate.
    const filters = CONTENT_QUERY.match(/\*\[_type == "[A-Za-z]+"/g) || []
    expect(filters.length).toBeGreaterThanOrEqual(10)
    expect((CONTENT_QUERY.match(/!\(_id in path\("drafts\.\*\*"\)\)/g) || []).length).toBe(filters.length)
  })

  it('builds a public query URL with the project id, api version and dataset', () => {
    const url = sanityQueryUrl({ projectId: 'abc123', dataset: 'production', apiVersion: '2025-02-19' })
    expect(url.startsWith('https://abc123.api.sanity.io/v2025-02-19/data/query/production?query=')).toBe(true)
    expect(decodeURIComponent(url.split('?query=')[1])).toBe(CONTENT_QUERY)
  })

  const cdnImage = (id, w = 1600, h = 1000, extra = {}) => ({
    _type: 'image',
    asset: {
      _id: `image-${id}`,
      url: `https://cdn.sanity.io/images/abc123/production/${id}.webp`,
      metadata: { dimensions: { width: w, height: h } },
    },
    alt: `Alt for ${id}`,
    credit: 'Photographer — https://www.pexels.com/photo/1/',
    ...extra,
  })

  const cdnVideo = (id) => ({
    _type: 'videoAsset',
    file: {
      asset: {
        _id: `file-${id}`,
        url: `https://cdn.sanity.io/files/abc123/production/${id}.mp4`,
        extension: 'mp4',
        mimeType: 'video/mp4',
      },
    },
    poster: cdnImage(`${id}-poster`, 1600, 900),
    label: `Label ${id}`,
    meta: 'BTS · 00:40',
    portrait: true,
    autoplay: false,
  })

  it('normalises Sanity image objects with hotspot, responsive widths and credit', () => {
    const raw = {
      site: { name: 'Form & Field', demoBuild: false },
      homepage: {
        hero: {
          images: [cdnImage('wide', 1600, 900, { hotspot: { x: 0.4, y: 0.3 } }), cdnImage('small', 500, 300)],
        },
      },
      projects: [
        {
          title: 'Nightshift',
          slug: 'nightshift',
          epk: false,
          cover: cdnImage('cover', 1600, 2000),
          hero: [cdnImage('h1')],
          gallery: [cdnImage('g1')],
          epkMedia: cdnVideo('should-be-ignored'),
          socialMedia: cdnVideo('social'),
        },
        {
          title: 'Cold Open',
          slug: 'cold-open',
          epk: true,
          cover: cdnImage('cover2'),
          hero: [cdnImage('h2')],
          gallery: [cdnImage('g2')],
          epkMedia: cdnVideo('epk'),
          socialMedia: cdnVideo('social2'),
        },
      ],
      services: [],
    }
    const content = normaliseSanityContent(raw, { siteUrl: 'https://studio.example' })
    expect(content.source).toBe('sanity')
    expect(content.isDemo).toBe(false)
    expect(content.siteUrl).toBe('https://studio.example')

    const [wide, small] = content.homepage.hero.images
    expect(wide).toMatchObject({
      source: 'sanity',
      id: 'image-wide',
      width: 1600,
      height: 900,
      widths: [1600, 1000, 640],
      hotspot: { x: 0.4, y: 0.3 },
      alt: 'Alt for wide',
    })
    expect(wide.credit).toBe('Photographer — https://www.pexels.com/photo/1/')
    expect(small.widths).toEqual([500])

    // epkMedia is dropped whenever epk is false, and present when true.
    const [nightshift, coldOpen] = content.projects
    expect(nightshift.epkMedia).toBeNull()
    expect(nightshift.epk).toBe(false)
    expect(nightshift.socialMedia).toMatchObject({
      source: 'sanity',
      src: 'https://cdn.sanity.io/files/abc123/production/social.mp4',
      label: 'Label social',
      portrait: true,
      autoplay: false,
    })
    expect(nightshift.socialMedia.poster.url).toContain('social-poster')
    expect(coldOpen.epk).toBe(true)
    expect(coldOpen.epkMedia.src).toContain('epk.mp4')
    expect(coldOpen.epkMedia.label).toBe('Label epk')
  })

  it('keeps demoBuild as a raw boolean without coercing missing or malformed values', () => {
    const contentOf = (site) => normaliseSanityContent({ site }, { siteUrl: 'https://studio.example' })
    expect(contentOf({ name: 'N', demoBuild: true }).site.demoBuild).toBe(true)
    expect(contentOf({ name: 'N', demoBuild: false }).site.demoBuild).toBe(false)
    expect(contentOf({ name: 'N' }).site.demoBuild).toBeUndefined()
    expect(contentOf({ name: 'N' }).isDemo).toBeUndefined()
    expect(contentOf({ name: 'N', demoBuild: 'false' }).site.demoBuild).toBeUndefined()
    expect(contentOf({ name: 'N', demoBuild: 1 }).isDemo).toBeUndefined()
    expect(contentOf({ name: 'N', demoBuild: true }).isDemo).toBe(true)
  })

  it('trims navigation and footer hrefs from Sanity', () => {
    const content = normaliseSanityContent(
      {
        navigation: {
          links: [{ label: 'Work', href: '  /work/  ' }],
          footerColumns: [{ title: 'Studio', links: [{ label: 'About', href: ' /about/ ' }] }],
        },
      },
      { siteUrl: 'https://studio.example' },
    )
    expect(content.navigation.links[0].href).toBe('/work/')
    expect(content.navigation.footerColumns[0].links[0].href).toBe('/about/')
  })

  it('normalises testimonial portraits, team alt text, contact copy and palette lowercasing', () => {
    const raw = {
      site: {
        name: 'Form & Field',
        demoBuild: true,
        testimonials: [{ quote: 'Q', name: 'N', role: 'R', portrait: cdnImage('t1', 800, 1000) }],
        showreel: { title: 'Reel', runtime: '01:00', media: cdnVideo('reel') },
      },
      about: {
        team: [{ name: 'Ada', role: 'Producer', image: cdnImage('ada') }],
        image: cdnImage('about'),
      },
      contact: {
        title: 'Contact',
        form: {
          fields: { name: { label: 'Name', error: 'Required' }, service: { label: 'Service', notSure: 'Not sure' } },
        },
      },
      design: {
        defaultTheme: 'dark',
        themes: {
          dark: { bg: '#29231F', fg: '#FBF2C7', navFg: '#FBF2C7', accent: '#F15A37', surface: '#332C27', nav: 'dark' },
          light: {
            bg: '#FBF2C7',
            fg: '#29231F',
            navFg: '#29231F',
            accent: '#F15A37',
            surface: '#FFFEFA',
            nav: 'light',
          },
          berry: { bg: '#741B36', fg: '#FBF2C7', navFg: '#FBF2C7', accent: '#F15A37', surface: '#5E142C', nav: 'dark' },
          studios: {
            bg: '#E3F1F8',
            fg: '#29231F',
            navFg: '#145FE8',
            accent: '#145FE8',
            surface: '#145FE8',
            nav: 'studios',
          },
        },
      },
    }
    const content = normaliseSanityContent(raw, { siteUrl: 'https://studio.example' })
    expect(content.site.testimonials[0].portrait).toMatchObject({
      source: 'sanity',
      url: 'https://cdn.sanity.io/images/abc123/production/t1.webp',
    })
    expect(content.about.team[0].image.alt).toBe('Alt for ada')
    expect(content.contact.form.fields.name).toEqual({ label: 'Name', error: 'Required' })
    expect(content.contact.form.fields.service).toEqual({ label: 'Service', notSure: 'Not sure' })
    expect(content.contact.form.fields.company).toEqual({ label: '' })
    expect(content.design.themes.dark.bg).toBe('#29231f')
    expect(content.design.themes.studios.nav).toBe('studios')
    expect(content.site.showreel.src).toBe('https://cdn.sanity.io/files/abc123/production/reel.mp4')
  })
})
