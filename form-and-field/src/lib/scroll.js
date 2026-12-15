import Lenis from 'lenis'
import { gsap, ScrollTrigger, reducedMotion } from './gsap.js'

export const lenis = new Lenis({
  duration: 1.05,
  smoothWheel: !reducedMotion,
  wheelMultiplier: 1,
  touchMultiplier: 1.4,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
})

lenis.on('scroll', ScrollTrigger.update)
gsap.ticker.add((time) => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)

let locks = 0
const root = document.documentElement

export function lockScroll() {
  locks += 1
  lenis.stop()
  root.classList.add('is-locked')
}

export function unlockScroll() {
  locks = Math.max(0, locks - 1)
  if (locks === 0) {
    lenis.start()
    root.classList.remove('is-locked')
  }
}

export function scrollTop(immediate = true) {
  lenis.scrollTo(0, { immediate, force: true })
  window.scrollTo({ top: 0, behavior: 'auto' })
}
