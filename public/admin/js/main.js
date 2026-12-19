// Studio CMS entry point: boots the admin session, renders the shell (sidebar,
// top bar, content), routes between screens, guards unsaved changes and polls
// for publish / webhook updates while a deployment is in progress.
import { h, clear } from './dom.js'
import { api, ApiError, beginSession, onUnauthorized } from './api.js'
import { createToaster, confirmDialog, errorDialog, pickMediaDialog } from './ui.js'
import { loginView, forgotView, resetView } from './login.js'
import { PAGE_ORDER, PAGE_VIEWS } from './schema.js'
import { dashboardView } from './views/dashboard.js'
import { pageView } from './views/pages.js'
import { settingsView } from './views/settings.js'
import { entriesListView, entryEditorView } from './views/entries.js'
import { mediaView } from './views/media.js'
import { enquiriesView } from './views/enquiries.js'
import { publishView } from './views/publish.js'

const root = document.getElementById('cms')
const toaster = createToaster()
const OPEN_RUN = ['queued', 'building']

let state = null
let mediaByKey = new Map()
let currentHash = '#/dashboard'
let renderToken = 0
let pollTimer = null
let resetToken = ''

// `saves` counts save / publish / upload requests currently in flight; while it
// is non-zero the app refuses to change screens so a new editor never opens
// from a snapshot that one of those requests is about to replace.
const app = { dirty: false, saves: 0, cleanups: [] }
const refs = { title: null, unsaved: null, content: null, nav: null, who: null, side: null, menu: null }
const MOBILE_NAV = '(max-width: 960px)'

// ------------------------------------------------------------------ context --

