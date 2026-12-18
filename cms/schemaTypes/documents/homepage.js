import { defineType, defineField, defineArrayMember } from 'sanity'
import {
  imageMember,
  partsField,
  requiredString,
  requiredText,
  stringListField,
  textListField,
  videoField,
} from '../lib/fields.js'

const headingTriple = (name, title) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      requiredString('before', 'Lead-in text', { max: 80 }),
      requiredString('hand', 'Handwritten line', { max: 80 }),
      requiredString('after', 'Closing text', { max: 80 }),
    ],
    validation: (Rule) => Rule.required(),
  })

/**
 * Singleton (document id `homepage`): the home page composition. Every
 * section is an object so editors can work through it top to bottom.
 */
export const homepage = defineType({
  name: 'homepage',
  title: 'Homepage',
  type: 'document',
  fields: [
    defineField({
      name: 'hero',
      title: 'Hero',
      type: 'object',
      fields: [
        defineField({
          name: 'images',
          title: 'Hero images (cycle)',
          type: 'array',
          description: 'Cross-faded every 1.5s. At least two images; the first is the LCP image.',
          of: [imageMember()],
          validation: (Rule) => Rule.required().min(2),
        }),
        headingTriple('heading', 'Headline'),
        requiredText('note', 'Intro note', { rows: 3, max: 320 }),
        requiredString('scrollLabel', 'Scroll label', { max: 30 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'zoom',
      title: 'Pinned zoom film',
      type: 'object',
      fields: [
        requiredString('eyebrow', 'Eyebrow', { max: 80 }),
        partsField('title', { title: 'Headline parts' }),
        requiredString('buttonLabel', 'Play button label', { max: 60 }),
        stringListField('lines', { title: 'Overlay lines', min: 2, max: 8, itemMax: 40 }),
        videoField('media', {
          title: 'Background film',
          description: 'Muted loop behind the pinned headline; the button opens the showreel.',
        }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'services',
      title: 'Services section heading',
      type: 'object',
      fields: [requiredString('hand', 'Handwritten line', { max: 40 }), requiredString('title', 'Title', { max: 60 })],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'about',
      title: 'About section',
      type: 'object',
      fields: [
        requiredString('hand', 'Handwritten line', { max: 60 }),
        requiredString('title', 'Title', { max: 120 }),
        textListField('ledes', { title: 'Lead paragraphs', min: 1, max: 4, itemMax: 600 }),
        requiredString('ctaLabel', 'Button label', { max: 60 }),
        requiredString('badge', 'Media badge', { max: 80 }),
        defineField({
          name: 'images',
          title: 'Images',
          type: 'array',
          of: [imageMember()],
          validation: (Rule) => Rule.required().min(1),
        }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'featured',
      title: 'Featured work',
      type: 'object',
      fields: [
        partsField('title', { title: 'Heading parts' }),
        requiredString('ctaLabel', 'Button label', { max: 60 }),
        defineField({
          name: 'projects',
          title: 'Featured projects',
          type: 'array',
          description: 'Ordered references to Project documents. The first also features in the Work mega menu.',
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
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'why',
      title: 'Why us heading',
      type: 'object',
      fields: [
        requiredString('hand', 'Handwritten line', { max: 60 }),
        partsField('title', { title: 'Heading parts' }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'studiosBand',
      title: 'Studios band',
      type: 'object',
      fields: [
        requiredString('eyebrow', 'Eyebrow', { max: 100 }),
        requiredString('titleHand', 'Handwritten line', { max: 60 }),
        requiredString('title', 'Title', { max: 140 }),
        requiredText('copy', 'Copy', { rows: 3, max: 500 }),
        requiredString('ctaLabel', 'Button label', { max: 60 }),
        defineField({
          name: 'images',
          title: 'Images',
          type: 'array',
          description: 'Exactly two images, shown side by side in the studios promo band.',
          of: [imageMember()],
          validation: (Rule) => Rule.required().min(2).max(2).error('Add exactly two images.'),
        }),
        stringListField('badge', {
          title: 'Badge words',
          min: 1,
          max: 5,
          itemMax: 40,
          description: 'Short facts shown on the image badge.',
        }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'cta',
      title: 'Closing call to action',
      type: 'object',
      fields: [
        requiredString('hand', 'Handwritten line', { max: 60 }),
        requiredString('title', 'Title', { max: 140 }),
        requiredText('note', 'Note', { rows: 2, max: 400 }),
        requiredString('briefLabel', 'Primary button label', { max: 50 }),
        requiredString('servicesLabel', 'Secondary button label', { max: 50 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Homepage' }),
  },
})
