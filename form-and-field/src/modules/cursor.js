import { gsap, finePointer, reducedMotion } from '../lib/gsap.js'

export function initCursor() {
  if (!finePointer() || reducedMotion) return
  const dot = document.querySelector('.cursor')
  if (!dot) return
  document.documentElement.classList.add('has-cursor')

  const x = gsap.quickTo(dot, 'x', { duration: 0.35, ease: 'power3' })
  const y = gsap.quickTo(dot, 'y', { duration: 0.35, ease: 'power3' })

  // Persistent chrome: bound once at boot and intentionally NOT registered with
  // the per-page cleanup registry (which is cleared on every Barba navigation).
  window.addEventListener(
    'pointermove',
    (e) => {
      x(e.clientX)
      y(e.clientY)
    },
    { passive: true },
  )

  document.addEventListener('pointerover', (e) => {
    const hit = e.target.closest('a, button, [data-cursor="hover"]')
    dot.classList.toggle('is-hover', Boolean(hit))
  })
}
