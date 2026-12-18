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
  let focusTimer = 0
  let playAttempt = 0

  const focusables = () =>
    [...lb.querySelectorAll('button, video, [href], [tabindex]:not([tabindex="-1"])')].filter(
      (el) => el.offsetParent !== null,
    )

  // A pause() issued while play() is still loading rejects the pending play()
  // promise with AbortError. Only a blocked-autoplay failure should fall back
  // to muted playback; a deliberate pause must never restart the film.
  const startPlayback = () => {
    const attempt = (playAttempt += 1)
    video.play().catch(() => {
      if (attempt !== playAttempt || !open || !video.paused) return
      video.muted = true
      video.play().catch(() => {})
    })
  }

  const stopPlayback = () => {
    playAttempt += 1
    video.pause()
  }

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
    startPlayback()

    if (!reducedMotion && source && source.getBoundingClientRect().width > 0) {
      // The lightbox is open, so the frame sits at its natural centred size.
      // Fit it to the trigger, capture that as the "from" state, then clear the
      // fit transform so Flip.from() tweens trigger → centred frame and settles
      // with no leftover transform. Only `transform` is touched by the fit
      // (scale: true), and clearing that property (not `all`, which GSAP
      // implements as `style.cssText = ""`) keeps CSP `style-src 'self'` happy.
      Flip.fit(frame, source, { duration: 0, scale: true })
      const startState = Flip.getState(frame)
      gsap.set(frame, { clearProps: 'transform' })
      Flip.from(startState, { duration: 0.7, ease: 'power3.inOut', scale: true })
    }

    window.clearTimeout(focusTimer)
    focusTimer = window.setTimeout(() => {
      if (open) closeBtn.focus({ preventScroll: true })
    }, 60)
  }

  const closeBox = () => {
    if (!open) return
    open = false
    window.clearTimeout(focusTimer)
    stopPlayback()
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

  // Persistent chrome: the lightbox lives outside the Barba container, so its
  // listeners are bound once at boot and not registered for per-page cleanup.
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
    if (video.paused) startPlayback()
    else stopPlayback()
  })

  video.addEventListener('ended', () => {
    gsap.set(frame, { clearProps: 'transform' })
  })

  return { close: closeBox }
}
