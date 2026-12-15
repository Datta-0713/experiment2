import { gsap, finePointer, reducedMotion } from '../lib/gsap.js'
import { onCleanup, listen } from '../lib/context.js'

/**
 * Studios gallery. Desktop gets pointer-drag scrolling with rubber-band edges
 * and inertial release; touch devices keep native momentum scrolling, which is
 * always better than a library.
 *
 * Draggable's `scrollLeft` mode mutates the element by wrapping its children in
 * a block-level proxy, which collapses a flex row into a stack — so the drag is
 * driven with pointer events on scrollLeft directly.
 */
export function initGallery(scope) {
  const gallery = scope.querySelector('[data-drag-gallery]')
  if (!gallery) return

  const figures = [...gallery.querySelectorAll('figure')]
  const step = () => {
    const first = figures[0]
    if (!first) return gallery.clientWidth * 0.8
    const gap = parseFloat(getComputedStyle(gallery).columnGap || '0') || 0
    return first.getBoundingClientRect().width + gap
  }

  const EDGE = 0.85 // resistance past the ends
  const FRICTION = 0.94 // per-frame decay after release
  const MIN_VELOCITY = 0.15

  let dragDistance = 0
  let active = false
  let pointerId = null
  let startX = 0
  let startScroll = 0
  let over = 0 // signed overscroll in px, applied as a transform
  let lastX = 0
  let lastT = 0
  let velocity = 0
  let raf = 0

  const maxScroll = () => Math.max(0, gallery.scrollWidth - gallery.clientWidth)

  const paintOver = (value) => {
    over = value
    gallery.style.transform = value ? `translate3d(${value}px, 0, 0)` : ''
  }

  const settle = () => {
    cancelAnimationFrame(raf)
    const start = over
    let from = start
    const t0 = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 420)
      // ease-out on release so the rubber band snaps back cleanly
      const eased = 1 - (1 - p) ** 3
      paintOver(from * (1 - eased))
      if (p < 1) raf = requestAnimationFrame(tick)
      else paintOver(0)
    }
    raf = requestAnimationFrame(tick)
  }

  const throwScroll = () => {
    if (Math.abs(velocity) < MIN_VELOCITY) return settle()
    let v = velocity * 16
    const glide = () => {
      const max = maxScroll()
      let next = gallery.scrollLeft + v
      if (next < 0) {
        next = 0
        v = 0
      } else if (next > max) {
        next = max
        v = 0
      }
      gallery.scrollLeft = next
      v *= FRICTION
      if (Math.abs(v) > 0.4) raf = requestAnimationFrame(glide)
      else settle()
    }
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(glide)
  }

  const onDown = (e) => {
    if (e.pointerType === 'touch') return
    if (!finePointer() || reducedMotion) return
    if (e.button !== undefined && e.button !== 0) return
    cancelAnimationFrame(raf)
    active = true
    pointerId = e.pointerId
    dragDistance = 0
    startX = e.clientX
    startScroll = gallery.scrollLeft
    lastX = e.clientX
    lastT = performance.now()
    velocity = 0
    over = 0
    gallery.classList.add('is-dragging')
    gallery.setPointerCapture?.(e.pointerId)
  }

  const onMove = (e) => {
    if (!active || e.pointerId !== pointerId) return
    const dx = e.clientX - startX
    dragDistance = Math.abs(dx)
    let target = startScroll - dx
    const max = maxScroll()

    if (target < 0) {
      gallery.scrollLeft = 0
      paintOver(-target * (1 - EDGE))
    } else if (target > max) {
      gallery.scrollLeft = max
      paintOver(-(target - max) * (1 - EDGE))
    } else {
      gallery.scrollLeft = target
      paintOver(0)
    }

    const now = performance.now()
    const dt = Math.max(1, now - lastT)
    // pointer moves left -> scrollLeft grows, so the scroll velocity is the
    // negated pointer velocity
    velocity = -(e.clientX - lastX) / dt
    lastX = e.clientX
    lastT = now
  }

  const onUp = (e) => {
    if (!active || e.pointerId !== pointerId) return
    active = false
    gallery.classList.remove('is-dragging')
    gallery.releasePointerCapture?.(e.pointerId)
    if (over) settle()
    else throwScroll()
  }

  listen(gallery, 'pointerdown', onDown)
  listen(gallery, 'pointermove', onMove)
  listen(gallery, 'pointerup', onUp)
  listen(gallery, 'pointercancel', onUp)

  // A drag should not also activate whatever sits under the cursor.
  listen(
    gallery,
    'click',
    (e) => {
      if (dragDistance > 6) {
        e.preventDefault()
        e.stopPropagation()
        dragDistance = 0
      }
    },
    true,
  )

  const scrollPage = (dir) =>
    gallery.scrollBy({
      left: dir * step(),
      behavior: reducedMotion ? 'auto' : 'smooth',
    })

  listen(gallery, 'keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      scrollPage(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      scrollPage(-1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      gallery.scrollTo({ left: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
    } else if (e.key === 'End') {
      e.preventDefault()
      gallery.scrollTo({ left: gallery.scrollWidth, behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  })

  onCleanup(() => {
    cancelAnimationFrame(raf)
    gsap.set(gallery, { clearProps: 'transform' })
  })
}
