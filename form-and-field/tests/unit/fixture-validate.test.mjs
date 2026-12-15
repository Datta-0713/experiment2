import { describe, expect, it } from 'vitest'
import { buildFixtureContent, fixtureImage } from '../../scripts/lib/content/fixture.mjs'
import { ContentValidationError, validateContent } from '../../scripts/lib/content/validate.mjs'

const siteUrl = 'https://form-and-field.example'
const fresh = () => buildFixtureContent({ siteUrl })

const expectInvalid = (mutate, pattern) => {
  const content = fresh()
  mutate(content)
  let error
  try {
    validateContent(content)
  } catch (err) {
    error = err
  }
  expect(error, `expected validation to fail for ${pattern}`).toBeInstanceOf(ContentValidationError)
  expect(error.message).toMatch(pattern)
}

describe('fixture content', () => {
  it('builds a complete demo dataset from local data', () => {
    const content = fresh()
    expect(content.source).toBe('fixture')
    expect(content.isDemo).toBe(true)
    expect(content.siteUrl).toBe(siteUrl)
    expect(content.site.demoBuild).toBe(true)
    expect(content.projects).toHaveLength(21)
    expect(content.services).toHaveLength(8)
    expect(content.categories[0]).toEqual({ slug: 'all', label: 'All work' })
    expect(content.homepage.featured.slugs).toEqual(['nightshift', 'ember', 'paper-sky', 'golden-hour'])
    expect(validateContent(content)).toBe(true)
  })

  it('keeps every project self-contained with its own EPK and social media config', () => {
    const { projects } = fresh()
    for (const p of projects) {
      expect(p.socialMedia, `${p.slug} socialMedia`).toBeTruthy()
      expect(p.socialMedia.label).toBe(`${p.title} vertical social film`)
      expect(p.socialMedia.portrait).toBe(true)
      expect(p.socialMedia.autoplay).toBe(true)
      expect(p.socialMedia.meta).toBe('9:16')
      if (p.epk) {
        expect(p.epkMedia, `${p.slug} epkMedia`).toBeTruthy()
        expect(p.epkMedia.label).toBe(`${p.title} behind-the-scenes film`)
      } else {
        expect(p.epkMedia, `${p.slug} epkMedia when epk off`).toBeNull()
      }
    }
    const epkOn = projects.filter((p) => p.epk)
    expect(epkOn).toHaveLength(9)
  })

  it('omits legacy photo references that have no local file instead of inventing media', () => {
    expect(fixtureImage('not-a-real-id')).toBeNull()
    const content = fresh()
    expect(content.projects.find((p) => p.slug === 'wander').gallery).toHaveLength(4)
    expect(content.projects.find((p) => p.slug === 'paper-moon').gallery).toHaveLength(4)
    expect(content.projects.find((p) => p.slug === 'nine-lives').hero).toHaveLength(2)
    // Every remaining image resolves with dimensions and alt text.
    for (const p of content.projects) {
      for (const img of [p.cover, ...p.hero, ...p.gallery]) {
        expect(img).toBeTruthy()
        expect(img.width).toBeGreaterThan(0)
        expect(img.height).toBeGreaterThan(0)
        expect(typeof img.alt).toBe('string')
      }
    }
  })

  it('sets per-person alt text for team portraits and keeps local video posters', () => {
    const content = fresh()
    expect(content.about.team[0].image.alt).toBe('Portrait of Ada Mensah')
    expect(content.about.story[0]._type).toBe('block')
    expect(content.site.showreel.src).toBe('/media/video/showreel.mp4')
    expect(content.site.showreel.poster.source).toBe('local')
  })
})

