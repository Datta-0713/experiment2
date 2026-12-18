import { defineType, defineField, defineArrayMember } from 'sanity'
import { imageField, requiredString, requiredText, richTextField } from '../lib/fields.js'

/** Singleton (document id `aboutPage`): the About page, team and practice. */
export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'About Page',
  type: 'document',
  groups: [
    { name: 'intro', title: 'Intro & story', default: true },
    { name: 'team', title: 'Team' },
    { name: 'practice', title: 'Practice & closing' },
  ],
  fields: [
    requiredString('eyebrowSuffix', 'Eyebrow suffix', { max: 40, group: 'intro' }),
    requiredString('titleHand', 'Handwritten line', { max: 60, group: 'intro' }),
    requiredString('title', 'Title', { max: 80, group: 'intro' }),
    imageField('image', { title: 'Hero image', group: 'intro' }),
    requiredText('lede', 'Lede', { rows: 2, max: 320, group: 'intro' }),
    requiredText('intro', 'Intro paragraph', { rows: 3, max: 500, group: 'intro' }),
    requiredString('storyTitle', 'Story title', { max: 140, group: 'intro' }),
    richTextField('story', {
      title: 'Story',
      group: 'intro',
      description: 'Allowlisted rich text: normal/heading/subheading/quote, strong/italic/code and safe links only.',
    }),

    defineField({
      name: 'teamHeading',
      title: 'Team heading',
      type: 'object',
      group: 'team',
      fields: [
        requiredString('hand', 'Handwritten line', { max: 60 }),
        requiredString('title', 'Title', { max: 80 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    requiredText('teamNote', 'Team note', {
      rows: 2,
      max: 300,
      group: 'team',
      description: 'Disclosure under the team grid (e.g. fictional team, stock portraits).',
    }),
    defineField({
      name: 'team',
      title: 'Team members',
      type: 'array',
      group: 'team',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'teamMember',
          fields: [
            requiredString('name', 'Name', { max: 80 }),
            requiredString('role', 'Role', { max: 80 }),
            imageField('image', { title: 'Portrait' }),
          ],
          preview: { select: { title: 'name', subtitle: 'role', media: 'image' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    defineField({
      name: 'practiceHeading',
      title: 'Practice heading',
      type: 'object',
      group: 'practice',
      fields: [
        requiredString('hand', 'Handwritten line', { max: 60 }),
        requiredString('title', 'Title', { max: 100 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'practice',
      title: 'Practice items',
      type: 'array',
      group: 'practice',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'practiceItem',
          fields: [
            requiredString('title', 'Title', { max: 60 }),
            requiredText('body', 'Body', { rows: 2, max: 320 }),
          ],
          preview: { select: { title: 'title', subtitle: 'body' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'closing',
      title: 'Closing call to action',
      type: 'object',
      group: 'practice',
      fields: [
        requiredString('title', 'Title', { max: 120 }),
        requiredString('hand', 'Handwritten line', { max: 60 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'About Page' }),
  },
})
