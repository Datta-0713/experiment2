import {
  photo,
  icon,
  esc,
  paragraphs,
  linkedParagraphs,
  isPlaceholderEmail,
  isPlaceholderPhone,
} from '../lib/markup.mjs'
import { ctaBlock, marquee } from './partials.mjs'

// Placeholder contact details never render as working mailto:/tel: links.
function contactEmail(site) {
  if (isPlaceholderEmail(site.email)) {
    return `<span class="contact-details__mail" data-contact-placeholder="email">${esc(site.email)}</span>`
  }
  return `<a class="contact-details__mail" href="mailto:${esc(site.email)}">${esc(site.email)}</a>`
}

function contactPhone(site) {
  if (isPlaceholderPhone(site.phone)) {
    return `<span data-contact-placeholder="phone">${esc(site.phone)}</span>`
  }
  return `<a href="tel:${esc(site.phone.replace(/[^\d+]/g, ''))}">${esc(site.phone)}</a>`
}

const optionalAttr = (name, value) => (value ? ` ${name}="${esc(value)}"` : '')

export function studiosPage(content) {
  const { studios: s } = content
  return `<section class="studios-hero" aria-labelledby="studios-title">
    <div class="studios-hero__panel">
      <div>
        <p class="eyebrow">${esc(s.eyebrow)}</p>
        <h1 class="studios-hero__title" id="studios-title"><span class="hand">${esc(s.hero.hand)}</span>${esc(s.hero.title)}</h1>
      </div>
      <div>
        <p class="studios-hero__copy">${esc(s.hero.copy)}</p>
        <div class="studios-hero__facts">
          ${s.hero.facts.map((f) => `<div><strong>${esc(f.value)}</strong><span>${esc(f.label)}</span></div>`).join('')}
        </div>
      </div>
    </div>
    <figure class="studios-hero__media">
      ${photo(s.hero.image, { sizes: '(max-width: 991px) 100vw, 48vw', widths: [1600, 1000], priority: true })}
      <figcaption>${esc(s.hero.badge)}</figcaption>
    </figure>
  </section>

  <div class="shell">
    <section class="studios-section" aria-labelledby="spaces-title">
      <div class="section__head">
        <h2 class="section__title" id="spaces-title"><span class="hand">${esc(s.spacesHeading.hand)}</span>${esc(s.spacesHeading.title)}</h2>
        <p class="section__note">${esc(s.spacesHeading.note)}</p>
      </div>
      <div class="studios-offers">
        ${s.offers
          .map(
            (o) => `<article class="studios-offer">
              <span class="studios-offer__num">${esc(o.num)}</span>
              <h3>${esc(o.title)}</h3>
              <p>${esc(o.body)}</p>
              <ul>${o.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            </article>`,
          )
          .join('')}
      </div>
    </section>

    <section class="studios-section" aria-labelledby="gallery-title">
      <div class="section__head">
        <h2 class="section__title" id="gallery-title"><span class="hand">${esc(s.galleryHeading.hand)}</span>${esc(s.galleryHeading.title)}</h2>
        <p class="section__note">${esc(s.galleryHeading.note)}</p>
      </div>
      <div class="drag-gallery" data-drag-gallery tabindex="0" role="region" aria-label="Studio photographs, drag or scroll horizontally">
        ${s.gallery
          .map(
            (g) =>
              `<figure>${photo(g.image, { sizes: '(max-width: 991px) 80vw, 34vw', widths: [1600, 1000] })}<figcaption>${esc(g.caption)}</figcaption></figure>`,
          )
          .join('')}
      </div>
      <div class="studio-specs">
        ${s.specs.map((f) => `<div><strong>${esc(f.value)}</strong><span>${esc(f.label)}</span></div>`).join('')}
      </div>
    </section>

    <section class="studios-section" aria-labelledby="hire-title">
      <div class="copy-grid">
        <div>
          <h2 class="section__title" id="hire-title"><span class="hand">${esc(s.hireHeading.hand)}</span>${esc(s.hireHeading.title)}</h2>
          <p class="section__note mt-1">${esc(s.bookingNote)}</p>
        </div>
        <div class="stack">
          <p class="small muted">${esc(s.hireTerms)}</p>
          <div class="row">
            <a class="pill pill--fill" href="/contact/?service=studio-hire">${esc(s.hireButtonLabel)} ${icon.arrowNE}</a>
            <a class="pill" href="/contact/">${esc(s.contactButtonLabel)}</a>
          </div>
        </div>
      </div>
    </section>
  </div>
  ${ctaBlock(content, s.closing)}`
}

export function aboutPage(content) {
  const { about: a, site } = content
  return `<header class="about-hero shell" aria-labelledby="about-page-title">
    <p class="eyebrow">${esc(site.tagline)} ${esc(a.eyebrowSuffix)}</p>
    <h1 class="about-hero__title" id="about-page-title"><span class="hand">${esc(a.titleHand)}</span>${esc(a.title)}</h1>
    <div class="about-hero__grid">
      <figure class="about-hero__media">${photo(a.image, { sizes: '(max-width: 991px) 100vw, 40vw', widths: [1600, 1000], priority: true })}</figure>
      <div>
        <p class="page-intro__lede">${esc(a.lede)}</p>
        <p class="section__note mt-125">${esc(a.intro)}</p>
      </div>
    </div>
  </header>
  ${marquee(content)}
  <div class="shell">
    <section class="about-story" aria-labelledby="story-title">
      <h2 id="story-title">${esc(a.storyTitle)}</h2>
      <div class="about-story__copy">
        ${paragraphs(a.story)}
      </div>
    </section>
    <section class="about-values" aria-label="How we work">
      ${site.values
        .map(
          (v, i) =>
            `<article class="about-value"><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(v.title)}</h3><p>${esc(v.body)}</p></article>`,
        )
        .join('')}
    </section>
    <section class="studios-section" aria-labelledby="team-title">
      <div class="section__head">
        <h2 class="section__title" id="team-title"><span class="hand">${esc(a.teamHeading.hand)}</span>${esc(a.teamHeading.title)}</h2>
        <p class="section__note">${esc(a.teamNote)}</p>
      </div>
      <div class="team-grid">
        ${a.team
          .map(
            (t) => `<article class="team-card">
            <div class="team-card__media">${photo(t.image, { sizes: '(max-width: 991px) 44vw, 18vw', widths: [640, 1000] })}</div>
            <h3>${esc(t.name)}</h3>
            <p>${esc(t.role)}</p>
          </article>`,
          )
          .join('')}
      </div>
    </section>
    <section class="studios-section" aria-labelledby="creds-title">
      <div class="copy-grid">
        <h2 class="section__title" id="creds-title"><span class="hand">${esc(a.practiceHeading.hand)}</span>${esc(a.practiceHeading.title)}</h2>
        <div class="practice-grid">
          ${a.practice
            .map(
              (p) =>
                `<div><h3 class="small muted practice-grid__title">${esc(p.title)}</h3><p class="small muted mt-05">${esc(p.body)}</p></div>`,
            )
            .join('')}
        </div>
      </div>
    </section>
  </div>
  ${ctaBlock(content, a.closing)}`
}