const ctx = {
  get state() {
    return state
  },
  get categories() {
    return state?.settings?.categories || []
  },
  api,
  navigate,
  reload: () => renderRoute(),
  toast: (message, tone) => toaster.show(message, tone),
  setDirty(value) {
    app.dirty = Boolean(value)
    updateDirty()
  },
  setSaving(delta) {
    app.saves = Math.max(0, app.saves + delta)
  },
  onCleanup(fn) {
    app.cleanups.push(fn)
  },
  async refreshAll() {
    await loadState()
    updateNav()
  },
  async fail(err) {
    if (err instanceof ApiError && (err.code === 'unauthenticated' || err.status === 401)) return
    if (err?.errors?.length) await errorDialog(err, 'That could not be saved')
    else toaster.show(err?.message || 'Something went wrong. Please try again.', 'error')
  },
  asset(key) {
    return (key && mediaByKey.get(key)) || null
  },
  assetPreview(asset) {
    if (!asset) return ''
    if (asset.kind === 'video') return ctx.asset(asset.meta?.posterKey)?.url || ''
    return asset.url || ''
  },
  pickMedia({ kind = 'photo', current = '', title = 'Choose media' } = {}) {
    return pickMediaDialog({ kind, current, title, media: state.media })
  },
  slugOptions(source) {
    const rows = (state[source] || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    return rows.map((r) => ({
      value: r.slug,
      label: `${r.data?.title || r.slug} — ${r.slug}${r.status === 'draft' ? ' (draft)' : ''}`,
    }))
  },
  serviceTitle(slug) {
    const row = (state.services || []).find((s) => s.slug === slug)
    if (row) return row.data?.title || slug
    const labels = state.pages?.contact?.form?.fields?.service || {}
    if (slug === 'studio-hire') return labels.studioHire || 'Studio hire'
    if (slug === 'not-sure') return labels.notSure || 'Not sure yet'
    return slug || '—'
  },
}

// --------------------------------------------------------------- auth flows --

function showAuth(mode = 'login', notice = '') {
  // Any request still in flight belongs to the session that just ended.
  beginSession()
  clearInterval(pollTimer)
  pollTimer = null
  app.dirty = false
  app.saves = 0
  for (const fn of app.cleanups.splice(0)) {
    try {
      fn()
    } catch {
      /* cleanup is best effort */
    }
  }
  clear(root)
  root.dataset.state = 'auth'
  root.className = 'cms cms--auth'
  document.title = 'Sign in — Form & Field CMS'
  if (mode === 'forgot') root.appendChild(forgotView())
  else if (mode === 'reset')
    root.appendChild(
      resetView({
        accessToken: resetToken,
        onDone: () => showAuth('login', 'Password updated. Sign in with your new password.'),
      }),
    )
  else root.appendChild(loginView({ notice, onSignedIn: enterApp }))
}

document.addEventListener('cms:auth-view', (event) => {
  const mode = event.detail?.mode === 'forgot' ? 'forgot' : 'login'
  showAuth(mode)
})

onUnauthorized(() => {
  if (state) {
    state = null
    showAuth(
      'login',
      'Your session has ended. Please sign in again — any unsaved changes on this screen were not kept.',
    )
  }
})

// ------------------------------------------------------------------- state --

async function loadState() {
  const res = await api('bootstrap')
  state = res.state
  mediaByKey = new Map((state.media || []).map((m) => [m.key, m]))
}

async function enterApp() {
  // A new signed-in session: late 401s from an earlier one are now ignored.
  beginSession()
  try {
    await loadState()
  } catch (err) {
    if (err instanceof ApiError && err.code === 'unauthenticated') {
      showAuth('login', 'This account does not have access to the CMS.')
    } else {
      showAuth('login', err?.message || 'The CMS could not load. Please try again.')
    }
    return
  }
  if (!location.hash.startsWith('#/')) {
    history.replaceState(null, '', `${location.pathname}${location.search}#/dashboard`)
  }
  renderShell()
  await renderRoute()
  schedulePoll()
}

// ------------------------------------------------------------------- shell --

const NAV = [
  { group: 'Overview', items: [{ hash: '#/dashboard', label: 'Dashboard' }] },
  { group: 'Pages', items: PAGE_ORDER.map((page) => ({ hash: `#/pages/${page}`, label: PAGE_VIEWS[page].title })) },
  {
    group: 'Work',
    items: [
      { hash: '#/projects', label: 'Projects' },
      { hash: '#/services', label: 'Services' },
      { hash: '#/media', label: 'Media library' },
    ],
  },
  {
    group: 'Studio',
    items: [
      { hash: '#/enquiries', label: 'Enquiries' },
      { hash: '#/settings', label: 'Site settings' },
      { hash: '#/navigation', label: 'Navigation & footer' },
      { hash: '#/seo', label: 'SEO' },
    ],
  },
  { group: 'Publish', items: [{ hash: '#/publish', label: 'Publish website' }] },
]

function renderShell() {
  clear(root)
  root.dataset.state = 'ready'
  root.className = 'cms'

  refs.title = h('h1', { class: 'topbar__title' }, 'Studio CMS')
  refs.unsaved = h('span', { class: 'unsaved', role: 'status', hidden: true }, 'Unsaved changes')
  const menuBtn = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--icon topbar__menu',
      'aria-label': 'Open navigation',
      'aria-controls': 'cms-side',
      'aria-expanded': 'false',
      onclick: () => toggleNav(true),
    },
    '☰',
  )
  refs.menu = menuBtn
  const topbar = h(
    'header',
    { class: 'topbar' },
    menuBtn,
    refs.title,
    refs.unsaved,
    h('button', { type: 'button', class: 'btn btn--small', onclick: () => navigate('#/publish') }, 'Publish'),
  )

  refs.nav = h('nav', { class: 'nav', 'aria-label': 'CMS sections' })
  refs.who = h('p', { class: 'side__who' })
  const signOut = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--small',
      onclick: async () => {
        if (app.saves > 0) {
          toaster.show('A save is still in progress. Try signing out once it finishes.', 'info')
          return
        }
        if (app.dirty) {
          const ok = await confirmDialog({
            title: 'Sign out with unsaved changes?',
            message: 'Changes on this screen have not been saved and will be lost.',
            confirmLabel: 'Sign out anyway',
            danger: true,
          })
          if (!ok) return
        }
        try {
          await api('logout')
        } catch (err) {
          // Only leave the screen when the server confirmed the session ended
          // (or it had already expired). A network failure must not look like
          // a successful sign-out while the cookies are still valid.
          if (!(err instanceof ApiError) || (err.status !== 401 && err.code !== 'unauthenticated')) {
            toaster.show(err?.message || 'Could not sign out. Check your connection and try again.', 'error')
            return
          }
        }
        state = null
        showAuth('login', 'You have been signed out.')
      },
    },
    'Sign out',
  )
  const side = h(
    'aside',
    { class: 'side', id: 'cms-side' },
    h(
      'a',
      {
        class: 'side__brand',
        href: '#/dashboard',
        onclick: (e) => {
          e.preventDefault()
          navigate('#/dashboard')
        },
      },
      'FORM & FIELD',
      h('small', null, 'Studio CMS'),
    ),
    refs.nav,
    h(
      'div',
      { class: 'side__foot' },
      h('a', { class: 'btn btn--small', href: '/', target: '_blank', rel: 'noopener' }, 'View website ↗'),
      refs.who,
      signOut,
    ),
  )
  const scrim = h('button', {
    type: 'button',
    class: 'scrim',
    'aria-label': 'Close navigation',
    tabindex: '-1',
    onclick: () => toggleNav(false),
  })
  refs.side = side
  refs.content = h('main', { class: 'content', id: 'cms-main', tabindex: '-1' })
  root.appendChild(side)
  root.appendChild(h('div', { class: 'main' }, topbar, refs.content))
  root.appendChild(scrim)
  refs.who.textContent = state.user?.email ? `Signed in as ${state.user.email}` : 'Signed in'
  toggleNav(false)
  updateNav()
}

