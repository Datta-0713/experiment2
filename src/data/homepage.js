// Seed for the `homepage` row of page_content.
// Heading parts are allowlisted: `text`, optional `hand` or `em` emphasis.
export const HOMEPAGE = {
  hero: {
    images: [987577, 1066171, 28146010, 30743730, 33714925, 19432555],
    heading: {
      before: 'Good ideas.',
      hand: 'Made with care.',
      after: 'Made to connect.',
    },
    note: 'Photography, film and campaign content, from the first brief to the final frame.',
  },
  zoom: {
    eyebrow: 'Behind the work',
    title: [{ text: 'We bring ideas to life through images and films ' }, { text: 'made with care.', hand: true }],
    buttonLabel: 'Play showreel',
    lines: ['Photography', 'Film', 'Campaigns', 'Studios', 'Editing'],
  },
  services: {
    hand: 'What we do',
    title: 'Services',
  },
  about: {
    hand: 'Behind the work',
    title: 'A studio for ideas worth making.',
    ledes: [
      'Form & Field is a creative production studio bringing photography, film and campaign content together under one roof.',
      'From the first idea to the final edit, we work with brands, artists and teams who care about how the work looks and how it lands.',
    ],
    ctaLabel: 'Meet the studio',
    badge: 'On set — India',
    images: [7513459, 19612612, 36287813],
  },
  featured: {
    slug: 'featured',
    title: [{ text: 'A few projects from ' }, { text: 'the studio.', hand: true }],
    ctaLabel: 'All work',
    slugs: ['nightshift', 'ember', 'paper-sky', 'golden-hour'],
  },
  why: {
    hand: 'Our approach',
    title: [{ text: 'Three things we ' }, { text: 'care about.', em: true }],
  },
  studiosBand: {
    eyebrow: 'Form & Field Studios — India',
    titleHand: 'A space to make',
    title: 'Room for photography, film and good ideas.',
    copy: 'A simple, flexible studio set up for portraits, products, campaign shoots and small film crews. Use it on its own or with our production team.',
    ctaLabel: 'Tour the studios',
    images: [3062541, 31236094],
    badge: ['Daylight', 'Cyc wall', 'Flexible setup'],
  },
  cta: {
    hand: 'Have a project?',
    title: "Let's make something worth seeing.",
    note: 'Tell us what you are making, when it needs to land and how you would like to share it. We will get back to you as soon as we can.',
    briefLabel: 'Start a brief',
    servicesLabel: 'Explore services',
  },
}
