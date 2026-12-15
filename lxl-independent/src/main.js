import './styles/index.css'

import barba from '@barba/core'
import { gsap, ScrollTrigger, reducedMotion } from './lib/gsap.js'
import { lenis, scrollTop } from './lib/scroll.js'
import { runCleanup } from './lib/context.js'
import { initNav, updateActiveNav } from './modules/nav.js'
import { initThemeZones } from './modules/theme.js'
import { initEntrance } from './modules/entrance.js'
import { initVideos } from './modules/video.js'
import { initLightbox } from './modules/lightbox.js'
import { initCursor } from './modules/cursor.js'
import { initMagnetic } from './modules/magnetic.js'
import { initHome } from './modules/home.js'
import { initWork } from './modules/work.js'
import { initProject } from './modules/project.js'
import { initServices } from './modules/services.js'
import { initGallery } from './modules/gallery.js'
import { initContact } from './modules/contact.js'

/* -------------------------------------------------------------------------
   Page modules, keyed by the Barba namespace written into each template.
   Modules only animate or bind behaviour; all content is baked into the HTML.
------------------------------------------------------------------------- */
const PAGES = {
  home: [initHome],
  work: [initWork],
  project: [initProject],
  services: [initServices],
  service: [],
  studios: [initGallery],
  about: [],
  contact: [initContact],
  privacy: [],
  error: [],
}

const container = () => document.querySelector('[data-barba="container"]')

function initPage(scope = container()) {
  if (!scope) return
  const namespace = scope.dataset.barbaNamespace || 'page'
  const theme = scope.dataset.pageTheme || 'dark'
  const page = window.location.pathname
  document.body.dataset.page = namespace

  initThemeZones(scope, theme)
  initEntrance(scope)
  initVideos(scope)
  initMagnetic(scope)

  for (const init of PAGES[namespace] || []) {
    try {
      init(scope)
    } catch (err) {
      console.warn(`[page:${namespace}]`, err)
    }
  }

  updateActiveNav(page)
  ScrollTrigger.refresh()
}

/* -------------------------------------------------------------------------
   Diagonal veil: two panels wipe in from opposite corners, the page swaps,
   then they continue in the same direction to reveal the new page.
------------------------------------------------------------------------- */
const veil = document.querySelector('.veil')
const panels = veil ? [...veil.querySelectorAll('.veil__panel')] : []

function veilReset() {
  if (!panels.length) return
  gsap.set(panels[0], { xPercent: -101 })
  gsap.set(panels[1], { xPercent: 101 })
}

function veilCover() {
  if (!panels.length || reducedMotion) {
    veil?.classList.add('is-covering')
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    gsap.set(panels[0], { xPercent: -101 })
    gsap.set(panels[1], { xPercent: 101 })
    gsap
      .timeline({ onComplete: resolve })
      .to(panels[0], { xPercent: 0, duration: 0.6, ease: 'osmo' }, 0)
      .to(panels[1], { xPercent: 0, duration: 0.6, ease: 'osmo' }, 0.06)
  })
}

function veilReveal() {
  if (!panels.length || reducedMotion) {
    veil?.classList.remove('is-covering')
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    gsap
      .timeline({
        onComplete: () => {
          veilReset()
          resolve()
        },
      })
      .to(panels[0], { xPercent: 101, duration: 0.6, ease: 'osmo' }, 0)
      .to(panels[1], { xPercent: -101, duration: 0.6, ease: 'osmo' }, 0.06)
  })
}

// Images arriving late (lazy `<picture>` swaps) change the document height and
// would leave ScrollTrigger measurements stale.
function refreshOnLoad(scope) {
  const pending = [...scope.querySelectorAll('img')].filter((img) => !img.complete)
  if (!pending.length) return
  let left = pending.length
  const done = () => {
    left -= 1
    if (left <= 0) ScrollTrigger.refresh()
  }
  pending.forEach((img) => {
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', done, { once: true })
  })
}

/* -------------------------------------------------------------------------
   Boot: persistent chrome first, then the Barba lifecycle for page content.
------------------------------------------------------------------------- */
veilReset()
initNav()
initCursor()
initLightbox()

if (reducedMotion) document.documentElement.classList.add('reduced-motion')

const hasBarba = Boolean(container())

if (!hasBarba) {
  initPage()
} else {
  barba.init({
    // Let the veil finish before the outgoing page is torn down, and keep the
    // browser's own scroll restoration out of the way.
    sync: true,
    debug: false,
    timeout: 8000,
    prevent: ({ el }) => {
      const link = el.closest?.('a')
      if (!link) return false
      const href = link.getAttribute('href') || ''
      // in-page anchors are handled by the services index module
      if (href.startsWith('#')) return true
      // external, mail, tel, downloads and new-tab links keep native behaviour
      if (link.target === '_blank' || link.hasAttribute('download')) return true
      if (/^(mailto:|tel:|#)/.test(href)) return true
      if (href.startsWith('http') && !href.startsWith(window.location.origin)) return true
      // edited query strings (work filters) are handled by the page module
      if (href.includes('?filter=') && link.closest('[data-filter]')) return true
      return false
    },
    transitions: [
      {
        async leave({ current }) {
          runCleanup()
          await veilCover()
          ScrollTrigger.getAll().forEach((st) => st.kill())
          gsap.killTweensOf(current.container.querySelectorAll('*'))
        },
        async enter({ next }) {
          scrollTop(true)
          initPage(next.container)
          refreshOnLoad(next.container)
          await veilReveal()
        },
      },
    ],
  })

  // First paint: run modules on the server-rendered markup.
  initPage()
  refreshOnLoad(container())

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = new URL(window.location.href)
      const value = btn.dataset.filter
      if (value === 'all') url.searchParams.delete('filter')
      else url.searchParams.set('filter', value)
      history.replaceState({}, '', url)
    })
  })
}

// Re-measure once webfonts land, otherwise sticky/scrub ranges are short.
if (document.fonts?.ready) {
  document.fonts.ready.then(() => ScrollTrigger.refresh())
}

// Keep Lenis and native scrolling honest across reloads.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    lenis.start()
    document.documentElement.classList.remove('is-locked')
    ScrollTrigger.refresh()
  }
})
