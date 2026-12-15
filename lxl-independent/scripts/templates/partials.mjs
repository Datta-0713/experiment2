import { SITE, MARQUEE } from '../../src/data/site.js'
import { photo, icon, esc } from '../lib/markup.mjs'
export function videoPlayer({
  src,
  poster,
  label,
  meta = 'Sound on',
  portrait = false,
  autoplay = false,
  cls = '',
}) {
  return `<div class="video ${portrait ? 'video--portrait' : ''} ${cls}" data-video data-src="${src}" data-poster="${poster}" data-autoplay="${autoplay}">
    <video playsinline preload="none" muted loop${autoplay ? ' autoplay' : ''} poster="${poster}" aria-label="${esc(label)}"></video>
    <div class="video__ui">
      <button class="video__btn" type="button" data-video-toggle aria-label="Play ${esc(label)}">
        <span data-video-icon>${icon.play}</span><span data-video-label>Play</span>
      </button>
      <button class="video__btn" type="button" data-video-mute aria-label="Unmute film">
        <span data-video-mute-icon>${icon.mute}</span>
      </button>
      <span class="video__meta">${esc(meta)}</span>
    </div>
  </div>`
}

// The reel uses the downloaded showreel frame rather than a stock still.
export function reelCardMarkup(cls = '') {
  return `<button class="reel ${cls}" type="button" data-showreel-open aria-haspopup="dialog" aria-label="Play the studio showreel">
    <img src="${SITE.showreel.poster}" alt="A camera crew on a lit set during the studio showreel" width="1600" height="900" loading="lazy" decoding="async" />
    <span class="reel__play" aria-hidden="true">${icon.play}</span>
    <span class="reel__label"><span>${esc(SITE.showreel.title)}</span><span>${esc(SITE.showreel.runtime)}</span></span>
  </button>`
}

export function marquee() {
  const items = MARQUEE.map((m) => `<span>${esc(m)}</span>`).join('')
  return `<div class="marquee" aria-hidden="true"><div class="marquee__track">${items}${items}</div></div>`
}

export function ctaBlock({ title = 'Got a production coming up?', hand = "Let's make something", note } = {}) {
  return `<section class="section cta" aria-label="Start a project">
    <div class="shell">
      <h2 class="cta__title"><span class="hand">${esc(hand)}</span>${esc(title)}</h2>
      <div class="cta__grid">
        ${reelCardMarkup()}
        <div class="cta__contact">
          <p class="small muted">${esc(note || 'Tell us what you are making, when it needs to land and who it is for. We reply within two working days.')}</p>
          <a class="cta__mail" href="mailto:${SITE.email}">${SITE.email} ${icon.arrowNE}</a>
          <div class="row">
            <a class="pill" href="/contact/">Start a brief ${icon.arrowNE}</a>
            <a class="pill" href="/services/">See services</a>
          </div>
          <p class="small muted">${esc(SITE.studioNote)}</p>
        </div>
      </div>
    </div>
  </section>`
}

export function sectionHead({ hand, title, note, id }) {
  return `<div class="section__head">
    <h2 class="section__title"${id ? ` id="${id}"` : ''}>${hand ? `<span class="hand">${esc(hand)}</span>` : ''}${title}</h2>
    ${note ? `<p class="section__note">${esc(note)}</p>` : ''}
  </div>`
}

export function photoPicture(id, opts) {
  return photo(id, opts)
}

export function studiosBand() {
  return `<section class="studios-promo" data-theme-to="studios" aria-labelledby="studios-promo-title">
    <div class="shell">
      <div class="studios-promo__panel">
        <div>
          <p class="studios-promo__eyebrow">Form &amp; Field Studios — London E2</p>
          <h2 class="studios-promo__title" id="studios-promo-title"><span class="hand">A room to make it in</span>Daylight, cyc and a crew that knows the space.</h2>
          <p class="studios-promo__copy">Two floors, a painted infinity cove and a green room that doesn’t feel like a corridor. Book the space on its own or with a production team attached.</p>
          <a class="pill" href="/studios/">Tour the studios ${icon.arrowNE}</a>
        </div>
        <div class="studios-promo__media">
          <div class="media media--landscape">${photo(3062541, { sizes: '(max-width: 991px) 45vw, 22vw', widths: [1000, 640] })}</div>
          <div class="media media--landscape">${photo(31236094, { sizes: '(max-width: 991px) 45vw, 22vw', widths: [1000, 640] })}</div>
          <div class="studios-promo__badge"><span>1,850 sq ft</span><span>North light</span><span>Step-free</span></div>
        </div>
      </div>
    </div>
  </section>`
}
