import { photo, icon, esc } from '../lib/markup.mjs'
import { renderPortableText } from '../lib/rich-text.mjs'
import { ctaBlock, studiosBand } from './partials.mjs'

export function servicesPage(content) {
  const services = content.services
  return `<section class="section--flush" aria-labelledby="services-page-title">
    <div class="shell">
      <header class="svc-index__head">
        <h1 class="svc-index__title" id="services-page-title"><span class="hand">What we do</span>Services</h1>
        <div>
          <p class="svc-index__lede">One studio from first idea to final master.</p>
          <p>Every discipline under one production desk. Book a single service or hand us the whole campaign — the team and the standards are the same.</p>
        </div>
      </header>
      <nav class="svc-jump" aria-label="Jump to a service">
        ${services.map((s, i) => `<a href="#${esc(s.slug)}">${String(i + 1).padStart(2, '0')} ${esc(s.title)}</a>`).join('')}
      </nav>
      <div class="svc-scrub" data-svc-scrub>
        ${services
          .map(
            (s, i) => `<a class="svc-row" href="/services/${esc(s.slug)}/" id="${esc(s.slug)}" data-svc-row>
            <div class="svc-row__media">${photo(s.image, { sizes: '(max-width: 991px) 100vw, 44vw', widths: [1600, 1000], aspect: 16 / 10 })}</div>
            <div class="svc-row__body">
              <div class="svc-row__top"><span>${String(i + 1).padStart(2, '0')} / ${String(services.length).padStart(2, '0')}</span><span>${esc(s.meta.typical)}</span></div>
              <div>
                <h2 class="svc-row__title"><span class="hand">${esc(s.hand)}</span>${esc(s.title)}</h2>
                <p class="svc-row__desc">${esc(s.description)}</p>
              </div>
              <div class="svc-row__foot">
                <div class="svc-row__tags">${s.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
                <span class="svc-row__go">Explore ${icon.arrowNE}</span>
              </div>
            </div>
          </a>`,
          )
          .join('')}
      </div>
    </div>
  </section>
  ${studiosBand(content)}
  ${ctaBlock(content, { title: 'Tell us what you are making.', hand: 'Next step' })}`
}

export function servicePage(content, s) {
  const bySlug = new Map(content.projects.map((p) => [p.slug, p]))
  const featured = (s.featured || []).map((slug) => bySlug.get(slug)).filter(Boolean)
  const others = content.services.filter((x) => x.slug !== s.slug).slice(0, 4)
  return `<article class="service" data-service>
    <section class="service-hero" aria-labelledby="service-title">
      <div class="service-hero__media">${photo(s.hero, { sizes: '100vw', widths: [1600, 1000], aspect: 16 / 9, priority: true })}</div>
      <div class="service-hero__inner">
        <div>
          <p class="eyebrow">Service — ${esc(s.tags[0] || '')}</p>
          <h1 class="service-hero__title" id="service-title"><span class="hand">${esc(s.hand)}</span>${esc(s.title)}</h1>
        </div>
        <div class="service-hero__side">
          <p>${esc(s.description)}</p>
          <div class="service-hero__meta">${s.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        </div>
      </div>
    </section>

    <div class="shell">
      <section class="service-body" aria-label="About this service">
        <div class="service-body__copy">
          <h2 class="service-body__statement" data-split>${esc(s.statement)}</h2>
          ${renderPortableText(s.copy)}
          <ul class="service-deliverables">
            ${s.deliverables.map((d) => `<li>${esc(d)}</li>`).join('')}
          </ul>
        </div>
        <aside class="service-aside">
          <dl>
            <div><dt>Typical timeline</dt><dd>${esc(s.meta.typical)}</dd></div>
            <div><dt>Crew</dt><dd>${esc(s.meta.team)}</dd></div>
            <div><dt>Delivery</dt><dd>${esc(s.meta.delivery)}</dd></div>
          </dl>
          <a class="pill pill--fill" href="/contact/">Brief this service ${icon.arrowNE}</a>
          <a class="pill" href="/work/">See related work</a>
        </aside>
      </section>

      <section class="service-featured" aria-labelledby="featured-title">
        <div class="project-section-head">
          <h2 id="featured-title"><span class="hand">Selected</span>Featured work</h2>
          <span>${featured.length} projects</span>
        </div>
        <div class="featured-list">
          ${featured
            .map(
              (p, i) => `<a class="featured-row" href="/work/${esc(p.slug)}/">
                <span class="idx">${String(i + 1).padStart(2, '0')}</span>
                <span class="featured-row__title">${esc(p.title)}</span>
                <span class="featured-row__client">${esc(p.client)} · ${esc(p.year)}</span>
                <span class="featured-row__go" aria-hidden="true">${icon.arrowNE}</span>
                <span class="featured-row__preview">${photo(p.cover, { sizes: '13rem', widths: [640], alt: '', aspect: 4 / 3 })}</span>
              </a>`,
            )
            .join('')}
        </div>
        <div class="service-pills">
          ${others.map((o) => `<a class="pill" href="/services/${esc(o.slug)}/">${esc(o.title)}</a>`).join('')}
          <a class="pill" href="/services/">All services</a>
        </div>
      </section>
    </div>
    ${ctaBlock(content, { title: `Ready to talk ${s.title.toLowerCase()}?`, hand: 'Get in touch' })}
  </article>`
}
