// Projects and services: list screens with ordering / publish / delete, and
// the full entry editor. Both tables share the same shape (slug, status,
// sort_order, data) so one module drives both.
import { h, clone, formatDate, truncate } from '../dom.js'
import { PROJECT_FIELDS, SERVICE_FIELDS } from '../schema.js'
import { draftEditor } from '../editor.js'
import { confirmDialog, errorDialog, statusBadge } from '../ui.js'

const KINDS = {
  projects: {
    singular: 'project',
    plural: 'Projects',
    newLabel: '+ New project',
    save: 'save-project',
    reorder: 'reorder-projects',
    remove: 'delete-project',
    removeAction: 'delete-project',
    fields: PROJECT_FIELDS,
    live: (slug) => `/work/${slug}/`,
    hint: 'The work archive. Order here sets the order on /work/ and in the work menu. Drafts stay off the public site.',
    blank: (ctx) => ({
      title: '',
      brand: '',
      year: String(new Date().getFullYear()),
      category: (ctx.categories.find((c) => c.slug !== 'all') || {}).slug || 'key-art',
      services: [''],
      location: '',
      accent: '',
      cover: '',
      hero: [],
      gallery: [],
      summary: '',
      statement: '',
      copy: [''],
      social: '',
      stats: [['01', 'Planning']],
      epk: false,
      epkVideo: null,
      socialVideo: '',
    }),
  },
  services: {
    singular: 'service',
    plural: 'Services',
    newLabel: '+ New service',
    save: 'save-service',
    reorder: 'reorder-services',
    remove: 'delete-service',
    removeAction: 'delete-service',
    fields: SERVICE_FIELDS,
    live: (slug) => `/services/${slug}/`,
    hint: 'The eight services listed on /services/ and in the menus. Slugs stay stable so existing links keep working.',
    blank: () => ({
      title: '',
      hand: '',
      short: '',
      description: '',
      statement: '',
      copy: [''],
      image: '',
      hero: '',
      deliverables: ['', '', ''],
      tags: [''],
      meta: {
        typical: 'Planned around the brief',
        team: 'Small, flexible crew',
        delivery: 'Web, social and print formats',
      },
      featured: [],
    }),
  },
}

export const entryKind = (kind) => KINDS[kind]

// --------------------------------------------------------------- list view --

export function entriesListView(ctx, kind) {
  const def = KINDS[kind]
  const list = ctx.state[kind].slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))

  const move = async (index, delta) => {
    const to = index + delta
    if (to < 0 || to >= list.length) return
    const ids = list.map((r) => r.id)
    ;[ids[index], ids[to]] = [ids[to], ids[index]]
    try {
      const res = await ctx.api(def.reorder, { ids })
      const byId = new Map(list.map((r) => [r.id, r]))
      ctx.state[kind] = ids.map((id, i) => ({ ...byId.get(id), sort_order: i + 1 }))
      ctx.toast(res.message || 'Order saved.', 'success')
      ctx.reload()
    } catch (err) {
      await ctx.fail(err)
    }
  }

  const toggle = async (row) => {
    const next = row.status === 'published' ? 'draft' : 'published'
    try {
      const res = await ctx.api(def.save, { id: row.id, slug: row.slug, status: next, data: row.data })
      Object.assign(row, res.row || { status: next })
      ctx.toast(res.message || 'Saved.', 'success')
      ctx.reload()
    } catch (err) {
      await ctx.fail(err)
    }
  }

  const remove = async (row) => {
    const title = row.data?.title || row.slug
    const ok = await confirmDialog({
      title: `Delete “${title}”?`,
      message: [
        `The ${def.singular} and its page /${kind === 'projects' ? 'work' : 'services'}/${row.slug}/ will be removed from the website the next time you publish.`,
        'This cannot be undone from the CMS.',
      ],
      confirmLabel: `Delete ${def.singular}`,
      danger: true,
    })
    if (!ok) return
    try {
      const res = await ctx.api(def.remove, { id: row.id })
      ctx.state[kind] = ctx.state[kind].filter((r) => r.id !== row.id)
      ctx.toast(res.message || 'Deleted.', 'success')
      ctx.reload()
    } catch (err) {
      await ctx.fail(err)
    }
  }

  const rows = list.map((row, i) =>
    h(
      'tr',
      null,
      h('td', { class: 'num' }, String(i + 1).padStart(2, '0')),
      h(
        'td',
        null,
        h('strong', null, row.data?.title || 'Untitled'),
        h('br'),
        h('span', { class: 'muted small mono' }, `/${kind === 'projects' ? 'work' : 'services'}/${row.slug}/`),
      ),
      h('td', null, statusBadge(row.status)),
      h('td', { class: 'num' }, formatDate(row.updated_at, { time: false })),
      h(
        'td',
        { class: 'actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--icon',
            title: 'Move up',
            'aria-label': `Move ${row.slug} up`,
            disabled: i === 0,
            onclick: () => move(i, -1),
          },
          '↑',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--icon',
            title: 'Move down',
            'aria-label': `Move ${row.slug} down`,
            disabled: i === list.length - 1,
            onclick: () => move(i, 1),
          },
          '↓',
        ),
        h(
          'button',
          { type: 'button', class: 'btn btn--small', onclick: () => toggle(row) },
          row.status === 'published' ? 'Move to draft' : 'Publish entry',
        ),
        h(
          'button',
          { type: 'button', class: 'btn btn--small btn--cream', onclick: () => ctx.navigate(`#/${kind}/${row.id}`) },
          'Edit',
        ),
        h('button', { type: 'button', class: 'btn btn--small btn--danger', onclick: () => remove(row) }, 'Delete'),
      ),
    ),
  )

  const node = h(
    'div',
    { class: 'view' },
    h(
      'div',
      { class: 'view__head' },
      h('div', null, h('h2', { style: 'font-size:22px' }, def.plural), h('p', null, def.hint)),
      h(
        'div',
        { class: 'view__actions' },
        h(
          'button',
          { type: 'button', class: 'btn btn--primary', onclick: () => ctx.navigate(`#/${kind}/new`) },
          def.newLabel,
        ),
      ),
    ),
    list.length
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
                h('th', null, 'Order'),
                h('th', null, 'Entry'),
                h('th', null, 'Status'),
                h('th', null, 'Updated'),
                h('th', null, ''),
              ),
            ),
            h('tbody', null, rows),
          ),
        )
      : h('p', { class: 'empty' }, `No ${kind} yet. Use “${def.newLabel}” to add one.`),
    h(
      'p',
      { class: 'field__hint' },
      'Moving to draft or deleting an entry that published pages still link to is blocked until those references are updated.',
    ),
  )
  return { title: def.plural, node }
}

