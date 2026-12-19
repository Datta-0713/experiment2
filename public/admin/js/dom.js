// Tiny DOM builder. Everything in the CMS is built with text nodes and
// properties rather than innerHTML, so stored content is always rendered as
// text and can never inject markup into the admin page.

export function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === '') continue
    if (Array.isArray(child)) append(el, child)
    else if (child instanceof Node) el.appendChild(child)
    else el.appendChild(document.createTextNode(String(child)))
  }
  return el
}

// Apply a `prop:value;prop:value` string through the CSSOM. A `style`
// attribute would be refused by the site's `style-src 'self'` CSP, while
// setting individual properties on the style declaration is allowed.
function applyStyle(el, text) {
  for (const part of String(text).split(';')) {
    const index = part.indexOf(':')
    if (index < 1) continue
    const name = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (name && value) el.style.setProperty(name, value)
  }
}

export function h(tag, props = null, ...children) {
  const el = document.createElement(tag)
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue
      if (key === 'class') el.className = value
      else if (key === 'style') applyStyle(el, value)
      else if (key === 'dataset') Object.assign(el.dataset, value)
      else if (key.startsWith('on') && typeof value === 'function')
        el.addEventListener(key.slice(2).toLowerCase(), value)
      else if (['value', 'checked', 'disabled', 'selected', 'required', 'hidden', 'readOnly', 'multiple'].includes(key))
        el[key] = value
      else el.setAttribute(key, value === true ? '' : String(value))
    }
  }
  append(el, children)
  return el
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild)
  return el
}

export function clone(value) {
  return value === undefined || value === null ? value : JSON.parse(JSON.stringify(value))
}

export function formatDate(value, { time = true } = {}) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function truncate(value, max = 60) {
  const text = String(value ?? '')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 70)
}
