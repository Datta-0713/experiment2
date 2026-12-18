// Per-page teardown registry: observers, listeners, tweens.
const jobs = new Set()

export function onCleanup(fn) {
  jobs.add(fn)
}

export function runCleanup() {
  for (const fn of jobs) {
    try {
      fn()
    } catch (err) {
      console.warn('cleanup failed', err)
    }
  }
  jobs.clear()
}

export function listen(target, type, handler, opts) {
  target.addEventListener(type, handler, opts)
  onCleanup(() => target.removeEventListener(type, handler, opts))
}

export function observer(target, callback, options) {
  const io = new IntersectionObserver(callback, options)
  io.observe(target)
  onCleanup(() => io.disconnect())
  return io
}
