/**
 * Studio desk structure. Singleton pages open their fixed document id; the
 * Projects and Services lists open the collections. Creation of singleton
 * documents is disabled via `document.singletons` and `schema.templates` in
 * sanity.config.js.
 */
const singletonItem = (S, type, title) =>
  S.listItem()
    .title(title)
    .id(type)
    .child(S.document().schemaType(type).documentId(type).title(title))

export const structure = (S) =>
  S.list()
    .title('Content')
    .items([
      singletonItem(S, 'homepage', 'Homepage'),
      S.divider(),
      S.listItem()
        .title('Projects')
        .id('projects')
        .child(
          S.documentTypeList('project')
            .title('Projects')
            .defaultOrdering([{ field: 'order', direction: 'asc' }]),
        ),
      S.listItem()
        .title('Services')
        .id('services')
        .child(
          S.documentTypeList('service')
            .title('Services')
            .defaultOrdering([{ field: 'order', direction: 'asc' }]),
        ),
      S.divider(),
      singletonItem(S, 'studioPage', 'Studios Page'),
      singletonItem(S, 'aboutPage', 'About Page'),
      singletonItem(S, 'contactPage', 'Contact Page'),
      singletonItem(S, 'privacyPage', 'Privacy & Credits Page'),
      S.divider(),
      singletonItem(S, 'siteSettings', 'Site Settings'),
      singletonItem(S, 'navigation', 'Navigation'),
      singletonItem(S, 'designSettings', 'Design Settings'),
    ])
