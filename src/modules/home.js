import { gsap, ScrollTrigger, SplitText, reducedMotion, desktop } from '../lib/gsap.js'
import { onCleanup, observer, listen } from '../lib/context.js'

function initHeroCycle(scope) {
  const stage = scope.querySelector('[data-hero-cycle]')
  if (!stage) return
  const imgs = [...stage.querySelectorAll('img')]
  const dots = [...stage.querySelectorAll('[data-hero-dot]')]
  if (imgs.length < 2) return

  let index = 0
  let timer = 0
  let inView = true

  const show = (n, restart = true) => {
    index = (n + imgs.length) % imgs.length
    imgs.forEach((img, i) => img.classList.toggle('is-active', i === index))
    dots.forEach((d, i) => d.setAttribute('aria-pressed', String(i === index)))
    const next = imgs[(index + 1) % imgs.length]
    next?.decode?.().catch(() => {})
    if (restart) start()
  }

  const start = () => {
    if (reducedMotion || !inView) return
    window.clearInterval(timer)
    timer = window.setInterval(() => show(index + 1, false), 1500)
  }
  const stop = () => window.clearInterval(timer)

  dots.forEach((dot) => listen(dot, 'click', () => show(Number(dot.dataset.heroDot))))

  observer(
    stage,
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true
      if (inView) start()
      else stop()
    },
    { threshold: 0.25 },
  )

  // Registered through the cleanup registry so navigating away with Barba
  // removes the document-level listener instead of leaking one per visit.
  listen(document, 'visibilitychange', () => {
    if (document.hidden) stop()
    else start()
  })

  start()
  onCleanup(stop)
}

function initZoom(scope) {
  const zoom = scope.querySelector('[data-zoom]')
  if (!zoom) return
  const media = zoom.querySelector('[data-zoom-media]')
  const video = zoom.querySelector('[data-bg-video]')
  const content = zoom.querySelector('.zoom__content')

  if (video) {
    observer(
      video,
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!video.src) video.src = video.dataset.src
            video.play().catch(() => {})
          } else {
            video.pause()
          }
        }
      },
      { rootMargin: '10% 0px', threshold: 0.05 },
    )
    onCleanup(() => video.pause())
  }

  if (reducedMotion || !media) return
  gsap.fromTo(
    media,
    { scale: 1.24 },
    {
      scale: 1.02,
      ease: 'none',
      scrollTrigger: { trigger: zoom, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    },
  )
  if (content) {
    gsap.fromTo(
      content,
      { yPercent: 7 },
      {
        yPercent: -7,
        ease: 'none',
        scrollTrigger: { trigger: zoom, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
      },
    )
  }
}

function initServiceStack(scope) {
  const section = scope.querySelector('[data-stack]')
  if (!section) return
  const cards = [...section.querySelectorAll('[data-stack-card]')]
  const current = section.querySelector('[data-stack-current]')
  const bars = [...section.querySelectorAll('.svc-stack__progress i')]
  if (cards.length < 2) return

  const rotations = [2.4, -1.8, 2.1, -2.4, 1.9, -2.1, 2.4, -1.8]
  let timeline = null

  const build = () => {
    if (timeline) {
      timeline.scrollTrigger?.kill()
      timeline.kill()
      timeline = null
    }
    // reduced motion: the list stacks in normal flow (see motion.css) and no
    // scrub is created, so cards never rely on a transform to be visible
    if (reducedMotion) {
      gsap.set(cards, { clearProps: 'transform' })
      return
    }
    const isDesktop = desktop()
    gsap.set(cards, { clearProps: 'transform' })
    cards.forEach((card, i) => {
      gsap.set(card, {
        yPercent: i === 0 ? 0 : 112,
        rotate: isDesktop ? rotations[i % rotations.length] : 0,
        transformOrigin: '50% 100%',
      })
    })

    timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        onUpdate: (self) => {
          const active = Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1)))
          if (current) current.textContent = String(active + 1).padStart(2, '0')
          bars.forEach((bar, i) => bar.classList.toggle('is-on', i <= active))
        },
      },
    })

    for (let i = 1; i < cards.length; i += 1) {
      // each card rests in place for most of its scroll unit, then rises late —
      // a continuous linear tween leaves every frame mid-transition and the
      // previous card showing through
      timeline.to(cards[i], { yPercent: 0, rotate: 0, duration: 0.42, ease: 'power2.inOut' }, i - 1 + 0.58)
    }
  }

  build()
  const mql = window.matchMedia('(min-width: 992px)')
  const onChange = () => build()
  mql.addEventListener('change', onChange)
  onCleanup(() => {
    mql.removeEventListener('change', onChange)
    if (timeline) {
      timeline.scrollTrigger?.kill()
      timeline.kill()
      timeline = null
    }
  })
}

