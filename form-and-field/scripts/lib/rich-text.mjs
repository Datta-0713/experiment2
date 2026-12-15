// Portable Text helpers shared by the fixture builder, Sanity loader,
// validator and templates. Content is always escaped on render; only the
// allowlisted block styles, list types and marks below are emitted.

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Links may contain one level of balanced parentheses in the URL, e.g.
// [label](https://example.com/a_(b)) — or a rejected [label](javascript:alert(1))
// — so the URL part is not cut short at the first `)`.
const INLINE = /(`[^`]+`|\[[^\]]+\]\((?:[^()\s]|\([^()\s]*\))+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g

export function safeHref(href = '') {
  const value = String(href).trim()
  if (/^(\/(?!\/)|#|mailto:[^\s@]+@[^\s@]+$|tel:\+?[0-9\s()-]{5,}$|https:\/\/[^\s]+$)/i.test(value)) return value
  return ''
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
  let html = esc(child.text || '')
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
  let listTag = null
  const closeList = () => {
    if (listTag) {
      out.push(`</${listTag}>`)
      listTag = null
    }
  }
  for (const block of blocks) {
    if (!block || block._type !== 'block') continue
    const list = block.listItem === 'number' ? 'ol' : block.listItem === 'bullet' ? 'ul' : null
    if (list !== listTag) {
      closeList()
      if (list) {
        out.push(`<${list}>`)
        listTag = list
      }
    }
    const markDefs = new Map((block.markDefs || []).map((d) => [d._key, d]))
    const children = (block.children || []).map((child) => renderSpan(child, markDefs)).join('')
    if (list) {
      out.push(`<li>${children}</li>`)
    } else {
      const tag = BLOCK_TAGS[block.style] || 'p'
      out.push(`<${tag}>${children}</${tag}>`)
    }
  }
  closeList()
  return out.join('')
}