export function contactPage(content) {
  const { contact: c, site, services } = content
  const f = c.form
  const fields = f.fields
  const heroEmail = isPlaceholderEmail(site.email)
    ? `<span class="pill pill--fill" data-contact-placeholder="email">${esc(site.email)}</span>`
    : `<a class="pill pill--fill" href="mailto:${esc(site.email)}">${esc(site.email)} ${icon.arrowNE}</a>
        <button class="pill" type="button" data-copy-email="${esc(site.email)}">Copy address</button>`
  return `<header class="contact-hero shell" aria-labelledby="contact-title">
    <h1 class="contact-hero__title" id="contact-title"><span class="hand">${esc(c.titleHand)}</span>${esc(c.title)}</h1>
    <div>
      <p class="contact-hero__intro">${esc(c.intro)}</p>
      <div class="row mt-125">
        ${heroEmail}
      </div>
    </div>
  </header>

  <div class="shell">
    <section class="contact-grid" aria-label="Contact details and enquiry form">
      <div class="contact-details">
        <div>
          <p class="eyebrow">${esc(c.eyebrow)}</p>
          <p>${contactEmail(site)} <span class="hand">${esc(c.emailLabel)}</span></p>
        </div>
        <div class="contact-cards">
          <div class="contact-card"><h3>Find us</h3><p>${esc(site.address)}</p></div>
          <div class="contact-card"><h3>Phone</h3><p>${contactPhone(site)}</p></div>
        </div>
        <div>
          <p class="eyebrow">${esc(c.followLabel)}</p>
          <div class="row mt-05">
            ${site.socials.map((s) => `<a class="pill" href="${esc(s.href)}" rel="noopener">${esc(s.label)} ${icon.arrowNE}</a>`).join('')}
          </div>
        </div>
        <p class="contact-note">${esc(c.note)}</p>
      </div>

      <form class="contact-form" data-contact-form novalidate aria-label="Project enquiry form"
        data-endpoint="/api/contact"
        data-msg-error="${esc(f.submitError)}"
        data-msg-success="${esc(f.success)}"
        data-msg-network="${esc(f.networkError)}"
        data-msg-rate-limited="${esc(f.rateLimited)}"
        data-msg-name="${esc(fields.name.error)}"
        data-msg-email="${esc(fields.email.error)}"
        data-msg-email-invalid="${esc(fields.email.invalid)}"
        data-msg-company="${esc(fields.company.error)}"
        data-msg-service="${esc(fields.service.error)}"
        data-msg-message="${esc(fields.message.error)}"
        data-msg-message-long="${esc(fields.message.tooLong)}"
        data-label-submit="${esc(f.submitLabel)}"
        data-label-sending="${esc(f.sendingLabel)}">
        <div class="contact-form__row">
          <div class="field"><label for="cf-name">${esc(fields.name.label)}</label><input id="cf-name" name="name" type="text" autocomplete="name" maxlength="120" required${optionalAttr('placeholder', fields.name.placeholder)} /></div>
          <div class="field"><label for="cf-email">${esc(fields.email.label)}</label><input id="cf-email" name="email" type="email" autocomplete="email" maxlength="200" required${optionalAttr('placeholder', fields.email.placeholder)} /></div>
        </div>
        <div class="contact-form__row">
          <div class="field"><label for="cf-company">${esc(fields.company.label)}</label><input id="cf-company" name="company" type="text" autocomplete="organization" maxlength="160"${optionalAttr('placeholder', fields.company.placeholder)} /></div>
          <div class="field">
            <label for="cf-service">${esc(fields.service.label)}</label>
            <select id="cf-service" name="service" aria-required="true">
              <option value="">${esc(fields.service.placeholder)}</option>
              ${services.map((s) => `<option value="${esc(s.slug)}">${esc(s.title)}</option>`).join('')}
              <option value="studio-hire">${esc(fields.service.studioHire)}</option>
              <option value="not-sure">${esc(fields.service.notSure)}</option>
            </select>
          </div>
        </div>
        <div class="field"><label for="cf-message">${esc(fields.message.label)}</label><textarea id="cf-message" name="message" required maxlength="5000"${optionalAttr('placeholder', fields.message.placeholder)}></textarea></div>
        <div class="field field--hp" aria-hidden="true">
          <label for="cf-website">Leave this field empty</label>
          <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off" />
        </div>
        <div class="form__foot">
          <button class="pill pill--fill" type="submit" data-submit><span data-submit-label>${esc(f.submitLabel)}</span> ${icon.arrowNE}</button>
          <div class="form__status" data-form-status role="status" aria-live="polite" aria-atomic="true"></div>
        </div>
        <p class="contact-form__note">${esc(f.emailNote)}</p>
      </form>
    </section>
  </div>
  ${ctaBlock(content, c.closing)}`
}

