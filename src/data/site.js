// One-time seed source for the Supabase `site_settings` row. Only the seed
// (scripts/lib/content/seed.mjs) imports this file; the site build never does,
// it reads the published row from Supabase instead.
export const SITE = {
  name: 'FORM & FIELD',
  email: 'hello@formandfield.example',
  phone: '+91 00000 00000',
  address: 'India',
  tagline: 'Creative production studio',
  description:
    'Form & Field brings photography, film and campaign content together from the first idea to the final edit.',
  locality: 'India · Working everywhere',
  footerNote: 'For projects, studio enquiries and collaborations, get in touch.',
  socials: [
    { label: 'Instagram', href: 'https://www.instagram.com/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
    { label: 'X', href: 'https://x.com/' },
  ],
  showreel: {
    title: 'Studio showreel',
    runtime: '01:12',
    videoKey: 'showreel',
  },
  // The old numeric counters became three short statements of approach.
  stats: [
    { value: '01', label: 'Clear direction', body: 'A good idea, properly understood.' },
    { value: '02', label: 'Thoughtful production', body: 'Small teams, clear decisions.' },
    { value: '03', label: 'Careful finish', body: 'Care at every stage, to the last frame.' },
  ],
}

export const MARQUEE = [
  'Campaign photography',
  'Social content',
  'On-set stills',
  'Short films',
  'Editorial',
  'Events',
  'Location production',
  'Editing',
]

export const VALUES = [
  {
    title: 'Clear direction',
    body: 'We start by understanding the idea, the audience and where the work needs to live before anything is shot.',
  },
  {
    title: 'Thoughtful production',
    body: 'Small, flexible crews and a plan that is honest about time, budget and what the work really needs.',
  },
  {
    title: 'Careful finish',
    body: 'Every frame is considered through the edit, the grade and the final formats it will be seen in.',
  },
]

// "Studio notes": three principles shown in the home carousel.
export const STUDIO_NOTES = [
  {
    quote: 'Start with the idea, not the format.',
    label: 'Clear direction',
    supporting: 'The brief comes first',
    image: 3062541,
  },
  {
    quote: 'Keep the crew close and the plan honest.',
    label: 'Thoughtful production',
    supporting: 'Small teams, clear decisions',
    image: 19612612,
  },
  {
    quote: 'The last five per cent of the work is still the work.',
    label: 'Careful finish',
    supporting: 'Care at every stage',
    image: 31236094,
  },
]

export const WHY_INTRO = 'Good work comes from a clear idea, a thoughtful team and care at every stage.'
