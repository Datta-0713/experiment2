import { STUDIOS } from '../../src/data/studios.js'
import { SITE, VALUES, MARQUEE } from '../../src/data/site.js'
import { SERVICES } from '../../src/data/services.js'
import { photo, icon, esc } from '../lib/markup.mjs'
import { ctaBlock, marquee } from './partials.mjs'

const TEAM = [
  { name: 'Ada Mensah', role: 'Executive producer', image: 29852852 },
  { name: 'Jonah Pike', role: 'Head of production', image: 12311572 },
  { name: 'Iris Chen', role: 'Art director', image: 38197025 },
  { name: 'Tomas Reyes', role: 'Director of photography', image: 30496625 },
  { name: 'Nia Okafor', role: 'Post producer', image: 33354103 },
]

export function studiosPage() {
  const s = STUDIOS
  return `<section class="studios-hero" aria-labelledby="studios-title">
    <div class="studios-hero__panel">
      <div>
        <p class="eyebrow">Form &amp; Field Studios</p>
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
        <h2 class="section__title" id="spaces-title"><span class="hand">The spaces</span>Three ways to use the building.</h2>
        <p class="section__note">Hire one floor or the whole place. Kit, blackout and a production office are included as standard.</p>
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
        <h2 class="section__title" id="gallery-title"><span class="hand">Walk through</span>The space, un-styled.</h2>
        <p class="section__note">Shot on a phone during a quiet week — no set dressing, no borrowed furniture.</p>
      </div>
      <div class="drag-gallery" data-drag-gallery tabindex="0" aria-label="Studio photographs, drag or scroll horizontally">
        ${s.gallery
          .map((g) => `<figure>${photo(g.image, { sizes: '(max-width: 991px) 80vw, 34vw', widths: [1600, 1000] })}<figcaption>${esc(g.caption)}</figcaption></figure>`)
          .join('')}
      </div>
      <div class="studio-specs">
        ${s.specs.map((f) => `<div><strong>${esc(f.value)}</strong><span>${esc(f.label)}</span></div>`).join('')}
      </div>
    </section>

    <section class="studios-section" aria-labelledby="hire-title">
      <div class="copy-grid">
        <div>
          <h2 class="section__title" id="hire-title"><span class="hand">Hire</span>Book the room.</h2>
          <p class="section__note" style="margin-top:1rem">${esc(s.bookingNote)}</p>
        </div>
        <div class="stack">
          <p class="small muted">Day rates include power, blackout, basic grip and a production office. Crew, lighting and set build can be added from our own team.</p>
          <div class="row">
            <a class="pill pill--fill" href="mailto:${SITE.email}?subject=Studio%20enquiry">Enquire about a date ${icon.arrowNE}</a>
            <a class="pill" href="/contact/">Contact the studio</a>
          </div>
          <p class="small muted">${SITE.addressLines.join(', ')}</p>
        </div>
      </div>
    </section>
  </div>
  ${ctaBlock({ title: 'Shoot it here.', hand: 'Or on location' })}`
}

