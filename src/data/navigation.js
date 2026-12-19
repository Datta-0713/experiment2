// Seed for the `navigation` part of site_settings.
export const NAV_LINKS = [
  { label: 'Work', href: '/work/', mega: 'work' },
  { label: 'Services', href: '/services/', mega: 'services' },
  { label: 'Studios', href: '/studios/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
]

// Two link columns; the Contact column is rendered from Site Settings. Together
// with the brand block they fill the four-column footer grid.
export const FOOTER_COLUMNS = [
  {
    title: 'Studio',
    links: [
      { label: 'About', href: '/about/' },
      { label: 'Studios', href: '/studios/' },
      { label: 'Work', href: '/work/' },
      { label: 'Privacy', href: '/privacy/' },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'Campaign Photography', href: '/services/key-art/' },
      { label: 'Social Content', href: '/services/social-campaigns/' },
      { label: 'On-set Stills', href: '/services/unit/' },
      { label: 'Short Films & Interviews', href: '/services/epk/' },
      { label: 'Editorial Photography', href: '/services/editorial/' },
    ],
  },
]
