import { defineType, defineField, defineArrayMember } from 'sanity'
import { HTTPS_URL_RE, INTERNAL_PATH_RE, requiredString } from '../lib/fields.js'

const internalPath = (Rule) =>
  Rule.required().custom((href) => {
    const value = String(href || '').trim()
    return INTERNAL_PATH_RE.test(value) ? true : 'Use an internal path starting with "/" (not "//").'
  })

const footerHref = (Rule) =>
  Rule.required().custom((href) => {
    const value = String(href || '').trim()
    return INTERNAL_PATH_RE.test(value) || HTTPS_URL_RE.test(value)
      ? true
      : 'Use an internal /path or an https:// URL.'
  })

/**
 * Singleton (document id `navigation`): primary nav links (with optional mega
 * menu) and the two footer link columns. The Contact column is rendered from
 * Site Settings.
 */
export const navigation = defineType({
  name: 'navigation',
  title: 'Navigation',
  type: 'document',
  fields: [
    defineField({
      name: 'links',
      title: 'Primary links',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'navLink',
          fields: [
            requiredString('label', 'Label', { max: 40 }),
            defineField({
              name: 'href',
              title: 'Path',
              type: 'string',
              description: 'Internal path, e.g. /work/ or /about/.',
              validation: internalPath,
            }),
            defineField({
              name: 'mega',
              title: 'Mega menu',
              type: 'string',
              description: 'Optional slide-down panel. Leave unset for a plain link.',
              options: {
                list: [
                  { title: 'Work archive', value: 'work' },
                  { title: 'Services list', value: 'services' },
                ],
              },
            }),
          ],
          preview: { select: { title: 'label', subtitle: 'href' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'footerColumns',
      title: 'Footer columns',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'footerColumn',
          fields: [
            requiredString('title', 'Column title', { max: 40 }),
            defineField({
              name: 'links',
              title: 'Links',
              type: 'array',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'footerLink',
                  fields: [
                    requiredString('label', 'Label', { max: 50 }),
                    defineField({
                      name: 'href',
                      title: 'Destination',
                      type: 'string',
                      description: 'Internal /path or https:// URL.',
                      validation: footerHref,
                    }),
                  ],
                  preview: { select: { title: 'label', subtitle: 'href' } },
                }),
              ],
              validation: (Rule) => Rule.required().min(1),
            }),
          ],
          preview: { select: { title: 'title' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1).max(4),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Navigation' }),
  },
})
