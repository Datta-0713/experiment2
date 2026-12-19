import {
  icon,
  photo,
  wordmark,
  esc,
  posterUrl,
  imageUrl,
  isPlaceholderEmail,
  isPlaceholderPhone,
} from '../lib/markup.mjs'

function megaPanel(content, kind) {
  const { projects, services, categories } = content
  if (kind === 'work') {
    const featured = projects.find((p) => p.slug === content.homepage?.featured?.slugs?.[0]) || projects[0]
    const countFor = (slug) => projects.filter((p) => p.category === slug).length
    const labelFor = (slug, fallback) => categories.find((c) => c.slug === slug)?.label || fallback
    return `<div class="mega" data-mega-panel>
      <div class="mega__col">
        <p class="mega__label">Browse the archive</p>
        <a class="mega__link" href="/work/">All projects <span>${projects.length}</span></a>
        <a class="mega__link" href="/work/?filter=key-art">${esc(labelFor('key-art', 'Campaigns'))} <span>${countFor('key-art')}</span></a>
        <a class="mega__link" href="/work/?filter=social-campaigns">${esc(labelFor('social-campaigns', 'Social'))} <span>${countFor('social-campaigns')}</span></a>
        <a class="mega__link" href="/work/?filter=unit">${esc(labelFor('unit', 'On set'))} <span>${countFor('unit')}</span></a>
        <a class="mega__link" href="/work/?filter=epk">${esc(labelFor('epk', 'Short films'))} <span>${countFor('epk')}</span></a>
      </div>
      ${
        featured
          ? `<a class="mega__feature" href="/work/${esc(featured.slug)}/" tabindex="-1" aria-hidden="true">
        ${photo(featured.cover, { sizes: '300px', widths: [640], alt: '' })}
        <span>Featured — ${esc(featured.title)}</span>
      </a>`
          : ''
      }
    </div>`
  }
  return `<div class="mega mega--list" data-mega-panel>
    <div class="mega__col">
      <p class="mega__label">Production services</p>
      ${services
        .slice(0, 4)
        .map(
          (s) =>
            `<a class="mega__link" href="/services/${esc(s.slug)}/">${esc(s.title)} <span>${esc(s.tags[0] || '')}</span></a>`,
        )
        .join('')}
    </div>
    <div class="mega__col">
      <p class="mega__label">More</p>
      ${services
        .slice(4)
        .map(
          (s) =>
            `<a class="mega__link" href="/services/${esc(s.slug)}/">${esc(s.title)} <span>${esc(s.tags[0] || '')}</span></a>`,
        )
        .join('')}
      <a class="mega__link" href="/services/">Everything we do <span>${String(services.length).padStart(2, '0')}</span></a>
    </div>
  </div>`
}

// Intro loader: cream plate and the site's own wordmark. Static HTML on every
// page so it covers the viewport before any script runs.
function introLoader() {
  const glyph = (ch) =>
    ch === '&'
      ? `<text class="loader__amp" y="286" data-loader-glyph>&amp;</text>`
      : `<text y="286" data-loader-glyph>${ch}</text>`
  const glyphs = ['f', 'o', 'r', 'm', '&', 'f', 'i', 'e', 'l', 'd'].map(glyph).join('')
  return `<div class="loader" data-loader aria-hidden="true">
    <div class="loader__bg">
      <svg viewBox="0 0 1500 1093" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <path data-loader-bg="ink" d="M1500 0C687.44 32.02 767.48 1069.1 0 1093" stroke="#29231f" stroke-width="1000" stroke-linecap="round" />
        <path data-loader-bg="cream" d="M0 0C812.56 32.02 732.52 1069.1 1500 1093" stroke="#fbf2c7" stroke-width="3000" stroke-linecap="round" />
      </svg>
    </div>
    <div class="loader__inner">
      <svg class="loader__mark" data-loader-wordmark viewBox="0 0 1500 420" role="img" aria-label="form &amp; field" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <g class="loader__glyphs">${glyphs}</g>
      </svg>
    </div>
  </div>`
}

export function nav(content) {
  const items = (content.navigation.links || [])
    .map((item) => {
      if (!item.mega) {
        return `<div class="nav__item"><a class="nav__link" href="${esc(item.href)}">${esc(item.label)}</a></div>`
      }
      return `<div class="nav__item" data-mega-item>
      <a class="nav__link" href="${esc(item.href)}" aria-haspopup="true" aria-expanded="false" data-mega-trigger>${esc(item.label)}</a>
      ${megaPanel(content, item.mega)}
    </div>`
    })
    .join('')

  return `<header class="nav" data-nav>
    <a class="nav__logo" href="/" aria-label="${esc(content.site.name)} — home">${wordmark()}</a>
    <nav class="nav__links" aria-label="Primary">${items}</nav>
    <div class="nav__actions">
      <button class="nav__reel" type="button" data-showreel-open aria-haspopup="dialog">Showreel</button>
      <button class="nav__burger" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>Menu</button>
    </div>
  </header>`
}

// Placeholder contact details render as plain text, never as mailto:/tel: links.
function emailMarkup(site, cls = '') {
  const attr = cls ? ` class="${esc(cls)}"` : ''
  if (isPlaceholderEmail(site.email)) {
    return `<span${attr} data-contact-placeholder="email">${esc(site.email)}</span>`
  }
  return `<a${attr} href="mailto:${esc(site.email)}">${esc(site.email)}</a>`
}

function phoneMarkup(site) {
  if (isPlaceholderPhone(site.phone)) {
    return `<span data-contact-placeholder="phone">${esc(site.phone)}</span>`
  }
  return `<a href="tel:${esc(site.phone.replace(/[^\d+]/g, ''))}">${esc(site.phone)}</a>`
}

