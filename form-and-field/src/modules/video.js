import { observer, listen, onCleanup } from '../lib/context.js'

const ICONS = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5-1.5 5 9m0-9-5 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  sound:
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12 0a4 4 0 0 1 0 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
}

export function initVideos(scope) {
  scope.querySelectorAll('[data-video]').forEach((box) => {
    const video = box.querySelector('video')
    if (!video) return
    const toggle = box.querySelector('[data-video-toggle]')
    const muteBtn = box.querySelector('[data-video-mute]')
    const iconEl = box.querySelector('[data-video-icon]')
    const labelEl = box.querySelector('[data-video-label]')
    const muteIcon = box.querySelector('[data-video-mute-icon]')
    const src = box.dataset.src
    const autoplay = box.dataset.autoplay === 'true'
    let loaded = false

    const load = () => {
      if (loaded) return
      loaded = true
      if (src) video.src = src
      video.load()
    }

    const sync = () => {
      const playing = !video.paused && !video.ended
      box.classList.toggle('is-playing', playing)
      if (iconEl) iconEl.innerHTML = playing ? ICONS.pause : ICONS.play
      if (labelEl) labelEl.textContent = playing ? 'Pause' : 'Play'
      if (toggle) toggle.setAttribute('aria-label', playing ? 'Pause film' : 'Play film')
    }

    if (toggle) {
      listen(toggle, 'click', () => {
        load()
        if (video.paused) video.play().catch(() => {})
        else video.pause()
      })
    }

    if (muteBtn) {
      listen(muteBtn, 'click', () => {
        video.muted = !video.muted
        if (!video.muted) video.volume = 0.8
        if (muteIcon) muteIcon.innerHTML = video.muted ? ICONS.mute : ICONS.sound
        muteBtn.setAttribute('aria-label', video.muted ? 'Unmute film' : 'Mute film')
      })
    }

    listen(video, 'play', sync)
    listen(video, 'pause', sync)

    // Stop playback when the page is swapped out so audio never carries over
    // into the next route.
    onCleanup(() => {
      if (!video.paused) video.pause()
    })

    observer(
      box,
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            load()
            if (autoplay) video.play().catch(() => {})
          } else if (!video.paused) {
            video.pause()
          }
        }
      },
      { rootMargin: '220px 0px', threshold: 0.08 },
    )
  })
}
