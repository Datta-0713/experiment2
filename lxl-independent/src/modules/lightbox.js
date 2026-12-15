import { gsap, Flip, reducedMotion } from '../lib/gsap.js'
import { lockScroll, unlockScroll } from '../lib/scroll.js'

export function initLightbox() {
  const lb = document.getElementById('showreel-lightbox')
  if (!lb) return
  const frame = lb.querySelector('.lightbox__frame')
  const video = lb.querySelector('[data-showreel-video]')
  const closeBtn = lb.querySelector('.lightbox__close')
  if (!frame || !video || !closeBtn) return

  let open = false
  let source = null
  let lastFocus = null

  const focusables = () =>
    [...lb.querySelectorAll('button, video, [href], [tabindex]:not([tabindex="-1"])')].filter(
      (el) => el.offsetParent !== null,
    )

  const openBox = (trigger) => {
    if (open) return
    open = true
    lastFocus = document.activeElement
    source = trigger.closest('.reel') || trigger
    lb.classList.add('is-open')
    lb.setAttribute('aria-hidden', 'false')
    lockScroll()

    if (!video.src) video.src = video.querySelector('source')?.src || ''
    video.currentTime = 0
    video.muted = false
    video.play().catch(() => {
      video.muted = true
      video.play().catch(() => {})
    })

    if (!reducedMotion && source && source.getBoundingClientRect().width > 0) {
      const finalState = Flip.getState(frame)
      Flip.fit(frame, source, { duration: 0, scale: true })
      Flip.from(finalState, { duration: 0.7, ease: 'power3.inOut', scale: true })
    }

    window.setTimeout(() => closeBtn.focus({ preventScroll: true }), 60)
  }

  const closeBox = () => {
    if (!open) return
    open = false
    video.pause()
    const finish = () => {
      lb.classList.remove('is-open')
      lb.setAttribute('aria-hidden', 'true')
      unlockScroll()
      lastFocus?.focus?.({ preventScroll: true })
    }
    if (!reducedMotion && source && source.isConnected && source.getBoundingClientRect().width > 0) {
      Flip.fit(frame, source, {
        duration: 0.55,
        ease: 'power2.inOut',
        scale: true,
        onComplete: finish,
      })
    } else {
      finish()
    }
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-showreel-open]')
    if (opener) {
      e.preventDefault()
      openBox(opener)
      return
    }
    if (e.target.closest('[data-lightbox-close]')) closeBox()
  })

  document.addEventListener('keydown', (e) => {
    if (!open) return
    if (e.key === 'Escape') {
      closeBox()
      return
    }
    if (e.key === 'Tab') {
      const items = focusables()
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  })

  // Clicking the video toggles playback.
  video.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  })

  video.addEventListener('ended', () => {
    gsap.set(frame, { clearProps: 'transform' })
  })

  return { close: closeBox }
}
