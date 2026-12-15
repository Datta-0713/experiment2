import { PROJECTS } from '../../src/data/projects.js'
import { SERVICE_CATEGORIES } from '../../src/data/services.js'
import { photo, icon, esc } from '../lib/markup.mjs'

function slide(p) {
  return `<article class="work-slide" data-cat="${esc(p.category)}" data-slide>
    <a class="work-slide__link" href="/work/${p.slug}/">
      <div class="work-slide__media">
        ${photo(p.cover, { sizes: '(max-width: 991px) 76vw, 26vw', widths: [1000, 640] })}
        <div class="work-slide__overlay"><span>${esc(p.client)}</span><p class="work-slide__title">${esc(p.title)}</p></div>
      </div>
      <div class="work-slide__caption">
        <h2>${esc(p.title)}</h2>
        <span>${esc(p.year)}</span>
      </div>
    </a>
  </article>`
}

export function workPage() {
  return `<section class="work-page" data-work aria-labelledby="work-title">
    <div class="work-page__head">
      <h1 class="work-page__title" id="work-title"><span class="hand">Our</span>Work</h1>
      <p class="work-page__count"><span data-work-count>${PROJECTS.length}</span> projects<br />2024 — 2026</p>
    </div>
    <div class="work-filters" role="group" aria-label="Filter projects">
      ${SERVICE_CATEGORIES.map(
        (c) =>
          `<button type="button" data-filter="${c.slug}" aria-pressed="${c.slug === 'all'}">${esc(c.label)}</button>`,
      ).join('')}
    </div>
    <div class="work-stage" data-work-stage>
      <div class="work-track" data-work-track>
        ${PROJECTS.map(slide).join('')}
      </div>
    </div>
    <div class="work-hud">
      <span class="work-hud__current" data-work-index>01</span>
      <span>/ ${String(PROJECTS.length).padStart(2, '0')}</span>
      <div class="work-hud__bar" aria-hidden="true"><i data-work-bar></i></div>
      <span class="work-hud__hint">${icon.drag} Drag · scroll · arrows</span>
    </div>
  </section>`
}
