import { defineType, defineField, defineArrayMember } from 'sanity'
import { imageField, requiredString, requiredText, stringListField } from '../lib/fields.js'

const factList = (name, title, description) =>
  defineField({
    name,
    title,
    type: 'array',
    description,
    of: [
      defineArrayMember({
        type: 'object',
        name: 'fact',
        fields: [
          requiredString('value', 'Value', { max: 24 }),
          requiredString('label', 'Label', { max: 50 }),
        ],
        preview: { select: { title: 'value', subtitle: 'label' } },
      }),
    ],
    validation: (Rule) => Rule.required().min(1),
  })

const heading = (name, title, { note = false } = {}) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      requiredString('hand', 'Handwritten line', { max: 60 }),
      requiredString('title', 'Title', { max: 140 }),
      ...(note ? [requiredText('note', 'Note', { rows: 2, max: 400 })] : []),
    ],
    validation: (Rule) => Rule.required(),
  })

/** Singleton (document id `studioPage`): the Studios page. */
export const studioPage = defineType({
  name: 'studioPage',
  title: 'Studios Page',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Hero & spaces', default: true },
    { name: 'gallery', title: 'Gallery & specs' },
    { name: 'hire', title: 'Hire & closing' },
  ],
  fields: [
    requiredString('eyebrow', 'Eyebrow', { max: 80, group: 'hero' }),
    defineField({
      name: 'hero',
      title: 'Hero',
      type: 'object',
      group: 'hero',
      fields: [
        requiredString('title', 'Title', { max: 60 }),
        requiredString('hand', 'Handwritten line', { max: 60 }),
        requiredText('copy', 'Copy', { rows: 3, max: 500 }),
        imageField('image', { title: 'Hero image' }),
        requiredString('badge', 'Image badge', { max: 80 }),
        factList('facts', 'Hero facts', 'Three short facts overlaid on the hero.'),
      ],
      validation: (Rule) => Rule.required(),
    }),
    heading('spacesHeading', 'Spaces heading', { note: true }),
    defineField({
      name: 'offers',
      title: 'Spaces / offers',
      type: 'array',
      group: 'hero',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'offer',
          fields: [
            requiredString('num', 'Number', { max: 4, description: 'e.g. 01' }),
            requiredString('title', 'Title', { max: 80 }),
            requiredText('body', 'Body', { rows: 3, max: 400 }),
            stringListField('tags', { title: 'Tags', min: 1, max: 5, itemMax: 30 }),
          ],
          preview: { select: { title: 'title', subtitle: 'num' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    heading('galleryHeading', 'Gallery heading', { note: true }),
    defineField({
      name: 'specs',
      title: 'Specs',
      type: 'array',
      group: 'gallery',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'spec',
          fields: [
            requiredString('value', 'Value', { max: 24 }),
            requiredString('label', 'Label', { max: 50 }),
          ],
          preview: { select: { title: 'value', subtitle: 'label' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery (drag strip)',
      type: 'array',
      group: 'gallery',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'galleryItem',
          fields: [
            imageField('image', { title: 'Image' }),
            requiredString('caption', 'Caption', { max: 100 }),
          ],
          preview: { select: { title: 'caption', media: 'image' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    heading('hireHeading', 'Hire heading'),
    requiredText('bookingNote', 'Booking note', {
      rows: 2,
      max: 300,
      group: 'hire',
      description: 'Honesty note under the hire terms (e.g. demo-only hire).',
    }),
    requiredText('hireTerms', 'Hire terms', { rows: 3, max: 600, group: 'hire' }),
    requiredString('hireEmailSubject', 'Hire email subject', { max: 80, group: 'hire' }),
    requiredString('hireButtonLabel', 'Hire button label', { max: 50, group: 'hire' }),
    requiredString('contactButtonLabel', 'Contact button label', { max: 50, group: 'hire' }),
    defineField({
      name: 'closing',
      title: 'Closing call to action',
      type: 'object',
      group: 'hire',
      fields: [
        requiredString('title', 'Title', { max: 120 }),
        requiredString('hand', 'Handwritten line', { max: 60 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Studios Page' }),
  },
})
