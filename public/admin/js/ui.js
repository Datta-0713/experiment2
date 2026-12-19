// Shared CMS widgets: toast host, confirmation dialog, error notice and the
// media picker dialog. All of them build their DOM with the tiny `h` helper so
// stored content is only ever rendered as text.
import { h, clear, truncate } from './dom.js'

// ------------------------------------------------------------------ toasts --

export function createToaster() {
  const host = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' })
  document.body.appendChild(host)
  return {
    show(message, tone = 'info', ms = 5200) {
      const toast = h('div', { class: `toast${tone === 'error' ? ' toast--error' : ''}` })
      toast.appendChild(h('p', null, message))
      const close = h('button', { type: 'button', 'aria-label': 'Dismiss message' }, '✕')
      close.addEventListener('click', () => toast.remove())
      toast.appendChild(close)
      host.appendChild(toast)
      while (host.children.length > 4) host.firstChild.remove()
      if (ms > 0) setTimeout(() => toast.remove(), tone === 'error' ? Math.max(ms, 9000) : ms)
    },
    clear() {
      clear(host)
    },
  }
}

// --------------------------------------------------------------- confirm ----

/**
 * Ask the user to confirm an action. Resolves true only when the confirm
 * button is used; Escape, the close button and backdrop clicks resolve false.
 */
export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'dlg-title' })
    let result = false
    const body = h('div', { class: 'dialog__body' })
    if (Array.isArray(message)) {
      for (const line of message) body.appendChild(h('p', { class: 'pre' }, line))
    } else if (message) {
      body.appendChild(h('p', { class: 'pre' }, message))
    }
    const cancel = h('button', { type: 'button', class: 'btn' }, cancelLabel)
    const ok = h('button', { type: 'button', class: `btn ${danger ? 'btn--danger' : 'btn--primary'}` }, confirmLabel)
    cancel.addEventListener('click', () => dlg.close())
    ok.addEventListener('click', () => {
      result = true
      dlg.close()
    })
    dlg.appendChild(
      h(
        'div',
        { class: 'dialog__form' },
        h('div', { class: 'dialog__head' }, h('h2', { class: 'dialog__title', id: 'dlg-title' }, title)),
        body,
        h('div', { class: 'dialog__foot' }, cancel, ok),
      ),
    )
    // A click on the backdrop lands on the <dialog> element itself.
    dlg.addEventListener('click', (event) => {
      if (event.target === dlg) dlg.close()
    })
    dlg.addEventListener('close', () => {
      dlg.remove()
      resolve(result)
    })
    document.body.appendChild(dlg)
    dlg.showModal()
    cancel.focus()
  })
}

// ----------------------------------------------------------------- errors --

/** Render a server error (including a list of validation messages). */
export function errorNotice(error) {
  const box = h('div', { class: 'notice notice--bad', role: 'alert' })
  const left = h('div', null)
  left.appendChild(h('strong', null, error?.message || 'Something went wrong.'))
  if (Array.isArray(error?.errors) && error.errors.length) {
    const list = h('ul')
    for (const item of error.errors.slice(0, 30)) list.appendChild(h('li', { class: 'pre' }, String(item)))
    if (error.errors.length > 30) list.appendChild(h('li', null, `…and ${error.errors.length - 30} more.`))
    left.appendChild(list)
  }
  box.appendChild(left)
  return box
}

/** Show a server error (with its validation list) in a modal dialog. */
export function errorDialog(error, title = 'That could not be done') {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'err-title' })
    const close = h('button', { type: 'button', class: 'btn btn--primary' }, 'Close')
    close.addEventListener('click', () => dlg.close())
    dlg.appendChild(
      h(
        'div',
        { class: 'dialog__form' },
        h('div', { class: 'dialog__head' }, h('h2', { class: 'dialog__title', id: 'err-title' }, title)),
        h('div', { class: 'dialog__body' }, errorNotice(error)),
        h('div', { class: 'dialog__foot' }, close),
      ),
    )
    dlg.addEventListener('click', (event) => {
      if (event.target === dlg) dlg.close()
    })
    dlg.addEventListener('close', () => {
      dlg.remove()
      resolve()
    })
    document.body.appendChild(dlg)
    dlg.showModal()
    close.focus()
  })
}

// ----------------------------------------------------------------- badges --

const STATUS_LABELS = {
  published: 'Published',
  draft: 'Draft',
  queued: 'Queued',
  building: 'Building',
  succeeded: 'Live',
  failed: 'Failed',
  pending: 'Pending cleanup',
  kept: 'Kept (still in use)',
  deleted: 'Cleaned up',
  sent: 'Email sent',
  not_configured: 'Email not set up',
  new: 'New',
  read: 'Read',
  replied: 'Replied',
}

