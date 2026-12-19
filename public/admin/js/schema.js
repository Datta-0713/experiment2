// Editor schemas for every CMS screen. Each export matches the field names in
// scripts/lib/content/resolve.mjs and the limits in validate.mjs, so what the
// CMS allows is exactly what the build accepts. Optional fields are marked
// with an empty-capable control and simply render nothing when left blank.

export const PALETTE = [
  '#29231f',
  '#fbf2c7',
  '#f15a37',
  '#741b36',
  '#5e142c',
  '#e3f1f8',
  '#145fe8',
  '#fffefa',
  '#332c27',
]
const P = (o) => ({ kind: 'photo', ...o })
const V = (o) => ({ kind: 'video', ...o })
const paragraphs = (key, label, o = {}) => ({
  type: 'lines',
  key,
  label,
  multiline: true,
  min: 1,
  itemLabel: 'Paragraph',
  placeholder: 'Paragraph text…',
  ...o,
})
const headingParts = (key, label, hint) => ({ type: 'heading', key, label, hint })

// ------------------------------------------------------------- site settings --

export const SETTINGS_FIELDS = [
  {
    type: 'group',
    label: 'Studio details',
    hint: 'These appear across the site — navigation, footer, contact page and page metadata.',
    fields: [
      { type: 'text', key: 'name', label: 'Studio name', required: true, max: 60, half: true },
      {
        type: 'text',
        key: 'tagline',
        label: 'Tagline',
        required: true,
        max: 80,
        half: true,
        hint: 'Shown beside the locality in the homepage hero eyebrow.',
      },
      {
        type: 'textarea',
        key: 'description',
        label: 'Short description',
        required: true,
        rows: 2,
        max: 320,
        hint: 'Default description for search engines and social sharing.',
      },
      {
        type: 'text',
        key: 'locality',
        label: 'Locality line',
        required: true,
        half: true,
        hint: 'For example: India · Working everywhere',
      },
      { type: 'text', key: 'address', label: 'Location', required: true, half: true },
      {
        type: 'email',
        key: 'email',
        label: 'Email address',
        required: true,
        half: true,
        hint: 'Also the address enquiry notifications are sent to. Placeholder .example addresses never receive email.',
      },
      {
        type: 'text',
        key: 'phone',
        label: 'Phone',
        required: true,
        half: true,
        hint: 'Placeholder numbers such as +91 00000 00000 are shown as plain text, never as call links.',
      },
      { type: 'textarea', key: 'footerNote', label: 'Footer note', required: true, rows: 2 },
      {
        type: 'list',
        key: 'socials',
        label: 'Social links',
        itemName: 'social link',
        itemTitle: (s) => s.label || 'Social link',
        newItem: () => ({ label: '', href: 'https://' }),
        min: 1,
        max: 8,
        fields: [
          { type: 'text', key: 'label', label: 'Label', required: true, half: true },
          { type: 'url', key: 'href', label: 'Link', required: true, half: true, placeholder: 'https://' },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Homepage details',
    hint: 'Small blocks that sit outside the Homepage page editor.',
    fields: [
      {
        type: 'lines',
        key: 'marquee',
        label: 'Marquee words',
        min: 4,
        max: 16,
        itemLabel: 'Word',
        addLabel: '+ Add word',
        hint: 'Scrolling strip below the hero. 4–16 short phrases.',
      },
      {
        type: 'list',
        key: 'stats',
        label: 'Approach statements (hero strip)',
        itemName: 'statement',
        itemTitle: (s) => s.label || 'Statement',
        newItem: () => ({ value: '', label: '', body: '' }),
        min: 1,
        max: 4,
        fields: [
          { type: 'text', key: 'value', label: 'Number', required: true, max: 8, half: true },
          { type: 'text', key: 'label', label: 'Label', required: true, half: true },
          { type: 'text', key: 'body', label: 'Supporting line (optional)', max: 120 },
        ],
      },
      {
        type: 'text',
        key: 'whyIntro',
        label: 'Approach intro line',
        required: true,
        hint: 'Intro under “Our approach” on the homepage.',
      },
      {
        type: 'list',
        key: 'values',
        label: 'Our approach items',
        itemName: 'approach item',
        itemTitle: (v) => v.title || 'Approach item',
        newItem: () => ({ title: '', body: '' }),
        min: 1,
        max: 6,
        fields: [
          { type: 'text', key: 'title', label: 'Title', required: true },
          { type: 'textarea', key: 'body', label: 'Text', required: true, rows: 3 },
        ],
      },
      {
        type: 'list',
        key: 'studioNotes',
        label: 'Studio notes',
        itemName: 'note',
        itemTitle: (n) => n.label || n.quote || 'Studio note',
        newItem: () => ({ quote: '', label: '', supporting: '', image: '' }),
        min: 1,
        max: 6,
        fields: [
          { type: 'textarea', key: 'quote', label: 'Note', required: true, rows: 2, half: true },
          { type: 'text', key: 'label', label: 'Label', required: true, half: true },
          { type: 'text', key: 'supporting', label: 'Supporting line (optional)', half: true },
          P({ type: 'media', key: 'image', label: 'Thumbnail image', required: true, half: true }),
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Showreel',
    hint: 'The video opened by “Play showreel”. Its poster image and label are edited in the Media library on the video itself.',
    fields: [
      { type: 'text', key: 'showreel.title', label: 'Showreel title', required: true, half: true },
      { type: 'text', key: 'showreel.runtime', label: 'Runtime', required: true, half: true, placeholder: '01:12' },
      V({ type: 'media', key: 'showreel.videoKey', label: 'Showreel video', required: true }),
      {
        type: 'text',
        key: 'showreel.meta',
        label: 'Caption beside the title (optional)',
        half: true,
        placeholder: 'Sound on',
      },
    ],
  },
  {
    type: 'group',
    label: 'SEO defaults',
    fields: [
      { type: 'text', key: 'seo.homeTitle', label: 'Homepage title', required: true, max: 120 },
      {
        type: 'text',
        key: 'seo.titleTemplate',
        label: 'Page title template',
        required: true,
        max: 120,
        hint: 'Use %s where the page title goes, for example: %s — FORM & FIELD',
      },
      {
        type: 'textarea',
        key: 'seo.defaultDescription',
        label: 'Default description',
        required: true,
        rows: 2,
        max: 320,
      },
      {
        ...P({
          type: 'media',
          key: 'seo.defaultImageKey',
          label: 'Default sharing image',
          required: true,
          hint: 'Used for Open Graph and social previews when a page has no image of its own.',
        }),
      },
    ],
  },
  {
    type: 'group',
    label: 'Colour themes',
    hint: 'Each theme may only use the approved palette tokens, so the design stays consistent. The default theme is used when a visitor has no saved preference.',
    fields: [
      {
        type: 'select',
        key: 'design.defaultTheme',
        label: 'Default theme',
        half: true,
        options: [
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
          { value: 'berry', label: 'Berry' },
          { value: 'studios', label: 'Studios' },
        ],
      },
      ...['dark', 'light', 'berry', 'studios'].map((theme) => ({
        type: 'object',
        key: `design.themes.${theme}`,
        label: `Theme: ${theme}`,
        hint: `Palette tokens only: ${PALETTE.join(', ')}`,
        fields: [
          { type: 'text', key: 'bg', label: 'Background', required: true, half: true },
          { type: 'text', key: 'fg', label: 'Text', required: true, half: true },
          { type: 'text', key: 'navFg', label: 'Navigation text', required: true, half: true },
          { type: 'text', key: 'accent', label: 'Accent', required: true, half: true },
          { type: 'text', key: 'surface', label: 'Card surface', required: true, half: true },
          {
            type: 'select',
            key: 'nav',
            label: 'Navigation variant',
            half: true,
            options: [
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'studios', label: 'Studios' },
            ],
          },
        ],
      })),
    ],
  },
  {
    type: 'group',
    label: 'Categories',
    hint: 'Work filters. The list must include “all” and “key-art”; “key-art” is used by the work menu.',
    fields: [
      {
        type: 'list',
        key: 'categories',
        itemName: 'category',
        itemTitle: (c) => c.label || c.slug || 'Category',
        newItem: () => ({ slug: '', label: '' }),
        min: 2,
        max: 12,
        fields: [
          {
            type: 'text',
            key: 'slug',
            label: 'Slug',
            required: true,
            half: true,
            hint: 'Lowercase letters and hyphens.',
          },
          { type: 'text', key: 'label', label: 'Label', required: true, half: true },
        ],
      },
    ],
  },
]

/** Pick the settings groups shown on a given screen, in schema order. */
export const settingsFieldsFor = (...labels) => SETTINGS_FIELDS.filter((group) => labels.includes(group.label))

// Additional settings editors (navigation) that are not part of SETTINGS_FIELDS.
export const SETTINGS_SECTIONS = [
  {
    key: 'navigation',
    label: 'Navigation & footer',
    hint: 'Header links, the work/services menus and footer columns. Internal links must point at a real page, project or service.',
    fields: [
      {
        type: 'list',
        key: 'navigation.links',
        label: 'Header links',
        itemName: 'header link',
        itemTitle: (l) => l.label || 'Header link',
        newItem: () => ({ label: '', href: '/' }),
        min: 1,
        max: 7,
        fields: [
          { type: 'text', key: 'label', label: 'Label', required: true, half: true },
          { type: 'text', key: 'href', label: 'Link', required: true, half: true, placeholder: '/work/' },
          {
            type: 'select',
            key: 'mega',
            label: 'Dropdown menu',
            half: true,
            unsetValue: 'none',
            options: [
              { value: 'none', label: 'No dropdown' },
              { value: 'work', label: 'Work menu' },
              { value: 'services', label: 'Services menu' },
            ],
          },
        ],
      },
      {
        type: 'list',
        key: 'navigation.footerColumns',
        label: 'Footer columns',
        itemName: 'footer column',
        itemTitle: (c) => c.title || 'Footer column',
        newItem: () => ({ title: '', links: [{ label: '', href: '' }] }),
        min: 1,
        max: 4,
        fields: [
          { type: 'text', key: 'title', label: 'Column title', required: true },
          {
            type: 'list',
            key: 'links',
            label: 'Links',
            itemName: 'link',
            itemTitle: (l) => l.label || 'Link',
            newItem: () => ({ label: '', href: '' }),
            min: 1,
            max: 8,
            fields: [
              { type: 'text', key: 'label', label: 'Label', required: true, half: true },
              { type: 'text', key: 'href', label: 'Link (page path or https URL)', required: true, half: true },
            ],
          },
        ],
      },
      {
        type: 'note',
        text: 'Links to projects look like /work/nightshift/ and services look like /services/unit/. A link to a draft or missing entry blocks saving and publishing.',
      },
    ],
  },
]

// ---------------------------------------------------------------- homepage --

const homepageFields = () => [
  {
    type: 'group',
    label: 'Hero',
    fields: [
      {
        ...P({
          type: 'mediaList',
          key: 'hero.images',
          label: 'Hero collage images',
          min: 2,
          max: 8,
          hint: 'Two to eight images. The first is also the default sharing image.',
        }),
      },
      { type: 'text', key: 'hero.heading.before', label: 'Heading line 1', required: true, half: true },
      { type: 'text', key: 'hero.heading.hand', label: 'Heading line 2 (handwritten)', required: true, half: true },
      { type: 'text', key: 'hero.heading.after', label: 'Heading line 3', required: true, half: true },
      { type: 'text', key: 'hero.note', label: 'Hero note', required: true, half: true },
    ],
  },
  {
    type: 'group',
    label: 'Zoom reel',
    hint: 'The scroll-zoom section with the background film and “Play showreel” button.',
    fields: [
      { type: 'text', key: 'zoom.eyebrow', label: 'Eyebrow', required: true, half: true },
      { type: 'text', key: 'zoom.buttonLabel', label: 'Button label', required: true, half: true },
      headingParts(
        'zoom.title',
        'Title',
        'Each part can be plain, handwritten or italic. Example: “We bring ideas to life…” + handwritten “made with care.”',
      ),
      {
        type: 'lines',
        key: 'zoom.lines',
        label: 'Word lines',
        min: 1,
        max: 8,
        itemLabel: 'Word',
        addLabel: '+ Add word',
      },
      V({ type: 'media', key: 'zoom.videoKey', label: 'Background film', required: true, half: true }),
      { type: 'text', key: 'zoom.videoLabel', label: 'Film label (accessibility)', half: true },
      { type: 'text', key: 'zoom.videoMeta', label: 'Film caption', half: true },
    ],
  },
  {
    type: 'group',
    label: 'Services heading',
    fields: [
      { type: 'text', key: 'services.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'services.title', label: 'Heading', required: true, half: true },
    ],
  },
  {
    type: 'group',
    label: 'About panel',
    fields: [
      { type: 'text', key: 'about.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'about.badge', label: 'Badge', required: true, half: true, placeholder: 'On set — India' },
      { type: 'text', key: 'about.title', label: 'Heading', required: true },
      paragraphs('about.ledes', 'Paragraphs', { min: 1, max: 4 }),
      { type: 'text', key: 'about.ctaLabel', label: 'Button label', required: true, half: true },
      P({ type: 'mediaList', key: 'about.images', label: 'Panel images', min: 1, max: 5, hint: 'One to five images.' }),
    ],
  },
  {
    type: 'group',
    label: 'Featured projects',
    fields: [
      headingParts('featured.title', 'Heading'),
      { type: 'text', key: 'featured.ctaLabel', label: 'Button label', required: true, half: true },
      {
        type: 'slugList',
        key: 'featured.slugs',
        label: 'Projects shown',
        source: 'projects',
        min: 1,
        max: 8,
        itemLabel: 'Project',
        addLabel: '+ Add project',
      },
    ],
  },
  {
    type: 'group',
    label: 'Our approach heading',
    fields: [
      { type: 'text', key: 'why.hand', label: 'Handwritten line', required: true, half: true },
      headingParts('why.title', 'Heading'),
    ],
  },
  {
    type: 'group',
    label: 'Studios promo band',
    fields: [
      { type: 'text', key: 'studiosBand.eyebrow', label: 'Eyebrow', required: true, half: true },
      { type: 'text', key: 'studiosBand.titleHand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'studiosBand.title', label: 'Heading', required: true },
      { type: 'textarea', key: 'studiosBand.copy', label: 'Text', required: true, rows: 2 },
      { type: 'text', key: 'studiosBand.ctaLabel', label: 'Button label', required: true, half: true },
      {
        type: 'lines',
        key: 'studiosBand.badge',
        label: 'Badge words',
        min: 1,
        max: 4,
        itemLabel: 'Word',
        addLabel: '+ Add word',
      },
      P({ type: 'mediaList', key: 'studiosBand.images', label: 'Band images (exactly 2)', min: 2, max: 2 }),
    ],
  },
  {
    type: 'group',
    label: 'Closing call to action',
    fields: [
      { type: 'text', key: 'cta.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'cta.title', label: 'Heading', required: true },
      { type: 'textarea', key: 'cta.note', label: 'Note', required: true, rows: 2 },
      { type: 'text', key: 'cta.briefLabel', label: 'Primary button label', required: true, half: true },
      { type: 'text', key: 'cta.servicesLabel', label: 'Secondary button label', required: true, half: true },
    ],
  },
]

// ------------------------------------------------------------------- about --

const aboutFields = () => [
  {
    type: 'group',
    label: 'Hero',
    fields: [
      { type: 'text', key: 'titleHand', label: 'Handwritten line', required: true, half: true },
      {
        type: 'text',
        key: 'eyebrowSuffix',
        label: 'Eyebrow suffix',
        required: true,
        half: true,
        hint: 'Appears after the page name, e.g. “About — based in India”.',
      },
      { type: 'text', key: 'title', label: 'Heading', required: true },
      { type: 'textarea', key: 'lede', label: 'Lede', required: true, rows: 2 },
      P({ type: 'media', key: 'image', label: 'Hero image', required: true }),
    ],
  },
  {
    type: 'group',
    label: 'Story',
    fields: [
      { type: 'textarea', key: 'intro', label: 'Intro paragraph', required: true, rows: 3 },
      { type: 'text', key: 'storyTitle', label: 'Story heading', required: true },
      paragraphs('story', 'Story paragraphs', { min: 1, max: 6 }),
    ],
  },
  {
    type: 'group',
    label: 'Team',
    fields: [
      { type: 'text', key: 'teamHeading.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'teamHeading.title', label: 'Heading', required: true, half: true },
      { type: 'textarea', key: 'teamNote', label: 'Team note', required: true, rows: 2 },
      {
        type: 'list',
        key: 'team',
        label: 'People',
        itemName: 'person',
        itemTitle: (t) => t.name || 'Person',
        newItem: () => ({ name: '', role: '', image: '' }),
        min: 1,
        max: 12,
        fields: [
          { type: 'text', key: 'name', label: 'Name', required: true, half: true },
          { type: 'text', key: 'role', label: 'Role', required: true, half: true },
          P({ type: 'media', key: 'image', label: 'Portrait', required: true }),
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'How we work',
    fields: [
      { type: 'text', key: 'practiceHeading.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'practiceHeading.title', label: 'Heading', required: true, half: true },
      {
        type: 'list',
        key: 'practice',
        label: 'Practice items',
        itemName: 'practice item',
        itemTitle: (p) => p.title || 'Practice item',
        newItem: () => ({ title: '', body: '' }),
        min: 1,
        max: 8,
        fields: [
          { type: 'text', key: 'title', label: 'Title', required: true },
          { type: 'textarea', key: 'body', label: 'Text', required: true, rows: 3 },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Closing call to action',
    fields: [
      { type: 'text', key: 'closing.title', label: 'Heading', required: true, half: true },
      { type: 'text', key: 'closing.hand', label: 'Handwritten line', required: true, half: true },
    ],
  },
]

// ----------------------------------------------------------------- studios --

const studiosFields = () => [
  {
    type: 'group',
    label: 'Hero',
    fields: [
      { type: 'text', key: 'eyebrow', label: 'Eyebrow', required: true, half: true },
      { type: 'text', key: 'hero.badge', label: 'Badge', required: true, half: true },
      { type: 'text', key: 'hero.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'hero.title', label: 'Heading', required: true, half: true },
      { type: 'textarea', key: 'hero.copy', label: 'Intro text', required: true, rows: 2 },
      P({ type: 'media', key: 'hero.image', label: 'Hero image', required: true }),
      {
        type: 'pairs',
        key: 'hero.facts',
        label: 'Hero facts',
        min: 1,
        max: 4,
        valueLabel: 'Value',
        labelLabel: 'Label',
        addLabel: '+ Add fact',
      },
    ],
  },
  {
    type: 'group',
    label: 'The spaces',
    fields: [
      { type: 'text', key: 'spacesHeading.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'spacesHeading.title', label: 'Heading', required: true },
      { type: 'textarea', key: 'spacesHeading.note', label: 'Note', required: true, rows: 2 },
      {
        type: 'list',
        key: 'offers',
        label: 'Space cards',
        itemName: 'space',
        itemTitle: (o) => o.title || 'Space',
        newItem: () => ({ num: '', title: '', body: '', tags: [''] }),
        min: 1,
        max: 6,
        fields: [
          { type: 'text', key: 'num', label: 'Number', required: true, max: 4, half: true },
          { type: 'text', key: 'title', label: 'Title', required: true, half: true },
          { type: 'textarea', key: 'body', label: 'Text', required: true, rows: 2 },
          { type: 'lines', key: 'tags', label: 'Tags', min: 1, max: 5, itemLabel: 'Tag', addLabel: '+ Add tag' },
        ],
      },
    ],
  },
  {
    type: 'group',
    label: 'Gallery and specs',
    fields: [
      { type: 'text', key: 'galleryHeading.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'galleryHeading.title', label: 'Heading', required: true },
      { type: 'textarea', key: 'galleryHeading.note', label: 'Note', required: true, rows: 2 },
      {
        type: 'list',
        key: 'gallery',
        label: 'Gallery images',
        itemName: 'gallery image',
        itemTitle: (g) => g.caption || 'Gallery image',
        newItem: () => ({ image: '', caption: '' }),
        min: 1,
        max: 8,
        fields: [
          P({ type: 'media', key: 'image', label: 'Image', required: true }),
          { type: 'text', key: 'caption', label: 'Caption', required: true },
        ],
      },
      {
        type: 'pairs',
        key: 'specs',
        label: 'Spec blocks',
        min: 1,
        max: 6,
        valueLabel: 'Value',
        labelLabel: 'Label',
        addLabel: '+ Add spec',
      },
    ],
  },
  {
    type: 'group',
    label: 'Studio hire',
    fields: [
      { type: 'text', key: 'hireHeading.hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'hireHeading.title', label: 'Heading', required: true, half: true },
      { type: 'textarea', key: 'bookingNote', label: 'Note', required: true, rows: 2 },
      { type: 'textarea', key: 'hireTerms', label: 'Supporting text', required: true, rows: 2 },
      {
        type: 'text',
        key: 'hireButtonLabel',
        label: 'Primary button ("Ask about the studio")',
        required: true,
        half: true,
        hint: 'Opens the contact form with “Studio hire” already chosen.',
      },
      {
        type: 'text',
        key: 'contactButtonLabel',
        label: 'Secondary button',
        required: true,
        half: true,
        hint: 'Links to the contact page.',
      },
      { type: 'text', key: 'closing.title', label: 'Closing heading', required: true, half: true },
      { type: 'text', key: 'closing.hand', label: 'Closing handwritten line', required: true, half: true },
    ],
  },
]

// ----------------------------------------------------------------- contact --

const contactFields = () => [
  {
    type: 'group',
    label: 'Hero',
    fields: [
      { type: 'text', key: 'eyebrow', label: 'Eyebrow', required: true, half: true },
      { type: 'text', key: 'titleHand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'title', label: 'Heading', required: true, half: true },
      { type: 'text', key: 'emailLabel', label: 'Email label', required: true, half: true },
      { type: 'textarea', key: 'intro', label: 'Intro', required: true, rows: 2 },
      { type: 'text', key: 'followLabel', label: 'Social links label', required: true, half: true },
      { type: 'textarea', key: 'note', label: 'Note beside the form', required: true, rows: 2 },
      {
        type: 'note',
        text: 'The studio email, phone, location and social links come from Site settings. Placeholder details are shown as plain text, not as links.',
      },
    ],
  },
  {
    type: 'group',
    label: 'Form wording',
    hint: 'Labels, placeholders, button text and messages. The server uses the same validation rules, so keep placeholders and errors consistent with the limits (name 2–120 characters, message 10–5,000 characters).',
    fields: [
      { type: 'text', key: 'form.fields.name.label', label: 'Name — label', required: true, half: true },
      { type: 'text', key: 'form.fields.name.placeholder', label: 'Name — placeholder (optional)', half: true },
      { type: 'text', key: 'form.fields.name.error', label: 'Name — error', required: true, half: true },
      { type: 'text', key: 'form.fields.email.label', label: 'Email — label', required: true, half: true },
      { type: 'text', key: 'form.fields.email.placeholder', label: 'Email — placeholder (optional)', half: true },
      { type: 'text', key: 'form.fields.email.error', label: 'Email — missing error', required: true, half: true },
      { type: 'text', key: 'form.fields.email.invalid', label: 'Email — invalid error', required: true, half: true },
      { type: 'text', key: 'form.fields.company.label', label: 'Company — label', required: true, half: true },
      { type: 'text', key: 'form.fields.company.placeholder', label: 'Company — placeholder (optional)', half: true },
      { type: 'text', key: 'form.fields.company.error', label: 'Company — error', required: true, half: true },
      { type: 'text', key: 'form.fields.service.label', label: 'Service — label', required: true, half: true },
      {
        type: 'text',
        key: 'form.fields.service.placeholder',
        label: 'Service — placeholder',
        required: true,
        half: true,
      },
      {
        type: 'text',
        key: 'form.fields.service.notSure',
        label: 'Service — “not sure” option',
        required: true,
        half: true,
      },
      {
        type: 'text',
        key: 'form.fields.service.studioHire',
        label: 'Service — “studio hire” option',
        required: true,
        half: true,
      },
      { type: 'text', key: 'form.fields.service.error', label: 'Service — error', required: true, half: true },
      { type: 'text', key: 'form.fields.message.label', label: 'Message — label', required: true, half: true },
      { type: 'textarea', key: 'form.fields.message.placeholder', label: 'Message — placeholder (optional)', rows: 2 },
      {
        type: 'text',
        key: 'form.fields.message.error',
        label: 'Message — too short error',
        required: true,
        half: true,
      },
      {
        type: 'text',
        key: 'form.fields.message.tooLong',
        label: 'Message — too long error',
        required: true,
        half: true,
      },
    ],
  },
  {
    type: 'group',
    label: 'Button and responses',
    fields: [
      { type: 'text', key: 'form.submitLabel', label: 'Button label', required: true, half: true },
      { type: 'text', key: 'form.sendingLabel', label: 'Button label while sending', required: true, half: true },
      { type: 'text', key: 'form.success', label: 'Success message', required: true },
      { type: 'text', key: 'form.submitError', label: 'Validation summary', required: true, half: true },
      { type: 'text', key: 'form.networkError', label: 'Retryable error message', required: true, half: true },
      { type: 'text', key: 'form.rateLimited', label: 'Rate-limit message', required: true, half: true },
      { type: 'text', key: 'form.emailNote', label: 'Privacy note under the button', required: true, half: true },
    ],
  },
  {
    type: 'group',
    label: 'Closing call to action',
    fields: [
      { type: 'text', key: 'closing.title', label: 'Heading', required: true, half: true },
      { type: 'text', key: 'closing.hand', label: 'Handwritten line', required: true, half: true },
    ],
  },
]

// ----------------------------------------------------------------- privacy --

const privacyFields = () => [
  {
    type: 'group',
    label: 'Heading',
    fields: [
      { type: 'text', key: 'title', label: 'Title', required: true, half: true },
      {
        type: 'text',
        key: 'updated',
        label: 'Updated line',
        required: true,
        half: true,
        placeholder: 'Last updated December 2026',
      },
      { type: 'textarea', key: 'metaDescription', label: 'Meta description', required: true, rows: 2, max: 320 },
      {
        type: 'note',
        text: 'Paragraphs support a small markup: `code`, **strong**, *italic* and [label](https://… or /page/). Only http(s) links and internal paths are allowed.',
      },
    ],
  },
  {
    type: 'group',
    label: 'Sections',
    fields: [
      {
        type: 'list',
        key: 'sections',
        itemName: 'section',
        itemTitle: (s) => s.heading || 'Section',
        newItem: () => ({ heading: '', body: [''] }),
        min: 1,
        max: 12,
        fields: [
          { type: 'text', key: 'heading', label: 'Heading', required: true },
          paragraphs('body', 'Paragraphs', { min: 1, max: 8 }),
        ],
      },
    ],
  },
]

// ------------------------------------------------- other (short) pages --

const servicesIndexFields = () => [
  {
    type: 'group',
    label: 'Services index heading',
    fields: [
      { type: 'text', key: 'hand', label: 'Handwritten line', required: true, half: true },
      { type: 'text', key: 'title', label: 'Heading', required: true, half: true },
      { type: 'textarea', key: 'lede', label: 'Lede', required: true, rows: 2 },
      { type: 'textarea', key: 'intro', label: 'Intro', required: true, rows: 3 },
      { type: 'textarea', key: 'metaDescription', label: 'Meta description', required: true, rows: 2, max: 320 },
    ],
  },
]

const workFields = () => [
  {
    type: 'group',
    label: 'Work page',
    fields: [
      { type: 'textarea', key: 'metaDescription', label: 'Meta description', required: true, rows: 2, max: 320 },
      { type: 'text', key: 'emptyText', label: 'Empty filter message', required: true },
    ],
  },
]

const notFoundFields = () => [
  {
    type: 'group',
    label: '404 page',
    fields: [
      { type: 'text', key: 'title', label: 'Heading', required: true },
      { type: 'textarea', key: 'text', label: 'Text', required: true, rows: 2 },
      { type: 'text', key: 'homeLabel', label: 'Home button label', required: true, half: true },
      { type: 'text', key: 'workLabel', label: 'Work button label', required: true, half: true },
      { type: 'textarea', key: 'metaDescription', label: 'Meta description', required: true, rows: 2, max: 320 },
    ],
  },
]

export const PAGE_VIEWS = {
  homepage: {
    title: 'Homepage',
    hint: 'Everything on the front page except the navigation, approach items and studio notes (those live in Site settings).',
    fields: homepageFields,
  },
  about: { title: 'About', hint: 'The studio story, team and how-we-work sections on /about/.', fields: aboutFields },
  studios: {
    title: 'Studios',
    hint: 'Copy for /studios/. Studio hire enquiries go through the contact form.',
    fields: studiosFields,
  },
  contact: {
    title: 'Contact',
    hint: 'Headings, form wording and messages on /contact/. Contact details live in Site settings.',
    fields: contactFields,
  },
  privacy: { title: 'Privacy', hint: 'The privacy page at /privacy/.', fields: privacyFields },
  services_index: {
    title: 'Services index',
    hint: 'Heading and intro above the services list at /services/. Individual services are edited under Services.',
    fields: servicesIndexFields,
  },
  work: {
    title: 'Work index',
    hint: 'Meta description and the message shown when a filter has no matches on /work/.',
    fields: workFields,
  },
  not_found: { title: '404 page', hint: 'The “page not found” screen.', fields: notFoundFields },
}

export const PAGE_ORDER = ['homepage', 'about', 'studios', 'contact', 'privacy', 'services_index', 'work', 'not_found']

// ---------------------------------------------------------------- projects --

export const PROJECT_FIELDS = [
  {
    type: 'group',
    label: 'Basics',
    fields: [
      { type: 'text', key: 'title', label: 'Project title', required: true, half: true },
      { type: 'text', key: 'brand', label: 'Brand', required: true, half: true },
      { type: 'text', key: 'year', label: 'Year', required: true, max: 4, half: true, placeholder: '2025' },
      { type: 'text', key: 'location', label: 'Location', required: true, half: true, placeholder: 'Mumbai' },
      {
        type: 'text',
        key: 'accent',
        label: 'Accent word',
        required: true,
        half: true,
        hint: 'Short word shown with the title in the work grid, e.g. “after wrap”.',
      },
      {
        type: 'select',
        key: 'category',
        label: 'Category',
        required: true,
        half: true,
        options: (ctx) => ctx.categories.map((c) => ({ value: c.slug, label: c.label })),
      },
      {
        type: 'lines',
        key: 'services',
        label: 'Services (as shown on the project)',
        min: 1,
        max: 4,
        itemLabel: 'Service',
        addLabel: '+ Add service',
      },
      {
        type: 'textarea',
        key: 'summary',
        label: 'Summary',
        required: true,
        rows: 2,
        hint: 'One line shown on cards and in search results.',
      },
      {
        type: 'text',
        key: 'statement',
        label: 'Statement',
        required: true,
        hint: 'The large line at the top of the project page.',
      },
      { type: 'textarea', key: 'social', label: 'Social clip description', required: true, rows: 2 },
    ],
  },
  {
    type: 'group',
    label: 'Images',
    fields: [
      P({ type: 'media', key: 'cover', label: 'Cover image', required: true }),
      P({
        type: 'mediaList',
        key: 'hero',
        label: 'Hero images',
        min: 1,
        max: 4,
        hint: 'One to four images for the top of the project page.',
      }),
      P({ type: 'mediaList', key: 'gallery', label: 'Gallery images', min: 1, max: 8, hint: 'One to eight images.' }),
    ],
  },
  {
    type: 'group',
    label: 'Story',
    fields: [
      paragraphs('copy', 'Paragraphs', { min: 1, max: 5 }),
      {
        type: 'pairs',
        key: 'stats',
        label: 'Stats strip',
        tuple: true,
        min: 1,
        max: 4,
        valueLabel: 'Value (e.g. 01)',
        labelLabel: 'Label (e.g. Planning)',
        addLabel: '+ Add stat',
        hint: 'Use stages such as 01 — Planning, 02 — Shoot, 03 — Final edit, or clear deliverable counts.',
      },
    ],
  },
  {
    type: 'group',
    label: 'Films',
    fields: [
      {
        type: 'checkbox',
        key: 'epk',
        text: 'Show a behind-the-scenes film on this project',
        hint: 'When off, no behind-the-scenes film is shown.',
      },
      V({
        type: 'media',
        key: 'epkVideo',
        label: 'Behind-the-scenes film',
        kind: 'video',
        hint: 'Required when the toggle above is on.',
      }),
      V({
        type: 'media',
        key: 'socialVideo',
        label: 'Vertical social clip',
        kind: 'video',
        hint: 'Required for every project.',
      }),
    ],
  },
]

export const SERVICE_FIELDS = [
  {
    type: 'group',
    label: 'Basics',
    fields: [
      { type: 'text', key: 'title', label: 'Service name', required: true, half: true },
      {
        type: 'text',
        key: 'hand',
        label: 'Handwritten label',
        required: true,
        half: true,
        hint: 'Short script label used on cards and menus.',
      },
      {
        type: 'textarea',
        key: 'short',
        label: 'Short description',
        required: true,
        rows: 2,
        hint: 'One line shown on the services index and footer cards.',
      },
      { type: 'textarea', key: 'description', label: 'Description', required: true, rows: 3 },
      {
        type: 'text',
        key: 'statement',
        label: 'Statement',
        required: true,
        hint: 'Large line at the top of the service page.',
      },
    ],
  },
  {
    type: 'group',
    label: 'Images',
    fields: [
      P({ type: 'media', key: 'image', label: 'Card image', required: true }),
      P({ type: 'media', key: 'hero', label: 'Hero image', required: true }),
    ],
  },
  {
    type: 'group',
    label: 'Details',
    fields: [
      paragraphs('copy', 'Paragraphs', { min: 1, max: 5 }),
      {
        type: 'lines',
        key: 'deliverables',
        label: 'Deliverables',
        min: 3,
        max: 8,
        itemLabel: 'Deliverable',
        addLabel: '+ Add deliverable',
      },
      { type: 'lines', key: 'tags', label: 'Tags', min: 1, max: 6, itemLabel: 'Tag', addLabel: '+ Add tag' },
    ],
  },
  {
    type: 'group',
    label: 'At a glance',
    fields: [
      { type: 'text', key: 'meta.typical', label: 'Timeline', required: true, half: true, max: 80 },
      { type: 'text', key: 'meta.team', label: 'Team', required: true, half: true, max: 80 },
      { type: 'text', key: 'meta.delivery', label: 'Formats', required: true, half: true, max: 80 },
      {
        type: 'slugList',
        key: 'featured',
        label: 'Featured projects',
        source: 'projects',
        min: 1,
        max: 6,
        itemLabel: 'Project',
        addLabel: '+ Add project',
        hint: 'One to six projects shown on the service page.',
      },
    ],
  },
]
