// Enquiry email notifications through Resend. The enquiry is already saved in
// Supabase before this runs; a notification problem is recorded on the row and
// never turns a saved enquiry into a failed submission.
import { EMAIL_RE } from './enquiries.js'
import { escapeHtml } from './http.js'

export const PLACEHOLDER_EMAIL = /(^|@)[^@]*\.(example|invalid|localhost|test)$/i

/** The studio inbox from CMS settings, or '' when it is still a placeholder. */
export function notificationRecipient(settingsEmail) {
  const email = String(settingsEmail || '')
    .trim()
    .toLowerCase()
  if (!email || !EMAIL_RE.test(email) || PLACEHOLDER_EMAIL.test(email)) return ''
  return email
}

/** Describe whether notifications can be attempted. */
export function notificationConfig(env, settingsEmail) {
  const to = notificationRecipient(settingsEmail)
  const apiKey = String(env.RESEND_API_KEY || '').trim()
  const from = String(env.RESEND_FROM_EMAIL || '').trim()
  const fromName = String(env.RESEND_FROM_NAME || '').trim() || 'Form & Field'
  const missing = []
  if (!apiKey) missing.push('RESEND_API_KEY')
  if (!from) missing.push('RESEND_FROM_EMAIL')
  if (!to) missing.push('a real CMS recipient email (the site email is still a placeholder or empty)')
  return { configured: missing.length === 0, to, apiKey, from, fromName, missing }
}

function oneLine(value) {
  return String(value || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
}

/** Build the notification subject, text and HTML. Pure, so it is easy to test. */
export function buildNotificationEmail({ enquiry, serviceTitle = '', siteName = 'Form & Field', siteUrl = '' }) {
  const name = oneLine(enquiry.name)
  const service = oneLine(serviceTitle || enquiry.service || '')
  const subject = `New enquiry — ${name}${service ? ` · ${service}` : ''}`
  const lines = [
    `Name: ${name}`,
    `Email: ${enquiry.email}`,
    `Company or brand: ${enquiry.company || '—'}`,
    `Service: ${service || '—'}`,
    '',
    'Message:',
    enquiry.message,
  ]
  const text = `${lines.join('\n')}\n\n—\nSent from the ${oneLine(siteName)} website${siteUrl ? ` (${siteUrl})` : ''}. Reply to this email to answer ${name} directly.\n`
  const html = `<h2 style="font-family:sans-serif;font-size:18px">New enquiry</h2>
<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
<tr><td style="padding:2px 12px 2px 0;color:#666">Name</td><td>${escapeHtml(name)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#666">Email</td><td>${escapeHtml(enquiry.email)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#666">Company or brand</td><td>${escapeHtml(enquiry.company || '—')}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:#666">Service</td><td>${escapeHtml(service || '—')}</td></tr>
</table>
<p style="font-family:sans-serif;font-size:14px;color:#666;margin:16px 0 4px">Message</p>
<p style="font-family:sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(enquiry.message)}</p>
<hr style="border:none;border-top:1px solid #ddd;margin:20px 0 8px" />
<p style="font-family:sans-serif;font-size:12px;color:#666">Sent from the ${escapeHtml(siteName)} website${siteUrl ? ` (${escapeHtml(siteUrl)})` : ''}. Reply to this email to answer ${escapeHtml(name)} directly.</p>`
  return { subject, text, html }
}

/**
 * Attempt the notification. Returns { status: 'sent' | 'failed' | 'not_configured', error }.
 * Never throws: callers store the result on the saved enquiry.
 */
export async function sendEnquiryNotification({
  env,
  enquiry,
  serviceTitle = '',
  settingsEmail,
  siteName,
  siteUrl,
  fetchImpl = fetch,
}) {
  const config = notificationConfig(env, settingsEmail)
  if (!config.configured) {
    return { status: 'not_configured', error: `Not sent: ${config.missing.join(', ')} not set.` }
  }
  const mail = buildNotificationEmail({ enquiry, serviceTitle, siteName, siteUrl })
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${config.fromName.replace(/["<>\\\r\n]/g, '')} <${config.from}>`,
        to: [config.to],
        reply_to: enquiry.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
      signal: AbortSignal.timeout(8000),
    })
    const text = await res.text().catch(() => '')
    if (!res.ok) {
      let detail = text.slice(0, 300)
      try {
        const parsed = JSON.parse(text)
        detail = parsed?.message || parsed?.error?.message || detail
      } catch {
        // keep raw text
      }
      return { status: 'failed', error: `Resend rejected the message (${res.status}): ${String(detail).slice(0, 300)}` }
    }
    return { status: 'sent', error: '' }
  } catch (err) {
    return { status: 'failed', error: `Resend request failed: ${String(err?.message || err).slice(0, 200)}` }
  }
}
