// Editors for the single site_settings row: Site settings, Navigation & footer
// and SEO. Each screen edits its own groups of the same record and posts the
// whole record, so the server can validate it as one document.
import { h, clone } from '../dom.js'
import { settingsFieldsFor, SETTINGS_SECTIONS } from '../schema.js'
import { draftEditor } from '../editor.js'

const SCREENS = {
  settings: {
    title: 'Site settings',
    hint: 'Studio name, contact details, social links, work categories and colour themes. These appear across every page.',
    fields: () => settingsFieldsFor('Studio details', 'Categories', 'Colour themes'),
  },
  navigation: {
    title: 'Navigation & footer',
    hint: 'Header links and footer columns. Internal links must point at a real page, project or service, and the save is blocked if a link points nowhere.',
    fields: () => SETTINGS_SECTIONS.find((s) => s.key === 'navigation').fields,
  },
  seo: {
    title: 'SEO',
    hint: 'Search and sharing defaults. Individual pages add their own titles and descriptions on top of these.',
    fields: () => settingsFieldsFor('SEO defaults'),
  },
}

export function settingsView(ctx, screen) {
  const def = SCREENS[screen] || SCREENS.settings
  const head = h(
    'div',
    { class: 'view__head' },
    h('div', null, h('h2', { style: 'font-size:22px' }, def.title), h('p', null, def.hint)),
    h(
      'div',
      { class: 'view__actions' },
      screen === 'settings'
        ? h('a', { class: 'btn', href: '/', target: '_blank', rel: 'noopener' }, 'Open website ↗')
        : null,
    ),
  )
  const editor = draftEditor({
    ctx,
    data: ctx.state.settings,
    fields: def.fields(),
    onSave: async (draft) => {
      const res = await ctx.api('save-settings', { data: draft })
      ctx.state.settings = clone(draft)
      return res
    },
  })
  return { title: def.title, node: h('div', { class: 'view' }, head, editor.node) }
}
