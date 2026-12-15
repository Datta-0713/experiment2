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
      { label: 'Key Art', href: '/services/key-art/' },
      { label: 'Social Campaigns', href: '/services/social-campaigns/' },
      { label: 'Unit Stills', href: '/services/unit/' },
      { label: 'EPK', href: '/services/epk/' },
      { label: 'Editorial', href: '/services/editorial/' },
    ],
  },
]
