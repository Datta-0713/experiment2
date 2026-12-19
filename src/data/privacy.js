// Seed for the `privacy` row of page_content.
// Paragraphs use a tiny inline markup: `code`, **strong**, *em* and [label](href).
export const PRIVACY = {
  title: 'Privacy',
  updated: 'Last updated December 2026',
  metaDescription: 'How Form & Field handles the information you share through this website.',
  sections: [
    {
      heading: 'Enquiries',
      body: [
        'When you send the enquiry form, we ask for your name, email address, an optional company or brand name, the service you are interested in and a message about your project.',
        'We use these details only to reply to your enquiry and to talk with you about the work you asked about. We do not sell your details or add you to a mailing list.',
      ],
    },
    {
      heading: 'Storage and access',
      body: [
        'Enquiries are stored in a Supabase database. Only the studio admin can sign in to read, manage or delete them. The admin area is private and does not offer public account creation.',
        'We keep enquiries for as long as they are useful for following up the conversation. You can ask us to delete yours at any time.',
      ],
    },
    {
      heading: 'Service providers',
      body: [
        'This website is hosted on Vercel and keeps its content and enquiry records in Supabase. When an enquiry arrives and email notifications are configured, Resend sends a notification to the studio inbox.',
        'These providers process data on our behalf so the website and enquiry handling work. They do not use your enquiry for their own marketing.',
      ],
    },
    {
      heading: 'Cookies and analytics',
      body: [
        'The public website does not set advertising cookies and does not run third-party analytics or tracking scripts.',
        'The admin area uses a secure session cookie so the studio can stay signed in while editing content. It is not used on the public pages.',
      ],
    },
    {
      heading: 'Media and typefaces',
      body: [
        'Photographs and video clips are credited to their creators in the project’s `ASSET-CREDITS.md`. Typefaces (Syne, Kalam and Manrope) are licensed under the SIL Open Font License and served from this website.',
      ],
    },
    {
      heading: 'Contact',
      body: ['To ask a question about this policy or to have an enquiry removed, use the [contact form](/contact/).'],
    },
  ],
}