export function aboutPage() {
  return `<header class="about-hero shell" aria-labelledby="about-page-title">
    <p class="eyebrow">${esc(SITE.tagline)} — est. 2012</p>
    <h1 class="about-hero__title" id="about-page-title"><span class="hand">Independent since 2012</span>Small crews. Big care.</h1>
    <div class="about-hero__grid">
      <figure class="about-hero__media">${photo(7513459, { sizes: '(max-width: 991px) 100vw, 40vw', widths: [1600, 1000], priority: true })}</figure>
      <div>
        <p class="page-intro__lede">A production studio built by people who would rather be on set than in a pitch deck.</p>
        <p class="section__note" style="margin-top:1.25rem">Form &amp; Field was started by a producer and a photographer who kept hiring each other. Today we are a small core team, a trusted crew list and a studio in east London.</p>
      </div>
    </div>
  </header>
  ${marquee()}
  <div class="shell">
    <section class="about-story" aria-labelledby="story-title">
      <h2 id="story-title">We make the work we would want to be sent.</h2>
      <div class="about-story__copy">
        <p>Our job is to take a half-formed idea and return something finished: artwork, film, stills, a campaign that holds together across every placement.</p>
        <p>We keep teams small on purpose. The person who pitches the idea is in the room when it is shot, and the person who shoots it is in the edit. Fewer handovers, fewer lost details.</p>
        <p>We work with labels, film distributors, galleries and independent brands. Some projects run for a day; some run for a year. The standard does not change.</p>
      </div>
    </section>
    <section class="about-values" aria-label="How we work">
      ${VALUES.map(
        (v, i) => `<article class="about-value"><span class="num">0${i + 1}</span><h3>${esc(v.title)}</h3><p>${esc(v.body)}</p></article>`,
      ).join('')}
    </section>
    <section class="studios-section" aria-labelledby="team-title">
      <div class="section__head">
        <h2 class="section__title" id="team-title"><span class="hand">The people</span>Core team.</h2>
        <p class="section__note">Fictional team for this demo build; portraits are licensed stock photographs of models.</p>
      </div>
      <div class="team-grid">
        ${TEAM.map(
          (t) => `<article class="team-card">
            <div class="team-card__media">${photo(t.image, { sizes: '(max-width: 991px) 44vw, 18vw', widths: [640, 1000], alt: `Portrait of ${t.name}` })}</div>
            <h3>${esc(t.name)}</h3>
            <p>${esc(t.role)}</p>
          </article>`,
        ).join('')}
      </div>
    </section>
    <section class="studios-section" aria-labelledby="creds-title">
      <div class="copy-grid">
        <h2 class="section__title" id="creds-title"><span class="hand">How we work</span>Clear scope, no theatre.</h2>
        <div class="copy-grid" style="grid-template-columns:1fr 1fr;gap:1.5rem">
          <div><h3 class="small muted" style="text-transform:uppercase;letter-spacing:.08em">Production</h3><p class="small muted" style="margin-top:.5rem">Budgets built line by line. One producer accountable from brief to delivery.</p></div>
          <div><h3 class="small muted" style="text-transform:uppercase;letter-spacing:.08em">Usage</h3><p class="small muted" style="margin-top:.5rem">Licences explained in plain English before the shoot, not after.</p></div>
          <div><h3 class="small muted" style="text-transform:uppercase;letter-spacing:.08em">Sustainability</h3><p class="small muted" style="margin-top:.5rem">Local crew first, hired kit over new, and a travel plan we actually stick to.</p></div>
          <div><h3 class="small muted" style="text-transform:uppercase;letter-spacing:.08em">Aftercare</h3><p class="small muted" style="margin-top:.5rem">Masters and project files archived for two years, retrievable on request.</p></div>
        </div>
      </div>
    </section>
  </div>
  ${ctaBlock({ title: 'Work with us on the next one.', hand: 'Say hello' })}`
}

