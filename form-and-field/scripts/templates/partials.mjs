import { photo, icon, esc, posterUrl } from '../lib/markup.mjs'

/** Video player with poster + play/mute controls. `video` is a normalised video object. */
export function videoPlayer(video, { cls = '' } = {}) {
  if (!video || !video.src) return ''
  const poster = posterUrl(video.poster)
  const label = video.label || 'Studio film'
  return `<div class="video ${video.portrait ? 'video--portrait' : ''} ${cls}" data-video data-src="${esc(video.src)}" data-poster="${esc(poster)}" data-autoplay="${Boolean(video.autoplay)}">
    <video playsinline preload="none" muted loop${video.autoplay ? ' autoplay' : ''} poster="${esc(poster)}" aria-label="${esc(label)}"></video>
    <div class="video__ui">
      <button class="video__btn" type="button" data-video-toggle aria-label="Play ${esc(label)}">
        <span data-video-icon>${icon.play}</span><span data-video-label>Play</span>
      </button>
      <button class="video__btn" type="button" data-video-mute aria-label="Unmute film">
        <span data-video-mute-icon>${icon.mute}</span>
      </button>
      <span class="video__meta">${esc(video.meta)}</span>
    </div>
  </div>`
}

// The reel card uses the showreel's own poster frame.
export function reelCardMarkup(content, cls = '') {
  const { site } = content
  const sr = site.showreel || {}
  const poster = sr.poster || {}
  const src = posterUrl(poster)
  const width = Number(poster.width) || 1600
  const height = Number(poster.height) || 900
  return `<button class="reel ${cls}" type="button" data-showreel-open aria-haspopup="dialog">
    <img src="${esc(src)}" alt="" width="${width}" height="${height}" loading="lazy" decoding="async" />
    <span class="reel__play" aria-hidden="true">${icon.play}</span>
    <span class="reel__label"><span class="sr-only">Play </span><span>${esc(sr.title)}</span><span>${esc(sr.runtime)}</span></span>
  </button>`
}

export function marquee(content) {
  const items = (content.site.marquee || []).map((m) => `<span>${esc(m)}</span>`).join('')
  return `<div class="marquee" aria-hidden="true"><div class="marquee__track">${items}${items}</div></div>`
}

export function ctaBlock(content, overrides = {}) {
  const { site } = content
  const cta = { ...(content.homepage?.cta || {}), ...overrides }
  const hand = overrides.hand || cta.hand || "Let's make something"
  const title = overrides.title || cta.title || 'Got a production coming up?'
  const note =
    overrides.note ||
    cta.note ||
    'Tell us what you are making, when it needs to land and who it is for. We reply within two working days.'
  const briefLabel = overrides.briefLabel || cta.briefLabel || 'Start a brief'
  const servicesLabel = overrides.servicesLabel || cta.servicesLabel || 'See services'
  return `<section class="section cta" aria-label="Start a project">
    <div class="shell">
      <h2 class="cta__title"><span class="hand">${esc(hand)}</span>${esc(title)}</h2>
      <div class="cta__grid">
        ${reelCardMarkup(content)}
        <div class="cta__contact">
          <p class="small muted">${esc(note)}</p>
          <a class="cta__mail" href="mailto:${esc(site.email)}">${esc(site.email)} ${icon.arrowNE}</a>
          <div class="row">
            <a class="pill" href="/contact/">${esc(briefLabel)} ${icon.arrowNE}</a>
            <a class="pill" href="/services/">${esc(servicesLabel)}</a>
          </div>
          <p class="small muted">${esc(site.studioNote)}</p>
        </div>
      </div>
    </div>
  </section>`
}

export function sectionHead({ hand, title, note, id }) {
  return `<div class="section__head">
    <h2 class="section__title"${id ? ` id="${esc(id)}"` : ''}>${hand ? `<span class="hand">${esc(hand)}</span>` : ''}${title}</h2>
    ${note ? `<p class="section__note">${esc(note)}</p>` : ''}
  </div>`
}

export function photoPicture(img, opts) {
  return photo(img, opts)
}

export function studiosBand(content) {
  const band = content.homepage?.studiosBand || {}
  const images = band.images || []
  return `<section class="studios-promo" data-theme-to="studios" aria-labelledby="studios-promo-title">
    <div class="shell">
      <div class="studios-promo__panel">
        <div>
          <p class="studios-promo__eyebrow">${esc(band.eyebrow || 'Form & Field Studios — London E2')}</p>
          <h2 class="studios-promo__title" id="studios-promo-title"><span class="hand">${esc(band.titleHand || 'A room to make it in')}</span>${esc(band.title || '')}</h2>
          <p class="studios-promo__copy">${esc(band.copy || '')}</p>
          <a class="pill" href="/studios/">${esc(band.ctaLabel || 'Tour the studios')} ${icon.arrowNE}</a>
        </div>
        <div class="studios-promo__media">
          ${images
            .slice(0, 2)
            .map(
              (img) =>
                `<div class="media media--landscape">${photo(img, { sizes: '(max-width: 991px) 45vw, 22vw', widths: [1000, 640], aspect: 16 / 10 })}</div>`,
            )
            .join('')}
          <div class="studios-promo__badge">${(band.badge || []).map((b) => `<span>${esc(b)}</span>`).join('')}</div>
        </div>
      </div>
    </div>
  </section>`
}
