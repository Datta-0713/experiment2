import { lockScroll, unlockScroll } from '../lib/scroll.js'

let openItem = null
let openTimer = 0
let closeTimer = 0
let refreshState = null
// One-shot guard: focusing a mega trigger after Escape must not reopen it.
let suppressFocusOpen = null

function megaParts(item) {
  return {
    trigger: item.querySelector('[data-mega-trigger]'),
    panel: item.querySelector('[data-mega-panel]'),
  }
}

function openMega(item) {
  if (openItem && openItem !== item) closeMega(openItem, true)
  window.clearTimeout(closeTimer)
  const { trigger } = megaParts(item)
  item.classList.add('is-open')
  if (trigger) trigger.setAttribute('aria-expanded', 'true')
  openItem = item
}

function closeMega(item, immediate = false) {
  if (!item) return
  window.clearTimeout(openTimer)
  window.clearTimeout(closeTimer)
  const finish = () => {
    item.classList.remove('is-open')
    const { trigger } = megaParts(item)
    if (trigger) trigger.setAttribute('aria-expanded', 'false')
    if (openItem === item) openItem = null
  }
  if (immediate) finish()
  else closeTimer = window.setTimeout(finish, 150)
}

function scheduleOpen(item) {
  window.clearTimeout(closeTimer)
  window.clearTimeout(openTimer)
  openTimer = window.setTimeout(() => openMega(item), 90)
}

function scheduleClose(item) {
  window.clearTimeout(openTimer)
  window.clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => closeMega(item), 150)
}

