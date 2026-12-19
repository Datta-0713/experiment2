// Media library: browse, search, upload, replace, edit details and delete.
// Replaced or deleted files are never removed straight away — the old binary
// is queued and deleted only after the next successful deployment.
import { h, clear, formatDate, truncate } from '../dom.js'
import { uploadMedia } from '../api.js'
import { confirmDialog, errorDialog, statusBadge } from '../ui.js'

// A retirement's `detail` column holds JSON { paths, note }: paths is what
// cleanup still has to remove, note is the outcome worth showing here. Older
// or hand-written rows may hold plain text, which is shown as it is.
function retirementNote(row) {
  try {
    const detail = JSON.parse(row?.detail || '')
    if (detail && typeof detail.note === 'string') return detail.note
  } catch {
    // plain text
  }
  return row?.detail || ''
}

const MAX_BYTES = 4 * 1024 * 1024
const IMAGE_TYPES = ['image/avif', 'image/webp', 'image/jpeg', 'image/png']
const VIDEO_TYPES = ['video/mp4', 'video/webm']

function humanBytes(bytes) {
  if (bytes === null || bytes === undefined || bytes === '') return ''
  const n = Number(bytes)
  if (!Number.isFinite(n)) return ''
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

function preview(asset, ctx) {
  if (!asset) return ''
  if (asset.kind === 'video') return ctx.asset(asset.meta?.posterKey)?.url || ''
  return asset.url || ''
}

// ---------------------------------------------------------------- dialogs --

function fieldInput(label, value, { placeholder = '', maxlength = 300, multiline = false, type = 'text' } = {}) {
  const control = h(multiline ? 'textarea' : 'input', {
    class: multiline ? 'textarea' : 'input',
    type: multiline ? null : type,
    rows: multiline ? 2 : null,
    value: value ?? '',
    placeholder,
    maxlength,
  })
  return { node: h('div', { class: 'field' }, h('label', { class: 'field__label' }, label), control), control }
}

function openDialog(dlg, resolve, value) {
  dlg.addEventListener('click', (event) => {
    if (event.target === dlg) dlg.close()
  })
  dlg.addEventListener('close', () => {
    dlg.remove()
    resolve(value)
  })
  document.body.appendChild(dlg)
  dlg.showModal()
}

/** Edit alt text, credit and video metadata for one library item. */
function detailsDialog(ctx, asset) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'md-title' })
    const alt = fieldInput('Alt text', asset.alt, {
      maxlength: 300,
      multiline: true,
      placeholder: 'Describe what is in the image for people who cannot see it. Leave empty for decorative images.',
    })
    const credit = fieldInput('Credit (creator or source)', asset.credit, { maxlength: 160 })
    const creditUrl = fieldInput('Credit link', asset.credit_url, {
      maxlength: 400,
      type: 'url',
      placeholder: 'https://…',
    })
    const body = h('div', { class: 'dialog__body' })
    const err = h('div', { class: 'notice notice--bad', role: 'alert', hidden: true })
    body.appendChild(err)
    body.appendChild(h('p', { class: 'mono' }, asset.key))
    body.appendChild(alt.node)
    body.appendChild(credit.node)
    body.appendChild(creditUrl.node)
    if (asset.kind === 'video') {
      const meta = asset.meta || {}
      const label = fieldInput('Label (shown on the player)', meta.label, { maxlength: 120 })
      const caption = fieldInput('Caption (e.g. “Sound on”)', meta.meta, { maxlength: 120 })
      const title = fieldInput('Title (optional)', meta.title, { maxlength: 120 })
      const runtime = fieldInput('Runtime (optional, e.g. 01:12)', meta.runtime, { maxlength: 120 })
      const posters = ctx.state.media.filter((m) => m.kind === 'photo')
      const posterSelect = h(
        'select',
        { class: 'select' },
        h('option', { value: '' }, 'Keep current poster'),
        posters.map((p) =>
          h(
            'option',
            { value: p.key, selected: p.key === meta.posterKey },
            `${p.key} — ${truncate(p.alt || p.meta?.label || 'image', 42)}`,
          ),
        ),
      )
      const portrait = h('input', { class: 'input', type: 'checkbox', checked: Boolean(meta.portrait) })
      const autoplay = h('input', { class: 'input', type: 'checkbox', checked: Boolean(meta.autoplay) })
      body.appendChild(label.node)
      body.appendChild(caption.node)
      body.appendChild(title.node)
      body.appendChild(runtime.node)
      body.appendChild(h('div', { class: 'field' }, h('span', { class: 'field__label' }, 'Poster image'), posterSelect))
      body.appendChild(
        h(
          'div',
          { class: 'row' },
          h('label', { class: 'check' }, portrait, h('span', null, 'Vertical (portrait) video')),
          h('label', { class: 'check' }, autoplay, h('span', null, 'Autoplay, muted and looped')),
        ),
      )
      var readVideoMeta = () => ({
        label: label.control.value,
        meta: caption.control.value,
        title: title.control.value,
        runtime: runtime.control.value,
        portrait: portrait.checked,
        autoplay: autoplay.checked,
        posterKey: posterSelect.value,
      })
    }
    const cancel = h('button', { type: 'button', class: 'btn' }, 'Cancel')
    const save = h('button', { type: 'button', class: 'btn btn--primary' }, 'Save details')
    cancel.addEventListener('click', () => dlg.close())
    save.addEventListener('click', async () => {
      save.disabled = true
      save.textContent = 'Saving…'
      err.hidden = true
      try {
        const payload = {
          key: asset.key,
          alt: alt.control.value,
          credit: credit.control.value,
          creditUrl: creditUrl.control.value.trim(),
        }
        if (readVideoMeta) payload.meta = readVideoMeta()
        const res = await ctx.api('media-update', payload)
        ctx.toast(res.message || 'Media details saved.', 'success')
        dlg.close()
      } catch (error) {
        clear(err)
        err.appendChild(h('span', { class: 'pre' }, error.message || 'Could not save the details.'))
        err.hidden = false
        save.disabled = false
        save.textContent = 'Save details'
      }
    })
    dlg.appendChild(
      h(
        'div',
        { class: 'dialog__form' },
        h('div', { class: 'dialog__head' }, h('h2', { class: 'dialog__title', id: 'md-title' }, 'Media details')),
        body,
        h('div', { class: 'dialog__foot' }, cancel, save),
      ),
    )
    openDialog(dlg, resolve, true)
  })
}

