// Generic editor for the eight page_content rows (homepage, about, studios,
// contact, privacy, services index, work index and 404).
import { h } from '../dom.js'
import { PAGE_VIEWS } from '../schema.js'
import { draftEditor } from '../editor.js'

const LIVE_ROUTES = {
  homepage: '/',
  about: '/about/',
  studios: '/studios/',
  contact: '/contact/',
  privacy: '/privacy/',
  services_index: '/services/',
  work: '/work/',
}

export function pageView(ctx, pageName) {
  const def = PAGE_VIEWS[pageName]
  if (!def) {
    return { title: 'Unknown page', node: h('p', { class: 'empty' }, 'That page is not part of the CMS.') }
  }
  const head = h(
    'div',
    { class: 'view__head' },
    h('div', null, h('h2', { style: 'font-size:22px' }, def.title), h('p', null, def.hint)),
    h(
      'div',
      { class: 'view__actions' },
      pageName === 'contact'
        ? h(
            'button',
            { type: 'button', class: 'btn', onclick: () => ctx.navigate('#/settings') },
            'Email, phone & socials',
          )
        : null,
      LIVE_ROUTES[pageName]
        ? h('a', { class: 'btn', href: LIVE_ROUTES[pageName], target: '_blank', rel: 'noopener' }, 'Open page ↗')
        : null,
    ),
  )

  const data = ctx.state.pages[pageName]
  if (!data) {
    return {
      title: def.title,
      node: h(
        'div',
        { class: 'view' },
        head,
        h(
          'p',
          { class: 'empty' },
          `The “${pageName}” row does not exist in the database yet. Run the seed script (npm run seed) to create it.`,
        ),
      ),
    }
  }

  const editor = draftEditor({
    ctx,
    data,
    fields: def.fields(ctx),
    onSave: async (draft) => {
      const res = await ctx.api('save-page', { page: pageName, data: draft })
      ctx.state.pages[pageName] = JSON.parse(JSON.stringify(draft))
      return res
    },
  })

  return { title: def.title, node: h('div', { class: 'view' }, head, editor.node) }
}
