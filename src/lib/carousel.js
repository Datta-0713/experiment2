/**
 * Wrap a carousel track offset into the middle copy [n, 2n) of a three-copy
 * loop. Unlike a single-step recentre, modular arithmetic keeps the result
 * correct even when an offset lands multiple clone sets away (fast fling,
 * long keyboard run or resize mid-animation). Pure so it can be unit tested.
 */
export function wrapToMiddle(value, n) {
  const count = Number(n)
  if (!Number.isFinite(count) || count <= 0) return 0
  return count + ((((Math.round(value) - count) % count) + count) % count)
}
