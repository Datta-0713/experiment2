import { describe, expect, it } from 'vitest'
import { imageUrl, photo } from '../../scripts/lib/markup.mjs'

const sanityImage = (hotspot) => ({
  source: 'sanity',
  id: 'image-abc-1600x1000-webp',
  url: 'https://cdn.sanity.io/images/proj/production/abc-1600x1000.webp',
  width: 1600,
  height: 1000,
  widths: [1600, 1000, 640],
  alt: 'Still',
  hotspot,
})

describe('imageUrl focal crops', () => {
  it('preserves zero-valued hotspot coordinates', () => {
    const url = imageUrl(sanityImage({ x: 0, y: 0 }), 1000, { aspect: 16 / 9 })
    expect(url).toContain('crop=focalpoint')
    expect(url).toContain('fp-x=0.0000')
    expect(url).toContain('fp-y=0.0000')
    expect(url).not.toContain('0.5000')
    const mixed = imageUrl(sanityImage({ x: 0, y: 1 }), 1000, { aspect: 16 / 9 })
    expect(mixed).toContain('fp-x=0.0000&fp-y=1.0000')
  })

  it('falls back to the centre only for missing or non-finite coordinates', () => {
    for (const hotspot of [{ x: NaN, y: undefined }, { x: null, y: '' }, {}]) {
      const url = imageUrl(sanityImage(hotspot), 1000, { aspect: 4 / 3 })
      expect(url).toContain('fp-x=0.5000&fp-y=0.5000')
    }
    expect(imageUrl(sanityImage({ x: 0.25, y: 0.75 }), 1000, { aspect: 4 / 3 })).toContain('fp-x=0.2500&fp-y=0.7500')
  })

  it('applies the preserved coordinates to every srcset candidate and the fallback src', () => {
    const html = photo(sanityImage({ x: 0, y: 0 }), { widths: [1600, 1000, 640], aspect: 16 / 9 })
    const urls = [...html.matchAll(/https:\/\/cdn\.sanity\.io[^" ]+/g)].map((m) => m[0].replace(/&amp;/g, '&'))
    // one fallback src + three srcset candidates
    expect(urls).toHaveLength(4)
    for (const url of urls) {
      expect(url).toContain('fp-x=0.0000&fp-y=0.0000')
      expect(url).toContain('fit=crop')
    }
  })
})
