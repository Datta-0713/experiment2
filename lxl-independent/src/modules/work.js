import { gsap, Draggable, Observer, desktop } from '../lib/gsap.js'
import { onCleanup } from '../lib/context.js'
import { lockScroll, unlockScroll } from '../lib/scroll.js'

/**
 * Work index carousel.
 * Desktop: infinite, centre-mode draggable track (three copies of the visible
 * set, recentred when inertia settles) with wheel, keyboard and filter support.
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

  if (!filterButtons.some((b) => b.dataset.filter === filter)) filter = 'all'

  const total = () => visible.length
  const pad = (n) => String(n).padStart(2, '0')

  const updateHud = () => {
    if (currentEl) currentEl.textContent = pad(active + 1)
    if (bar) bar.style.width = `${((active + 1) / total()) * 100}%`
  }

  const setActive = (index, force = false) => {
    if (!slides.length) return
    const n = total()
    const next = ((index % n) + n) % n
    if (next === active && !force) return
    active = next
    slides.forEach((slide, i) => slide.classList.toggle('is-active', ((i % n) + n) % n === active))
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
    gsap.set(track, { x: -pos * step })
    setActive(Math.round(pos))
  }

  const normalize = () => {
    if (!desktop() || !slides.length) return
    const n = total()
    let idx = Math.round(pos)
    if (idx < n || idx >= n * 2) {
      idx = idx < n ? idx + n : idx - n
      pos = idx
      gsap.set(track, { x: -pos * step })
      try {
        draggable?.update()
      } catch {
        /* draggable may be mid-destroy */
      }
    }
    setActive(Math.round(pos), true)
  }

  const animateTo = (target) => {
    gsap.killTweensOf(track)
    const proxy = { v: pos }
    gsap.to(proxy, {
      v: target,
      duration: 0.6,
      ease: 'power3.out',
      onUpdate: () => {
        pos = proxy.v
        gsap.set(track, { x: -pos * step })
        setActive(Math.round(pos))
      },
      onComplete: normalize,
    })
  }

  const go = (dir) => {
    if (!desktop()) return
    animateTo(Math.round(pos) + dir)
  }

  const killDraggable = () => {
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
    if (!slides.length) return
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

  const build = () => {
    killDraggable()
    track.innerHTML = ''
    visible = filter === 'all' ? originals.slice() : originals.filter((el) => el.dataset.cat === filter)
    if (countEl) countEl.textContent = String(visible.length)
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)))
    if (!visible.length) return

    const copies = desktop() ? 3 : 1
    for (let c = 0; c < copies; c += 1) {
      visible.forEach((el) => {
        const node = el.cloneNode(true)
        if (c > 0) {
          node.setAttribute('aria-hidden', 'true')
          node.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'))
        }
        track.appendChild(node)
      })
    }

    slides = [...track.children]
    active = 0
    pos = desktop() ? visible.length : 0

    if (desktop()) {
      root.classList.add('is-carousel')
      if (!locked) {
        lockScroll()
        locked = true
      }
      requestAnimationFrame(() => {
        measure()
        pos = visible.length
        applyX()
        buildDraggable()
        setActive(0, true)
      })
    } else {
      root.classList.remove('is-carousel')
      track.style.transform = ''
      if (locked) {
        unlockScroll()
        locked = false
      }
      requestAnimationFrame(() => {
        measure()
        setActiveFromScroll()
      })
    }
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
        gsap.killTweensOf(track)
      },
      onDrag() {
        dragDelta = this.x - this.startX
        const x = gsap.getProperty(track, 'x')
        pos = -x / step
        setActive(Math.round(pos))
      },
      onThrowUpdate() {
        const x = gsap.getProperty(track, 'x')
        pos = -x / step
        setActive(Math.round(pos))
      },
      onDragEnd() {
        setActive(Math.round(pos), true)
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
    if (!desktop()) return
    const slide = e.target.closest('[data-slide]')
    if (!slide) return
    const idx = slides.indexOf(slide)
    if (idx >= 0) animateTo(idx)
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
    if (!desktop()) return
    measure()
    gsap.set(track, { x: -pos * step })
    try {
      draggable?.update()
    } catch {
      /* ignore */
    }
  }
  window.addEventListener('resize', onResize)

  build()

  onCleanup(() => {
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