function initAboutCycle(scope) {
  const about = scope.querySelector('[data-about]')
  if (!about) return
  const imgs = [...about.querySelectorAll('[data-about-media] img')]
  if (imgs.length < 2) return
  let active = 0
  const set = (i) => {
    if (i === active) return
    active = i
    imgs.forEach((img, idx) => img.classList.toggle('is-active', idx === i))
  }

  const st = ScrollTrigger.create({
    trigger: about,
    start: 'top 70%',
    end: 'bottom 55%',
    onUpdate: (self) => {
      const idx = Math.min(imgs.length - 1, Math.floor(self.progress * imgs.length * 0.999))
      set(idx)
    },
    onRefresh: (self) => {
      const idx = Math.min(imgs.length - 1, Math.floor(self.progress * imgs.length * 0.999))
      set(idx)
    },
  })
  onCleanup(() => st.kill())
}

function initFeaturedStack(scope) {
  const stack = scope.querySelector('[data-ft-stack]')
  if (!stack || reducedMotion) return
  const cards = [...stack.querySelectorAll('[data-ft-card]')]
  cards.forEach((card, i) => {
    const next = cards[i + 1]
    if (!next) return
    gsap.to(card, {
      scale: 0.95,
      y: -8,
      transformOrigin: '50% 0%',
      ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true },
    })
  })
}

function initStudioNotes(scope) {
  const root = scope.querySelector('[data-quote]')
  if (!root) return
  const textEl = root.querySelector('[data-quote-text]')
  const nameEl = root.querySelector('[data-quote-name]')
  const roleEl = root.querySelector('[data-quote-role]')
  const roleSep = root.querySelector('[data-quote-role-sep]')
  const portrait = root.querySelector('[data-quote-portrait]')
  const portraitImgs = [...(portrait?.querySelectorAll('img') || [])]
  const dots = [...root.querySelectorAll('[data-quote-dot]')]
  const counter = root.querySelector('[data-quote-count]')
  if (!textEl) return

  // Studio note copy travels in the dot buttons' data attributes, so the
  // runtime stays content-agnostic and never imports sample data.
  const items = dots
    .map((d) => ({
      quote: d.dataset.qText || '',
      name: d.dataset.qName || '',
      role: d.dataset.qRole || '',
    }))
    .filter((t) => t.quote)
  if (!items.length) return

  let index = 0
  let split = null
  let timer = 0
  let inView = false
  let paused = false
  let revealed = false

  const render = (n, animate = true) => {
    index = (n + items.length) % items.length
    const t = items[index]
    if (nameEl) nameEl.textContent = t.name
    if (roleEl) roleEl.textContent = t.role
    if (roleSep) roleSep.hidden = !t.role
    if (roleEl) roleEl.hidden = !t.role
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)))
    if (counter)
      counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`
    portraitImgs.forEach((img, i) => img.classList.toggle('is-active', i === index))

    if (split) {
      split.revert()
      split = null
    }
    textEl.textContent = t.quote
    portraitImgs[index]?.decode?.().catch(() => {})

    if (!animate || reducedMotion) {
      // Never leave the portrait hidden behind the reveal clip when motion is
      // off or when switching quotes without animation.
      if (portrait) gsap.set(portrait, { clearProps: 'clipPath' })
      return
    }
    if (portrait) {
      gsap.fromTo(
        portrait,
        { clipPath: 'circle(0% at 50% 50%)' },
        { clipPath: 'circle(50% at 50% 50%)', duration: 0.9, ease: 'power3.out', overwrite: true },
      )
    }
    try {
      split = new SplitText(textEl, { type: 'lines' })
      gsap.from(split.lines, { yPercent: 110, autoAlpha: 0, duration: 0.6, stagger: 0.04, overwrite: true })
    } catch {
      split = null
    }
  }

  const stop = () => window.clearInterval(timer)
  const start = () => {
    stop()
    if (reducedMotion || !inView || paused) return
    timer = window.setInterval(() => render(index + 1), 5000)
  }

  const go = (dir) => {
    render(index + dir)
    start()
  }

  const prev = root.querySelector('[data-quote-prev]')
  const next = root.querySelector('[data-quote-next]')
  if (prev) listen(prev, 'click', () => go(-1))
  if (next) listen(next, 'click', () => go(1))
  dots.forEach((d) =>
    listen(d, 'click', () => {
      render(Number(d.dataset.quoteDot))
      start()
    }),
  )

  listen(root, 'pointerenter', () => {
    paused = true
    stop()
  })
  listen(root, 'pointerleave', () => {
    paused = false
    start()
  })
  listen(root, 'focusin', () => {
    paused = true
    stop()
  })
  listen(root, 'focusout', (e) => {
    if (!root.contains(e.relatedTarget)) {
      paused = false
      start()
    }
  })

  observer(
    root,
    (entries) => {
      inView = entries[0]?.isIntersecting ?? false
      if (inView && !revealed) {
        revealed = true
        render(0, true)
      }
      if (inView) start()
      else stop()
    },
    { threshold: 0.3 },
  )

  if (portrait && !reducedMotion) gsap.set(portrait, { clipPath: 'circle(0% at 50% 50%)' })
  onCleanup(() => {
    stop()
    if (split) split.revert()
  })
}

export function initHome(scope) {
  initHeroCycle(scope)
  initZoom(scope)
  initServiceStack(scope)
  initAboutCycle(scope)
  initFeaturedStack(scope)
  initStudioNotes(scope)
}
