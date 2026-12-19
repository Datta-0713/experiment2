// Publish screen. "Publish website" records a queued run and calls the Vercel
// Deploy Hook through /api/publish. The run only turns into building →
// succeeded / failed when a signed Vercel deployment webhook reports back, so
// a button press is never shown as a successful publish.
import { h, formatDate } from '../dom.js'
import { requestPublish, cancelPublish } from '../api.js'
import { confirmDialog, statusBadge } from '../ui.js'

const OPEN = ['queued', 'building']
// Mirrors STALE_BUILDING_MS in api/publish.js: a build whose webhook outcome
// never arrives can be closed from here once it has been silent this long.
const STALE_BUILDING_MS = 60 * 60 * 1000

function isStaleBuild(run) {
  if (run?.status !== 'building') return false
  const updated = Date.parse(run.updated_at || run.created_at || '')
  return Number.isFinite(updated) && Date.now() - updated > STALE_BUILDING_MS
}

export function publishView(ctx) {
  const { runs, retirements, flags } = ctx.state
  const latest = runs[0] || null
  const inProgress = runs.some((r) => OPEN.includes(r.status))
  const pending = retirements.filter((r) => r.status === 'pending')
  // A publish can only be confirmed through the signed deployment webhook, so
  // both the Deploy Hook and the webhook secret must be configured.
  const canPublish = Boolean(flags.deployHookConfigured && flags.webhookConfigured)
  const setup = []
  if (!String(flags.siteUrl || '').trim())
    setup.push(
      'SITE_URL — needed so the build knows the public address for canonical links, the sitemap and robots.txt.',
    )
  if (!flags.deployHookConfigured) setup.push('VERCEL_DEPLOY_HOOK_URL — the Deploy Hook the publish button calls.')
  if (!flags.webhookConfigured)
    setup.push(
      'VERCEL_WEBHOOK_SECRET — lets this screen confirm when a build has succeeded or failed, and release old media for cleanup.',
    )

  const publishBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--primary',
      disabled: inProgress || !canPublish,
      style: 'min-height:46px;padding:12px 24px;font-size:15px',
    },
    inProgress ? 'Publish in progress…' : 'Publish website',
  )

  publishBtn.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Publish the website now?',
      message: [
        'Vercel will rebuild the public pages using the latest saved content and the published projects and services.',
        'The current live site stays online until the new build finishes. You can keep editing while it builds.',
      ],
      confirmLabel: 'Publish website',
    })
    if (!ok) return
    publishBtn.disabled = true
    publishBtn.textContent = 'Requesting build…'
    try {
      const res = await requestPublish()
      ctx.toast(res.message || 'Publish requested. Vercel is starting a new build.', 'success')
    } catch (error) {
      ctx.toast(error.message || 'The publish request failed.', 'error')
      if (error.code === 'unauthenticated') return
    }
    // Re-read the runs first: whatever the request's outcome, the newest run
    // and its detail must be visible in the "Latest publish" card below.
    try {
      await ctx.refreshAll()
    } catch {
      // Keep showing the state we have; the toast already carried the error.
    }
    ctx.reload()
  })

  const cancelBtn = h('button', { type: 'button', class: 'btn btn--small', style: 'margin-top:10px' }, 'Cancel request')
  cancelBtn.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Cancel this publish request?',
      message: [
        'Use this only if Vercel never started a build for the request, or stopped reporting on it.',
        'If Vercel already received it, the build may still finish, but this screen will stop tracking it and old media files stay queued for cleanup.',
      ],
      confirmLabel: 'Cancel request',
      danger: true,
    })
    if (!ok) return
    cancelBtn.disabled = true
    cancelBtn.textContent = 'Cancelling…'
    try {
      // The server only closes the run this confirmation was shown for.
      const res = await cancelPublish(latest?.id || '')
      ctx.toast(res.message || 'Publish request cancelled.', 'success')
      await ctx.refreshAll()
    } catch (error) {
      ctx.toast(error.message || 'The publish request could not be cancelled.', 'error')
    }
    ctx.reload()
  })

  const latestCard = latest
    ? h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'card__head' },
          h('h3', { class: 'card__title' }, 'Latest publish'),
          statusBadge(latest.status),
        ),
        h(
          'div',
          { class: 'stack' },
          h('p', { class: 'pre' }, latest.detail || '—'),
          h(
            'p',
            { class: 'field__hint' },
            `Requested ${formatDate(latest.created_at)} by ${latest.triggered_by || 'unknown'}${latest.completed_at ? ` · finished ${formatDate(latest.completed_at)}` : ''}`,
          ),
        ),
        latest.status === 'queued'
          ? h(
              'div',
              null,
              h(
                'p',
                { class: 'notice notice--warn' },
                'Waiting for Vercel to pick up the build. If this stays queued, cancel the request and try again — or check that the Deploy Hook is valid and that the deployment webhook is configured for the deployment.created, deployment.promoted, deployment.error and deployment.canceled events.',
              ),
              cancelBtn,
            )
          : latest.status === 'building'
            ? isStaleBuild(latest)
              ? h(
                  'div',
                  null,
                  h(
                    'p',
                    { class: 'notice notice--warn' },
                    'Vercel has not reported the outcome of this deployment for over an hour. If the webhook was missed, cancel this run so you can publish again — old media stays queued because the live state was not confirmed. Check that the deployment webhook is configured for the deployment.promoted, deployment.error and deployment.canceled events.',
                  ),
                  cancelBtn,
                )
              : h(
                  'p',
                  { class: 'notice' },
                  'Vercel is building the new deployment (or has finished building and is promoting it to production). This page updates automatically when the deployment is promoted and live.',
                )
            : latest.status === 'succeeded'
              ? h(
                  'p',
                  { class: 'notice notice--ok' },
                  'The new deployment is live and the public pages now show the latest content. Old media files that are no longer used have been cleaned up where confirmed.',
                )
              : h(
                  'p',
                  { class: 'notice notice--bad' },
                  'The last build did not succeed. The previous deployment is still live, and replaced or deleted media files were kept so nothing on the live site breaks. Fix the issue, then publish again.',
                ),
        latest.deployment_url
          ? h(
              'div',
              { class: 'row' },
              h(
                'a',
                { class: 'btn btn--small', href: latest.deployment_url, target: '_blank', rel: 'noopener' },
                'Open deployment ↗',
              ),
            )
          : null,
      )
    : h('p', { class: 'empty' }, 'The website has not been published from the CMS yet.')

  const node = h(
    'div',
    { class: 'view' },
    h(
      'div',
      { class: 'view__head' },
      h(
        'div',
        null,
        h('h2', { style: 'font-size:22px' }, 'Publish website'),
        h(
          'p',
          null,
          'Saved changes stay private until a publish succeeds. Publishing triggers a fresh Vercel build that reads the published content from Supabase.',
        ),
      ),
    ),
    setup.length
      ? h(
          'div',
          { class: 'notice notice--bad' },
          h(
            'div',
            null,
            h('strong', null, 'Publishing needs a little setup first.'),
            h(
              'ul',
              null,
              setup.map((s) => h('li', null, s)),
            ),
          ),
        )
      : null,
    h(
      'section',
      { class: 'card' },
      h(
        'div',
        { class: 'row', style: 'justify-content:space-between;align-items:flex-start' },
        h(
          'div',
          { class: 'stack', style: 'max-width:60ch;gap:6px' },
          h('h3', { class: 'card__title' }, 'Ready to go live?'),
          h(
            'p',
            { class: 'field__hint' },
            'Pressing the button records a publish request, asks Vercel to rebuild the site and then waits for Vercel to confirm the result. A request alone is never reported as a successful publish.',
          ),
        ),
        publishBtn,
      ),
    ),
    latestCard,
    pending.length
      ? h(
          'section',
          { class: 'card' },
          h(
            'div',
            { class: 'card__head' },
            h(
              'h3',
              { class: 'card__title' },
              `${pending.length} old file${pending.length === 1 ? '' : 's'} waiting for cleanup`,
            ),
            h(
              'button',
              { type: 'button', class: 'btn btn--small', onclick: () => ctx.navigate('#/media') },
              'Open media library',
            ),
          ),
          h(
            'p',
            { class: 'field__hint' },
            'These replaced or deleted files stay in storage until a verified deployment webhook reports a successful build. If a build fails, they remain here.',
          ),
        )
      : null,
    h(
      'section',
      { class: 'card' },
      h('div', { class: 'card__head' }, h('h3', { class: 'card__title' }, 'Publish history')),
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
                  h('th', null, 'Finished'),
                ),
              ),
              h(
                'tbody',
                null,
                runs.map((r) =>
                  h(
                    'tr',
                    { class: r.id === latest?.id ? 'is-open' : null },
                    h('td', { class: 'num' }, formatDate(r.created_at)),
                    h('td', null, r.triggered_by || '—'),
                    h('td', null, statusBadge(r.status)),
                    h('td', null, r.detail || '—'),
                    h('td', { class: 'num' }, r.completed_at ? formatDate(r.completed_at) : '—'),
                  ),
                ),
              ),
            ),
          )
        : h('p', { class: 'empty' }, 'No publishes yet.'),
    ),
  )
  return { title: 'Publish', node }
}
