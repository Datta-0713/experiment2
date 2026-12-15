import { getNextProject } from '../../src/data/projects.js'
import { photo, icon, esc } from '../lib/markup.mjs'
import { videoPlayer, ctaBlock } from './partials.mjs'

const gClasses = ['g-a', 'g-b', 'g-c', 'g-d', 'g-e']

export function projectPage(p) {
  const next = getNextProject(p.slug)
  return `<article class="project" data-project>
    <section class="project-hero" aria-labelledby="project-title">
      <div class="project-hero__media" data-project-hero>
        ${p.hero
          .map((id, i) =>
            photo(id, {
              sizes: '(max-width: 991px) 100vw, 60vw',
              widths: [1600, 1000],
              priority: i === 0,
              cls: i === 0 ? 'is-active' : '',
            }),
          )
          .join('')}
      </div>
      <div class="project-hero__side">
        <div>
          <p class="eyebrow">${esc(p.services[0])} — ${esc(p.year)}</p>
          <h1 class="project-hero__title" id="project-title"><span class="hand">${esc(p.accent)}</span>${esc(p.title)}</h1>
          <p class="project-hero__summary">${esc(p.summary)}</p>
        </div>
        <div class="project-thumbs" role="group" aria-label="Project images">
          ${p.hero
            .map(
              (id, i) => `<button type="button" data-project-thumb="${i}" aria-pressed="${i === 0}" aria-label="Show image ${i + 1} of ${p.hero.length}">
              ${photo(id, { sizes: '12vw', widths: [640], alt: '' })}
            </button>`,
            )
            .join('')}
        </div>
      </div>
    </section>

    <div class="shell">
      <dl class="project-meta">
        <div><dt>Client</dt><dd class="value">${esc(p.client)}</dd></div>
        <div><dt>Services</dt><dd class="value">${esc(p.services.join(', '))}</dd></div>
        <div><dt>Location</dt><dd class="value">${esc(p.location)}</dd></div>
        <div><dt>Year</dt><dd class="value">${esc(p.year)}</dd></div>
      </dl>

      <section class="project-intro" aria-labelledby="intro-title">
        <h2 class="project-intro__statement" id="intro-title" data-split>${esc(p.statement)}</h2>
        <div class="project-intro__copy">
          ${p.copy.map((c) => `<p>${esc(c)}</p>`).join('')}
        </div>
      </section>

      <section class="project-media-block project-media-block--epk" aria-labelledby="epk-title">
        <div class="project-section-head">
          <h2 id="epk-title"><span class="hand">EPK</span>On set</h2>
          <span>Behind the scenes — ${esc(p.location)}</span>
        </div>
        ${videoPlayer({
          src: '/media/video/epk.mp4',
          poster: '/media/video/epk-poster.jpg',
          label: `${p.title} behind-the-scenes film`,
          meta: 'BTS · 00:40',
        })}
      </section>

      <section class="project-gallery" aria-labelledby="gallery-title">
        <div class="project-section-head">
          <h2 id="gallery-title"><span class="hand">Stills</span>From the shoot</h2>
          <span>${p.gallery.length} images · ${esc(p.year)}</span>
        </div>
        <div class="gallery-grid">
          ${p.gallery
            .map(
              (id, i) =>
                `<figure class="${gClasses[i % gClasses.length]}">${photo(id, { sizes: '(max-width: 991px) 90vw, 45vw', widths: [1600, 1000] })}</figure>`,
            )
            .join('')}
        </div>
      </section>

      <section class="project-social" aria-labelledby="social-title">
        <div class="project-social__media">
          ${videoPlayer({
            src: '/media/video/social.mp4',
            poster: '/media/video/social-poster.jpg',
            label: `${p.title} vertical social film`,
            meta: '9:16',
            portrait: true,
            autoplay: true,
          })}
        </div>
        <div class="project-social__copy">
          <p class="eyebrow">Social extension</p>
          <h2 id="social-title">Made to travel without losing the idea.</h2>
          <p>${esc(p.social)}</p>
          <div class="project-social__stats">
            ${p.stats.map(([value, label]) => `<div><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`).join('')}
          </div>
        </div>
      </section>
    </div>

    <a class="project-next" href="/work/${next.slug}/" aria-label="Next project: ${esc(next.title)}">
      <div class="shell">
        <div class="project-next__inner">
          <div>
            <span class="project-next__label">Next project</span>
            <p class="project-next__title">${esc(next.title)}</p>
          </div>
          <div class="project-next__media">${photo(next.cover, { sizes: '12vw', widths: [640] })}</div>
        </div>
      </div>
    </a>
  </article>
  ${ctaBlock({ title: 'Need something like this?', hand: 'Your turn' })}`
}