export function statusBadge(status) {
  const key = String(status || '')
  return h('span', { class: `badge badge--${key}` }, STATUS_LABELS[key] || key || 'Unknown')
}

// ------------------------------------------------------------ media picker --

/**
 * Open the media chooser. Resolves with the chosen media key, or null when
 * cancelled. `kind` is 'photo' or 'video'; `current` is highlighted.
 */
export function pickMediaDialog({ kind = 'photo', current = '', title = 'Choose media', media = [] }) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog dialog--wide', 'aria-labelledby': 'pick-title' })
    let chosen = current || ''
    let result = null
    const search = h('input', {
      class: 'input',
      type: 'search',
      placeholder: 'Search by key, description or credit…',
      'aria-label': 'Search media',
    })
    const count = h('p', { class: 'field__hint', role: 'status' })
    const grid = h('div', { class: 'media-list' })
    const pool = media.filter((m) => (kind === 'video' ? m.kind === 'video' : m.kind === 'photo'))

    const draw = () => {
      clear(grid)
      const q = search.value.trim().toLowerCase()
      const items = pool.filter(
        (m) => !q || `${m.key} ${m.alt || ''} ${m.credit || ''} ${m.meta?.label || ''}`.toLowerCase().includes(q),
      )
      count.textContent = `${items.length} item${items.length === 1 ? '' : 's'}${kind === 'video' ? ' (films)' : ' (images)'}`
      if (!items.length) {
        grid.appendChild(
          h(
            'p',
            { class: 'empty' },
            pool.length
              ? 'Nothing matches that search.'
              : `No ${kind === 'video' ? 'films' : 'images'} in the library yet. Upload one in the Media library first.`,
          ),
        )
        return
      }
      for (const m of items.slice(0, 300)) {
        const isVideo = m.kind === 'video'
        const poster = isVideo ? media.find((p) => p.key === m.meta?.posterKey) : null
        const btn = h(
          'button',
          {
            type: 'button',
            class: 'media-pick',
            'aria-pressed': String(m.key === chosen),
            title: m.key,
            dataset: { key: m.key },
          },
          h('span', {
            class: `media-pick__img${isVideo ? ' media-pick__img--video' : ''}`,
            style:
              !isVideo && m.url
                ? `background-image:url("${m.url}")`
                : poster
                  ? `background-image:url("${poster.url}")`
                  : null,
          }),
          h('span', { class: 'media-pick__label' }, m.alt || m.meta?.label || m.key),
        )
        btn.addEventListener('click', () => {
          chosen = m.key
          for (const el of grid.querySelectorAll('.media-pick'))
            el.setAttribute('aria-pressed', String(el.dataset.key === chosen))
        })
        btn.addEventListener('dblclick', () => {
          chosen = m.key
          result = chosen
          dlg.close()
        })
        grid.appendChild(btn)
      }
    }
    search.addEventListener('input', draw)

    const cancel = h('button', { type: 'button', class: 'btn' }, 'Cancel')
    const clearBtn = h('button', { type: 'button', class: 'btn btn--ghost' }, 'Clear selection')
    const use = h('button', { type: 'button', class: 'btn btn--primary' }, 'Use selected')
    cancel.addEventListener('click', () => dlg.close())
    clearBtn.addEventListener('click', () => {
      result = ''
      dlg.close()
    })
    use.addEventListener('click', () => {
      result = chosen
      dlg.close()
    })

    dlg.appendChild(
      h(
        'div',
        { class: 'dialog__form' },
        h('div', { class: 'dialog__head' }, h('h2', { class: 'dialog__title', id: 'pick-title' }, title)),
        h(
          'div',
          { class: 'dialog__body' },
          search,
          count,
          grid,
          h(
            'p',
            { class: 'field__hint' },
            'Double-click an item to choose it. New files are uploaded in the Media library.',
          ),
        ),
        h('div', { class: 'dialog__foot' }, clearBtn, h('span', { style: 'flex:1' }), cancel, use),
      ),
    )
    dlg.addEventListener('click', (event) => {
      if (event.target === dlg) dlg.close()
    })
    dlg.addEventListener('close', () => {
      dlg.remove()
      resolve(result)
    })
    document.body.appendChild(dlg)
    draw()
    dlg.showModal()
    search.focus()
  })
}

/** Short human label for a row's title in confirmations. */
export function itemLabel(row, fallback = 'entry') {
  return truncate(row?.data?.title || row?.slug || fallback, 48)
}