describe('validateContent', () => {
  it('accepts the fixture content and returns true', () => {
    expect(validateContent(fresh())).toBe(true)
  })

  it('rejects a non-allowlisted palette token', () => {
    expectInvalid((c) => {
      c.design.themes.dark.bg = 'red; background-image: url(evil)'
    }, /design\.themes\.dark\.bg: .*not an allowlisted palette token/)
  })

  it('rejects duplicate project slugs', () => {
    expectInvalid((c) => {
      c.projects[1].slug = c.projects[0].slug
    }, /duplicate slug/)
  })

  it('requires epkMedia when epk is true and forbids it when epk is false', () => {
    expectInvalid((c) => {
      c.projects[0].epk = true
      c.projects[0].epkMedia = null
    }, /epkMedia: required when epk is true/)
    expectInvalid((c) => {
      const p = c.projects.find((x) => x.epk)
      p.epk = false
    }, /epkMedia: must be empty when epk is false/)
  })

  it('requires a per-project social clip', () => {
    expectInvalid((c) => {
      delete c.projects[0].socialMedia
    }, /socialMedia: required/)
  })

  it('rejects references to unknown projects and categories', () => {
    expectInvalid((c) => {
      c.homepage.featured.slugs.push('ghost-project')
    }, /unknown project slug "ghost-project"/)
    expectInvalid((c) => {
      c.services[0].featured.push('nope')
    }, /unknown project slug "nope"/)
    expectInvalid((c) => {
      c.projects[0].category = 'not-a-category'
    }, /unknown category/)
  })

  it('rejects invalid emails and unsafe video sources', () => {
    expectInvalid((c) => {
      c.site.email = 'not-an-email'
    }, /site\.email: not a valid email address/)
    expectInvalid((c) => {
      c.site.showreel.src = 'javascript:alert(1)'
    }, /site\.showreel\.src: video src must be a local path or Sanity CDN URL/)
  })

  it('rejects unknown image sources and images without dimensions', () => {
    expectInvalid((c) => {
      c.projects[0].cover.source = 'hotlinked-remote'
    }, /unknown image source/)
    expectInvalid((c) => {
      c.about.team[0].image.width = 0
    }, /image needs positive width and height/)
  })

  it('rejects a missing demoBuild flag', () => {
    expectInvalid((c) => {
      delete c.site.demoBuild
    }, /site\.demoBuild: expected boolean/)
  })

  it('requires exactly two studios band images', () => {
    expectInvalid((c) => {
      c.homepage.studiosBand.images.push(c.homepage.studiosBand.images[0])
    }, /homepage\.studiosBand\.images: expected exactly two images/)
  })

  it('rejects links with backslashes or control characters', () => {
    expectInvalid((c) => {
      c.siteUrl = 'https://studio.example\\evil'
    }, /siteUrl: must be an https URL/)
    expectInvalid((c) => {
      c.siteUrl = 'https://studio.example/\n'
    }, /siteUrl: must be an https URL/)
    expectInvalid((c) => {
      c.site.socials[0].href = 'https://example.com\\evil'
    }, /site\.socials\[0\]\.href: must be an https URL/)
    expectInvalid((c) => {
      c.site.socials[0].href = 'https://example.com/\u0007'
    }, /site\.socials\[0\]\.href: must be an https URL/)
    expectInvalid((c) => {
      c.navigation.links[0].href = '/work\\evil'
    }, /navigation\.links\[0\]\.href: must be an internal path/)
    expectInvalid((c) => {
      c.navigation.links[0].href = '/work/\tevil'
    }, /navigation\.links\[0\]\.href: must be an internal path/)
    expectInvalid((c) => {
      c.navigation.footerColumns[0].links[0].href = '/about\\evil'
    }, /navigation\.footerColumns\[0\]\.links\[0\]\.href: must be an internal path or https URL/)
    expectInvalid((c) => {
      c.navigation.footerColumns[0].links[0].href = 'https://example.com\u0000'
    }, /navigation\.footerColumns\[0\]\.links\[0\]\.href: must be an internal path or https URL/)
  })

  it('rejects malformed https destinations that no URL parser accepts', () => {
    for (const bad of ['https://?', 'https://#', 'https://', 'https:example.com/path', 'https:/example.com/path']) {
      expectInvalid((c) => {
        c.siteUrl = bad
      }, /siteUrl: must be an https URL/)
      expectInvalid((c) => {
        c.site.socials[0].href = bad
      }, /site\.socials\[0\]\.href: must be an https URL/)
      expectInvalid((c) => {
        c.navigation.footerColumns[0].links[0].href = bad
      }, /navigation\.footerColumns\[0\]\.links\[0\]\.href: must be an internal path or https URL/)
    }
    // Valid query strings and fragments still pass.
    const content = fresh()
    content.site.socials[0].href = 'https://example.com/a?b=1#c'
    content.navigation.footerColumns[0].links[0].href = 'https://example.com/a?b=1#c'
    expect(validateContent(content)).toBe(true)
  })

  it('aggregates multiple issues and exposes them on the error', () => {
    const content = fresh()
    content.site.email = 'bad'
    content.homepage.hero.images = []
    let error
    try {
      validateContent(content)
    } catch (err) {
      error = err
    }
    expect(error).toBeInstanceOf(ContentValidationError)
    expect(error.errors.length).toBeGreaterThanOrEqual(2)
    expect(error.errors.some((e) => e.startsWith('site.email:'))).toBe(true)
    expect(error.errors.some((e) => e.startsWith('homepage.hero.images:'))).toBe(true)
  })
})
