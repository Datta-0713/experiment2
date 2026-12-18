import { defineType, defineField, defineArrayMember } from 'sanity'
import {
  imageField,
  requiredString,
  requiredText,
  richTextField,
  slugField,
  stringListField,
} from '../lib/fields.js'

/** Service offering page. `featured` references Project documents by id. */
export const service = defineType({
  name: 'service',
  title: 'Service',
  type: 'document',
  groups: [
    { name: 'basics', title: 'Basics', default: true },
    { name: 'copy', title: 'Copy' },
    { name: 'media', title: 'Images' },
    { name: 'proof', title: 'Scope & featured work' },
  ],
  fields: [
    requiredString('title', 'Title', { max: 60, group: 'basics' }),
    slugField('slug', { source: 'title', type: 'service' }),
    defineField({
      name: 'order',
      title: 'Order',
      type: 'number',
      group: 'basics',
      description: 'Position on the services page (lower numbers first).',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    requiredString('hand', 'Handwritten accent', { max: 40, group: 'basics' }),
    requiredText('short', 'Short description', { rows: 2, max: 200, group: 'basics' }),
    requiredText('description', 'Lead description', { rows: 3, max: 500, group: 'copy' }),
    requiredString('statement', 'Statement', { max: 160, group: 'copy' }),

    imageField('image', { title: 'Card image', group: 'media' }),
    imageField('hero', { title: 'Hero image', group: 'media' }),

    richTextField('copy', {
      title: 'Service copy',
      group: 'copy',
      description: 'Allowlisted rich text: normal/heading/subheading/quote, strong/italic/code and safe links only.',
    }),
    stringListField('deliverables', {
      title: 'Deliverables',
      group: 'proof',
      min: 1,
      max: 10,
      itemMax: 90,
    }),
    stringListField('tags', {
      title: 'Tags',
      group: 'proof',
      min: 1,
      max: 6,
      itemMax: 30,
    }),
    defineField({
      name: 'meta',
      title: 'At a glance',
      type: 'object',
      group: 'proof',
      fields: [
        requiredString('typical', 'Typical timeline', { max: 40 }),
        requiredString('team', 'Typical team', { max: 40 }),
        requiredString('delivery', 'Delivery', { max: 60 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'featured',
      title: 'Featured projects',
      type: 'array',
      group: 'proof',
      description: 'References to Project documents shown on this service page.',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'project' }],
          options: { disableNew: true },
        }),
      ],
      validation: (Rule) => Rule.required().min(1).unique(),
    }),
  ],
  orderings: [{ title: 'Display order', name: 'display', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', subtitle: 'short', media: 'image' },
  },
})
