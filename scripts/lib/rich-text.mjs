// Portable Text helpers shared by the fixture builder, Sanity loader,
// validator and templates. Content is always escaped on render; only the
// allowlisted block styles, list types and marks below are emitted.

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Links may contain one level of balanced parentheses in the URL, e.g.
// [label](https://example.com/a_(b)) — or a rejected [label](javascript:alert(1))
// — so the URL part is not cut short at the first `)`.
const INLINE = /(`[^`]+`|\[[^\]]+\]\((?:[^()\s]|\([^()\s]*\))+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g

// Internal paths and local link schemes never carry backslashes, control
// characters or whitespace (tel numbers may contain spaces); https
// destinations are parsed with the URL constructor and must use https:.
const LOCAL_HREF =
  /^(?:\/(?!\/)[^\s\\\p{Cc}]*|#[^\s\\\p{Cc}]*|mailto:[^\s@\\\p{Cc}]+@[^\s@\\\p{Cc}]+|tel:\+?[0-9\s()-]{5,})$/iu

export function safeHref(href = '') {
  const value = String(href ?? '').trim()
  if (!value) return ''
  if (LOCAL_HREF.test(value)) return value
  // Require the explicit `https://` form: a parseable spelling like
  // `https:example.com` stays relative to the current page in an href.
  if (!/^https:\/\//i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return ''
  try {
    return new URL(value).protocol === 'https:' ? value : ''
  } catch {
    return ''
  }
}

/**
 * Convert an array of plain paragraphs (with tiny inline markup: `code`,
 * **strong**, *em*, [label](href)) into Portable Text blocks.
 */
export function stringsToPortableText(paragraphs = [], style = 'normal') {
  const blocks = []
  paragraphs.forEach((text, blockIndex) => {
    const markDefs = []
    const children = []
    let last = 0
    const push = (value, marks = []) => {
      if (!value) return
      children.push({ _type: 'span', _key: `s${blockIndex}-${children.length}`, text: value, marks })
    }
    const source = String(text ?? '')
    for (const match of source.matchAll(INLINE)) {
      const token = match[0]
      const index = match.index ?? 0
      push(source.slice(last, index))
      last = index + token.length
      if (token.startsWith('`')) {
        push(token.slice(1, -1), ['code'])
      } else if (token.startsWith('**')) {
        push(token.slice(2, -2), ['strong'])
      } else if (token.startsWith('*')) {
        push(token.slice(1, -1), ['em'])
      } else {
        const m = token.match(/^\[([^\]]+)\]\((.+)\)$/)
        const label = m?.[1] ?? token
        const href = safeHref(m?.[2] ?? '')
        if (href) {
          const key = `l${blockIndex}-${markDefs.length}`
          markDefs.push({ _type: 'link', _key: key, href })
          push(label, [key])
        } else {
          push(label)
        }
      }
    }
    push(source.slice(last))
    if (!children.length) children.push({ _type: 'span', _key: `s${blockIndex}-0`, text: '', marks: [] })
    blocks.push({ _type: 'block', _key: `b${blockIndex}`, style, children, markDefs })
  })
  return blocks
}

export function portableTextToPlain(blocks = []) {
  return blocks.map((block) => (block.children || []).map((child) => child.text || '').join('')).join('\n')
}

const BLOCK_TAGS = { normal: 'p', h2: 'h2', h3: 'h3', blockquote: 'blockquote' }

function renderSpan(child, markDefsByKey) {
  // Preserve Portable Text line breaks after escaping the text.
  let html = esc(child.text || '').replace(/\r\n?|\n/g, '<br />')
  const marks = Array.isArray(child.marks) ? child.marks : []
  for (const mark of marks) {
    if (mark === 'strong') html = `<strong>${html}</strong>`
    else if (mark === 'em') html = `<em>${html}</em>`
    else if (mark === 'code') html = `<code>${html}</code>`
    else {
      const def = markDefsByKey.get(mark)
      if (def && def._type === 'link') {
        const href = safeHref(def.href)
        if (href) {
          const external = /^https?:\/\//i.test(href)
          html = `<a href="${esc(href)}"${external ? ' rel="noopener noreferrer"' : ''}>${html}</a>`
        }
      }
    }
  }
  return `<span>${html}</span>`
}

/**
 * Render Portable Text blocks to safe HTML. Supported: normal/h2/h3/blockquote
 * blocks, bullet/number lists, and strong/em/code/link marks.
 */
export function renderPortableText(blocks = []) {
  if (!Array.isArray(blocks)) return ''
  const out = []
  // Each entry is an open list level: { tag: 'ul'|'ol', level, openLi }.
  const stack = []
  const closeList = () => {
    const top = stack.pop()
    if (!top) return
    if (top.openLi) out.push('</li>')
    out.push(`</${top.tag}>`)
  }
  const closeLists = () => {
    while (stack.length) closeList()
  }
  for (const block of blocks) {
    if (!block || block._type !== 'block') continue
    const markDefs = new Map((block.markDefs || []).map((d) => [d._key, d]))
    const children = (block.children || []).map((child) => renderSpan(child, markDefs)).join('')
    const list = block.listItem === 'number' ? 'ol' : block.listItem === 'bullet' ? 'ul' : null
    if (!list) {
      closeLists()
      const tag = BLOCK_TAGS[block.style] || 'p'
      out.push(`<${tag}>${children}</${tag}>`)
      continue
    }
    const rawLevel = Number(block.level)
    const level = Number.isInteger(rawLevel) && rawLevel >= 1 ? rawLevel : 1
    // Close lists deeper than this item, then start a new list when the level
    // or list type changed. Same-level items continue the open list.
    while (stack.length && stack[stack.length - 1].level > level) closeList()
    let top = stack[stack.length - 1]
    if (top && top.level === level && top.tag !== list) {
      closeList()
      top = stack[stack.length - 1]
    }
    if (top && top.level === level) {
      if (top.openLi) {
        out.push('</li>')
        top.openLi = false
      }
    } else {
      out.push(`<${list}>`)
      stack.push({ tag: list, level, openLi: false })
    }
    const current = stack[stack.length - 1]
    out.push(`<li>${children}`)
    current.openLi = true
  }
  closeLists()
  return out.join('')
}
