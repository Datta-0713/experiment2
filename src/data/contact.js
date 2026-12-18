// Contact page copy (fixture content; migrated to Sanity `contactPage`).
export const CONTACT = {
  eyebrow: 'New business',
  titleHand: 'Say hello',
  title: 'Let’s talk.',
  intro:
    'Send a brief, a date, or a half-formed idea. We answer within two working days and tell you honestly whether we are the right studio for it.',
  emailLabel: '— email us',
  studioHireEmail: 'studios@formandfield.studio',
  pressEmail: 'press@formandfield.studio',
  followLabel: 'Follow',
  note: 'Demo contact details — this is a portfolio build, not a trading studio. The form below is not connected: it checks your brief locally and never sends or stores anything.',
  form: {
    submitLabel: 'Prepare email',
    notConnected:
      'Nothing was sent — this form is not connected yet. Open the email draft below, or copy the address and write to us from your own mail app.',
    emailLinkLabel: 'Open email draft',
    emailNote: 'Not connected yet: nothing is transmitted or stored. Preparing the email opens your own mail app.',
    fields: {
      name: { label: 'Your name', error: 'Please add your name.' },
      email: { label: 'Email', error: 'Please add an email address.', invalid: 'That email address looks incomplete.' },
      company: { label: 'Company' },
      service: { label: 'Service', placeholder: 'Choose one', notSure: 'Not sure yet' },
      message: {
        label: 'What are you making?',
        placeholder: 'Project, timing, budget range, anything useful.',
        error: 'A sentence or two about the project helps us reply properly.',
      },
    },
    submitError: 'Please check the highlighted fields.',
  },
  closing: {
    title: 'Prefer to talk it through?',
    hand: 'Call the studio',
  },
}