export function updateActiveNav(path = window.location.pathname, scope = null) {
  // Navigations tear down the page container but not the persistent header;
  // make sure an open mega panel never carries over to the next page.
  if (openItem) closeMega(openItem, true)
  const first = '/' + (path.split('/')[1] || '')
  document.querySelectorAll('.nav__links .nav__link').forEach((link) => {
    const href = link.getAttribute('href') || ''
    const isHome = first === '/' && href === '/'
    const match = href !== '/' && first.startsWith(href.replace(/\/$/, ''))
    if (isHome || match) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  // The page container just changed: re-evaluate compact/scrim state against
  // the new page's hero instead of the one captured at boot.
  refreshState?.(scope)
}

export function syncNavTheme(theme) {
  // note: <html> also carries data-nav, so scope to the header element
  const nav = document.querySelector('.nav[data-nav]')
  if (nav) {
    nav.dataset.navVariant = theme
    document.documentElement.dataset.navTheme = theme
  }
}

function menuFocusables(menu) {
  return [...menu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => el.getClientRects().length > 0 && !el.hasAttribute('inert'),
  )
}

export function initNav() {
  const nav = document.querySelector('.nav[data-nav]')
  if (!nav) return
  const burger = nav.querySelector('[data-menu-toggle]')
  const menu = document.getElementById('mobile-menu')

  // hover-intent mega menus
  nav.querySelectorAll('[data-mega-item]').forEach((item) => {
    item.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return
      scheduleOpen(item)
    })
    item.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return
      scheduleClose(item)
    })
    item.addEventListener('focusin', () => {
      if (suppressFocusOpen === item) {
        suppressFocusOpen = null
        return
      }
      openMega(item)
    })
    item.addEventListener('focusout', (e) => {
      if (!item.contains(e.relatedTarget)) scheduleClose(item)
    })
    // Keyboard users who close the panel with Escape keep focus on the trigger,
    // so focusin can't fire again. Enter/Space on a closed trigger reopens the
    // panel instead of navigating; when the panel is already open, Enter keeps
    // its native link behaviour. Pointer clicks always navigate normally.
    const { trigger } = megaParts(item)
    trigger?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      if (item.classList.contains('is-open')) return
      e.preventDefault()
      window.clearTimeout(openTimer)
      window.clearTimeout(closeTimer)
      openMega(item)
    })
  })

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !openItem) return
    const item = openItem
    const { trigger, panel } = megaParts(item)
    const active = document.activeElement
    const insidePanel = Boolean(panel && active && panel.contains(active))
    closeMega(item, true)
    // Keyboard users who close the panel from inside it return to the trigger
    // without its focusin handler immediately reopening the panel.
    if (insidePanel && trigger) {
      suppressFocusOpen = item
      trigger.focus({ preventScroll: true })
    }
  })

  // Compact logo once the hero wordmark scrolls away. The hero element is
  // resolved on every call because Barba replaces the page container while
  // this persistent header stays in place.
  const applyState = (scope) => {
    const root = scope && scope.isConnected ? scope : document
    const hero = root.querySelector('.hero')
    // pages without a full-height hero have no wordmark to reveal, so the nav
    // stays in its compact state (and keeps its legibility scrim) throughout
    if (!hero) {
      nav.classList.add('is-compact', 'is-scrimmed')
      return
    }
    const y = window.scrollY
    const threshold = Math.max(240, window.innerHeight * 0.55)
    nav.classList.toggle('is-compact', y > threshold)
    // No scrim on the home page: its hero is a full-bleed image with an
    // oversized wordmark, and the nav's own colours already follow each theme
    // zone, so a translucent bar would only paint a band across the artwork.
    nav.classList.remove('is-scrimmed')
  }
  refreshState = applyState
  window.addEventListener('scroll', () => applyState(), { passive: true })
  applyState()

  // mobile drawer: modal dialog semantics, inert when closed, scroll lock,
  // focus trap, Escape to close and focus returned to the trigger.
  if (burger && menu) {
    let lastFocus = null

    const isOpen = () => menu.classList.contains('is-open')

    const setOpen = (open, { restoreFocus = true } = {}) => {
      if (open === isOpen()) return
      menu.classList.toggle('is-open', open)
      menu.setAttribute('aria-hidden', String(!open))
      if ('inert' in menu) menu.inert = !open
      else if (open) menu.removeAttribute('inert')
      else menu.setAttribute('inert', '')
      burger.setAttribute('aria-expanded', String(open))
      burger.textContent = open ? 'Close' : 'Menu'

      if (open) {
        lastFocus =
          document.activeElement instanceof HTMLElement && document.activeElement !== burger
            ? document.activeElement
            : burger
        lockScroll()
        const first = menuFocusables(menu)[0]
        first?.focus({ preventScroll: true })
      } else {
        unlockScroll()
        if (restoreFocus) {
          const target = lastFocus?.isConnected ? lastFocus : burger
          target.focus({ preventScroll: true })
        }
        lastFocus = null
      }
    }

    burger.addEventListener('click', () => {
      setOpen(!isOpen())
    })

    menu.addEventListener('click', (e) => {
      const link = e.target.closest('a')
      if (link) setOpen(false, { restoreFocus: false })
    })

    // Keep keyboard focus inside the dialog while it is open.
    menu.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !isOpen()) return
      const items = menuFocusables(menu)
      if (!items.length) {
        e.preventDefault()
        burger.focus({ preventScroll: true })
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !menu.contains(active)) {
          e.preventDefault()
          last.focus({ preventScroll: true })
        }
      } else if (active === last || !menu.contains(active)) {
        e.preventDefault()
        first.focus({ preventScroll: true })
      }
    })

    // The page behind the drawer is not reachable by keyboard while it is open.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault()
        setOpen(false)
      }
    })

    // Persistent chrome: registered once at boot, not through the per-page
    // cleanup registry (which is cleared on every Barba navigation).
    window.addEventListener('resize', () => {
      if (window.innerWidth < 992 || !isOpen()) return
      const active = document.activeElement
      if (active && (menu.contains(active) || active === burger)) {
        // Move focus to a visible desktop control before the drawer (and the
        // mobile-only burger) becomes hidden/inert.
        const candidates = [
          ...nav.querySelectorAll('.nav__links .nav__link[aria-current]'),
          ...nav.querySelectorAll('.nav__links .nav__link, .nav__logo'),
        ]
        const target = candidates.find((el) => el.getClientRects().length > 0 && !el.hasAttribute('inert'))
        target?.focus({ preventScroll: true })
      }
      setOpen(false, { restoreFocus: false })
    })
  }

  updateActiveNav()
}
