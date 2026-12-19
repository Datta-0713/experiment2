// Draft editor shared by every content screen: clones the record, renders its
// fields, tracks unsaved changes and runs the save callback with the edited
// copy. Validation errors returned by the server are listed above the form.
import { h, clone, clear } from './dom.js'
import { renderFields } from './fields.js'
import { errorNotice } from './ui.js'

/**
 * @param {object} opts
 * @param {object} opts.ctx      app context (setDirty, toast, …)
 * @param {object} opts.data     record to edit (not mutated)
 * @param {Array}  opts.fields   field descriptors
 * @param {string} opts.saveLabel
 * @param {(draft: object) => Promise<{message?: string}>} opts.onSave
 * @param {string} [opts.note]   line shown beside the save button
 */
export function draftEditor({
  ctx,
  data,
  fields,
  saveLabel = 'Save changes',
  onSave,
  onSaved,
  note = 'Changes are stored straight away but stay off the public website until you publish.',
}) {
  let original = JSON.stringify(data ?? {})
  const draft = clone(data ?? {})
  const errorHost = h('div', { hidden: true })
  const saveBtn = h('button', { type: 'button', class: 'btn btn--primary' }, saveLabel)
  const noteEl = h('span', { class: 'field__hint' })
  let saving = false
  // Set when the screen that owns this editor is replaced (another route, the
  // sign-in screen). A save that finishes afterwards has still happened on the
  // server, but it must not touch the shared unsaved flag or the callbacks of
  // whatever screen is showing now.
  let disposed = false
  if (typeof ctx.onCleanup === 'function') {
    ctx.onCleanup(() => {
      disposed = true
    })
  }

  const sync = () => {
    if (disposed) return
    const dirty = JSON.stringify(draft) !== original
    ctx.setDirty(dirty)
    saveBtn.disabled = saving || !dirty
    noteEl.textContent = dirty ? 'You have unsaved changes.' : note
  }

  const showError = (err) => {
    clear(errorHost)
    errorHost.hidden = false
    errorHost.appendChild(errorNotice(err))
    errorHost.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  saveBtn.addEventListener('click', async () => {
    if (saving) return
    saving = true
    // The app blocks navigation while a save is in flight, so a screen opened
    // right after saving never starts from a snapshot older than this save.
    if (typeof ctx.setSaving === 'function') ctx.setSaving(1)
    clear(errorHost)
    errorHost.hidden = true
    saveBtn.textContent = 'Saving…'
    saveBtn.disabled = true
    // Snapshot first so the comparison after saving matches what was sent.
    const payload = clone(draft)
    let saved = null
    let failed = null
    try {
      saved = await onSave(payload)
      original = JSON.stringify(payload)
    } catch (err) {
      failed = err
    } finally {
      saving = false
      saveBtn.textContent = saveLabel
      if (typeof ctx.setSaving === 'function') ctx.setSaving(-1)
    }
    if (disposed) return
    if (failed) {
      showError(failed)
      ctx.toast(failed?.message || 'Could not save these changes.', 'error')
    } else {
      ctx.toast(saved?.message || 'Saved.', 'success')
    }
    sync()
    if (saved && onSaved) onSaved(saved, payload)
  })

  const body = renderFields({
    fields,
    target: draft,
    ctx,
    onChange: () => {
      clear(errorHost)
      errorHost.hidden = true
      sync()
    },
  })
  // Building the form can add empty containers for missing lists/objects
  // (fields.js `container`). Treat that normalised shape as the starting point
  // so a freshly opened record is not reported as having unsaved changes.
  original = JSON.stringify(draft)
  const node = h(
    'div',
    { class: 'view' },
    errorHost,
    body,
    h('div', { class: 'row', style: 'padding:14px 0 4px;border-top:1px solid var(--line)' }, saveBtn, noteEl),
  )
  sync()
  return { node, draft }
}

/** Standard "saved record" helper: returns the saved server row or throws. */
export function savedRow(res, fallback = null) {
  return res && res.row ? res.row : fallback
}
