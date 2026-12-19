// Dashboard: site status, configuration warnings, recent enquiries and the
// latest publish runs.
import { h, formatDate, truncate } from '../dom.js'
import { statusBadge } from '../ui.js'

function stat(value, label, extra = '') {
  return h(
    'div',
    { class: `stat${extra}` },
    h('span', { class: 'stat__num' }, String(value)),
    h('span', { class: 'stat__label' }, label),
  )
}

function configNotices(flags) {
  const out = []
  const missing = []
  if (String(flags.siteUrl || '').trim() === '')
    missing.push('SITE_URL is not set, so canonical links, the sitemap and password-reset links cannot be built.')
  if (!flags.deployHookConfigured)
    missing.push('VERCEL_DEPLOY_HOOK_URL is not set, so “Publish website” cannot trigger a new build.')
  if (!flags.webhookConfigured)
    missing.push(
      'VERCEL_WEBHOOK_SECRET is not set, so deployment results cannot be confirmed and publish runs stay queued.',
    )
  if (missing.length) {
    out.push(
      h(
        'div',
        { class: 'notice notice--bad' },
        h(
          'div',
          null,
          h('strong', null, 'Publishing is not fully configured.'),
          h(
            'ul',
            null,
            missing.map((m) => h('li', null, m)),
          ),
        ),
      ),
    )
  }
  if (!flags.emailConfigured) {
    out.push(
      h(
        'div',
        { class: 'notice notice--warn' },
        h(
          'div',
          null,
          h('strong', null, 'Enquiry emails are not being sent yet.'),
          h(
            'span',
            null,
            ' Enquiries are still saved and appear below; each one is marked “Email not set up”. Missing: ',
          ),
          h('span', { class: 'mono' }, (flags.emailMissing || []).join('; ') || 'unknown'),
          h('span', null, '.'),
        ),
      ),
    )
  }
  return out
}

export function dashboardView(ctx) {
  const { state } = ctx
  const { projects, services, media, enquiries, runs, retirements, flags, user } = state
  const newCount = enquiries.filter((e) => e.status === 'new').length
  const pendingCleanup = retirements.filter((r) => r.status === 'pending').length
  const publishedProjects = projects.filter((p) => p.status === 'published').length
  const draftProjects = projects.length - publishedProjects
  const draftServices = services.filter((s) => s.status !== 'published').length
  const latestRun = runs[0] || null

  const node = h(
    'div',
    { class: 'view' },
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h2', { style: 'font-size:24px' }, `Welcome back${user?.email ? `, ${user.email.split('@')[0]}` : ''}.`),
        h(
          'p',
          null,
          'Everything here is private to the studio. Edit content on the left, then publish when you are ready for it to go live.',
        ),
      ),
      h(
        'div',
        { class: 'view__actions' },
        h('button', { type: 'button', class: 'btn', onclick: () => ctx.navigate('#/pages/homepage') }, 'Edit homepage'),
        h(
          'button',
          { type: 'button', class: 'btn btn--primary', onclick: () => ctx.navigate('#/publish') },
          'Publish website',
        ),
      ),
    ),
    configNotices(flags),
    h(
      'div',
      { class: 'grid grid--stats' },
      stat(`${publishedProjects}`, `Published projects${draftProjects ? ` · ${draftProjects} draft` : ''}`),
      stat(`${services.length}`, `Services${draftServices ? ` · ${draftServices} draft` : ''}`),
      stat(`${media.length}`, 'Media items in the library'),
      stat(`${newCount}`, 'New enquiries', newCount ? '' : ''),
      stat(`${pendingCleanup}`, 'Files pending cleanup'),
      h(
        'div',
        { class: 'stat' },
        h('span', { class: 'stat__label' }, 'Latest publish'),
        latestRun ? statusBadge(latestRun.status) : h('span', { class: 'muted' }, 'None yet'),
        h(
          'span',
          { class: 'stat__label' },
          latestRun
            ? `${formatDate(latestRun.created_at)} · ${latestRun.triggered_by || 'unknown'}`
            : 'Tap “Publish website” when ready.',
        ),
      ),
    ),
    h(
      'section',
      { class: 'card' },
      h(
        'div',
        { class: 'card__head' },
        h('h3', { class: 'card__title' }, 'Recent enquiries'),
        h(
          'button',
          { type: 'button', class: 'btn btn--small', onclick: () => ctx.navigate('#/enquiries') },
          `All enquiries (${enquiries.length})`,
        ),
      ),
      enquiries.length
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
                  h('th', null, 'From'),
                  h('th', null, 'Service'),
                  h('th', null, 'Received'),
                  h('th', null, 'Status'),
                  h('th', null, 'Email'),
                ),
              ),
              h(
                'tbody',
                null,
                enquiries
                  .slice(0, 5)
                  .map((e) =>
                    h(
                      'tr',
                      { class: e.status === 'new' ? 'is-new' : null },
                      h('td', null, h('strong', null, e.name), h('br'), h('span', { class: 'muted small' }, e.email)),
                      h('td', null, truncate(ctx.serviceTitle(e.service_slug), 34)),
                      h('td', { class: 'num' }, formatDate(e.created_at)),
                      h('td', null, statusBadge(e.status)),
                      h('td', null, statusBadge(e.notification_status)),
                    ),
                  ),
              ),
            ),
          )
        : h('p', { class: 'empty' }, 'No enquiries yet. Messages sent through the contact form will appear here.'),
    ),
    h(
      'section',
      { class: 'card' },
      h(
        'div',
        { class: 'card__head' },
        h('h3', { class: 'card__title' }, 'Recent publishes'),
        h(
          'button',
          { type: 'button', class: 'btn btn--small', onclick: () => ctx.navigate('#/publish') },
          'Publishing',
        ),
      ),
      runs.length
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
                  h('th', null, 'Requested'),
                  h('th', null, 'By'),
                  h('th', null, 'State'),
                  h('th', null, 'Detail'),
                ),
              ),
              h(
                'tbody',
                null,
                runs
                  .slice(0, 4)
                  .map((r) =>
                    h(
                      'tr',
                      null,
                      h('td', { class: 'num' }, formatDate(r.created_at)),
                      h('td', null, r.triggered_by || '—'),
                      h('td', null, statusBadge(r.status)),
                      h('td', null, truncate(r.detail || '', 90)),
                    ),
                  ),
              ),
            ),
          )
        : h(
            'p',
            { class: 'empty' },
            'No publishes yet. The website stays on its last deployed version until a publish succeeds.',
          ),
    ),
  )
  return { title: 'Dashboard', node }
}