// The drawer only exists below 960px (above that the sidebar is always shown).
// On narrow screens focus follows it: into the first link when it opens, back
// to the menu button when it closes, so keyboard users never lose their place.
function toggleNav(open) {
  const wasOpen = root.classList.contains('nav-open')
  root.classList.toggle('nav-open', Boolean(open))
  if (refs.menu) refs.menu.setAttribute('aria-expanded', open ? 'true' : 'false')
  if (!window.matchMedia(MOBILE_NAV).matches) return
  if (open && !wasOpen) {
    const first = refs.side?.querySelector('a, button')
    if (first) first.focus()
  } else if (!open && wasOpen && refs.menu) {
    refs.menu.focus()
  }
}

function updateNav() {
  if (!refs.nav || !state) return
  clear(refs.nav)
  const counts = {
    '#/enquiries': state.enquiries.filter((e) => e.status === 'new').length,
    '#/publish': state.runs.some((r) => OPEN_RUN.includes(r.status)) ? '•' : 0,
  }
  const active = activeHash()
  for (const section of NAV) {
    refs.nav.appendChild(h('span', { class: 'nav__group' }, section.group))
    for (const item of section.items) {
      const count = counts[item.hash]
      refs.nav.appendChild(
        h(
          'button',
          {
            type: 'button',
            class: 'nav__item',
            'aria-current': item.hash === active ? 'page' : null,
            onclick: () => navigate(item.hash),
          },
          h('span', null, item.label),
          count ? h('span', { class: 'nav__count' }, String(count)) : null,
        ),
      )
    }
  }
}

function activeHash() {
  const [a, b] = parseHash().parts
  if (!a || a === 'dashboard') return '#/dashboard'
  if (a === 'pages' && b) return `#/pages/${b}`
  if (['projects', 'services', 'media', 'enquiries', 'settings', 'navigation', 'seo', 'publish'].includes(a))
    return `#/${a}`
  return ''
}

function updateDirty() {
  if (refs.unsaved) refs.unsaved.hidden = !app.dirty
}

// ----------------------------------------------------------------- routing --

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '')
  const [pathPart, queryPart] = raw.split('?')
  let parts
  try {
    parts = pathPart.split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    // Malformed escapes fall back to the dashboard rather than throwing.
    parts = []
  }
  return { parts, query: new URLSearchParams(queryPart || '') }
}

async function navigate(hash) {
  toggleNav(false)
  if (app.saves > 0) {
    toaster.show('A save is still in progress. Try again in a moment.', 'info')
    return
  }
  if (hash === location.hash) {
    if (!app.dirty) await renderRoute()
    return
  }
  if (app.dirty) {
    const ok = await confirmDialog({
      title: 'Discard unsaved changes?',
      message: 'This screen has changes that have not been saved. Leaving now will lose them.',
      confirmLabel: 'Discard changes',
      cancelLabel: 'Stay here',
      danger: true,
    })
    if (!ok) return
    app.dirty = false
    updateDirty()
  }
  location.hash = hash
}

window.addEventListener('hashchange', async () => {
  if (!state) return
  if (app.saves > 0) {
    history.replaceState(null, '', `${location.pathname}${location.search}${currentHash}`)
    toaster.show('A save is still in progress. Try again once it finishes.', 'info')
    return
  }
  if (app.dirty) {
    const ok = await confirmDialog({
      title: 'Discard unsaved changes?',
      message: 'This screen has changes that have not been saved. Leaving now will lose them.',
      confirmLabel: 'Discard changes',
      cancelLabel: 'Stay here',
      danger: true,
    })
    if (!ok) {
      history.replaceState(null, '', `${location.pathname}${location.search}${currentHash}`)
      return
    }
    app.dirty = false
    updateDirty()
  }
  await renderRoute()
})

window.addEventListener('beforeunload', (event) => {
  if (!app.dirty) return
  event.preventDefault()
  event.returnValue = ''
})

