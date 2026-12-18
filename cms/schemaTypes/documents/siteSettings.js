import { defineType, defineField, defineArrayMember } from 'sanity'
import { imageField, requiredString, requiredText, stringListField, textListField, videoField } from '../lib/fields.js'

/**
 * Singleton (document id `siteSettings`): studio identity, contact details,
 * footer/shared stats and copy, testimonials and the studio showreel.
 */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site Settings',
  type: 'document',
  groups: [
    { name: 'brand', title: 'Brand & contact', default: true },
    { name: 'shared', title: 'Shared copy & proof' },
    { name: 'reel', title: 'Showreel' },
    { name: 'launch', title: 'Launch' },
  ],
  fields: [
    requiredString('name', 'Studio name', { max: 80, group: 'brand' }),
    requiredString('legal', 'Legal name', { max: 140, group: 'brand' }),
    defineField({
      name: 'email',
      title: 'Primary email',
      type: 'string',
      group: 'brand',
      validation: (Rule) => Rule.required().email(),
    }),
    requiredString('phone', 'Phone', { max: 40, group: 'brand' }),
    stringListField('addressLines', {
      title: 'Address lines',
      min: 1,
      max: 4,
      itemMax: 120,
      group: 'brand',
      description: 'Displayed in the footer, one line per entry.',
    }),
    requiredText('studioNote', 'Studio note', {
      rows: 2,
      max: 300,
      group: 'brand',
      description: 'Short honesty note shown near contact details (e.g. demo disclosure).',
    }),
    requiredString('tagline', 'Tagline', { max: 120, group: 'brand' }),
    requiredText('description', 'Default SEO description', { rows: 3, max: 320, group: 'brand' }),
    requiredString('locality', 'Locality', { max: 80, group: 'brand' }),
    defineField({
      name: 'socials',
      title: 'Social links',
      type: 'array',
      group: 'brand',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'socialLink',
          fields: [
            requiredString('label', 'Label', { max: 40 }),
            defineField({
              name: 'href',
              title: 'URL',
              type: 'url',
              validation: (Rule) => Rule.required().uri({ scheme: ['https'] }),
            }),
          ],
          preview: { select: { title: 'label', subtitle: 'href' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    defineField({
      name: 'stats',
      title: 'Studio stats',
      type: 'array',
      group: 'shared',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'stat',
          fields: [
            defineField({
              name: 'value',
              title: 'Value',
              type: 'number',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'suffix',
              title: 'Suffix',
              type: 'string',
              description: 'Appended to the value, e.g. "yrs" or "+". May be empty.',
              validation: (Rule) => Rule.max(8),
            }),
            requiredString('label', 'Label', { max: 60 }),
          ],
          preview: {
            select: { value: 'value', suffix: 'suffix', label: 'label' },
            prepare: ({ value, suffix, label }) => ({ title: `${value}${suffix || ''}`, subtitle: label }),
          },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    stringListField('marquee', {
      title: 'Marquee words',
      min: 4,
      itemMax: 60,
      group: 'shared',
      description: 'Scrolling strip on the home page. At least four words.',
    }),
    textListField('manifesto', {
      title: 'Manifesto paragraphs',
      min: 1,
      itemMax: 600,
      group: 'shared',
    }),
    defineField({
      name: 'values',
      title: 'Values',
      type: 'array',
      group: 'shared',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'valueItem',
          fields: [
            requiredString('title', 'Title', { max: 120 }),
            requiredText('body', 'Body', { rows: 3, max: 500 }),
          ],
          preview: { select: { title: 'title', subtitle: 'body' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'testimonials',
      title: 'Testimonials',
      type: 'array',
      group: 'shared',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'testimonial',
          fields: [
            requiredText('quote', 'Quote', { rows: 3, max: 400 }),
            requiredString('name', 'Name', { max: 80 }),
            requiredString('role', 'Role', { max: 120 }),
            imageField('portrait', { title: 'Portrait', required: true }),
          ],
          preview: { select: { title: 'name', subtitle: 'role', media: 'portrait' } },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    requiredText('testimonialNote', 'Testimonial note', {
      rows: 2,
      max: 300,
      group: 'shared',
      description: 'Disclosure under the quotes (e.g. sample quotes for a demo build).',
    }),
    requiredText('whyIntro', '“Why us” intro', { rows: 3, max: 400, group: 'shared' }),

    defineField({
      name: 'showreel',
      title: 'Studio showreel',
      type: 'object',
      group: 'reel',
      fields: [
        requiredString('title', 'Title', { max: 120 }),
        requiredString('runtime', 'Runtime', { max: 16, description: 'e.g. 01:12' }),
        videoField('media', { title: 'Showreel video', description: 'Plays in the home page lightbox.' }),
      ],
      validation: (Rule) => Rule.required(),
    }),

    defineField({
      name: 'demoBuild',
      title: 'Demo build (hide from search engines)',
      type: 'boolean',
      group: 'launch',
      initialValue: true,
      description:
        'When on, every page carries noindex,nofollow and robots.txt disallows crawling. Switch off only when the site is ready to be indexed with real content.',
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Site Settings' }),
  },
})
