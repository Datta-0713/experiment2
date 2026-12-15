import { NAV_LINKS } from '../../src/data/navigation.js'
import { SERVICES } from '../../src/data/services.js'
import { PROJECTS } from '../../src/data/projects.js'
import { SITE } from '../../src/data/site.js'
import { icon, photo, wordmark, esc } from '../lib/markup.mjs'

const featured = PROJECTS.find((p) => p.slug === 'nightshift')

function megaPanel(kind) {
  if (kind === 'work') {
    return `<div class="mega" data-mega-panel>
      <div class="mega__col">
        <p class="mega__label">Browse the archive</p>
        <a class="mega__link" href="/work/">All projects <span>21</span></a>
        <a class="mega__link" href="/work/?filter=key-art">Key art <span>${PROJECTS.filter((p) => p.category === 'key-art').length}</span></a>
        <a class="mega__link" href="/work/?filter=social-campaigns">Social <span>${PROJECTS.filter((p) => p.category === 'social-campaigns').length}</span></a>
        <a class="mega__link" href="/work/?filter=unit">Unit <span>${PROJECTS.filter((p) => p.category === 'unit').length}</span></a>
        <a class="mega__link" href="/work/?filter=epk">EPK <span>${PROJECTS.filter((p) => p.category === 'epk').length}</span></a>
      </div>
      <a class="mega__feature" href="/work/${featured.slug}/" tabindex="-1" aria-hidden="true">
        ${photo(featured.cover, { sizes: '300px', widths: [640], alt: '' })}
        <span>Featured — ${esc(featured.title)}</span>
      </a>
    </div>`
  }
  return `<div class="mega mega--list" data-mega-panel>
    <div class="mega__col">
      <p class="mega__label">Production services</p>
      ${SERVICES.slice(0, 4)
        .map(
          (s) => `<a class="mega__link" href="/services/${s.slug}/">${esc(s.title)} <span>${esc(s.tags[0])}</span></a>`,
        )
        .join('')}
    </div>
    <div class="mega__col">
      <p class="mega__label">More</p>
      ${SERVICES.slice(4)
        .map(
          (s) => `<a class="mega__link" href="/services/${s.slug}/">${esc(s.title)} <span>${esc(s.tags[0])}</span></a>`,
        )
        .join('')}
      <a class="mega__link" href="/services/">Everything we do <span>08</span></a>
    </div>
  </div>`
}

export function nav() {
  const items = NAV_LINKS.map((item) => {
    if (!item.mega) {
      return `<div class="nav__item"><a class="nav__link" href="${item.href}">${esc(item.label)}</a></div>`
    }
    return `<div class="nav__item" data-mega-item>
      <a class="nav__link" href="${item.href}" aria-haspopup="true" aria-expanded="false" data-mega-trigger>${esc(item.label)}</a>
      ${megaPanel(item.mega)}
    </div>`
  }).join('')

  return `<header class="nav" data-nav>
    <a class="nav__logo" href="/" aria-label="Form & Field — home">${wordmark()}</a>
    <nav class="nav__links" aria-label="Primary">${items}</nav>
    <div class="nav__actions">
      <button class="nav__reel" type="button" data-showreel-open aria-haspopup="dialog">
        <span class="dot" aria-hidden="true"></span>Showreel
      </button>
      <button class="nav__burger" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>Menu</button>
    </div>
  </header>`
}

export function mobileMenu() {
  return `<div class="mobile-menu" id="mobile-menu" aria-hidden="true">
    <nav class="mobile-menu__list" aria-label="Mobile">
      ${NAV_LINKS.map((l, i) => `<a href="${l.href}"><span class="hand" aria-hidden="true">0${i + 1}</span>${esc(l.label)}</a>`).join('')}
    </nav>
    <div class="mobile-menu__foot">
      <a href="mailto:${SITE.email}">${SITE.email}</a>
      <span>${esc(SITE.studioNote)}</span>
      <span>© ${new Date().getFullYear()} ${esc(SITE.name)}</span>
    </div>
  </div>`
}

export function footer() {
  return `<footer class="footer">
    <div class="shell">
      <div class="footer__top">
        <div class="footer__brand">
          <a class="footer__wordmark" href="/" aria-label="Form & Field — home">${wordmark()}</a>
          <p class="small muted">${esc(SITE.description)}</p>
          <span class="tag">London · Worldwide</span>
        </div>
        <div class="footer__col">
          <h3>Studio</h3>
          <ul>
            <li><a href="/about/">About</a></li>
            <li><a href="/studios/">Studios</a></li>
            <li><a href="/work/">Work</a></li>
            <li><a href="/privacy/">Privacy</a></li>
          </ul>
        </div>
        <div class="footer__col">
          <h3>Services</h3>
          <ul>
            ${SERVICES.slice(0, 5)
              .map((s) => `<li><a href="/services/${s.slug}/">${esc(s.title)}</a></li>`)
              .join('')}
          </ul>
        </div>
        <div class="footer__col">
          <h3>Contact</h3>
          <ul>
            <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
            <li><a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a></li>
            <li>${SITE.addressLines.map(esc).join('<br />')}</li>
            ${SITE.socials.map((s) => `<li><a href="${s.href}" rel="noopener">${s.label}</a></li>`).join('')}
          </ul>
        </div>
      </div>
      <div class="footer__bottom">
        <span>© ${new Date().getFullYear()} ${esc(SITE.legal)} — demo build</span>
        <span>${esc(SITE.studioNote)}</span>
        <nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a></nav>
      </div>
    </div>
  </footer>`
}

export function shell({ title, description, theme = 'dark', namespace = 'page', navMode = 'auto', content, page = '' }) {
  const fullTitle = title ? `${title} — Form & Field` : 'Form & Field — Independent creative production studio'
  return `<!doctype html>
<html lang="en" data-theme="${theme}" data-nav="${navMode}" class="no-js">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description || SITE.description)}" />
  <meta name="theme-color" content="${theme === 'light' || theme === 'studios' ? '#FBF2C7' : '#29231F'}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="preload" href="/fonts/syne-800-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/manrope-500-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/kalam-700-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <script>document.documentElement.classList.remove('no-js');document.documentElement.classList.add('js')</script>
  <script type="module" src="/src/main.js"></script>
</head>
<body data-page="${page}">
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="veil" aria-hidden="true"><div class="veil__panel"></div><div class="veil__panel"></div></div>
  <div data-barba="wrapper">
    ${nav()}
    ${mobileMenu()}
    <div data-barba="container" data-barba-namespace="${namespace}" data-page-theme="${theme}">
      <main id="main">
        ${content}
      </main>
      ${footer()}
    </div>
  </div>
  <div class="lightbox" id="showreel-lightbox" role="dialog" aria-modal="true" aria-label="Studio showreel" aria-hidden="true">
    <div class="lightbox__scrim" data-lightbox-close></div>
    <div class="lightbox__stage">
      <button class="lightbox__close" type="button" data-lightbox-close>Close ${icon.close}</button>
      <div class="lightbox__frame">
        <video id="showreel-video" playsinline preload="none" poster="${SITE.showreel.poster}" data-showreel-video>
          <source src="${SITE.showreel.video}" type="video/mp4" />
        </video>
      </div>
      <div class="lightbox__caption"><span>${esc(SITE.showreel.title)}</span><span>Sound on · ${esc(SITE.showreel.runtime)}</span></div>
    </div>
  </div>
  <div class="cursor" aria-hidden="true"></div>
</body>
</html>`
}
