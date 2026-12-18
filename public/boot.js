/* Independent recovery for the intro loader.
   This plain script loads in <head> ahead of the module bundle, so it still
   runs if the bundle fails to download or evaluate (or arrives very late). It
   takes the scroll lock up front, then releases both the overlay and the lock
   at 8s — the same deadline as the CSS failsafe in boot.css — unless loader.js
   finished first and already set __ffLoaderDone.

   The element lookup happens inside release(), i.e. at the deadline, long
   after the parser has inserted the loader markup in <body>; it is never
   looked up at head time. loader.js checks __ffLoaderDone before it touches
   the loading state, so a bundle that boots after the deadline exits quietly
   instead of restarting the overlay. */
;(function () {
  var root = document.documentElement
  var FAILSAFE_MS = 8000

  // Reduced motion never shows the loader, so there is nothing to recover.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  function release() {
    if (window.__ffLoaderDone) return
    window.__ffLoaderDone = true
    var loader = document.querySelector('[data-loader]')
    if (loader) loader.setAttribute('data-loader-state', 'done')
    root.classList.remove('is-loading')
  }

  root.classList.add('is-loading')
  window.setTimeout(release, FAILSAFE_MS)
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) release()
  })
})()
