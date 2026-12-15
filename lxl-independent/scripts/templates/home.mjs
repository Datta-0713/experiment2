import { SITE, VALUES, TESTIMONIALS, TESTIMONIAL_NOTE, WHY_INTRO } from '../../src/data/site.js'
import { SERVICES } from '../../src/data/services.js'
import { PROJECTS } from '../../src/data/projects.js'
import { photo, icon, esc } from '../lib/markup.mjs'
import { videoPlayer, ctaBlock, marquee, studiosBand } from './partials.mjs'

const heroImages = [987577, 1066171, 28146010, 30743730, 33714925, 19432555]
const aboutImages = [7513459, 19612612, 36287813]
const featured = ['nightshift', 'ember', 'paper-sky', 'golden-hour'].map((slug) => PROJECTS.find((p) => p.slug === slug))

function hero() {
  return `<section class="hero" data-hero aria-labelledby="hero-title">
    <div class="hero__media" data-hero-cycle>
      ${heroImages
        .map((id, i) =>
          photo(id, {
            sizes: '(max-width: 991px) 100vw, 50vw',
            widths: [1600, 1000],
            priority: i === 0,
            cls: i === 0 ? 'is-active' : '',
          }),
        )
        .join('')}
      <div class="hero__dots" role="group" aria-label="Hero image">
        ${heroImages.map((id, i) => `<button type="button" data-hero-dot="${i}" aria-label="Show image ${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}
      </div>
    </div>
    <div class="hero__body">
      <p class="hero__eyebrow eyebrow">${esc(SITE.tagline)} — London</p>
      <h1 class="hero__headline" id="hero-title" data-hero-line>
        <span>Real craft.</span>
        <span class="hand">Real people.</span>
        <span>Real results.</span>
      </h1>
      <p class="hero__note" data-hero-line>Key art, unit stills and campaigns for people who care how it looks when it lands.</p>
      <span class="hero__scroll" aria-hidden="true">Scroll</span>
    </div>
    <div class="hero__wordmark" aria-hidden="true">form<span class="amp">&amp;</span>field</div>
  </section>`
}

function zoom() {
  return `<section class="zoom" data-zoom aria-labelledby="zoom-title">
    <div class="zoom__sticky">
      <div class="zoom__media" data-zoom-media>
        <video playsinline muted loop preload="none" poster="/media/video/zoom-poster.jpg" data-bg-video data-src="/media/video/zoom.mp4" aria-hidden="true" tabindex="-1"></video>
      </div>
      <div class="zoom__scrim" aria-hidden="true"></div>
      <div class="zoom__content">
        <p class="eyebrow">Studio film — 2026</p>
        <h2 class="zoom__title" id="zoom-title" data-split>We make pictures that <span class="hand">move</span> people, then make sure they land.</h2>
        <button class="pill pill--fill" type="button" data-showreel-open aria-haspopup="dialog">${icon.play} Play showreel</button>
        <p class="zoom__lines"><span>Key art</span><span>Unit</span><span>Social</span><span>EPK</span><span>Studios</span></p>
      </div>
    </div>
  </section>`
}

function serviceCards() {
  return SERVICES.map(
    (s, i) => `<a class="svc-card" href="/services/${s.slug}/" data-stack-card>
      <div class="svc-card__body">
        <div class="svc-card__top"><span>0${i + 1} — ${esc(s.tags[0])}</span><span>${esc(s.meta.typical)}</span></div>
        <div>
          <h3 class="svc-card__title">${esc(s.title)}</h3>
          <p class="svc-card__desc">${esc(s.short)}</p>
        </div>
        <span class="svc-card__link">Explore ${icon.arrowNE}</span>
        <span class="svc-card__ghost" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      </div>
      <div class="svc-card__media">${photo(s.image, { sizes: '(max-width: 991px) 100vw, 34rem', widths: [1000, 640] })}</div>
    </a>`,
  ).join('')
}

function servicesStack() {
  return `<section class="svc-stack" data-stack aria-labelledby="services-title">
    <div class="svc-stack__sticky">
      <div class="svc-stack__head">
        <h2 id="services-title"><span class="hand">Our</span>Services</h2>
        <p class="svc-stack__count"><span data-stack-current>01</span> / 08</p>
      </div>
      <div class="svc-stack__stage" data-stack-stage>
        ${serviceCards()}
      </div>
      <div class="svc-stack__progress" aria-hidden="true">
        ${SERVICES.map((_, i) => `<i${i === 0 ? ' class="is-on"' : ''}></i>`).join('')}
      </div>
    </div>
  </section>`
}

function about() {
  return `<section class="section--flush" aria-labelledby="about-title">
    <div class="shell">
      <div class="about" data-about>
        <div class="about__text">
          <h2 class="section__title" id="about-title"><span class="hand">Behind the work</span>A studio built on trust &amp; craft.</h2>
          <p class="about__lede">We are producers, photographers and editors who prefer small crews and short chains of command. One team from treatment to delivery.</p>
          <p class="about__lede muted">Fourteen years of shoots in studios, streets, venues and whatever space the brief actually needs.</p>
          <a class="pill" href="/about/">Meet the studio ${icon.arrowNE}</a>
          <dl class="stats">
            ${SITE.stats
              .map(
                (s) => `<div><dt class="stat__num"><span data-count="${s.value}">0</span>${esc(s.suffix)}</dt><dd class="stat__label">${esc(s.label)}</dd></div>`,
              )
              .join('')}
          </dl>
        </div>
        <div class="about__media" data-about-media>
          ${aboutImages
            .map((id, i) =>
              photo(id, { sizes: '(max-width: 991px) 100vw, 46vw', widths: [1600, 1000], cls: i === 0 ? 'is-active' : '' }),
            )
            .join('')}
          <span class="about__badge">On set — London, 2026</span>
        </div>
      </div>
    </div>
  </section>`
}

function ftCard(p, i) {
  return `<a class="ft-card" href="/work/${p.slug}/" data-ft-card>
    <div class="ft-card__media">${photo(p.cover, { sizes: '100vw', widths: [1600, 1000] })}</div>
    <span class="ft-card__index">${esc(p.category.replace('-', ' '))} · ${esc(p.year)}</span>
    <div class="ft-card__content">
      <div>
        <h3 class="ft-card__title">${esc(p.title)}</h3>
        <p class="ft-card__meta"><span>${esc(p.client)}</span><span>${esc(p.location)}</span><span>${esc(p.services.join(' · '))}</span></p>
      </div>
      <span class="ft-card__go" aria-hidden="true">${icon.arrowNE}</span>
    </div>
  </a>`
}

function featuredProjects() {
  return `<section class="ft-projects" aria-labelledby="ft-title">
    <div class="shell">
      <div class="ft-projects__head">
        <h2 id="ft-title">Discover some of our <span class="hand">favourite</span> projects.</h2>
        <a class="pill" href="/work/">All work ${icon.arrowNE}</a>
      </div>
      <div class="ft-stack" data-ft-stack>
        ${featured.map(ftCard).join('')}
      </div>
    </div>
  </section>`
}

function why() {
  return `<section class="why" data-theme-to="light" aria-labelledby="why-title">
    <div class="shell">
      <div class="why__grid">
        <div>
          <h2 class="why__title" id="why-title"><span class="hand">Why Form &amp; Field</span>Three things we <em>don't</em> compromise.</h2>
          <p class="why__intro">${esc(WHY_INTRO)}</p>
        </div>
        <ul class="why__list">
          ${VALUES.map(
            (v, i) => `<li class="why__item">
              <span class="num">0${i + 1}</span>
              <h3>${esc(v.title)}</h3>
              <span class="mark" aria-hidden="true">${icon.tick}</span>
              <p>${esc(v.body)}</p>
            </li>`,
          ).join('')}
        </ul>
      </div>
      <div class="quote" data-quote>
        <div class="quote__body">
          <span class="quote__mark" aria-hidden="true">&ldquo;</span>
          <blockquote class="quote__text" data-quote-text>${esc(TESTIMONIALS[0].quote)}</blockquote>
          <p class="quote__who"><strong data-quote-name>${esc(TESTIMONIALS[0].name)}</strong> — <span data-quote-role>${esc(TESTIMONIALS[0].role)}</span></p>
          <div class="quote__controls">
            <button type="button" data-quote-prev aria-label="Previous quote">${icon.chevronLeft}</button>
            <button type="button" data-quote-next aria-label="Next quote">${icon.chevronRight}</button>
            <div class="quote__dots">
              ${TESTIMONIALS.map((_, i) => `<button type="button" data-quote-dot="${i}" aria-label="Quote ${i + 1}" aria-current="${i === 0}"></button>`).join('')}
            </div>
            <span class="small muted" data-quote-count>01 / 0${TESTIMONIALS.length}</span>
          </div>
          <p class="small muted" style="margin-top:1rem">${esc(TESTIMONIAL_NOTE)}</p>
        </div>
        <div class="quote__portrait-wrap">
          <div class="quote__portrait" data-quote-portrait>
            ${TESTIMONIALS.map((t, i) =>
              photo(t.portrait, { sizes: '(max-width: 991px) 40vw, 18rem', widths: [640, 1000], cls: i === 0 ? 'is-active' : '' }),
            ).join('')}
          </div>
        </div>
      </div>
    </div>
  </section>`
}

export function homePage() {
  return `${hero()}
  ${zoom()}
  ${servicesStack()}
  ${about()}
  ${marquee()}
  ${featuredProjects()}
  ${why()}
  ${studiosBand()}
  ${ctaBlock()}`
}
