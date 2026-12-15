import { describe, expect, it } from 'vitest'
import {
  esc,
  portableTextToPlain,
  renderPortableText,
  safeHref,
  stringsToPortableText,
} from '../../scripts/lib/rich-text.mjs'

describe('safeHref', () => {
  it('allows internal paths, fragments, https, mailto and tel links', () => {
    expect(safeHref('/contact/')).toBe('/contact/')
    expect(safeHref('#main')).toBe('#main')
    expect(safeHref('https://example.com/a?b=1')).toBe('https://example.com/a?b=1')
    expect(safeHref('https://example.com/a?b=1#c')).toBe('https://example.com/a?b=1#c')
    expect(safeHref('mailto:hello@example.com')).toBe('mailto:hello@example.com')
    expect(safeHref('tel:+44 20 7946 0000')).toBe('tel:+44 20 7946 0000')
    expect(safeHref('  /about/  ')).toBe('/about/')
  })

  it('rejects script, data, protocol-relative and malformed links', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '//evil.example/path',
      'http://example.com',
      'vbscript:msgbox(1)',
      'mailto:not-an-email',
      'https://example.com/has space',
      'https://?',
      'https://#',
      'https:example.com/path',
      'https:/example.com/path',
      '/work\\evil',
      'https://example.com/path\\evil',
      '/contact/\u0000',
      'https://example.com/\u0007',
      '',
      '   ',
      undefined,
      null,
    ]) {
      expect(safeHref(bad)).toBe('')
    }
  })
})

describe('stringsToPortableText', () => {
  it('converts plain paragraphs to blocks with deterministic keys', () => {
    const blocks = stringsToPortableText(['First paragraph.', 'Second paragraph.'])
    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toMatchObject({ _type: 'block', _key: 'b0', style: 'normal' })
    expect(blocks[0].children).toEqual([{ _type: 'span', _key: 's0-0', text: 'First paragraph.', marks: [] }])
    expect(portableTextToPlain(blocks)).toBe('First paragraph.\nSecond paragraph.')
  })

  it('parses inline strong, em, code and safe links', () => {
    const [block] = stringsToPortableText(['A **bold** word, an *italic* word, `code` and a [link](/work/).'])
    const texts = block.children.map((c) => [c.text, c.marks])
    expect(texts).toContainEqual(['bold', ['strong']])
    expect(texts).toContainEqual(['italic', ['em']])
    expect(texts).toContainEqual(['code', ['code']])
    expect(block.markDefs).toEqual([{ _type: 'link', _key: 'l0-0', href: '/work/' }])
    expect(texts).toContainEqual(['link', ['l0-0']])
  })

  it('drops unsafe links but keeps their visible label as plain text', () => {
    const [block] = stringsToPortableText(['Click [here](javascript:alert(1)) now.'])
    expect(block.markDefs).toEqual([])
    expect(block.children.map((c) => c.text).join('')).toBe('Click here now.')
    expect(block.children.every((c) => c.marks.length === 0)).toBe(true)
  })

  it('emits an empty span for an empty paragraph so the block stays valid', () => {
    const [block] = stringsToPortableText([''])
    expect(block.children).toHaveLength(1)
    expect(block.children[0].text).toBe('')
  })
})

describe('renderPortableText', () => {
  it('escapes HTML and renders allowlisted marks', () => {
    const blocks = [
      {
        _type: 'block',
        style: 'normal',
        children: [
          { _type: 'span', text: '<script>alert(1)</script> ', marks: [] },
          { _type: 'span', text: 'bold', marks: ['strong'] },
        ],
        markDefs: [],
      },
    ]
    const html = renderPortableText(blocks)
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('<strong>bold</strong>')
  })

  it('renders links with noreferrer for external URLs and skips unsafe hrefs', () => {
    const blocks = [
      {
        _type: 'block',
        style: 'normal',
        children: [
          { _type: 'span', text: 'external', marks: ['lnk1'] },
          { _type: 'span', text: ' unsafe', marks: ['lnk2'] },
        ],
        markDefs: [
          { _type: 'link', _key: 'lnk1', href: 'https://example.com/' },
          { _type: 'link', _key: 'lnk2', href: 'javascript:alert(1)' },
        ],
      },
    ]
    const html = renderPortableText(blocks)
    expect(html).toContain('<a href="https://example.com/" rel="noopener noreferrer">external</a>')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('<span> unsafe</span>')
  })

  it('renders allowlisted block styles and lists, ignoring unknown types', () => {
    const blocks = [
      { _type: 'block', style: 'h2', children: [{ _type: 'span', text: 'Heading', marks: [] }] },
      { _type: 'block', style: 'weird', children: [{ _type: 'span', text: 'Falls back', marks: [] }] },
      { _type: 'image', asset: {} },
      {
        _type: 'block',
        style: 'normal',
        listItem: 'bullet',
        children: [{ _type: 'span', text: 'One', marks: [] }],
      },
      {
        _type: 'block',
        style: 'normal',
        listItem: 'bullet',
        children: [{ _type: 'span', text: 'Two', marks: [] }],
      },
      { _type: 'block', style: 'blockquote', children: [{ _type: 'span', text: 'Quote', marks: [] }] },
      {
        _type: 'block',
        style: 'normal',
        listItem: 'number',
        children: [{ _type: 'span', text: 'First', marks: [] }],
      },
    ]
    const html = renderPortableText(blocks)
    expect(html).toContain('<h2><span>Heading</span></h2>')
    expect(html).toContain('<p><span>Falls back</span></p>')
    expect(html).toContain('<ul><li><span>One</span></li><li><span>Two</span></li></ul>')
    expect(html).toContain('<blockquote><span>Quote</span></blockquote>')
    expect(html).toContain('<ol><li><span>First</span></li></ol>')
    expect(html).not.toContain('<img')
  })

  it('renders line breaks inside a span as <br /> after escaping', () => {
    const blocks = [
      {
        _type: 'block',
        style: 'normal',
        children: [{ _type: 'span', text: 'Line one\nLine <two>\r\nThree', marks: [] }],
        markDefs: [],
      },
    ]
    const html = renderPortableText(blocks)
    expect(html).toContain('Line one<br />Line &lt;two&gt;<br />Three')
    expect(html).not.toContain('\n')
  })

  it('renders nested lists by level and keeps list nesting well formed', () => {
    const li = (text, listItem = 'bullet', level) => ({
      _type: 'block',
      _key: text,
      style: 'normal',
      listItem,
      ...(level ? { level } : {}),
      children: [{ _type: 'span', text, marks: [] }],
      markDefs: [],
    })
    const html = renderPortableText([
      li('One'),
      li('One A', 'bullet', 2),
      li('One B', 'number', 2),
      li('Two'),
      {
        _type: 'block',
        style: 'normal',
        children: [{ _type: 'span', text: 'After', marks: [] }],
        markDefs: [],
      },
    ])
    expect(html).toBe(
      '<ul><li><span>One</span><ul><li><span>One A</span></li></ul><ol><li><span>One B</span></li></ol></li><li><span>Two</span></li></ul><p><span>After</span></p>',
    )
  })

  it('returns an empty string for non-array input', () => {
    expect(renderPortableText(null)).toBe('')
    expect(renderPortableText(undefined)).toBe('')
  })

  it('esc utility escapes the five HTML characters', () => {
    expect(esc(`<a href="x" title='y'>&</a>`)).toBe("&lt;a href=&quot;x&quot; title='y'&gt;&amp;&lt;/a&gt;")
  })
})
