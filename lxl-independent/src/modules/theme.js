import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap.js'
import { THEMES } from '../data/themes.js'
import { syncNavTheme } from './nav.js'

let current = 'dark'
let tween = null

function parseColor(value) {
  const v = String(value).trim()
  if (v.startsWith('#')) {
    let hex = v.slice(1)
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
    const n = parseInt(hex, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
  }
  const m = v.match(/rgba?\(([^)]+)\)/)
  if (m) {
    const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts[3] ?? 1]
  }
  return [0, 0, 0, 1]
}

function mix(from, to, p) {
  const a = parseColor(from)
  const b = parseColor(to)
  const c = a.map((v, i) => {
    const n = v + (b[i] - v) * p
    return i === 3 ? Number(n.toFixed(3)) : Math.round(n)
  })
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${c[3]})`
}

export function getTheme() {
  return current
}

export function setTheme(name, { animate = true } = {}) {
  if (!THEMES[name]) name = 'dark'
  if (name === current && document.documentElement.dataset.theme === name) {
    // still make sure the nav variant matches on first paint
    syncNavTheme(name)
    return
  }
  const root = document.documentElement
  const theme = THEMES[name]
  current = name
  syncNavTheme(name)

  if (tween) {
    tween.kill()
    tween = null
  }

  if (!animate || reducedMotion) {
    root.style.removeProperty('--bg')
    root.style.removeProperty('--fg')
    root.style.removeProperty('--nav-fg')
    root.dataset.theme = name
    return
  }

  const computed = getComputedStyle(root)
  const fromBg = computed.getPropertyValue('--bg').trim() || THEMES.dark.bg
  const fromFg = computed.getPropertyValue('--fg').trim() || THEMES.dark.fg
  const fromNav = computed.getPropertyValue('--nav-fg').trim() || fromFg

  root.style.setProperty('--bg', fromBg)
  root.style.setProperty('--fg', fromFg)
  root.style.setProperty('--nav-fg', fromNav)
  root.dataset.theme = name

  const proxy = { p: 0 }
  tween = gsap.to(proxy, {
    p: 1,
    duration: 0.6,
    ease: 'power2.out',
    onUpdate: () => {
      root.style.setProperty('--bg', mix(fromBg, theme.bg, proxy.p))
      root.style.setProperty('--fg', mix(fromFg, theme.fg, proxy.p))
      root.style.setProperty('--nav-fg', mix(fromNav, theme.navFg, proxy.p))
    },
    onComplete: () => {
      root.style.removeProperty('--bg')
      root.style.removeProperty('--fg')
      root.style.removeProperty('--nav-fg')
      tween = null
    },
  })
}

// Scroll-linked theme zones. The theme is resolved against a single horizontal
// line rather than separate enter/leave callbacks, which avoids flicker where
// two themed sections meet.
export function initThemeZones(scope, pageTheme = 'dark') {
  const zones = [...scope.querySelectorAll('[data-theme-to]')]
  setTheme(pageTheme, { animate: false })
  if (!zones.length) return

  const line = () => window.innerHeight * 0.55
  const evaluate = () => {
    const y = line()
    let next = pageTheme
    for (const zone of zones) {
      const r = zone.getBoundingClientRect()
      if (r.top <= y && r.bottom >= y) next = zone.dataset.themeTo
    }
    setTheme(next, { animate: true })
  }

  ScrollTrigger.create({
    trigger: scope,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: evaluate,
    onRefresh: evaluate,
  })
  evaluate()
}
