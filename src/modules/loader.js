/**
 * Intro loader.
 *
 *   1. Two full-bleed ribbon layers cover the viewport. The cream layer sits
 *      on top with a stroke wide enough to be a solid plate, the ink layer
 *      waits beneath it, so the intro opens on a flat cream field.
 *   2. The form&field wordmark pops in one glyph at a time, solid, each
 *      positioned from its own measured width.
 *   3. Exit is a two-layer wipe: the cream field slides down and right, the
 *      ink field follows a beat later down and left, revealing the page.
 *
 * Behaviour:
 * - Internal link clicks mark the next load, so the intro only plays on a
 *   cold arrival or a reload.
 * - prefers-reduced-motion skips it completely.
 * - The cream plate holds still while the page modules and fonts initialise;
 *   main.js calls play() when they are ready, so the glyphs animate without
 *   layout work competing for frames. If play() is never called the wordmark
 *   still starts on its own hold deadline.
 * - Recovery is independent of this module: boot.js (a plain script in the
 *   page head) takes the scroll lock and releases the overlay and lock at 8s,
 *   the CSS failsafe in boot.css hides the overlay at the same deadline, and
 *   the JS safety timer finishes the intro at 7s. A broken dependency can
 *   never lock the page.
 */
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap.js'

const NAV_KEY = 'ff_navigated'
const SAFETY_MS = 7000
// Latest the wordmark starts on its own if main.js cannot signal readiness.
const HOLD_MS = 2400
const BG_WIDTH_START = 3000
const BG_WIDTH_END = 1000

let safetyTimer = null

/** Marks the next page load as an internal navigation, so it skips the intro. */
export function markInternalNavigation() {
  try {
    window.sessionStorage.setItem(NAV_KEY, 'true')
  } catch {
    // storage can be unavailable in private modes; loading still works
  }
}

/** Records plain left-clicks on internal links (mirrors the page's own links). */
export function trackInternalNavigation() {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const target = event.target instanceof Element ? event.target : null
    const link = target ? target.closest('a[href]') : null
    if (!link) return
    const href = link.getAttribute('href') || ''
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || link.target === '_blank') return
    markInternalNavigation()
  })
}

function readNavigated() {
  try {
    return window.sessionStorage.getItem(NAV_KEY) === 'true'
  } catch {
    return false
  }
}

function clearNavigated() {
  try {
    window.sessionStorage.removeItem(NAV_KEY)
  } catch {
    // ignore
  }
}

function isReload() {
  const entry = performance.getEntriesByType?.('navigation')?.[0]
  if (entry) return entry.type === 'reload'
  return typeof performance.navigation !== 'undefined' && performance.navigation.type === 1
}

function finish(loader, root) {
  if (safetyTimer) {
    window.clearTimeout(safetyTimer)
    safetyTimer = null
  }

  if (loader) loader.setAttribute('data-loader-state', 'done')
  root.classList.remove('is-loading')

  if (window.__ffLoaderDone) return
  window.__ffLoaderDone = true

  if (ScrollTrigger && typeof ScrollTrigger.refresh === 'function') {
    ScrollTrigger.refresh()
  }

  document.dispatchEvent(new CustomEvent('formandfield:loaderComplete'))
}