export function privacyPage(content) {
  const { privacy, projects = [], services = [] } = content
  // Section copy may link to the contact form as [contact form](/contact/);
  // only known routes become anchors, everything else stays escaped text.
  const routes = {
    projectSlugs: new Set(projects.map((p) => p.slug)),
    serviceSlugs: new Set(services.map((s) => s.slug)),
  }
  return `<div class="shell">
    <article class="doc">
      <div>
        <h1 class="doc__title">${esc(privacy.title)}</h1>
        <p class="doc__meta">${esc(privacy.updated)}</p>
      </div>
      <div class="doc__body">
        ${privacy.sections.map((s) => `<h2>${esc(s.heading)}</h2>${linkedParagraphs(s.body, routes)}`).join('')}
      </div>
    </article>
  </div>`
}

export function notFoundPage(content) {
  const nf = content.notFound || {}
  return `<section class="shell error-page" aria-labelledby="error-title">
    <p class="error-page__code">404</p>
    <h1 id="error-title">${esc(nf.title || "This page isn't here.")}</h1>
    <p class="section__note">${esc(nf.text || '')}</p>
    <div class="row">
      <a class="pill pill--fill" href="/">${esc(nf.homeLabel || 'Back to home')} ${icon.arrowNE}</a>
      <a class="pill" href="/work/">${esc(nf.workLabel || 'See the work')}</a>
    </div>
  </section>`
}
