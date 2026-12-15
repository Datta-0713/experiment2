import { defineType, defineField } from 'sanity'
import { imageField } from '../lib/fields.js'

/**
 * Reusable video reference: uploaded file + poster frame + accessible label.
 * The site build resolves this to `{ src, poster, label, meta, portrait, autoplay }`
 * and serves the file from Sanity's CDN. Credits belong on the poster/asset
 * metadata and in ASSET-CREDITS.md.
 */
export const videoAsset = defineType({
  name: 'videoAsset',
  title: 'Video asset',
  type: 'object',
  fields: [
    defineField({
      name: 'file',
      title: 'Video file',
      type: 'file',
      description: 'MP4 (H.264, AAC). Keep clips short and web-encoded.',
      options: { accept: 'video/mp4,video/webm' },
      validation: (Rule) => Rule.required(),
    }),
    imageField('poster', { title: 'Poster frame', required: true }),
    defineField({
      name: 'label',
      title: 'Accessible label',
      type: 'string',
      description: 'Read by screen readers and used in the play button label.',
      validation: (Rule) => Rule.required().max(160),
    }),
    defineField({
      name: 'meta',
      title: 'Meta label',
      type: 'string',
      description: 'Small UI label, e.g. "Sound on", "9:16", "BTS · 00:40".',
      validation: (Rule) => Rule.required().max(40),
    }),
    defineField({
      name: 'portrait',
      title: 'Portrait (9:16)',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'autoplay',
      title: 'Autoplay muted when in view',
      type: 'boolean',
      initialValue: false,
    }),
  ],
})