export function initLoader() {
  const root = document.documentElement
  const loader = document.querySelector('[data-loader]')

  if (!loader || reducedMotion) {
    finish(loader, root)
    return null
  }

  // boot.js may already have released the intro because the module bundle was
  // slow or failed on its first attempt; never restart it after that.
  if (window.__ffLoaderDone) {
    root.classList.remove('is-loading')
    loader.setAttribute('data-loader-state', 'done')
    return null
  }

  const reload = isReload()

  // A click on an internal link marked the next page; a reload always replays.
  if (readNavigated() && !reload) {
    clearNavigated()
    finish(loader, root)
    return null
  }
  if (reload) clearNavigated()

  root.classList.add('is-loading')
  loader.setAttribute('data-loader-state', 'loading')
  safetyTimer = window.setTimeout(() => finish(loader, root), SAFETY_MS)

  const glyphs = Array.from(loader.querySelectorAll('[data-loader-glyph]'))
  const logo = loader.querySelector('[data-loader-wordmark]')
  const mark = loader.querySelector('.loader__mark')
  const creamBg = loader.querySelector('[data-loader-bg="cream"]')
  const inkBg = loader.querySelector('[data-loader-bg="ink"]')

  // Draw each glyph's start angle up front so the wordmark keeps the first
  // random values before page modules start their own random tweens.
  const glyphRotations = glyphs.map(() => gsap.utils.random(-25, 25))

  // ---- start states -------------------------------------------------------
  ;[creamBg, inkBg].forEach((path) => {
    if (!path) return
    path.style.strokeLinecap = 'round'
    gsap.set(path, { x: 0, y: 0, strokeWidth: BG_WIDTH_START })
  })

  /**
   * The wordmark is one <text> per glyph, positioned from their own measured
   * widths so the lockup stays centred in any font fallback. Runs only once
   * the webfont is ready, hence the deferred start below.
   */
  const layoutGlyphs = () => {
    if (!glyphs.length) return

    // The viewBox is 1500 wide; leave at least 60 units of margin each side.
    const maxTotal = 1380
    const measure = () => glyphs.map((glyph) => glyph.getComputedTextLength())
    let widths = measure()
    let total = widths.reduce((sum, width) => sum + width, 0)

    if (total > maxTotal) {
      const group = glyphs[0].parentElement
      const size = parseFloat(getComputedStyle(glyphs[0]).fontSize) || 168
      if (group) group.style.fontSize = `${(size * maxTotal) / total}px`
      widths = measure()
      total = widths.reduce((sum, width) => sum + width, 0)
    }

    let x = 750 - total / 2

    glyphs.forEach((glyph, i) => {
      glyph.setAttribute('x', String(x))
      glyph.setAttribute('text-anchor', 'start')
      x += widths[i]
    })

    glyphs.forEach((glyph, i) => {
      gsap.set(glyph, {
        scale: 0,
        rotation: glyphRotations[i],
        transformBox: 'fill-box',
        transformOrigin: '50% 50%',
      })
    })

    if (mark) mark.style.visibility = 'visible'
  }

  // ---- wordmark sequence --------------------------------------------------
  const logoTl = gsap.timeline({ delay: 0.15, paused: true }).timeScale(1.15)

  if (glyphs.length) {
    logoTl.to(glyphs, { scale: 1, rotation: 0, duration: 0.6, stagger: 0.09, ease: 'back.out(2.6)' }, 0.1)
  }

  // Hold on the finished lockup so the mark is actually readable.
  logoTl.to({}, { duration: 0.55 })

  let exitStarted = false

  function runExit() {
    if (exitStarted) return
    exitStarted = true

    const exitTl = gsap.timeline({
      onComplete: () => finish(loader, root),
    })

    exitTl.to({}, { duration: 0.2 })

    const sweep = 0.65

    if (creamBg) {
      exitTl.to(creamBg, { strokeWidth: BG_WIDTH_END, y: 1800, x: 900, duration: sweep, ease: 'power2.inOut' }, 'wipe')
    }

    // The mark fades as the first field passes under it.
    if (logo) {
      exitTl.to(logo, { opacity: 0, duration: 0.15, ease: 'power1.out' }, `wipe+=${sweep * 0.2}`)
    }

    if (inkBg) {
      exitTl.to(
        inkBg,
        { strokeWidth: BG_WIDTH_END, y: 1800, x: -900, duration: sweep, ease: 'power2.inOut' },
        `wipe+=${sweep * 0.25}`,
      )
    }
  }

  logoTl.eventCallback('onComplete', runExit)

  // Never hold the page hostage if the timeline is somehow interrupted.
  window.setTimeout(() => {
    if (!exitStarted) runExit()
  }, SAFETY_MS - 900)

  // Lay the glyphs out and start once main.js reports that content, fonts and
  // modules are ready (the opening plate stays still until then).
  let started = false
  const start = () => {
    if (started) return
    started = true
    layoutGlyphs()
    logoTl.play(0)
  }
  const holdTimer = window.setTimeout(start, HOLD_MS)

  return {
    play() {
      window.clearTimeout(holdTimer)
      start()
    },
  }
}
