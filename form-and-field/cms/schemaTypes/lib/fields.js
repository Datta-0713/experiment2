import { defineField, defineArrayMember } from 'sanity'

// Shared, allowlisted primitives for the schema. Keeping the palette and the
// link/slug rules in one place means Studio validation and the build-time
// validator (scripts/lib/content/validate.mjs) enforce the same boundaries.

export const PALETTE_OPTIONS = [
  { title: 'Deep Ink (#29231F)', value: '#29231f' },
  { title: 'Warm Cream (#FBF2C7)', value: '#fbf2c7' },
  { title: 'Coral (#F15A37)', value: '#f15a37' },
  { title: 'Berry (#741B36)', value: '#741b36' },
  { title: 'Deep Berry (#5E142C)', value: '#5e142c' },
  { title: 'Pale Sky (#E3F1F8)', value: '#e3f1f8' },
  { title: 'Studio Blue (#145FE8)', value: '#145fe8' },
  { title: 'Warm White (#FFFEFA)', value: '#fffefa' },
  // The dark theme's card surface tint already used by the site.
  { title: 'Ink Surface (#332C27)', value: '#332c27' },
]

export const PALETTE_VALUES = PALETTE_OPTIONS.map((o) => o.value)

export const THEME_KEYS = ['dark', 'light', 'berry', 'studios']
export const NAV_VARIANTS = ['dark', 'light', 'studios']

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// Internal paths and local link schemes never carry backslashes, control
// characters or whitespace (tel numbers may contain spaces); https
// destinations are validated by parsing them with the URL constructor.
export const INTERNAL_PATH_RE = /^\/(?!\/)[^\s\\\p{Cc}]*$/u
const LOCAL_LINK_RE =
  /^(?:\/(?!\/)[^\s\\\p{Cc}]*|#[^\s\\\p{Cc}]*|mailto:[^\s@\\\p{Cc}]+@[^\s@\\\p{Cc}]+|tel:\+?[0-9\s()-]{5,})$/iu

export function isHttpsUrl(value) {
  const s = typeof value === 'string' ? value : ''
  if (!s || !/^https:\/\//i.test(s) || /[\s\\\p{Cc}]/u.test(s)) return false
  try {
    return new URL(s).protocol === 'https:'
  } catch {
    return false
  }
}

export function isSafeLink(value) {
  const s = typeof value === 'string' ? value : ''
  if (!s) return false
  return LOCAL_LINK_RE.test(s) || isHttpsUrl(s)
}

const requiresAsset = (Rule) =>
  Rule.custom((value) => {
    if (!value) return true
    return value.asset?._ref ? true : 'Upload or select an image asset.'
  })

/**
 * Slug field. Lowercase words separated by single hyphens; when `type` is
 * given the slug must also be unique among documents of that type (draft and
 * published versions of the same document are ignored).
 */
export function slugField(name = 'slug', { source = 'title', type } = {}) {
  return defineField({
    name,
    title: 'Slug',
    type: 'slug',
    description: 'Used in the page URL. Lowercase words separated by hyphens.',
    options: { source, maxLength: 64 },
    validation: (Rule) =>
      Rule.required().custom(async (value, context) => {
        const current = value?.current || ''
        if (!current) return 'A slug is required.'
        if (!SLUG_RE.test(current)) return 'Use lowercase letters, digits and single hyphens only.'
        if (!type || typeof context?.getClient !== 'function') return true
        try {
          const client = context.getClient({ apiVersion: '2025-02-19' })
          const docId = String(context.document?._id || '').replace(/^drafts\./, '')
          const ids = docId ? [docId, `drafts.${docId}`] : []
          const clash = await client.fetch(
            '*[_type == $type && slug.current == $slug && !(_id in $ids)][0]._id',
            { type, slug: current, ids },
          )
          return clash ? `The slug "${current}" is already used by another ${type}.` : true
        } catch {
          // Never block an editor because the uniqueness check could not run.
          return true
        }
      }),
  })
}

const imageMetaFields = ({ altRequired = true } = {}) => [
  defineField({
    name: 'alt',
    title: 'Alt text',
    type: 'string',
    description: 'Describe the image for people who cannot see it. Required for content images.',
    validation: (Rule) => {
      const base = Rule.max(220)
      return altRequired ? base.required().min(3).error('Alt text is required for content images.') : base
    },
  }),
  defineField({
    name: 'credit',
    title: 'Credit',
    type: 'string',
    description: 'Photographer / source credit. Carried into the build and ASSET-CREDITS.md.',
    validation: (Rule) => Rule.max(200),
  }),
]

/** Inline image member for arrays (gallery, hero, etc.). */
export function imageMember({ altRequired = true, required = true } = {}) {
  return defineArrayMember({
    type: 'image',
    options: { hotspot: true },
    fields: imageMetaFields({ altRequired }),
    validation: (Rule) => (required ? requiresAsset(Rule.required()) : Rule),
  })
}

/** Named image field with hotspot + alt + credit metadata. */
export function imageField(
  name,
  { title = 'Image', required = true, altRequired = true, description, group } = {},
) {
  return defineField({
    name,
    title,
    type: 'image',
    options: { hotspot: true },
    fields: imageMetaFields({ altRequired }),
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => (required ? requiresAsset(Rule.required()) : Rule),
  })
}

/** Named video field referencing the reusable `videoAsset` object. */
export function videoField(name, { title = 'Video', required = true, description, group } = {}) {
  return defineField({
    name,
    title,
    type: 'videoAsset',
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => (required ? Rule.required() : Rule),
  })
}

/** Allowlisted rich text: restricted block styles, marks and safe links. */
export function richTextField(name, { title = 'Body', required = true, min = 1, description } = {}) {
  return defineField({
    name,
    title,
    type: 'array',
    ...(description ? { description } : {}),
    of: [
      defineArrayMember({
        type: 'block',
        styles: [
          { title: 'Normal', value: 'normal' },
          { title: 'Heading', value: 'h2' },
          { title: 'Subheading', value: 'h3' },
          { title: 'Quote', value: 'blockquote' },
        ],
        lists: [
          { title: 'Bullet', value: 'bullet' },
          { title: 'Numbered', value: 'number' },
        ],
        marks: {
          decorators: [
            { title: 'Strong', value: 'strong' },
            { title: 'Italic', value: 'em' },
            { title: 'Code', value: 'code' },
          ],
          annotations: [
            {
              name: 'link',
              title: 'Link',
              type: 'object',
              fields: [
                defineField({
                  name: 'href',
                  title: 'URL',
                  type: 'string',
                  description: 'An internal /path, an https:// URL, mailto: or tel: link.',
                  validation: (Rule) =>
                    Rule.required().custom((href) => {
                      const value = String(href || '').trim()
                      return isSafeLink(value)
                        ? true
                        : 'Use an internal /path, https:// URL, mailto: or tel: link.'
                    }),
                }),
              ],
            },
          ],
        },
      }),
    ],
    validation: (Rule) => (required ? Rule.required().min(min) : Rule),
  })
}

/** Array of allowlisted mixed heading parts (text, optional hand/em). */
export function partsField(name, { title = 'Heading parts', required = true, description } = {}) {
  return defineField({
    name,
    title,
    type: 'array',
    description:
      description || 'Each part is plain text; mark one part as handwritten or italic for emphasis.',
    of: [defineArrayMember({ type: 'headingPart' })],
    validation: (Rule) => (required ? Rule.required().min(1) : Rule),
  })
}

/** Array of plain, non-empty strings (tags, deliverables, marquee words…). */
export function stringListField(name, { title, min = 1, max, itemMax = 120, description, group } = {}) {
  return defineField({
    name,
    title: title || name,
    type: 'array',
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    of: [
      defineArrayMember({
        type: 'string',
        validation: (Rule) => Rule.required().max(itemMax),
      }),
    ],
    validation: (Rule) => {
      const base = Rule.required().min(min)
      return max ? base.max(max) : base
    },
  })
}

/** Array of plain text strings (multi-sentence paragraphs stored as raw text). */
export function textListField(name, { title, min = 1, max, itemMax = 1400, description, group } = {}) {
  return defineField({
    name,
    title: title || name,
    type: 'array',
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    of: [
      defineArrayMember({
        type: 'text',
        rows: 3,
        validation: (Rule) => Rule.required().max(itemMax),
      }),
    ],
    validation: (Rule) => {
      const base = Rule.required().min(min)
      return max ? base.max(max) : base
    },
  })
}

export const requiredString = (name, title, { max = 200, min = 1, initialValue, group, description } = {}) =>
  defineField({
    name,
    title,
    type: 'string',
    ...(initialValue !== undefined ? { initialValue } : {}),
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => {
      const base = Rule.required().max(max)
      return min > 1 ? base.min(min) : base
    },
  })

export const requiredText = (name, title, { rows = 3, max = 1200, min = 1, group, description } = {}) =>
  defineField({
    name,
    title,
    type: 'text',
    rows,
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => {
      const base = Rule.required().max(max)
      return min > 1 ? base.min(min) : base
    },
  })

export const optionalString = (name, title, { max = 200, group, description } = {}) =>
  defineField({
    name,
    title,
    type: 'string',
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => Rule.max(max),
  })

export const optionalText = (name, title, { rows = 3, max = 1200, group, description } = {}) =>
  defineField({
    name,
    title,
    type: 'text',
    rows,
    ...(group ? { group } : {}),
    ...(description ? { description } : {}),
    validation: (Rule) => Rule.max(max),
  })