export function contactPage() {
  return `<header class="contact-hero shell" aria-labelledby="contact-title">
    <h1 class="contact-hero__title" id="contact-title"><span class="hand">Say hello</span>Let’s talk.</h1>
    <div>
      <p class="contact-hero__intro">Send a brief, a date, or a half-formed idea. We answer within two working days and tell you honestly whether we are the right studio for it.</p>
      <div class="row" style="margin-top:1.25rem">
        <a class="pill pill--fill" href="mailto:${SITE.email}">${SITE.email} ${icon.arrowNE}</a>
        <button class="pill" type="button" data-copy-email="${SITE.email}">Copy address</button>
      </div>
    </div>
  </header>

  <div class="shell">
    <section class="contact-grid" aria-label="Contact details and brief form">
      <div class="contact-details">
        <div>
          <p class="eyebrow">New business</p>
          <a class="contact-details__mail" href="mailto:${SITE.email}">${SITE.email} <span class="hand">— email us</span></a>
        </div>
        <div class="contact-cards">
          <div class="contact-card"><h3>Studio</h3><p>${SITE.addressLines.join('<br />')}</p></div>
          <div class="contact-card"><h3>Phone</h3><p><a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a></p></div>
          <div class="contact-card"><h3>Studio hire</h3><p><a href="mailto:${SITE.email}?subject=Studio%20hire">studios@formandfield.studio</a></p></div>
          <div class="contact-card"><h3>Press</h3><p><a href="mailto:${SITE.email}?subject=Press">press@formandfield.studio</a></p></div>
        </div>
        <div>
          <p class="eyebrow">Follow</p>
          <div class="row" style="margin-top:.5rem">
            ${SITE.socials.map((s) => `<a class="pill" href="${s.href}" rel="noopener">${s.label} ${icon.arrowNE}</a>`).join('')}
          </div>
        </div>
        <p class="contact-note">${esc(SITE.studioNote)} The form below validates locally and does not send anywhere.</p>
      </div>

      <form class="contact-form" data-contact-form novalidate aria-label="Project brief form">
        <div class="contact-form__row">
          <div class="field"><label for="cf-name">Your name</label><input id="cf-name" name="name" type="text" autocomplete="name" required /></div>
          <div class="field"><label for="cf-email">Email</label><input id="cf-email" name="email" type="email" autocomplete="email" required /></div>
        </div>
        <div class="contact-form__row">
          <div class="field"><label for="cf-company">Company</label><input id="cf-company" name="company" type="text" autocomplete="organization" /></div>
          <div class="field">
            <label for="cf-service">Service</label>
            <select id="cf-service" name="service">
              <option value="">Choose one</option>
              ${SERVICES.map((s) => `<option value="${esc(s.slug)}">${esc(s.title)}</option>`).join('')}
              <option value="not-sure">Not sure yet</option>
            </select>
          </div>
        </div>
        <div class="field"><label for="cf-message">What are you making?</label><textarea id="cf-message" name="message" required placeholder="Project, timing, budget range, anything useful."></textarea></div>
        <div class="form__foot">
          <button class="pill pill--fill" type="submit">Send brief ${icon.arrowNE}</button>
          <p class="form__status" data-form-status role="status" aria-live="polite"></p>
        </div>
        <p class="contact-form__note">Demo form: nothing is transmitted or stored. For a real enquiry, email ${esc(SITE.email)}.</p>
      </form>
    </section>
  </div>
  ${ctaBlock({ title: 'Prefer to talk it through?', hand: 'Call the studio' })}`
}

export function privacyPage() {
  return `<div class="shell">
    <article class="doc">
      <div>
        <h1 class="doc__title">Privacy &amp; credits</h1>
        <p class="doc__meta">Last updated December 2026</p>
      </div>
      <div class="doc__body">
        <h2>This is a demo site</h2>
        <p>Form &amp; Field is a fictional studio built as a portfolio project. No real business operates at the address shown, and no enquiries submitted through the form are sent or stored anywhere.</p>
        <h2>What we collect</h2>
        <p>The site sets no advertising cookies and runs no third-party analytics. Fonts and scripts are served from this domain. The contact form is validated in the browser only; submitting it shows a confirmation message and transmits nothing.</p>
        <h2>Hosting logs</h2>
        <p>If you host this build yourself, your hosting provider may keep standard access logs (IP address, user agent, requested URL). Those logs are controlled by the host, not by this codebase.</p>
        <h2>Photography &amp; footage</h2>
        <p>All photographs and video clips are licensed stock from Pexels, downloaded and re-encoded for this build. Individual photographers, source URLs and licences are listed in the project’s <code>ASSET-CREDITS.md</code>. No imagery from the reference site is used.</p>
        <h2>Typefaces</h2>
        <p>Syne, Kalam and Manrope are licensed under the SIL Open Font License and self-hosted as latin-subset WOFF2 files. Full attribution is recorded in <code>ASSET-CREDITS.md</code> and <code>README.md</code>.</p>
        <h2>Your rights</h2>
        <p>Because nothing is collected, there is nothing to request or erase. If you fork this project and add real data collection, replace this page with a policy that matches what you actually do.</p>
        <h2>Contact</h2>
        <p>Questions about this build: <a href="mailto:${SITE.email}">${SITE.email}</a> (sample address).</p>
      </div>
    </article>
  </div>`
}

export function notFoundPage() {
  return `<section class="shell error-page" aria-labelledby="error-title">
    <p class="error-page__code">404</p>
    <h1 id="error-title">This page is out of frame.</h1>
    <p class="section__note">The link may be old, or the page may have moved. Try the work archive or the studio home.</p>
    <div class="row">
      <a class="pill pill--fill" href="/">Back to home ${icon.arrowNE}</a>
      <a class="pill" href="/work/">See the work</a>
    </div>
  </section>`
}
