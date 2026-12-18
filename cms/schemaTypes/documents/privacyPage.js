import { defineType, defineField, defineArrayMember } from 'sanity'
import { requiredString, richTextField } from '../lib/fields.js'

/** Singleton (document id `privacyPage`): privacy & credits page. */
export const privacyPage = defineType({
  name: 'privacyPage',
  title: 'Privacy & Credits Page',
  type: 'document',
  fields: [
    requiredString('title', 'Title', { max: 100 }),
    requiredString('updated', 'Last updated', { max: 60, description: 'e.g. Last updated December 2026' }),
    defineField({
      name: 'sections',
      title: 'Sections',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'privacySection',
          fields: [
            requiredString('heading', 'Heading', { max: 100 }),
            richTextField('body', {
              title: 'Body',
              description: 'Allowlisted rich text: normal/heading/subheading/quote, strong/italic/code and safe links only.',
            }),
          ],
          preview: { select: { title: 'heading' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Privacy & Credits Page' }),
  },
})
