// Seed for the `contact` row of page_content.
export const CONTACT = {
  eyebrow: 'New projects',
  titleHand: 'Start a conversation',
  title: "Let's talk.",
  intro:
    'Send a brief, a date or a half-formed idea. Tell us what you are making and how we can help, and we will get back to you as soon as we can.',
  emailLabel: '— email us',
  followLabel: 'Find us',
  note: "Use the form to tell us about your project. We'll get back to you as soon as we can.",
  form: {
    submitLabel: 'Send enquiry',
    sendingLabel: 'Sending…',
    success: 'Thanks — your enquiry has been received.',
    submitError: 'Please check the highlighted fields.',
    networkError: 'Something went wrong and your enquiry was not sent. Please try again in a moment.',
    rateLimited: 'Too many enquiries in a short time. Please try again in a few minutes.',
    emailNote: 'We only use your details to reply to this enquiry.',
    fields: {
      name: { label: 'Your name', placeholder: 'First and last name', error: 'Please add your name.' },
      email: {
        label: 'Email',
        placeholder: 'you@example.com',
        error: 'Please add an email address.',
        invalid: 'That email address looks incomplete.',
      },
      company: {
        label: 'Company or brand',
        placeholder: 'Optional',
        error: 'Please keep the company name under 160 characters.',
      },
      service: {
        label: 'Service',
        placeholder: 'Choose one',
        notSure: 'Not sure yet',
        studioHire: 'Studio hire',
        error: 'Please choose a service from the list.',
      },
      message: {
        label: 'Tell us about the project',
        placeholder: 'What are you making, when does it need to land, and where will it be used?',
        error: 'A sentence or two about the project helps us reply properly.',
        tooLong: 'Please keep it under 5,000 characters.',
      },
    },
  },
  closing: {
    title: 'Have a project in mind?',
    hand: 'Get in touch',
  },
}
