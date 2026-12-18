// Home page composition (fixture content; migrated to Sanity `homepage`).
// Rich text parts are allowlisted: `text`, optional `hand` or `em` emphasis.
export const HOMEPAGE = {
  hero: {
    images: [987577, 1066171, 28146010, 30743730, 33714925, 19432555],
    heading: {
      hand: 'Real people.',
      before: 'Real craft.',
      after: 'Real results.',
    },
    note: 'Key art, unit stills and campaigns for people who care how it looks when it lands.',
    scrollLabel: 'Scroll',
  },
  zoom: {
    eyebrow: 'Studio film — 2026',
    title: [
      { text: 'We make pictures that ' },
      { text: 'move', hand: true },
      { text: ' people, then make sure they land.' },
    ],
    buttonLabel: 'Play showreel',
    lines: ['Key art', 'Unit', 'Social', 'EPK', 'Studios'],
  },
  services: {
    hand: 'Our',
    title: 'Services',
  },
  about: {
    hand: 'Behind the work',
    title: 'A studio built on trust & craft.',
    ledes: [
      'We are producers, photographers and editors who prefer small crews and short chains of command. One team from treatment to delivery.',
      'Fourteen years of shoots in studios, streets, venues and whatever space the brief actually needs.',
    ],
    ctaLabel: 'Meet the studio',
    badge: 'On set — London, 2026',
    images: [7513459, 19612612, 36287813],
  },
  featured: {
    slug: 'featured',
    title: [{ text: 'Discover some of our ' }, { text: 'favourite', hand: true }, { text: ' projects.' }],
    ctaLabel: 'All work',
    slugs: ['nightshift', 'ember', 'paper-sky', 'golden-hour'],
  },
  why: {
    hand: 'Why Form & Field',
    title: [{ text: 'Three things we ' }, { text: "don't", em: true }, { text: ' compromise.' }],
  },
  studiosBand: {
    eyebrow: 'Form & Field Studios — London E2',
    titleHand: 'A room to make it in',
    title: 'Daylight, cyc and a crew that knows the space.',
    copy: 'Two floors, a painted infinity cove and a green room that doesn’t feel like a corridor. Book the space on its own or with a production team attached.',
    ctaLabel: 'Tour the studios',
    images: [3062541, 31236094],
    badge: ['1,850 sq ft', 'North light', 'Step-free'],
  },
  cta: {
    hand: "Let's make something",
    title: 'Got a production coming up?',
    note: 'Tell us what you are making, when it needs to land and who it is for. We reply within two working days.',
    briefLabel: 'Start a brief',
    servicesLabel: 'See services',
  },
}
