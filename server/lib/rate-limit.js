// Simple fixed-window rate limiter. Serverless instances are short-lived, so
// this blunts bursts against one instance rather than guaranteeing a global
// quota; that is proportionate for a low-traffic studio enquiry form.

export function createRateLimiter({ windowMs, max, maxKeys = 5000 }) {
  const hits = new Map()

  const prune = (now) => {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key)
    }
    while (hits.size > maxKeys) {
      const oldest = hits.keys().next().value
      hits.delete(oldest)
    }
  }

  return {
    /** Returns { allowed, remaining, retryAfterSec }. */
    check(key, now = Date.now()) {
      let entry = hits.get(key)
      if (!entry || entry.resetAt <= now) {
        if (hits.size >= maxKeys) prune(now)
        entry = { count: 0, resetAt: now + windowMs }
        hits.set(key, entry)
      }
      entry.count += 1
      const remaining = Math.max(0, max - entry.count)
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      return { allowed: entry.count <= max, remaining, retryAfterSec }
    },
    reset() {
      hits.clear()
    },
    size() {
      return hits.size
    },
  }
}
