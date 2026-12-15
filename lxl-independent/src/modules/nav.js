import { listen } from '../lib/context.js'

let openItem = null
let openTimer = 0
let closeTimer = 0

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

export function updateActiveNav(path = window.location.pathname) {
  const first = '/' + (path.split('/')[1] || '')
  document.querySelectorAll('.nav__links .nav__link').forEach((link) => {
    const href = link.getAttribute('href') || ''
    const isHome = first === '/' && href === '/'
    const match = href !== '/' && first.startsWith(href.replace(/\/$/, ''))
    if (isHome || match) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}

export function syncNavTheme(theme) {
  // note: <html> also carries data-nav, so scope to the header element
  const nav = document.querySelector('.nav[data-nav]')
  if (nav) {
    nav.dataset.navVariant = theme
    document.documentElement.dataset.navTheme = theme
  }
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
    item.addEventListener('focusin', () => openMega(item))
    item.addEventListener('focusout', (e) => {
      if (!item.contains(e.relatedTarget)) scheduleClose(item)
    })
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openItem) closeMega(openItem, true)
  })

  // compact logo once the hero wordmark scrolls away
  const hero = document.querySelector('.hero')
  const onScroll = () => {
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
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  // mobile drawer
  if (burger && menu) {
    const setOpen = (open) => {
      menu.classList.toggle('is-open', open)
      menu.setAttribute('aria-hidden', String(!open))
      burger.setAttribute('aria-expanded', String(open))
      burger.textContent = open ? 'Close' : 'Menu'
      document.documentElement.classList.toggle('is-locked', open)
      if (open) {
        const firstLink = menu.querySelector('a')
        firstLink?.focus({ preventScroll: true })
      } else {
        burger.focus({ preventScroll: true })
      }
    }
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true'
      setOpen(open)
    })
    menu.addEventListener('click', (e) => {
      const link = e.target.closest('a')
      if (link) setOpen(false)
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false)
    })
    listen(window, 'resize', () => {
      if (window.innerWidth >= 992 && menu.classList.contains('is-open')) setOpen(false)
    })
  }

  updateActiveNav()
}
