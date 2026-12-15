import { defineType, defineField, defineArrayMember } from 'sanity'
import {
  imageField,
  imageMember,
  requiredString,
  requiredText,
  richTextField,
  slugField,
  stringListField,
  videoField,
} from '../lib/fields.js'

// Mirrors SERVICE_CATEGORIES in src/data/services.js (without "all").
export const PROJECT_CATEGORIES = [
  { title: 'Key art', value: 'key-art' },
  { title: 'Social', value: 'social-campaigns' },
  { title: 'Unit', value: 'unit' },
  { title: 'EPK', value: 'epk' },
  { title: 'Editorial', value: 'editorial' },
  { title: 'Activations', value: 'activations' },
  { title: 'International', value: 'international' },
  { title: 'Motion', value: 'motion' },
]

/**
 * Case study. `order` controls the archive/carousel order, `category` is one
 * of the fixed work filters, and each project carries its own EPK and social
 * media (no shared clips between projects).
 */
export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  groups: [
    { name: 'basics', title: 'Basics', default: true },
    { name: 'media', title: 'Images' },
    { name: 'story', title: 'Story' },
    { name: 'video', title: 'EPK & social film' },
  ],
  fields: [
    requiredString('title', 'Title', { max: 80, group: 'basics' }),
    slugField('slug', { source: 'title', type: 'project' }),
    defineField({
      name: 'order',
      title: 'Order',
      type: 'number',
      group: 'basics',
      description: 'Position in the work archive (lower numbers first).',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    requiredString('client', 'Client', { max: 100, group: 'basics' }),
    defineField({
      name: 'year',
      title: 'Year',
      type: 'string',
      group: 'basics',
      description: 'Four digits, e.g. 2026.',
      validation: (Rule) =>
        Rule.required().custom((value) =>
          /^\d{4}$/.test(String(value || '').trim()) ? true : 'Use a four-digit year.',
        ),
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      group: 'basics',
      description: 'Which work filter this project appears under.',
      options: { list: PROJECT_CATEGORIES },
      validation: (Rule) => Rule.required(),
    }),
    stringListField('services', {
      title: 'Services',
      min: 1,
      max: 6,
      itemMax: 50,
      description: 'Credited disciplines, first one is shown in the eyebrow.',
    }),
    requiredString('location', 'Location', { max: 80, group: 'basics' }),
    requiredString('accent', 'Handwritten accent', { max: 60, group: 'basics' }),
    requiredText('summary', 'Summary', { rows: 3, max: 320, group: 'story' }),
    requiredString('statement', 'Statement', { max: 180, group: 'story' }),

    imageField('cover', {
      title: 'Cover image',
      group: 'media',
      description: 'Used on work cards and the mega menu.',
    }),
    defineField({
      name: 'hero',
      title: 'Hero stills (cross-fade)',
      type: 'array',
      group: 'media',
      of: [imageMember()],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery',
      type: 'array',
      group: 'media',
      of: [imageMember()],
      validation: (Rule) => Rule.required().min(1),
    }),

    richTextField('copy', {
      title: 'Case study copy',
      group: 'story',
      description: 'Allowlisted rich text: normal/heading/subheading/quote, strong/italic/code and safe links only.',
    }),
    defineField({
      name: 'stats',
      title: 'Result stats',
      type: 'array',
      group: 'story',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'projectStat',
          fields: [
            requiredString('value', 'Value', { max: 24 }),
            requiredString('label', 'Label', { max: 40 }),
          ],
          preview: { select: { title: 'value', subtitle: 'label' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    defineField({
      name: 'epk',
      title: 'Show the EPK section',
      type: 'boolean',
      group: 'video',
      initialValue: false,
      description: 'Off hides the whole EPK block on this project page, regardless of any clip saved below.',
    }),
    defineField({
      name: 'epkMedia',
      title: 'EPK film (this project)',
      type: 'videoAsset',
      group: 'video',
      description: 'Behind-the-scenes film for this project. Required when the EPK section is on.',
      hidden: ({ document }) => !document?.epk,
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const doc = context.document || {}
          if (doc.epk && !value) return 'Add an EPK film for this project or switch the EPK section off.'
          return true
        }),
    }),
    requiredText('social', 'Social film note', { rows: 3, max: 360, group: 'video' }),
    videoField('socialMedia', {
      title: 'Social film (this project)',
      group: 'video',
      description: 'Vertical 9:16 clip for this project. Each project has its own clip.',
    }),
  ],
  orderings: [
    { title: 'Archive order', name: 'archive', by: [{ field: 'order', direction: 'asc' }] },
    { title: 'Newest year', name: 'year', by: [{ field: 'year', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', subtitle: 'client', media: 'cover', order: 'order' },
    prepare: ({ title, subtitle, media, order }) => ({
      title: title || 'Untitled project',
      subtitle: [order !== undefined ? `#${order}` : '', subtitle].filter(Boolean).join(' · '),
      media,
    }),
  },
})
