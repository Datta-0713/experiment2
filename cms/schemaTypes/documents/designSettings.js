import { defineType, defineField } from 'sanity'
import { NAV_VARIANTS, PALETTE_OPTIONS, THEME_KEYS } from '../lib/fields.js'

const paletteField = (name, title) =>
  defineField({
    name,
    title,
    type: 'string',
    description: 'Allowlisted palette token only. Anything else is rejected by the build.',
    options: { list: PALETTE_OPTIONS },
    validation: (Rule) => Rule.required(),
  })

const themeObject = (key, title) =>
  defineField({
    name: key,
    title,
    type: 'object',
    options: { collapsible: true, collapsed: key !== 'dark' },
    fields: [
      paletteField('bg', 'Background'),
      paletteField('fg', 'Foreground'),
      paletteField('navFg', 'Nav foreground'),
      paletteField('accent', 'Accent'),
      paletteField('surface', 'Card surface'),
      defineField({
        name: 'nav',
        title: 'Nav variant',
        type: 'string',
        options: {
          list: NAV_VARIANTS.map((value) => ({ title: value, value })),
          layout: 'radio',
        },
        validation: (Rule) => Rule.required(),
      }),
    ],
    validation: (Rule) => Rule.required(),
  })

/**
 * Singleton (document id `designSettings`): colours for the four theme zones.
 * Only the fixed brand palette can be chosen; the build writes these values
 * into CSS custom properties via a generated theme-overrides stylesheet, so no
 * free-form CSS can ever enter the site from the CMS.
 */
export const designSettings = defineType({
  name: 'designSettings',
  title: 'Design Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'defaultTheme',
      title: 'Default theme',
      type: 'string',
      options: {
        list: THEME_KEYS.map((value) => ({ title: value, value })),
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'themes',
      title: 'Theme palette',
      type: 'object',
      fields: [
        themeObject('dark', 'Dark'),
        themeObject('light', 'Light'),
        themeObject('berry', 'Berry'),
        themeObject('studios', 'Studios'),
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Design Settings' }),
  },
})
