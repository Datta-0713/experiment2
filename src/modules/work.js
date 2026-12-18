import { gsap, Draggable, Observer, desktop } from '../lib/gsap.js'
import { onCleanup } from '../lib/context.js'
import { lockScroll, unlockScroll } from '../lib/scroll.js'
import { wrapToMiddle } from '../lib/carousel.js'

/**
 * Work index carousel.
 * Desktop: infinite, centre-mode draggable track (three copies of the visible
 * set; the middle copy is the accessible one and the track recentres into it
 * with modular arithmetic, so recentring is correct even after a fling spans
 * more than one clone set) with wheel, keyboard and filter support.
 * Mobile: native horizontal scroll-snap instead of a locked viewport.
 */
export function initWork(scope) {
  const root = scope.querySelector('[data-work]')
  if (!root) return
  const stage = root.querySelector('[data-work-stage]')
  const track = root.querySelector('[data-work-track]')
  const filterButtons = [...root.querySelectorAll('[data-filter]')]
  const currentEl = root.querySelector('[data-work-index]')
  const countEl = root.querySelector('[data-work-count]')
  const bar = root.querySelector('[data-work-bar]')
  const emptyEl = root.querySelector('[data-work-empty]')
  const statusEl = root.querySelector('[data-work-status]')
  if (!stage || !track) return

  const originals = [...track.children]
  const mql = window.matchMedia('(min-width: 992px)')
  let filter = new URLSearchParams(window.location.search).get('filter') || 'all'
  let slides = []
  let visible = originals
  let step = 0
  let pos = 0
  let active = 0
  let draggable = null
  let wheelObserver = null
  let locked = false
  let dragDelta = 0
  let lastWheel = 0
  let scrollTimer = 0
  let snapTimer = 0
  let lastThrow = 0
  let generation = 0

  if (!filterButtons.some((b) => b.dataset.filter === filter)) filter = 'all'

  const total = () => visible.length
  const pad = (n) => String(n).padStart(2, '0')
  const filterLabel = (slug = filter) => {
    const btn = filterButtons.find((b) => b.dataset.filter === slug)
    return (btn?.textContent || slug).trim()
  }

  const updateHud = () => {
    const n = total()
    if (currentEl) currentEl.textContent = n ? pad(active + 1) : '00'
    if (bar) bar.style.width = n ? `${((active + 1) / n) * 100}%` : '0%'
  }

  const setActive = (index, force = false) => {
    const n = total()
    if (!slides.length || !n) {
      active = 0
      return
    }
    const next = ((index % n) + n) % n
    if (next === active && !force) return
    active = next
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i % n === active))
    updateHud()
  }

  const measure = () => {
    const first = slides[0]
    if (!first) return
    const styles = getComputedStyle(track)
    const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0
    step = first.getBoundingClientRect().width + gap
  }

  const applyX = () => {
    if (!step) return
    gsap.set(track, { x: -pos * step })
    setActive(Math.round(pos))
  }

  // Offset wrapping into the middle copy lives in src/lib/carousel.js (unit tested).
  const normalize = () => {
    if (!desktop() || !slides.length) return
    const n = total()
    if (!n) return
    // Always snap to a whole slide and recentre into the middle copy, even
    // when the rounded index already sits in the middle set: inertia can stop
    // between two slides, which would leave the track off-centre and the
    // active index fractional.
    const target = wrapToMiddle(Math.round(pos), n)
    pos = target
    window.clearTimeout(snapTimer)
    snapTimer = 0
    if (step) gsap.set(track, { x: -pos * step })
    try {
      draggable?.update()
    } catch {
      /* draggable may be mid-destroy */
    }
    setActive(target, true)
  }

  const animateTo = (target) => {
    if (!slides.length) return
    window.clearTimeout(snapTimer)
    snapTimer = 0
    gsap.killTweensOf(track)
    const proxy = { v: pos }
    gsap.to(proxy, {
      v: target,
      duration: 0.6,
      ease: 'power3.out',
      onUpdate: () => {
        pos = proxy.v
        if (step) gsap.set(track, { x: -pos * step })
        setActive(Math.round(pos))
      },
      onComplete: normalize,
    })
  }

  const go = (dir) => {
    if (!desktop() || !slides.length) return
    animateTo(Math.round(pos) + dir)
  }

  const killDraggable = () => {
    window.clearTimeout(snapTimer)
    snapTimer = 0
    if (draggable) {
      draggable.kill()
      draggable = null
    }
    if (wheelObserver) {
      wheelObserver.kill()
      wheelObserver = null
    }
  }

  const setActiveFromScroll = () => {
    if (!slides.length) {
      active = 0
      updateHud()
      return
    }
    const mid = stage.scrollLeft + stage.clientWidth / 2
    let best = 0
    let bestDist = Infinity
    slides.forEach((slide, i) => {
      const r = slide.getBoundingClientRect()
      const sr = stage.getBoundingClientRect()
      const centre = r.left - sr.left + stage.scrollLeft + r.width / 2
      const dist = Math.abs(centre - mid)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    setActive(best, true)
  }

  const buildDraggable = () => {
    if (!desktop() || !slides.length) return
    draggable = Draggable.create(track, {
      type: 'x',
      inertia: true,
      edgeResistance: 0.85,
      dragResistance: 0.05,
      cursor: 'grab',
      activeCursor: 'grabbing',
      onPress() {
        dragDelta = 0
        window.clearTimeout(snapTimer)
        snapTimer = 0
        gsap.killTweensOf(track)
      },
      onDrag() {
        dragDelta = this.x - this.startX
        const x = gsap.getProperty(track, 'x')
        if (!step) measure()
        pos = step ? -x / step : 0
        setActive(Math.round(pos))
      },
      onThrowUpdate() {
        lastThrow = performance.now()
        const x = gsap.getProperty(track, 'x')
        if (!step) measure()
        pos = step ? -x / step : 0
        setActive(Math.round(pos))
      },
      onDragEnd() {
        setActive(Math.round(pos), true)
        // A slow release can end without a throw tween; watch for silence on
        // the track and snap/recentre once inertia has really stopped.
        const settle = () => {
          snapTimer = 0
          if (performance.now() - lastThrow > 140) normalize()
          else snapTimer = window.setTimeout(settle, 80)
        }
        window.clearTimeout(snapTimer)
        snapTimer = window.setTimeout(settle, 140)
      },
      onThrowComplete() {
        normalize()
      },
    })[0]

    wheelObserver = Observer.create({
      target: stage,
      type: 'wheel',
      preventDefault: true,
      onWheel: (self) => {
        const now = performance.now()
        if (now - lastWheel < 420) return
        lastWheel = now
        go(self.deltaY > 0 ? 1 : -1)
      },
    })
  }

  const releaseCarousel = () => {
    root.classList.remove('is-carousel')
    track.style.transform = ''
    if (locked) {
      unlockScroll()
      locked = false
    }
  }

  const announce = (message) => {
    if (statusEl) statusEl.textContent = message
  }

  const build = () => {
    generation += 1
    const current = generation
    killDraggable()
    gsap.killTweensOf(track)
    track.innerHTML = ''
    track.style.transform = ''
    slides = []
    active = 0
    pos = 0

    visible = filter === 'all' ? originals.slice() : originals.filter((el) => el.dataset.cat === filter)
    if (countEl) countEl.textContent = String(visible.length)
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)))
    stage.classList.toggle('is-empty', visible.length === 0)
    if (emptyEl) emptyEl.hidden = visible.length > 0
    updateHud()

    if (!visible.length) {
      releaseCarousel()
      announce(`No projects in ${filterLabel()}. Choose another filter.`)
      return
    }

    const copies = desktop() ? 3 : 1
    // With three desktop copies the middle one is the copy that sits in view,
    // so it carries the real, focusable links; the outer copies are hidden
    // clones used only to make the loop seamless.
    const accessibleCopy = desktop() ? 1 : 0
    for (let c = 0; c < copies; c += 1) {
      visible.forEach((el) => {
        const node = el.cloneNode(true)
        if (c !== accessibleCopy) {
          node.setAttribute('aria-hidden', 'true')
          node.querySelectorAll('a, button').forEach((a) => a.setAttribute('tabindex', '-1'))
        }
        track.appendChild(node)
      })
    }

    slides = [...track.children]
    pos = desktop() ? visible.length : 0

    if (desktop()) {
      root.classList.add('is-carousel')
      if (!locked) {
        lockScroll()
        locked = true
      }
      requestAnimationFrame(() => {
        if (current !== generation) return
        measure()
        pos = visible.length
        applyX()
        buildDraggable()
        setActive(0, true)
      })
    } else {
      releaseCarousel()
      requestAnimationFrame(() => {
        if (current !== generation) return
        measure()
        setActiveFromScroll()
      })
    }

    announce(
      filter === 'all'
        ? `Showing all ${visible.length} projects.`
        : `Showing ${visible.length} ${filterLabel()} projects.`,
    )
  }

  // click suppression after a drag
  const onClickCapture = (e) => {
    if (Math.abs(dragDelta) > 6) {
      e.preventDefault()
      e.stopPropagation()
      dragDelta = 0
    }
  }

  const onScroll = () => {
    if (desktop()) return
    window.clearTimeout(scrollTimer)
    scrollTimer = window.setTimeout(setActiveFromScroll, 80)
  }

  const onKeydown = (e) => {
    if (!desktop()) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (!root.contains(document.activeElement) && document.activeElement !== document.body) return
      e.preventDefault()
      go(e.key === 'ArrowRight' ? 1 : -1)
    }
  }

  const onFocusIn = (e) => {
    if (!desktop() || !slides.length) return
    const slide = e.target.closest('[data-slide]')
    if (!slide) return
    const idx = slides.indexOf(slide)
    if (idx < 0) return
    // Browsers scroll a horizontally scrollable stage to reveal a focused
    // slide; reset that native scroll before animating the carousel transform
    // so the two positions cannot fight each other.
    requestAnimationFrame(() => {
      if (!slides.includes(slide)) return
      stage.scrollLeft = 0
      animateTo(idx)
    })
  }

  filterButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      const next = btn.dataset.filter
      if (next === filter) return
      filter = next
      const url = new URL(window.location.href)
      if (filter === 'all') url.searchParams.delete('filter')
      else url.searchParams.set('filter', filter)
      history.replaceState({}, '', url)
      build()
    }),
  )

  stage.addEventListener('click', onClickCapture, true)
  stage.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('focusin', onFocusIn)
  const onMql = () => build()
  mql.addEventListener('change', onMql)

  const onResize = () => {
    if (!desktop() || !slides.length) return
    measure()
    if (step) gsap.set(track, { x: -pos * step })
    try {
      draggable?.update()
    } catch {
      /* ignore */
    }
  }
  window.addEventListener('resize', onResize)

  build()

  onCleanup(() => {
    // Invalidate any requestAnimationFrame callbacks queued by an in-flight build.
    generation += 1
    killDraggable()
    gsap.killTweensOf(track)
    stage.removeEventListener('click', onClickCapture, true)
    stage.removeEventListener('scroll', onScroll)
    document.removeEventListener('keydown', onKeydown)
    document.removeEventListener('focusin', onFocusIn)
    mql.removeEventListener('change', onMql)
    window.removeEventListener('resize', onResize)
    window.clearTimeout(scrollTimer)
    if (locked) {
      unlockScroll()
      locked = false
    }
    root.classList.remove('is-carousel')
  })
}
