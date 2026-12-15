import { defineType, defineField } from 'sanity'
import { optionalString, requiredString, requiredText } from '../lib/fields.js'

/**
 * Copy for one contact form field. Only `label` is required for every field;
 * the extra strings (`placeholder`, `error`, `invalid`, `notSure`) exist where
 * the form renders them. All strings are baked into the form's data attributes
 * and shown by the client-side validation (nothing is ever sent by the site).
 */
const fieldCopy = (name, title, { placeholder = false, error = false, invalid = false, notSure = false } = {}) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      requiredString('label', 'Label', { max: 80 }),
      ...(placeholder ? [optionalString('placeholder', 'Placeholder', { max: 140 })] : []),
      ...(error ? [requiredString('error', 'Missing-field message', { max: 160 })] : []),
      ...(invalid ? [optionalString('invalid', 'Invalid-format message', { max: 160 })] : []),
      ...(notSure ? [optionalString('notSure', '“Not sure yet” option', { max: 80 })] : []),
    ],
    validation: (Rule) => Rule.required(),
  })

/** Singleton (document id `contactPage`): contact page + honest form copy. */
export const contactPage = defineType({
  name: 'contactPage',
  title: 'Contact Page',
  type: 'document',
  groups: [
    { name: 'intro', title: 'Intro & details', default: true },
    { name: 'form', title: 'Form' },
    { name: 'closing', title: 'Closing' },
  ],
  fields: [
    requiredString('eyebrow', 'Eyebrow', { max: 60, group: 'intro' }),
    requiredString('titleHand', 'Handwritten line', { max: 60, group: 'intro' }),
    requiredString('title', 'Title', { max: 80, group: 'intro' }),
    requiredText('intro', 'Intro', { rows: 3, max: 500, group: 'intro' }),
    requiredString('emailLabel', 'Email link label', { max: 40, group: 'intro' }),
    defineField({
      name: 'studioHireEmail',
      title: 'Studio hire email',
      type: 'string',
      group: 'intro',
      validation: (Rule) => Rule.required().email(),
    }),
    defineField({
      name: 'pressEmail',
      title: 'Press email',
      type: 'string',
      group: 'intro',
      validation: (Rule) => Rule.required().email(),
    }),
    requiredString('followLabel', 'Follow label', { max: 30, group: 'intro' }),
    requiredText('note', 'Honesty note', {
      rows: 3,
      max: 400,
      group: 'intro',
      description: 'Shown next to the form. Must stay honest about whether messages are sent or stored.',
    }),

    defineField({
      name: 'form',
      title: 'Contact form',
      type: 'object',
      group: 'form',
      fields: [
        requiredString('submitLabel', 'Submit button label', { max: 50 }),
        requiredText('notConnected', 'Not-connected message', {
          rows: 3,
          max: 400,
          description:
            'Shown after a valid submit. The site has no backend, so this must say plainly that nothing was sent and point to the email draft.',
        }),
        requiredString('emailLinkLabel', 'Email draft link label', { max: 50 }),
        requiredText('emailNote', 'Form footnote', { rows: 2, max: 300 }),
        requiredString('submitError', 'Validation summary message', { max: 160 }),
        defineField({
          name: 'fields',
          title: 'Field labels & messages',
          type: 'object',
          fields: [
            fieldCopy('name', 'Name field', { error: true }),
            fieldCopy('email', 'Email field', { error: true, invalid: true }),
            fieldCopy('company', 'Company field'),
            fieldCopy('service', 'Service dropdown', { placeholder: true, notSure: true }),
            fieldCopy('message', 'Message field', { placeholder: true, error: true }),
          ],
          validation: (Rule) => Rule.required(),
        }),
      ],
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: 'closing',
      title: 'Closing call to action',
      type: 'object',
      group: 'closing',
      fields: [
        requiredString('title', 'Title', { max: 120 }),
        requiredString('hand', 'Handwritten line', { max: 60 }),
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Contact Page' }),
  },
})
