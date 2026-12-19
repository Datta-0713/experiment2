// Enquiries: read contact-form submissions stored in Supabase, track whether
// they have been read or replied to, see the email-notification result and
// delete old ones.
import { h, formatDate } from '../dom.js'
import { confirmDialog, errorDialog, statusBadge } from '../ui.js'

export function enquiriesView(ctx) {
  let filter = 'all'
  let openId = ''
  const listHost = h('div', { class: 'stack' })
  const tabsHost = h('div', { class: 'row' })

  const enquiries = () =>
    ctx.state.enquiries.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))

  const update = async (row, status) => {
    try {
      const res = await ctx.api('enquiry-update', { id: row.id, status })
      row.status = status
      if (status === 'read') row.read_at = new Date().toISOString()
      if (status === 'replied') row.replied_at = new Date().toISOString()
      if (res.ok) draw()
    } catch (err) {
      await ctx.fail(err)
    }
  }

  const remove = async (row) => {
    const ok = await confirmDialog({
      title: 'Delete this enquiry?',
      message: [
        `From ${row.name} (${row.email}) received ${formatDate(row.created_at)}.`,
        'The enquiry and its message are permanently removed from the database.',
      ],
      confirmLabel: 'Delete enquiry',
      danger: true,
    })
    if (!ok) return
    try {
      const res = await ctx.api('enquiry-delete', { id: row.id })
      ctx.state.enquiries = ctx.state.enquiries.filter((e) => e.id !== row.id)
      if (openId === row.id) openId = ''
      ctx.toast(res.ok ? 'Enquiry deleted.' : 'Enquiry deleted.', 'success')
      draw()
    } catch (err) {
      await errorDialog(err, 'The enquiry could not be deleted')
    }
  }

  const open = (row) => {
    openId = openId === row.id ? '' : row.id
    draw()
    // First time an enquiry is opened it is marked as read.
    if (openId === row.id && row.status === 'new') update(row, 'read')
  }

  const detailRow = (row) =>
    h(
      'tr',
      { class: 'is-open' },
      h(
        'td',
        { colSpan: 6 },
        h(
          'div',
          { class: 'stack' },
          h('p', { class: 'pre', style: 'font-size:15px;color:var(--cream)' }, row.message),
          h(
            'div',
            { class: 'row' },
            h(
              'a',
              {
                class: 'btn btn--small btn--cream',
                href: `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent('Re: your enquiry to Form & Field')}`,
              },
              'Reply by email',
            ),
            h('button', { type: 'button', class: 'btn btn--small', onclick: () => update(row, 'read') }, 'Mark read'),
            h(
              'button',
              { type: 'button', class: 'btn btn--small', onclick: () => update(row, 'replied') },
              'Mark replied',
            ),
            h('button', { type: 'button', class: 'btn btn--small', onclick: () => update(row, 'new') }, 'Mark new'),
            h('button', { type: 'button', class: 'btn btn--small btn--danger', onclick: () => remove(row) }, 'Delete'),
          ),
          row.notification_status !== 'sent'
            ? h(
                'p',
                { class: 'field__hint' },
                row.notification_status === 'not_configured'
                  ? 'No email notification was sent because email is not configured (or the studio inbox in Site settings is still a placeholder). The enquiry itself is saved here.'
                  : `The email notification failed${row.notification_error ? `: ${row.notification_error}` : '.'} The enquiry is still saved here.`,
              )
            : h('p', { class: 'field__hint' }, 'A notification email was sent to the studio inbox.'),
        ),
      ),
    )

  const draw = () => {
    // Tabs with counts
    const all = enquiries()
    const counts = {
      all: all.length,
      new: all.filter((e) => e.status === 'new').length,
      read: all.filter((e) => e.status === 'read').length,
      replied: all.filter((e) => e.status === 'replied').length,
    }
    for (const tab of tabsHost.querySelectorAll('button')) {
      const active = tab.dataset.filter === filter
      tab.className = `btn btn--small${active ? ' btn--cream' : ''}`
      tab.setAttribute('aria-pressed', String(active))
      tab.textContent = `${tab.dataset.label} (${counts[tab.dataset.filter]})`
    }
    const items = filter === 'all' ? all : all.filter((e) => e.status === filter)
    for (const el of listHost.querySelectorAll('[data-fill]')) el.remove()
    if (!items.length) {
      listHost.appendChild(
        h(
          'p',
          { class: 'empty', dataset: { fill: '1' } },
          all.length
            ? 'No enquiries with this status.'
            : 'No enquiries yet. Messages sent through the contact form will appear here.',
        ),
      )
      return
    }
    for (const row of items) {
      const openRow = openId === row.id
      listHost.appendChild(
        h(
          'div',
          { class: 'table-wrap', dataset: { fill: '1' } },
          h(
            'table',
            { class: 'table' },
            h(
              'tbody',
              null,
              h(
                'tr',
                { class: row.status === 'new' ? 'is-new' : null },
                h('td', { class: 'num' }, formatDate(row.created_at)),
                h(
                  'td',
                  null,
                  h('strong', null, row.name),
                  h('br'),
                  h('span', { class: 'muted small' }, row.email),
                  row.company ? h('span', { class: 'muted small' }, ` · ${row.company}`) : null,
                ),
                h('td', null, ctx.serviceTitle(row.service_slug)),
                h('td', null, statusBadge(row.status)),
                h('td', null, statusBadge(row.notification_status)),
                h(
                  'td',
                  { class: 'actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'btn btn--small',
                      'aria-expanded': String(openRow),
                      onclick: () => open(row),
                    },
                    openRow ? 'Hide' : 'Read',
                  ),
                  h(
                    'button',
                    { type: 'button', class: 'btn btn--small btn--danger', onclick: () => remove(row) },
                    'Delete',
                  ),
                ),
              ),
              openRow ? detailRow(row) : null,
            ),
          ),
        ),
      )
    }
  }

  for (const [value, label] of [
    ['all', 'All'],
    ['new', 'New'],
    ['read', 'Read'],
    ['replied', 'Replied'],
  ]) {
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'btn btn--small',
        dataset: { filter: value, label },
        onclick: () => {
          filter = value
          draw()
        },
      },
      label,
    )
    tabsHost.appendChild(btn)
  }

  const node = h(
    'div',
    { class: 'view' },
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h2', { style: 'font-size:22px' }, 'Enquiries'),
        h(
          'p',
          null,
          'Messages from the contact form. They are saved here first; the email notification is a separate step, so nothing is lost if email is unavailable.',
        ),
      ),
      h(
        'div',
        { class: 'view__actions' },
        h(
          'button',
          { type: 'button', class: 'btn', onclick: () => ctx.refreshAll().then(() => ctx.reload()) },
          'Refresh',
        ),
      ),
    ),
    tabsHost,
    listHost,
  )
  draw()
  return { title: 'Enquiries', node }
}
