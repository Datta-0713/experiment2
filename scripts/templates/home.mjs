import { photo, icon, esc, renderParts, posterUrl } from '../lib/markup.mjs'
import { ctaBlock, marquee, studiosBand } from './partials.mjs'

function hero(content) {
  const { homepage, site } = content
  const h = homepage.hero
  return `<section class="hero" data-hero aria-labelledby="hero-title">
    <div class="hero__media" data-hero-cycle>
      ${h.images
        .map((img, i) =>
          photo(img, {
            sizes: '(max-width: 991px) 100vw, 50vw',
            widths: [1600, 1000],
            aspect: 4 / 5,
            priority: i === 0,
            cls: i === 0 ? 'is-active' : '',
          }),
        )
        .join('')}
      <div class="hero__dots" role="group" aria-label="Hero image">
        ${h.images.map((_, i) => `<button type="button" data-hero-dot="${i}" aria-label="Show image ${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}
      </div>
    </div>
    <div class="hero__body">
      <p class="hero__eyebrow eyebrow">${esc(site.tagline)} — London</p>
      <h1 class="hero__headline" id="hero-title" data-hero-line>
        <span>${esc(h.heading.before)}</span>
        <span class="hand">${esc(h.heading.hand)}</span>
        <span>${esc(h.heading.after)}</span>
      </h1>
      <p class="hero__note" data-hero-line>${esc(h.note)}</p>
      <span class="hero__scroll" aria-hidden="true">${esc(h.scrollLabel)}</span>
    </div>
    <div class="hero__wordmark" aria-hidden="true">form<span class="amp">&amp;</span>field</div>
  </section>`
}

function zoom(content) {
  const z = content.homepage.zoom
  const media = z.media
  return `<section class="zoom" data-zoom aria-labelledby="zoom-title">
    <div class="zoom__sticky">
      <div class="zoom__media" data-zoom-media>
        ${
          media
            ? `<video playsinline muted loop preload="none" poster="${esc(posterUrl(media.poster))}" data-bg-video data-src="${esc(media.src)}" aria-hidden="true" tabindex="-1"></video>`
            : ''
        }
      </div>
      <div class="zoom__scrim" aria-hidden="true"></div>
      <div class="zoom__content">
        <p class="eyebrow">${esc(z.eyebrow)}</p>
        <h2 class="zoom__title" id="zoom-title" data-split>${renderParts(z.title)}</h2>
        <button class="pill pill--fill" type="button" data-showreel-open aria-haspopup="dialog">${icon.play} ${esc(z.buttonLabel)}</button>
        <p class="zoom__lines">${z.lines.map((line) => `<span>${esc(line)}</span>`).join('')}</p>
      </div>
    </div>
  </section>`
}

function serviceCards(services) {
  return services
    .map(
      (s, i) => `<a class="svc-card" href="/services/${esc(s.slug)}/" data-stack-card>
      <div class="svc-card__body">
        <div class="svc-card__top"><span>${String(i + 1).padStart(2, '0')} — ${esc(s.tags[0] || '')}</span><span>${esc(s.meta.typical)}</span></div>
        <div>
          <h3 class="svc-card__title">${esc(s.title)}</h3>
          <p class="svc-card__desc">${esc(s.short)}</p>
        </div>
        <span class="svc-card__link">Explore ${icon.arrowNE}</span>
        <span class="svc-card__ghost" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      </div>
      <div class="svc-card__media">${photo(s.image, { sizes: '(max-width: 991px) 100vw, 34rem', widths: [1000, 640], aspect: 16 / 9 })}</div>
    </a>`,
    )
    .join('')
}

function servicesStack(content) {
  const { services, homepage } = content
  const head = homepage.services
  return `<section class="svc-stack" data-stack aria-labelledby="services-title">
    <div class="svc-stack__sticky">
      <div class="svc-stack__head">
        <h2 id="services-title"><span class="hand">${esc(head.hand)}</span>${esc(head.title)}</h2>
        <p class="svc-stack__count"><span data-stack-current>01</span> / ${String(services.length).padStart(2, '0')}</p>
      </div>
      <div class="svc-stack__stage" data-stack-stage>
        ${serviceCards(services)}
      </div>
      <div class="svc-stack__progress" aria-hidden="true">
        ${services.map((_, i) => `<i${i === 0 ? ' class="is-on"' : ''}></i>`).join('')}
      </div>
    </div>
  </section>`
}

function about(content) {
  const { homepage, site } = content
  const a = homepage.about
  return `<section class="section--flush" aria-labelledby="about-title">
    <div class="shell">
      <div class="about" data-about>
        <div class="about__text">
          <h2 class="section__title" id="about-title"><span class="hand">${esc(a.hand)}</span>${esc(a.title)}</h2>
          ${a.ledes.map((lede, i) => `<p class="about__lede${i > 0 ? ' muted' : ''}">${esc(lede)}</p>`).join('')}
          <a class="pill" href="/about/">${esc(a.ctaLabel)} ${icon.arrowNE}</a>
          <dl class="stats">
            ${site.stats
              .map(
                (s) =>
                  `<div><dt class="stat__num"><span data-count="${esc(s.value)}">0</span>${esc(s.suffix)}</dt><dd class="stat__label">${esc(s.label)}</dd></div>`,
              )
              .join('')}
          </dl>
        </div>
        <div class="about__media" data-about-media>
          ${a.images
            .map((img, i) =>
              photo(img, {
                sizes: '(max-width: 991px) 100vw, 46vw',
                widths: [1600, 1000],
                aspect: 1,
                cls: i === 0 ? 'is-active' : '',
              }),
            )
            .join('')}
          <span class="about__badge">${esc(a.badge)}</span>
        </div>
      </div>
    </div>
  </section>`
}

function ftCard(p) {
  return `<a class="ft-card" href="/work/${esc(p.slug)}/" data-ft-card>
    <div class="ft-card__media">${photo(p.cover, { sizes: '100vw', widths: [1600, 1000], aspect: 16 / 9 })}</div>
    <span class="ft-card__index">${esc(p.category.replace(/-/g, ' '))} · ${esc(p.year)}</span>
    <div class="ft-card__content">
      <div>
        <h3 class="ft-card__title">${esc(p.title)}</h3>
        <p class="ft-card__meta"><span>${esc(p.client)}</span><span>${esc(p.location)}</span><span>${esc(p.services.join(' · '))}</span></p>
      </div>
      <span class="ft-card__go" aria-hidden="true">${icon.arrowNE}</span>
    </div>
  </a>`
}

function featuredProjects(content) {
  const { homepage, projects } = content
  const f = homepage.featured
  const featured = (f.slugs || []).map((slug) => projects.find((p) => p.slug === slug)).filter(Boolean)
  return `<section class="ft-projects" aria-labelledby="ft-title">
    <div class="shell">
      <div class="ft-projects__head">
        <h2 id="ft-title">${renderParts(f.title)}</h2>
        <a class="pill" href="/work/">${esc(f.ctaLabel)} ${icon.arrowNE}</a>
      </div>
      <div class="ft-stack" data-ft-stack>
        ${featured.map(ftCard).join('')}
      </div>
    </div>
  </section>`
}

function why(content) {
  const { homepage, site } = content
  const w = homepage.why
  const testimonials = site.testimonials
  return `<section class="why" data-theme-to="light" aria-labelledby="why-title">
    <div class="shell">
      <div class="why__grid">
        <div>
          <h2 class="why__title" id="why-title"><span class="hand">${esc(w.hand)}</span>${renderParts(w.title)}</h2>
          <p class="why__intro">${esc(site.whyIntro)}</p>
        </div>
        <ul class="why__list">
          ${site.values
            .map(
              (v, i) => `<li class="why__item">
              <span class="num">${String(i + 1).padStart(2, '0')}</span>
              <h3>${esc(v.title)}</h3>
              <span class="mark" aria-hidden="true">${icon.tick}</span>
              <p>${esc(v.body)}</p>
            </li>`,
            )
            .join('')}
        </ul>
      </div>
      <div class="quote" data-quote>
        <div class="quote__body">
          <span class="quote__mark" aria-hidden="true">&ldquo;</span>
          <blockquote class="quote__text" data-quote-text>${esc(testimonials[0].quote)}</blockquote>
          <p class="quote__who"><strong data-quote-name>${esc(testimonials[0].name)}</strong> — <span data-quote-role>${esc(testimonials[0].role)}</span></p>
          <div class="quote__controls">
            <button type="button" data-quote-prev aria-label="Previous quote">${icon.chevronLeft}</button>
            <button type="button" data-quote-next aria-label="Next quote">${icon.chevronRight}</button>
            <div class="quote__dots">
              ${testimonials
                .map(
                  (t, i) =>
                    `<button type="button" data-quote-dot="${i}" aria-label="Quote ${i + 1}" aria-current="${i === 0}" data-q-text="${esc(t.quote)}" data-q-name="${esc(t.name)}" data-q-role="${esc(t.role)}"></button>`,
                )
                .join('')}
            </div>
            <span class="small muted" data-quote-count>01 / ${String(testimonials.length).padStart(2, '0')}</span>
          </div>
          <p class="small muted quote__note">${esc(site.testimonialNote)}</p>
        </div>
        <div class="quote__portrait-wrap">
          <div class="quote__portrait" data-quote-portrait>
            ${testimonials
              .map((t, i) =>
                photo(t.portrait, {
                  sizes: '(max-width: 991px) 40vw, 18rem',
                  widths: [640, 1000],
                  aspect: 1,
                  cls: i === 0 ? 'is-active' : '',
                }),
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  </section>`
}

export function homePage(content) {
  const { homepage } = content
  return `${hero(content)}
  ${zoom(content)}
  ${servicesStack(content)}
  ${about(content)}
  ${marquee(content)}
  ${featuredProjects(content)}
  ${why(content)}
  ${studiosBand(content)}
  ${ctaBlock(content, homepage.cta)}`
}
