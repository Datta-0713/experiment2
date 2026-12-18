import { gsap, finePointer, reducedMotion } from '../lib/gsap.js'
import { onCleanup } from '../lib/context.js'

// Subtle magnetic hover on pills, round arrows and the showreel control.
export function initMagnetic(scope) {
  if (!finePointer() || reducedMotion) return
  const targets = scope.querySelectorAll(
    '.pill, .reel, .ft-card__go, .quote__controls button, .featured-row__go, .project-thumbs button',
  )

  targets.forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' })

    const move = (e) => {
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
      xTo(dx * 6)
      yTo(dy * 5)
    }
    const leave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    onCleanup(() => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      gsap.set(el, { clearProps: 'transform' })
    })
  })
}
