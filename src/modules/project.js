import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap.js'
import { onCleanup, listen } from '../lib/context.js'

/**
 * Project names are single words in a narrow column, so a fixed type scale
 * clips the longest ones ("COPPERFIELD"). Measure the real overflow and shrink
 * the display line until its widest word fits, which keeps every case study
 * flush right instead of running off the page.
 */
function fitTitle(el) {
  if (!el || !el.isConnected) return
  el.style.removeProperty('font-size')
  const base = parseFloat(getComputedStyle(el).fontSize)
  const avail = el.clientWidth
  const widest = el.scrollWidth
  if (!avail || widest <= avail + 1) return
  el.style.fontSize = `${Math.max(18, Math.floor(base * (avail / widest)))}px`
}

/**
 * Case-study hero: thumbnail-driven crossfade between the hero stills, plus a
 * slow scrubbed settle on the media block as the page is scrolled away.
 */
export function initProject(scope) {
  const project = scope.querySelector('[data-project]')
  if (!project) return

  const title = project.querySelector('.project-hero__title')
  fitTitle(title)
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => fitTitle(title)).catch(() => {})
  }
  listen(window, 'resize', () => fitTitle(title), { passive: true })

  const hero = project.querySelector('[data-project-hero]')
  const thumbs = [...project.querySelectorAll('[data-project-thumb]')]

  if (hero) {
    const shots = [...hero.querySelectorAll('img')]
    let active = 0

    const show = (index) => {
      const next = (index + shots.length) % shots.length
      if (next === active) return
      active = next
      shots.forEach((img, i) => img.classList.toggle('is-active', i === next))
      thumbs.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === next)))
      const img = shots[next]
      if (img?.decode) img.decode().catch(() => {})
    }

    thumbs.forEach((btn) => listen(btn, 'click', () => show(Number(btn.dataset.projectThumb))))

    // Arrow keys move through the stills while the thumbnail strip has focus.
    const strip = project.querySelector('.project-thumbs')
    if (strip) {
      listen(strip, 'keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        e.preventDefault()
        const dir = e.key === 'ArrowRight' ? 1 : -1
        show(active + dir)
        thumbs[active]?.focus({ preventScroll: true })
      })
    }

    if (!reducedMotion) {
      gsap.fromTo(
        hero,
        { scale: 1, yPercent: 0 },
        {
          scale: 0.96,
          yPercent: -2,
          ease: 'none',
          transformOrigin: '50% 0%',
          scrollTrigger: {
            trigger: project.querySelector('.project-hero') || hero,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      )

      const side = project.querySelector('.project-hero__side')
      if (side) {
        ScrollTrigger.create({
          trigger: project.querySelector('.project-hero') || hero,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
          onUpdate: (self) => gsap.set(side, { y: -self.progress * 60 }),
        })
      }
    }
  }

  onCleanup(() => {
    if (hero) gsap.set(hero, { clearProps: 'transform' })
    const side = project.querySelector('.project-hero__side')
    if (side) gsap.set(side, { clearProps: 'transform' })
  })
}
