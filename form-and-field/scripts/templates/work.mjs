import { photo, icon, esc } from '../lib/markup.mjs'

function slide(p, index, total) {
  const label = `Project ${index + 1} of ${total}: ${p.title}`
  return `<article class="work-slide" data-cat="${esc(p.category)}" data-slide role="group" aria-roledescription="slide" aria-label="${esc(label)}">
    <a class="work-slide__link" href="/work/${esc(p.slug)}/">
      <div class="work-slide__media">
        ${photo(p.cover, { sizes: '(max-width: 991px) 76vw, 26vw', widths: [1000, 640], aspect: 3 / 4.05 })}
        <div class="work-slide__overlay"><span>${esc(p.client)}</span><p class="work-slide__title">${esc(p.title)}</p></div>
      </div>
      <div class="work-slide__caption">
        <h2>${esc(p.title)}</h2>
        <span>${esc(p.year)}</span>
      </div>
    </a>
  </article>`
}

export function workPage(content) {
  const projects = content.projects
  const years = projects.map((p) => Number(p.year)).filter((n) => Number.isFinite(n))
  const span = years.length ? `${Math.min(...years)} — ${Math.max(...years)}` : ''
  return `<section class="work-page" data-work aria-labelledby="work-title">
    <div class="work-page__head">
      <h1 class="work-page__title" id="work-title"><span class="hand">Our</span>Work</h1>
      <p class="work-page__count"><span data-work-count>${projects.length}</span> projects${span ? `<br />${esc(span)}` : ''}</p>
    </div>
    <div class="work-filters" role="group" aria-label="Filter projects">
      ${content.categories
        .map(
          (c) =>
            `<button type="button" data-filter="${esc(c.slug)}" aria-pressed="${c.slug === 'all'}">${esc(c.label)}</button>`,
        )
        .join('')}
    </div>
    <div class="work-stage" data-work-stage role="region" aria-roledescription="carousel" aria-label="Project archive" aria-describedby="work-hint" tabindex="0">
      <div class="work-track" data-work-track>
        ${projects.map((p, i) => slide(p, i, projects.length)).join('')}
      </div>
    </div>
    <p class="work-empty" data-work-empty role="status" hidden>No projects in this category yet. Choose another filter.</p>
    <div class="work-hud">
      <span class="work-hud__current" data-work-index aria-hidden="true">01</span>
      <span aria-hidden="true">/ ${String(projects.length).padStart(2, '0')}</span>
      <div class="work-hud__bar" aria-hidden="true"><i data-work-bar></i></div>
      <span class="work-hud__hint" id="work-hint">${icon.drag} Drag · scroll · arrows</span>
      <span class="sr-only" data-work-status role="status" aria-live="polite"></span>
    </div>
  </section>`
}