/** Upload a new file, or replace the binary behind an existing library key. */
function uploadDialog(ctx, { asset = null }) {
  return new Promise((resolve) => {
    const replacing = Boolean(asset)
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'up-title' })
    const err = h('div', { class: 'notice notice--bad', role: 'alert', hidden: true })
    const showError = (message) => {
      clear(err)
      err.appendChild(h('span', { class: 'pre' }, message))
      err.hidden = !message
    }
    const fileInput = h('input', { class: 'input', type: 'file', accept: [...IMAGE_TYPES, ...VIDEO_TYPES].join(',') })
    const kindSelect = h(
      'select',
      { class: 'select' },
      h('option', { value: 'auto' }, 'Detect from the file (image or video)'),
      h('option', { value: 'photo' }, 'Image only'),
      h('option', { value: 'video' }, 'Video only'),
    )
    const alt = fieldInput('Alt text (optional now — editable later)', '', {
      maxlength: 300,
      multiline: true,
      placeholder: 'What is in the image?',
    })
    const credit = fieldInput('Credit (optional)', '', { maxlength: 160 })
    const posters = ctx.state.media.filter((m) => m.kind === 'photo')
    const posterSelect = h(
      'select',
      { class: 'select' },
      h('option', { value: '' }, 'Choose a poster image…'),
      posters.map((p) =>
        h('option', { value: p.key }, `${p.key} — ${truncate(p.alt || p.meta?.label || 'image', 42)}`),
      ),
    )
    const posterBlock = h(
      'div',
      { class: 'field', hidden: true },
      h('span', { class: 'field__label' }, 'Poster image (required for video)'),
      posterSelect,
      h(
        'p',
        { class: 'field__hint' },
        'Shown before the video plays and used in cards. Add a poster in the library first if the list is empty.',
      ),
    )
    const kindBlock = h(
      'div',
      { class: 'field', hidden: replacing },
      h('span', { class: 'field__label' }, 'File kind'),
      kindSelect,
    )
    const altBlock = h('div', { hidden: replacing }, alt.node)
    const creditBlock = h('div', { hidden: replacing }, credit.node)
    const detect = () => {
      const file = fileInput.files?.[0]
      const type = file?.type || ''
      if (replacing) return (posterBlock.hidden = asset.kind !== 'video')
      const wanted = kindSelect.value
      posterBlock.hidden = !(
        wanted === 'video' ||
        (wanted === 'auto' &&
          (VIDEO_TYPES.includes(type) || (!IMAGE_TYPES.includes(type) && /\.(mp4|webm)$/i.test(file?.name || ''))))
      )
    }
    fileInput.addEventListener('change', detect)
    kindSelect.addEventListener('change', detect)

    const body = h(
      'div',
      { class: 'dialog__body' },
      err,
      h(
        'p',
        null,
        replacing
          ? `Choose a new file to replace “${asset.key}”. The live site keeps showing the old file until the next publish succeeds.`
          : 'Images: AVIF, WebP, JPEG or PNG. Video: MP4 or WebM. Maximum 4 MB per file.',
      ),
      h('div', { class: 'field' }, h('span', { class: 'field__label' }, replacing ? 'New file' : 'File'), fileInput),
      kindBlock,
      altBlock,
      creditBlock,
      posterBlock,
    )
    const cancel = h('button', { type: 'button', class: 'btn' }, 'Cancel')
    const go = h('button', { type: 'button', class: 'btn btn--primary' }, replacing ? 'Replace file' : 'Upload')
    cancel.addEventListener('click', () => dlg.close())
    go.addEventListener('click', async () => {
      showError('')
      const file = fileInput.files?.[0]
      if (!file) return showError('Choose a file first.')
      if (file.size > MAX_BYTES) return showError('That file is larger than 4 MB. Compress it and try again.')
      if (![...IMAGE_TYPES, ...VIDEO_TYPES].includes(file.type)) {
        return showError('Unsupported file type. Use AVIF, WebP, JPEG or PNG for images, or MP4 or WebM for video.')
      }
      const wantsVideo = replacing
        ? asset.kind === 'video'
        : kindSelect.value === 'video' || (kindSelect.value === 'auto' && VIDEO_TYPES.includes(file.type))
      let posterKey = ''
      if (wantsVideo) {
        posterKey = posterSelect.value || (replacing ? asset.meta?.posterKey || '' : '')
        if (!posterKey) return showError('Choose a poster image for this video.')
      }
      go.disabled = true
      go.textContent = 'Uploading…'
      try {
        const res = await uploadMedia({
          file,
          mode: replacing ? 'replace' : 'create',
          key: replacing ? asset.key : '',
          kind: replacing ? '' : kindSelect.value === 'auto' ? '' : kindSelect.value,
          alt: alt.control.value,
          credit: credit.control.value,
          posterKey,
        })
        ctx.toast(res.message || 'Uploaded.', 'success')
        dlg.close()
      } catch (error) {
        showError(error.message || 'The upload failed. Please try again.')
        go.disabled = false
        go.textContent = replacing ? 'Replace file' : 'Upload'
      }
    })
    dlg.appendChild(
      h(
        'div',
        { class: 'dialog__form' },
        h(
          'div',
          { class: 'dialog__head' },
          h(
            'h2',
            { class: 'dialog__title', id: 'up-title' },
            replacing ? 'Replace media file' : 'Upload to the media library',
          ),
        ),
        body,
        h('div', { class: 'dialog__foot' }, cancel, go),
      ),
    )
    openDialog(dlg, resolve, true)
  })
}

