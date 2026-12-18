import { defineType, defineField } from 'sanity'

/**
 * One part of a mixed heading. `hand` renders in the handwriting face, `em`
 * renders italic; both are boolean flags so no raw HTML or styling can enter
 * the content. Exactly one emphasis is allowed per part.
 */
export const headingPart = defineType({
  name: 'headingPart',
  title: 'Heading part',
  type: 'object',
  fields: [
    defineField({
      name: 'text',
      title: 'Text',
      type: 'string',
      validation: (Rule) => Rule.required().max(240),
    }),
    defineField({
      name: 'hand',
      title: 'Handwritten style',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'em',
      title: 'Italic style',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  validation: (Rule) =>
    Rule.custom((value) => {
      if (value?.hand && value?.em) return 'Use either handwritten or italic emphasis, not both.'
      return true
    }),
  preview: {
    select: { title: 'text', hand: 'hand', em: 'em' },
    prepare({ title, hand, em }) {
      return { title: title || '(empty part)', subtitle: hand ? 'handwritten' : em ? 'italic' : 'plain' }
    },
  },
})
