import { gsap, ScrollTrigger, SplitText, reducedMotion } from '../lib/gsap.js'
import { onCleanup } from '../lib/context.js'

const TEXT_BLOCKS = [
  '.section__head',
  '.page-intro__lede',
  '.about__text .section__title',
  '.about__lede',
  '.about__text .pill',
  '.stats',
  '.svc-index__lede',
  '.contact-hero__intro',
  '.contact-details',
  '.contact-form',
  '.project-section-head',
  '.project-intro__copy p',
  '.featured-row',
  '.doc__body > *',
  '.contact-hero .eyebrow',
].join(',')

const CARD_BLOCKS =
  '.team-card,.studios-offer,.about-value,.service-deliverables li,.project-meta div,.studio-specs div'
    .split(',')
    .join(',')

export function initEntrance(scope) {
  if (!scope) return

  // Hero entrance: yPercent 25 to 0, autoAlpha 0 to 1, 0.75s, stagger 0.05, delay 0.15
  const hero = scope.querySelector('[data-hero]')
  if (hero && !reducedMotion) {
    const heroBits = hero.querySelectorAll('.hero__eyebrow, .hero__note')
    const headline = hero.querySelectorAll('.hero__headline > span')
    const wordmark = hero.querySelector('.hero__wordmark')
    const dots = hero.querySelector('.hero__dots')

    gsap.set([...heroBits, ...headline, wordmark, dots].filter(Boolean), { autoAlpha: 0 })
    gsap.set(headline, { yPercent: 25 })
    gsap.set(wordmark, { yPercent: 18 })

    const tl = gsap.timeline({ delay: 0.15 })
    tl.to(headline, { yPercent: 0, autoAlpha: 1, duration: 0.75, stagger: 0.05 }, 0)
      .to(
        heroBits,
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: 0.75,
          stagger: 0.05,
        },
        0.1,
      )
      .to(wordmark, { autoAlpha: 1, yPercent: 0, duration: 0.9 }, 0.2)
      .to(dots, { autoAlpha: 1, duration: 0.5 }, 0.4)
    onCleanup(() => tl.kill())
  }

  // SplitText line reveals for statements
  scope.querySelectorAll('[data-split]').forEach((el) => {
    if (reducedMotion) return
    let split
    try {
      split = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' })
    } catch {
      return
    }
    gsap.set(split.lines, { yPercent: 100 })
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(split.lines, { yPercent: 0, duration: 0.75, stagger: 0.05, delay: 0.1 }),
    })
    onCleanup(() => {
      st.kill()
      split.revert()
    })
  })

  if (reducedMotion) {
    // With motion off the final values must be visible straight away; this also
    // restores labels such as "01" that are not animated numbers.
    scope.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = el.dataset.count || ''
    })
    return
  }

  const textEls = [...scope.querySelectorAll(TEXT_BLOCKS)]
  const cardEls = [...scope.querySelectorAll(CARD_BLOCKS)]
  const all = [...textEls, ...cardEls]
  if (!all.length) return

  gsap.set(textEls, { autoAlpha: 0, yPercent: 8 })
  if (cardEls.length) gsap.set(cardEls, { autoAlpha: 0, y: 26 })

  const batch = (els, vars) =>
    ScrollTrigger.batch(els, {
      start: 'top 92%',
      once: true,
      onEnter: (items) => gsap.to(items, vars),
    })

  batch(textEls, { autoAlpha: 1, yPercent: 0, duration: 0.75, stagger: 0.05, delay: 0.1, overwrite: true })
  if (cardEls.length) {
    batch(cardEls, { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.05, delay: 0.15, overwrite: true })
  }

  // Counters (home stats). Only plain whole numbers without leading zeros
  // animate; labels like "01" or "03" stay as written.
  scope.querySelectorAll('[data-count]').forEach((el) => {
    const raw = el.dataset.count || ''
    const end = Number(raw)
    if (!/^(0|[1-9]\d*)$/.test(raw) || !Number.isFinite(end)) return
    const state = { v: 0 }
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(state, {
          v: end,
          duration: 1.3,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(state.v))
          },
        }),
    })
    onCleanup(() => st.kill())
  })
}