// ------------------------------------------------------------- editor view --

export function entryEditorView(ctx, kind, id) {
  const def = KINDS[kind]
  const isNew = !id || id === 'new'
  const row = isNew ? null : ctx.state[kind].find((r) => r.id === id)
  const backBtn = h(
    'button',
    { type: 'button', class: 'btn btn--ghost', onclick: () => ctx.navigate(`#/${kind}`) },
    `← All ${kind}`,
  )

  if (!isNew && !row) {
    return {
      title: def.singular[0].toUpperCase() + def.singular.slice(1),
      node: h(
        'div',
        { class: 'view' },
        backBtn,
        h('p', { class: 'empty' }, 'That entry no longer exists. It may have been deleted in another tab.'),
      ),
    }
  }

  const initial = row
    ? { slug: row.slug, status: row.status, data: clone(row.data) }
    : { slug: '', status: 'draft', data: def.blank(ctx) }

  const metaGroup = {
    type: 'group',
    label: isNew ? `New ${def.singular}` : 'Entry',
    hint: `The slug is the last part of the page address: ${def.live('<slug>')}. Use lowercase letters, numbers and single hyphens.`,
    fields: [
      {
        type: 'text',
        key: 'slug',
        label: 'URL slug',
        required: true,
        half: true,
        placeholder: kind === 'projects' ? 'new-project' : 'new-service',
        max: 80,
      },
      {
        type: 'select',
        key: 'status',
        label: 'Visibility',
        half: true,
        options: [
          { value: 'draft', label: 'Draft — off the public site' },
          { value: 'published', label: 'Published — included in the next publish' },
        ],
      },
    ],
  }
  const fields = [metaGroup, ...def.fields.map((g) => (g.type === 'group' ? { ...g, prefix: 'data' } : g))]

  const deleteBtn = row
    ? h(
        'button',
        {
          type: 'button',
          class: 'btn btn--danger',
          onclick: async () => {
            const ok = await confirmDialog({
              title: `Delete “${row.data?.title || row.slug}”?`,
              message: [
                `The ${def.singular} and its page ${def.live(row.slug)} will be removed from the website the next time you publish.`,
                'This cannot be undone from the CMS.',
              ],
              confirmLabel: `Delete ${def.singular}`,
              danger: true,
            })
            if (!ok) return
            try {
              const res = await ctx.api(def.remove, { id: row.id })
              ctx.state[kind] = ctx.state[kind].filter((r) => r.id !== row.id)
              ctx.toast(res.message || 'Deleted.', 'success')
              ctx.navigate(`#/${kind}`)
            } catch (err) {
              await errorDialog(err, `The ${def.singular} could not be deleted`)
            }
          },
        },
        `Delete ${def.singular}`,
      )
    : null

  const head = h(
    'div',
    { class: 'view__head' },
    h(
      'div',
      null,
      h(
        'div',
        { class: 'row' },
        backBtn,
        h('h2', { style: 'font-size:22px' }, isNew ? `New ${def.singular}` : truncate(row.data?.title || row.slug, 60)),
      ),
      h(
        'p',
        null,
        isNew ? `Fill in the content and save. It starts as a draft until you switch it to published.` : def.hint,
      ),
    ),
    h(
      'div',
      { class: 'view__actions' },
      row && row.status === 'published' && row.slug
        ? h('a', { class: 'btn', href: def.live(row.slug), target: '_blank', rel: 'noopener' }, 'Open page ↗')
        : null,
      deleteBtn,
    ),
  )

  const editor = draftEditor({
    ctx,
    data: initial,
    fields,
    saveLabel: isNew ? `Create ${def.singular}` : 'Save changes',
    onSave: async (draft) => {
      const payload = {
        id: row?.id,
        slug: String(draft.slug || '')
          .trim()
          .toLowerCase(),
        status: draft.status === 'published' ? 'published' : 'draft',
        data: draft.data,
      }
      const res = await ctx.api(def.save, payload)
      const saved = res.row
      if (saved?.id) {
        const list = ctx.state[kind]
        const index = list.findIndex((r) => r.id === saved.id)
        if (index >= 0) list[index] = saved
        else list.push(saved)
        list.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      }
      return res
    },
    onSaved: (res) => {
      if (isNew && res.row?.id) ctx.navigate(`#/${kind}/${res.row.id}`)
    },
  })

  return {
    title: isNew ? `New ${def.singular}` : truncate(row.data?.title || row.slug, 40),
    node: h('div', { class: 'view' }, head, editor.node),
  }
}
