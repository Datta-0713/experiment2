// Server-side enquiry validation. Mirrors the browser checks in
// src/modules/contact.js and is the authority: nothing is stored unless it
// passes here.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const SINGLE_LINE_RE = /[\r\n\t]+/g

// Strips C0 control characters (keeping tab, newline and carriage return) and
// DEL, written as a code-point check so the source carries no literal control
// characters inside a regular expression.
function stripControls(value) {
  let out = ''
  for (const ch of value) {
    const code = ch.codePointAt(0)
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) out += ch
  }
  return out
}

export const ENQUIRY_LIMITS = {
  name: { min: 2, max: 120 },
  email: { max: 200 },
  company: { max: 160 },
  message: { min: 10, max: 5000 },
}

export const ENQUIRY_MESSAGES = {
  name: 'Please add your name.',
  email: 'Please add an email address.',
  emailInvalid: 'That email address looks incomplete.',
  company: 'Please keep the company name under 160 characters.',
  service: 'Please choose a service from the list.',
  message: 'A sentence or two about the project helps us reply properly.',
  messageLong: 'Please keep it under 5,000 characters.',
}

/** Enquiry-only service options that are not rows in the services table. */
export const EXTRA_ENQUIRY_SERVICES = ['studio-hire', 'not-sure']

function clean(value, { multiline = false } = {}) {
  if (typeof value !== 'string') return ''
  let text = stripControls(value.replace(/\r\n?/g, '\n'))
  if (!multiline) text = text.replace(SINGLE_LINE_RE, ' ')
  return text.trim()
}

/**
 * Validate and normalise a contact form submission.
 * `serviceSlugs` are the published service slugs; studio-hire and not-sure are
 * always accepted on top of them.
 */
export function validateEnquiry(input, { serviceSlugs = [] } = {}) {
  const errors = {}
  const source = input && typeof input === 'object' ? input : {}
  const name = clean(source.name)
  const email = clean(source.email).toLowerCase()
  const company = clean(source.company)
  const service = clean(source.service)
  const message = clean(source.message, { multiline: true })

  if (name.length < ENQUIRY_LIMITS.name.min || name.length > ENQUIRY_LIMITS.name.max) {
    errors.name = ENQUIRY_MESSAGES.name
  }
  if (!email) errors.email = ENQUIRY_MESSAGES.email
  else if (email.length > ENQUIRY_LIMITS.email.max || !EMAIL_RE.test(email)) {
    errors.email = ENQUIRY_MESSAGES.emailInvalid
  }
  if (company.length > ENQUIRY_LIMITS.company.max) errors.company = ENQUIRY_MESSAGES.company

  const allowedServices = new Set([...serviceSlugs, ...EXTRA_ENQUIRY_SERVICES])
  if (!allowedServices.has(service)) errors.service = ENQUIRY_MESSAGES.service

  if (message.length < ENQUIRY_LIMITS.message.min) errors.message = ENQUIRY_MESSAGES.message
  else if (message.length > ENQUIRY_LIMITS.message.max) errors.message = ENQUIRY_MESSAGES.messageLong

  const ok = Object.keys(errors).length === 0
  return {
    ok,
    errors,
    value: ok ? { name, email, company, service, message } : { name, email, company, service },
  }
}

/** Row for contact_enquiries. Notification state is filled in after the insert. */
export function enquiryRow(value) {
  return {
    name: value.name,
    email: value.email,
    company: value.company || '',
    service_slug: value.service,
    message: value.message,
    status: 'new',
    notification_status: 'not_configured',
    notification_error: '',
  }
}
