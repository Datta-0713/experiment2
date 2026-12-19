// Enquiry notification rules: placeholder recipients never get email, the
// config reports exactly what is missing, HTML output is escaped, and Resend
// failures or rejections become a recorded "failed" status instead of throwing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PLACEHOLDER_EMAIL,
  notificationRecipient,
  notificationConfig,
  buildNotificationEmail,
  sendEnquiryNotification,
} from '../server/lib/email.js'
import { stubFetch } from './helpers/mock-http.mjs'
import { jsonResponse } from './helpers/fixtures.mjs'

const ENQUIRY = {
  name: 'Asha Rao',
  email: 'asha@example.org',
  company: 'Kite',
  service: 'studio-hire',
  message: 'We would like to book the studio\nfor a two-day shoot.',
}

test('placeholder and reserved-domain recipients are never emailed', () => {
  for (const email of [
    'hello@formandfield.example',
    'studio@something.test',
    'x@local.invalid',
    'a@b.localhost',
    '',
    'not-an-email',
  ]) {
    assert.equal(notificationRecipient(email), '', `should reject ${email}`)
  }
  assert.equal(notificationRecipient('  Studio@FormAndField.Studio '), 'studio@formandfield.studio')
  assert.ok(PLACEHOLDER_EMAIL.test('hello@formandfield.example'))
  assert.ok(!PLACEHOLDER_EMAIL.test('hello@example.org'))
})

test('notificationConfig names every missing piece', () => {
  const none = notificationConfig({}, 'hello@formandfield.example')
  assert.equal(none.configured, false)
  assert.equal(none.to, '')
  assert.deepEqual(none.missing.length, 3)
  assert.ok(none.missing.some((m) => m.includes('RESEND_API_KEY')))
  assert.ok(none.missing.some((m) => m.includes('RESEND_FROM_EMAIL')))
  assert.ok(none.missing.some((m) => m.includes('recipient')))

  const noKey = notificationConfig({ RESEND_FROM_EMAIL: 'studio@formandfield.studio' }, 'hello@formandfield.studio')
  assert.deepEqual(noKey.missing, ['RESEND_API_KEY'])

  const ready = notificationConfig(
    { RESEND_API_KEY: 're_test', RESEND_FROM_EMAIL: 'studio@formandfield.studio' },
    'hello@formandfield.studio',
  )
  assert.equal(ready.configured, true)
  assert.equal(ready.to, 'hello@formandfield.studio')
  assert.equal(ready.fromName, 'Form & Field')

  const named = notificationConfig(
    { RESEND_API_KEY: 're_test', RESEND_FROM_EMAIL: 'studio@formandfield.studio', RESEND_FROM_NAME: 'Studio' },
    'hello@formandfield.studio',
  )
  assert.equal(named.fromName, 'Studio')
})

test('notification email escapes HTML and keeps the subject on one line', () => {
  const mail = buildNotificationEmail({
    enquiry: {
      name: 'Mallory\r\nBcc: victim@example.org',
      email: 'mallory@example.org',
      company: '<b>Evil & Co</b>',
      service: 'key-art',
      message: '<script>alert("x")</script> & "quotes"',
    },
    serviceTitle: 'Campaign Photography <img src=x>',
    siteName: 'Form & Field',
    siteUrl: 'https://formandfield.example',
  })
  assert.ok(!/[\r\n]/.test(mail.subject), 'subject must be a single line')
  assert.ok(mail.subject.startsWith('New enquiry — Mallory Bcc: victim@example.org'))
  assert.ok(mail.html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &quot;quotes&quot;'))
  assert.ok(mail.html.includes('&lt;b&gt;Evil &amp; Co&lt;/b&gt;'))
  assert.ok(mail.html.includes('Campaign Photography &lt;img src=x&gt;'))
  assert.ok(!mail.html.includes('<script>'))
  assert.ok(mail.text.includes('Company or brand: <b>Evil & Co</b>'))
})

test('not configured: no network request, status not_configured', async () => {
  const stub = stubFetch('https://api.resend.com', () => jsonResponse({ id: 'should-not-happen' }))
  try {
    const result = await sendEnquiryNotification({
      env: {},
      enquiry: ENQUIRY,
      settingsEmail: 'hello@formandfield.example',
    })
    assert.equal(result.status, 'not_configured')
    assert.match(result.error, /RESEND_API_KEY/)
    assert.equal(stub.calls.length, 0)
  } finally {
    stub.restore()
  }
})

test('Resend accepts the message: status sent with reply-to set to the enquirer', async () => {
  const stub = stubFetch('https://api.resend.com', () => jsonResponse({ id: 'email_123' }))
  try {
    const result = await sendEnquiryNotification({
      env: { RESEND_API_KEY: 're_secret', RESEND_FROM_EMAIL: 'studio@formandfield.studio' },
      enquiry: ENQUIRY,
      serviceTitle: 'Studio hire',
      settingsEmail: 'hello@formandfield.studio',
      siteName: 'Form & Field',
      siteUrl: 'https://formandfield.example',
    })
    assert.deepEqual(result, { status: 'sent', error: '' })
    assert.equal(stub.calls.length, 1)
    const { url, init } = stub.calls[0]
    assert.equal(url, 'https://api.resend.com/emails')
    assert.equal(init.method, 'POST')
    assert.equal(init.headers.Authorization, 'Bearer re_secret')
    const payload = JSON.parse(init.body)
    assert.deepEqual(payload.to, ['hello@formandfield.studio'])
    assert.equal(payload.from, 'Form & Field <studio@formandfield.studio>')
    assert.equal(payload.reply_to, 'asha@example.org')
    assert.equal(payload.subject, 'New enquiry — Asha Rao · Studio hire')
  } finally {
    stub.restore()
  }
})

test('Resend rejects or is unreachable: status failed with a short reason', async () => {
  const rejected = stubFetch('https://api.resend.com', () =>
    jsonResponse({ statusCode: 403, message: 'The studio.formandfield.studio domain is not verified.' }, 403),
  )
  try {
    const result = await sendEnquiryNotification({
      env: { RESEND_API_KEY: 're_secret', RESEND_FROM_EMAIL: 'studio@formandfield.studio' },
      enquiry: ENQUIRY,
      settingsEmail: 'hello@formandfield.studio',
    })
    assert.equal(result.status, 'failed')
    assert.match(result.error, /Resend rejected the message \(403\)/)
    assert.match(result.error, /domain is not verified/)
  } finally {
    rejected.restore()
  }

  const down = stubFetch('https://api.resend.com', () => {
    throw new Error('connect ECONNREFUSED')
  })
  try {
    const result = await sendEnquiryNotification({
      env: { RESEND_API_KEY: 're_secret', RESEND_FROM_EMAIL: 'studio@formandfield.studio' },
      enquiry: ENQUIRY,
      settingsEmail: 'hello@formandfield.studio',
    })
    assert.equal(result.status, 'failed')
    assert.match(result.error, /Resend request failed: connect ECONNREFUSED/)
  } finally {
    down.restore()
  }
})
