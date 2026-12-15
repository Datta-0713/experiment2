import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap.js'
import { lenis } from '../lib/scroll.js'
import { onCleanup, listen } from '../lib/context.js'

const STACK_FROM = 768

/**
 * Services index: each sticky row is pushed slightly back and dimmed as the
 * following row slides over it, and the jump nav scrolls with the Lenis offset.
 */
export function initServices(scope) {
  const scrub = scope.querySelector('[data-svc-scrub]')
  if (!scrub) return

  const rows = [...scrub.querySelectorAll('[data-svc-row]')]
  const mql = window.matchMedia(`(min-width: ${STACK_FROM}px)`)
  const triggers = []

  const clear = () => {
    while (triggers.length) triggers.pop().kill()
    rows.forEach((row) => gsap.set(row, { clearProps: 'transform,opacity,visibility' }))
  }

  const build = () => {
    clear()
    if (reducedMotion || !mql.matches || rows.length < 2) return
    rows.forEach((row, i) => {
      const next = rows[i + 1]
      if (!next) return
      triggers.push(
        gsap.to(row, {
          scale: 0.94,
          autoAlpha: 0.4,
          transformOrigin: '50% 0%',
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: 'top top',
            scrub: 0.4,
          },
        }).scrollTrigger,
      )
    })
  }

  build()
  listen(mql, 'change', build)
  onCleanup(clear)

  // Jump nav: anchor links inside the same page.
  const jump = scope.querySelector('.svc-jump')
  if (jump) {
    listen(jump, 'click', (e) => {
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      const target = document.getElementById(link.getAttribute('href').slice(1))
      if (!target) return
      e.preventDefault()
      const nav = document.querySelector('.nav[data-nav]')
      const offset = -((nav?.offsetHeight || 72) + 16)
      if (reducedMotion) {
        window.scrollTo({ top: target.offsetTop + offset, behavior: 'auto' })
      } else {
        lenis.scrollTo(target, { offset, duration: 1.1 })
      }
      history.replaceState({}, '', link.getAttribute('href'))
      target.focus?.({ preventScroll: true })
    })
  }
}