function viewFor(parts) {
  const [a, b] = parts
  if (!a || a === 'dashboard') return dashboardView(ctx)
  if (a === 'pages' && b && PAGE_VIEWS[b]) return pageView(ctx, b)
  if (a === 'settings') return settingsView(ctx, 'settings')
  if (a === 'navigation') return settingsView(ctx, 'navigation')
  if (a === 'seo') return settingsView(ctx, 'seo')
  if (a === 'projects') return b ? entryEditorView(ctx, 'projects', b) : entriesListView(ctx, 'projects')
  if (a === 'services') return b ? entryEditorView(ctx, 'services', b) : entriesListView(ctx, 'services')
  if (a === 'media') return mediaView(ctx)
  if (a === 'enquiries') return enquiriesView(ctx)
  if (a === 'publish') return publishView(ctx)
  return {
    title: 'Not found',
    node: h(
      'div',
      { class: 'view' },
      h('p', { class: 'empty' }, 'That CMS screen does not exist.'),
      h('button', { type: 'button', class: 'btn', onclick: () => navigate('#/dashboard') }, 'Back to dashboard'),
    ),
  }
}

async function renderRoute() {
  if (!state) return
  const token = ++renderToken
  for (const fn of app.cleanups.splice(0)) {
    try {
      fn()
    } catch {
      /* cleanup is best effort */
    }
  }
  const { parts } = parseHash()
  currentHash = location.hash.startsWith('#/') ? location.hash : '#/dashboard'
  app.dirty = false
  updateDirty()
  let view
  try {
    view = viewFor(parts)
  } catch (err) {
    console.error('CMS view failed to render', err)
    view = {
      title: 'Something went wrong',
      node: h(
        'div',
        { class: 'view' },
        h(
          'p',
          { class: 'notice notice--bad' },
          'This screen could not be displayed. Reload the CMS, and if it keeps happening check that the database has been seeded.',
        ),
        h('button', { type: 'button', class: 'btn', onclick: () => navigate('#/dashboard') }, 'Back to dashboard'),
      ),
    }
  }
  if (token !== renderToken || !refs.content) return
  clear(refs.content)
  refs.content.appendChild(view.node)
  refs.title.textContent = view.title || 'Studio CMS'
  document.title = `${view.title || 'Studio CMS'} — Form & Field CMS`
  updateNav()
  updateDirty()
  schedulePoll()
}

// -------------------------------------------------------- publish polling --

function schedulePoll() {
  clearTimeout(pollTimer)
  pollTimer = null
  if (!state || !state.runs?.some((r) => OPEN_RUN.includes(r.status))) return
  pollTimer = setTimeout(async () => {
    try {
      const res = await api('refresh')
      if (!state) return
      const before = JSON.stringify(state.runs.map((r) => [r.id, r.status]))
      state.runs = res.runs || state.runs
      state.retirements = res.retirements || state.retirements
      // The refresh endpoint returns a trimmed enquiry list; merge statuses only.
      if (Array.isArray(res.enquiries) && res.enquiries.length === state.enquiries.length) {
        const byId = new Map(res.enquiries.map((e) => [e.id, e]))
        state.enquiries = state.enquiries.map((e) => (byId.has(e.id) ? { ...e, ...byId.get(e.id) } : e))
      }
      const changed = before !== JSON.stringify(state.runs.map((r) => [r.id, r.status]))
      // Only re-render idle screens; a screen with unsaved edits keeps them and
      // simply refreshes the sidebar badges.
      if (changed && !app.dirty && app.saves === 0) await renderRoute()
      else updateNav()
      if (changed) {
        const latest = state.runs[0]
        if (latest?.status === 'succeeded') toaster.show('Publish succeeded — the new deployment is live.', 'success')
        if (latest?.status === 'failed')
          toaster.show(latest.detail || 'The deployment failed. The previous site is still live.', 'error')
      }
    } catch {
      /* transient errors are retried on the next tick */
    }
    schedulePoll()
  }, 5000)
}

// -------------------------------------------------------------------- boot --

async function boot() {
  const params = new URLSearchParams(location.hash.replace(/^#/, ''))
  if (params.get('type') === 'recovery' && params.get('access_token')) {
    resetToken = params.get('access_token')
    history.replaceState(null, '', `${location.pathname}${location.search}`)
    showAuth('reset')
    return
  }
  try {
    await api('session')
    await enterApp()
  } catch (err) {
    if (err instanceof ApiError && (err.status === 403 || err.status === 401)) showAuth('login')
    else showAuth('login', err?.message || 'The CMS is not reachable right now. Please try again.')
  }
}

boot()