function mobileMenu(content) {
  const { site, navigation } = content
  return `<div class="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Site menu" aria-hidden="true" inert>
    <nav class="mobile-menu__list" aria-label="Mobile">
      ${(navigation.links || [])
        .map(
          (l, i) =>
            `<a href="${esc(l.href)}"><span class="hand" aria-hidden="true">0${i + 1}</span>${esc(l.label)}</a>`,
        )
        .join('')}
    </nav>
    <div class="mobile-menu__foot">
      ${emailMarkup(site)}
      <span>${esc(site.footerNote)}</span>
      <span>© ${new Date().getFullYear()} ${esc(site.name)}</span>
    </div>
  </div>`
}

export function footer(content) {
  const { site, navigation } = content
  const columns = (navigation.footerColumns || [])
    .map(
      (col) => `<div class="footer__col">
          <h3>${esc(col.title)}</h3>
          <ul>
            ${(col.links || []).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}
          </ul>
        </div>`,
    )
    .join('')
  return `<footer class="footer">
    <div class="shell">
      <div class="footer__top">
        <div class="footer__brand">
          <a class="footer__wordmark" href="/" aria-label="${esc(site.name)} — home">${wordmark()}</a>
          <p class="small muted">${esc(site.description)}</p>
          <span class="tag">${esc(site.locality)}</span>
        </div>
        ${columns}
        <div class="footer__col">
          <h3>Contact</h3>
          <ul>
            <li>${emailMarkup(site)}</li>
            <li>${phoneMarkup(site)}</li>
            <li>${esc(site.address)}</li>
            ${site.socials.map((s) => `<li><a href="${esc(s.href)}" rel="noopener">${esc(s.label)}</a></li>`).join('')}
          </ul>
        </div>
      </div>
      <div class="footer__bottom">
        <span>© ${new Date().getFullYear()} ${esc(site.name)}</span>
        <span>${esc(site.footerNote)}</span>
        <nav aria-label="Legal"><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a></nav>
      </div>
    </div>
  </footer>`
}

function absoluteUrl(siteUrl, url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`
}

export function shell(content, page) {
  const { site } = content
  const {
    title = '',
    description = '',
    theme = 'dark',
    namespace = 'page',
    navMode = 'auto',
    content: body = '',
    page: pageName = '',
    path: pagePath = '/',
  } = page
  const seo = site.seo || {}
  const template = seo.titleTemplate || '%s — ' + site.name
  const fullTitle = title ? template.replace('%s', title) : seo.homeTitle || `${site.name} — ${site.tagline}`
  const desc = description || seo.defaultDescription || site.description
  const canonical = `${content.siteUrl}${pagePath}`
  const themeTokens = content.design?.themes?.[theme] || {}
  const themeColor = themeTokens.bg || '#29231F'
  const showreel = site.showreel || {}
  const defaultOg = imageUrl(seo.defaultImage, 1200)
  const ogImage = absoluteUrl(content.siteUrl, page.ogImage || defaultOg || posterUrl(showreel.poster))
  // Indexing is decided at build time from the deployment environment: Vercel
  // production builds are indexable, preview and local builds are not, and the
  // 404 page is never indexed.
  const noindex = Boolean(page.noindex || !content.indexing)
  const robots = noindex ? 'noindex, nofollow' : 'index, follow'
  const themeJson = esc(JSON.stringify(content.design?.themes || {}))

  return `<!doctype html>
<html lang="en" data-theme="${esc(theme)}" data-nav="${esc(navMode)}" data-themes="${themeJson}" class="no-js">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}" />
  <meta name="robots" content="${robots}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta name="theme-color" content="${esc(themeColor)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(site.name)}" />
  <meta property="og:title" content="${esc(fullTitle)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(fullTitle)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  ${ogImage ? `<meta name="twitter:image" content="${esc(ogImage)}" />` : ''}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="/boot.css" />
  <noscript><link rel="stylesheet" href="/no-js.css" /></noscript>
  <script src="/boot.js"></script>
  <link rel="preload" href="/fonts/syne-800-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/manrope-500-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/kalam-700-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
  <script type="module" src="/src/main.js"></script>
</head>
<body data-page="${esc(pageName)}">
  ${introLoader()}
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="veil" aria-hidden="true"><div class="veil__panel"></div><div class="veil__panel"></div></div>
  <div data-barba="wrapper">
    ${nav(content)}
    ${mobileMenu(content)}
    <div data-barba="container" data-barba-namespace="${esc(namespace)}" data-page-theme="${esc(theme)}">
      <main id="main">
        ${body}
      </main>
      ${footer(content)}
    </div>
  </div>
  <div class="lightbox" id="showreel-lightbox" role="dialog" aria-modal="true" aria-label="Studio showreel" aria-hidden="true">
    <div class="lightbox__scrim" data-lightbox-close></div>
    <div class="lightbox__stage">
      <button class="lightbox__close" type="button" data-lightbox-close>Close ${icon.close}</button>
      <div class="lightbox__frame">
        <video id="showreel-video" playsinline preload="none" poster="${esc(posterUrl(showreel.poster))}" data-showreel-video>
          <source src="${esc(showreel.src || '')}" type="video/mp4" />
        </video>
      </div>
      <div class="lightbox__caption"><span>${esc(showreel.title)}</span><span>Sound on · ${esc(showreel.runtime)}</span></div>
    </div>
  </div>
  <div class="cursor" aria-hidden="true"></div>
</body>
</html>`
}
