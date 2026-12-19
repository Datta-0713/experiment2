import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap.js'
import { syncNavTheme } from './nav.js'

let current = 'dark'
let tween = null

// Design-tool defaults, used only if the shell's `data-themes` attribute is
// missing or malformed. The real palette is baked into every page from the
// CMS "Colour themes" settings; no content data file is bundled for this.
const BASE_THEMES = {
  dark: { bg: '#29231f', fg: '#fbf2c7', navFg: '#fbf2c7' },
  light: { bg: '#fbf2c7', fg: '#29231f', navFg: '#29231f' },
}

function readThemes() {
  try {
    const raw = document.documentElement.dataset.themes
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && parsed.dark && parsed.light) return parsed
    }
  } catch {
    /* fall through to the base palette */
  }
  return BASE_THEMES
}

function parseColor(value) {
  const v = String(value).trim()
  if (v.startsWith('#')) {
    let hex = v.slice(1)
    if (hex.length === 3)
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('')
    const n = parseInt(hex, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
  }
  const m = v.match(/rgba?\(([^)]+)\)/)
  if (m) {
    const parts = m[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(Number)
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

function setTheme(name, { animate = true } = {}) {
  const themes = readThemes()
  if (!themes[name]) name = 'dark'
  const theme = themes[name] || themes.dark
  if (name === current && document.documentElement.dataset.theme === name) {
    // still make sure the nav variant matches on first paint
    syncNavTheme(name)
    return
  }
  const root = document.documentElement
  if (!theme) return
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
  const fromBg = computed.getPropertyValue('--bg').trim() || themes.dark?.bg || '#29231f'
  const fromFg = computed.getPropertyValue('--fg').trim() || themes.dark?.fg || '#fbf2c7'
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

// Called on page teardown so a theme tween in flight cannot write inline
// custom properties from the previous page onto the next one.
export function resetThemeTween() {
  if (tween) {
    tween.kill()
    tween = null
  }
  const root = document.documentElement
  root.style.removeProperty('--bg')
  root.style.removeProperty('--fg')
  root.style.removeProperty('--nav-fg')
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