async function afterChange(ctx) {
  await ctx.refreshAll()
  ctx.reload()
}

// ------------------------------------------------------------------- view --

export function mediaView(ctx) {
  const { media, usage, retirements } = ctx.state
  const pendingByKey = new Map()
  for (const r of retirements) {
    if (r.status === 'pending') pendingByKey.set(r.asset_key, (pendingByKey.get(r.asset_key) || 0) + 1)
  }
  const query = { q: '', kind: 'all', filter: 'all' }
  const grid = h('div', { class: 'media-grid' })
  const count = h('p', { class: 'field__hint', role: 'status' })

  const filtered = () => {
    const q = query.q.trim().toLowerCase()
    return media
      .filter((m) => (query.kind === 'all' ? true : m.kind === query.kind))
      .filter((m) => {
        const used = (usage[m.key] || []).length > 0
        if (query.filter === 'used') return used
        if (query.filter === 'unused') return !used
        if (query.filter === 'pending') return pendingByKey.has(m.key)
        return true
      })
      .filter((m) => !q || `${m.key} ${m.alt || ''} ${m.credit || ''} ${m.meta?.label || ''}`.toLowerCase().includes(q))
  }

  const cardFor = (m) => {
    const used = usage[m.key] || []
    const pending = pendingByKey.has(m.key)
    const img = preview(m, ctx)
    const dims = m.width && m.height ? `${m.width} × ${m.height}` : ''
    const size = humanBytes(m.bytes)
    const metaLine = [m.kind === 'video' ? 'Video' : 'Image', m.mime, dims, size].filter(Boolean).join(' · ')
    const tools = h('div', { class: 'media-card__tools' })
    tools.appendChild(
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--small',
          onclick: async () => {
            await detailsDialog(ctx, m)
            await afterChange(ctx)
          },
        },
        'Edit details',
      ),
    )
    tools.appendChild(
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--small',
          onclick: async () => {
            await uploadDialog(ctx, { asset: m })
            await ctx.refreshAll()
            ctx.reload()
          },
        },
        'Replace file',
      ),
    )
    tools.appendChild(
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--small btn--danger',
          onclick: async () => {
            const ok = await confirmDialog({
              title: `Delete “${m.key}” from the library?`,
              message: [
                'The file stays available to the live website until the next publish succeeds. After that it is removed automatically if nothing uses it.',
                'The library entry is removed immediately.',
              ],
              confirmLabel: 'Delete from library',
              danger: true,
            })
            if (!ok) return
            try {
              const res = await ctx.api('media-delete', { key: m.key })
              ctx.toast(res.message || 'Removed from the library.', 'success')
              await afterChange(ctx)
            } catch (err) {
              await errorDialog(err, 'This item could not be deleted')
            }
          },
        },
        'Delete',
      ),
    )
    return h(
      'article',
      { class: 'media-card' },
      h(
        'div',
        {
          class: `media-card__img${m.kind === 'video' ? ' media-card__img--video' : ''}`,
          style: img ? `background-image:url("${img}")` : null,
        },
        pending ? h('span', { class: 'media-card__flag' }, 'Cleanup pending') : null,
      ),
      h(
        'div',
        { class: 'media-card__body' },
        h('span', { class: 'media-card__key', title: m.key }, m.key),
        h('span', { class: 'media-card__meta' }, metaLine),
        h('span', { class: 'media-card__meta' }, m.alt || m.meta?.label || 'No description yet'),
        h(
          'span',
          { class: `media-card__usage${used.length ? '' : ' media-card__usage--none'}`, title: used.join('; ') },
          used.length
            ? `Used in ${used.length} place${used.length === 1 ? '' : 's'}: ${truncate(used.join(', '), 46)}`
            : 'Not used anywhere',
        ),
        tools,
      ),
    )
  }

  const draw = () => {
    clear(grid)
    const items = filtered()
    count.textContent = `${items.length} of ${media.length} item${media.length === 1 ? '' : 's'}${query.q || query.kind !== 'all' || query.filter !== 'all' ? ' (filtered)' : ''}`
    if (!items.length) {
      grid.appendChild(h('p', { class: 'empty' }, 'No media matches these filters.'))
      return
    }
    for (const m of items) grid.appendChild(cardFor(m))
  }

  const search = h('input', {
    class: 'input',
    type: 'search',
    placeholder: 'Search key, description or credit…',
    'aria-label': 'Search media',
  })
  const kind = h(
    'select',
    { class: 'select', 'aria-label': 'Kind' },
    h('option', { value: 'all' }, 'Images & videos'),
    h('option', { value: 'photo' }, 'Images'),
    h('option', { value: 'video' }, 'Videos'),
  )
  const filter = h(
    'select',
    { class: 'select', 'aria-label': 'Usage filter' },
    h('option', { value: 'all' }, 'All items'),
    h('option', { value: 'used' }, 'Used on the site'),
    h('option', { value: 'unused' }, 'Not used'),
    h('option', { value: 'pending' }, 'Pending cleanup'),
  )
  search.addEventListener('input', () => {
    query.q = search.value
    draw()
  })
  kind.addEventListener('change', () => {
    query.kind = kind.value
    draw()
  })
  filter.addEventListener('change', () => {
    query.filter = filter.value
    draw()
  })

  const pendingList = retirements.filter((r) => r.status === 'pending')
  const recentResolved = retirements.filter((r) => r.status !== 'pending').slice(0, 8)

  const node = h(
    'div',
    { class: 'view' },
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h2', { style: 'font-size:22px' }, 'Media library'),
        h(
          'p',
          null,
          'Images and films used across the site. Replacing or deleting a file keeps the old binary live until the next publish succeeds; the cleanup queue below shows what is waiting.',
        ),
      ),
      h(
        'div',
        { class: 'view__actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--primary',
            onclick: async () => {
              await uploadDialog(ctx, {})
              await ctx.refreshAll()
              ctx.reload()
            },
          },
          'Upload media',
        ),
      ),
    ),
    h('div', { class: 'media-toolbar' }, search, kind, filter),
    count,
    grid,
    h(
      'section',
      { class: 'card' },
      h(
        'div',
        { class: 'card__head' },
        h('h3', { class: 'card__title' }, 'Cleanup queue'),
        h('p', { class: 'field__hint' }, 'Old binaries waiting for a confirmed successful deployment.'),
      ),
      pendingList.length
        ? h(
            'div',
            { class: 'table-wrap' },
            h(
              'table',
              { class: 'table' },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', null, 'Asset'),
                  h('th', null, 'Old file'),
                  h('th', null, 'Reason'),
                  h('th', null, 'Queued'),
                  h('th', null, 'State'),
                ),
              ),
              h(
                'tbody',
                null,
                pendingList.map((r) =>
                  h(
                    'tr',
                    null,
                    h('td', { class: 'mono' }, r.asset_key),
                    h('td', { class: 'mono' }, r.old_path || '—'),
                    h('td', null, r.reason === 'deleted' ? 'Deleted from library' : 'Replaced'),
                    h('td', { class: 'num' }, formatDate(r.created_at)),
                    h('td', null, statusBadge(r.status)),
                  ),
                ),
              ),
            ),
          )
        : h(
            'p',
            { class: 'empty' },
            'Nothing waiting for cleanup. Replaced or deleted files are removed after the next successful deployment confirms they are no longer used.',
          ),
      h(
        'p',
        { class: 'field__hint' },
        'Files stay in this queue if a deployment fails or its webhook is not verified, so the live site never loses a file it may still be serving.',
      ),
    ),
    recentResolved.length
      ? h(
          'section',
          { class: 'card' },
          h('div', { class: 'card__head' }, h('h3', { class: 'card__title' }, 'Recently resolved')),
          h(
            'div',
            { class: 'table-wrap' },
            h(
              'table',
              { class: 'table' },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', null, 'Asset'),
                  h('th', null, 'Old file'),
                  h('th', null, 'State'),
                  h('th', null, 'Resolved'),
                  h('th', null, 'Note'),
                ),
              ),
              h(
                'tbody',
                null,
                recentResolved.map((r) =>
                  h(
                    'tr',
                    null,
                    h('td', { class: 'mono' }, r.asset_key),
                    h('td', { class: 'mono' }, r.old_path || '—'),
                    h('td', null, statusBadge(r.status)),
                    h('td', { class: 'num' }, formatDate(r.resolved_at)),
                    h('td', null, truncate(retirementNote(r), 70)),
                  ),
                ),
              ),
            ),
          ),
        )
      : null,
  )
  draw()
  return { title: 'Media library', node }
}
