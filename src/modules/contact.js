import { onCleanup, listen } from '../lib/context.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const DEFAULTS = {
  name: 'Please add your name.',
  email: 'Please add an email address.',
  emailInvalid: 'That email address looks incomplete.',
  company: 'Please keep the company name under 160 characters.',
  service: 'Please choose a service from the list.',
  message: 'A sentence or two about the project helps us reply properly.',
  messageLong: 'Please keep it under 5,000 characters.',
  error: 'Please check the highlighted fields.',
  network: 'Something went wrong and your enquiry was not sent. Please try again in a moment.',
  rateLimited: 'Too many enquiries in a short time. Please try again in a few minutes.',
  success: 'Thanks — your enquiry has been received.',
  sending: 'Sending…',
  submit: 'Send enquiry',
  copyOk: 'Email address copied to the clipboard.',
  copyBlocked: 'Copying was blocked by the browser — the address is selected, press Ctrl+C.',
}

const LIMITS = { name: 120, email: 200, company: 160, message: 5000, messageMin: 10 }

/**
 * Contact page. The form validates locally, then POSTs JSON to the server
 * route (data-endpoint, /api/contact on Vercel). The server validates again,
 * stores the enquiry in Supabase and only then reports success. Every
 * visitor-facing string comes from the form's data attributes (CMS content),
 * with the defaults below as a safety net.
 */
export function initContact(scope) {
  const form = scope.querySelector('[data-contact-form]')
  const status = scope.querySelector('[data-form-status]')
  // Who last wrote the shared status line: 'form' for a submission result,
  // 'copy' for clipboard feedback, '' when it is empty. Clipboard feedback
  // never replaces a submission result (including network and rate-limit
  // errors, which mark no field invalid). `submitting` is declared here too so
  // the copy-button handler never reads it before its initialization when the
  // page has no form (the handler is registered before the early return below).
  let statusKind = ''
  let submitting = false

  scope.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const original = btn.textContent
    let reset = 0

    const selectAddress = (value) => {
      const link = btn.parentElement?.querySelector(`a[href="mailto:${value}"]`)
      if (!link || !window.getSelection) return
      const range = document.createRange()
      range.selectNodeContents(link)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }

    listen(btn, 'click', async () => {
      const value = btn.dataset.copyEmail
      // Remember who owned the status line before the async copy started so a
      // result posted while the clipboard call was in flight is never lost.
      const kindBefore = statusKind
      let ok = false
      try {
        await navigator.clipboard.writeText(value)
        ok = true
      } catch {
        const temp = document.createElement('textarea')
        temp.value = value
        temp.className = 'clipboard-proxy'
        temp.setAttribute('readonly', '')
        document.body.appendChild(temp)
        temp.select()
        try {
          ok = Boolean(document.execCommand('copy'))
        } catch {
          // execCommand unavailable or blocked: ok stays false
        }
        temp.remove()
        if (!ok) selectAddress(value)
      }
      btn.textContent = ok ? 'Copied' : 'Press Ctrl+C'
      const free = (statusKind === '' || statusKind === 'copy') && statusKind === kindBefore
      if (status && free && !submitting && !form?.querySelector('[aria-invalid="true"]')) {
        setStatus(ok ? DEFAULTS.copyOk : DEFAULTS.copyBlocked, true, 'copy')
      }
      window.clearTimeout(reset)
      reset = window.setTimeout(() => {
        btn.textContent = original
      }, 1800)
    })

    onCleanup(() => window.clearTimeout(reset))
  })

  if (!form) return

  const d = form.dataset
  const messages = {
    name: d.msgName || DEFAULTS.name,
    email: d.msgEmail || DEFAULTS.email,
    emailInvalid: d.msgEmailInvalid || DEFAULTS.emailInvalid,
    company: d.msgCompany || DEFAULTS.company,
    service: d.msgService || DEFAULTS.service,
    message: d.msgMessage || DEFAULTS.message,
    messageLong: d.msgMessageLong || DEFAULTS.messageLong,
    error: d.msgError || DEFAULTS.error,
    network: d.msgNetwork || DEFAULTS.network,
    rateLimited: d.msgRateLimited || DEFAULTS.rateLimited,
    success: d.msgSuccess || DEFAULTS.success,
    sending: d.labelSending || DEFAULTS.sending,
    submit: d.labelSubmit || DEFAULTS.submit,
  }

  const endpoint = d.endpoint || '/api/contact'
  const submitBtn = form.querySelector('[data-submit]')
  const submitLabel = form.querySelector('[data-submit-label]')
  const honeypot = form.querySelector('input[name="website"]')
  const serviceSelect = form.querySelector('select[name="service"]')

  // Pre-select a service from the query string, e.g. /contact/?service=studio-hire
  // (linked from the Studios page) or /contact/?service=<service-slug>.
  if (serviceSelect) {
    const wanted = new URLSearchParams(window.location.search).get('service')
    const valid = wanted && [...serviceSelect.options].some((o) => o.value !== '' && o.value === wanted)
    if (valid) serviceSelect.value = wanted
  }

  const RULES = {
    name: (v) => {
      const t = v.trim()
      if (t.length < 2) return messages.name
      return t.length > LIMITS.name ? messages.name : ''
    },
    email: (v) => {
      const t = v.trim()
      if (!t) return messages.email
      return EMAIL.test(t) && t.length <= LIMITS.email ? '' : messages.emailInvalid
    },
    company: (v) => (v.trim().length > LIMITS.company ? messages.company : ''),
    service: (v) => {
      if (!serviceSelect) return ''
      const known = [...serviceSelect.options].some((o) => o.value !== '' && o.value === v)
      return known ? '' : messages.service
    },
    message: (v) => {
      const t = v.trim()
      if (t.length < LIMITS.messageMin) return messages.message
      return t.length > LIMITS.message ? messages.messageLong : ''
    },
  }

  const errorFor = (field) => {
    let el = field.parentElement.querySelector('.field__error')
    if (!el) {
      el = document.createElement('span')
      el.className = 'field__error'
      el.id = `${field.name}-error`
      el.setAttribute('role', 'alert')
      field.parentElement.appendChild(el)
    }
    return el
  }

  const setError = (field, message) => {
    const el = errorFor(field)
    el.textContent = message
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', el.id)
  }

  const clearError = (field) => {
    field.parentElement.querySelector('.field__error')?.remove()
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }

  const fields = [...form.querySelectorAll('input, select, textarea')].filter(
    (el) => el !== honeypot && el.name in RULES,
  )

  function setStatus(message, ok = false, kind = 'form') {
    if (!status) return
    statusKind = message ? kind : ''
    status.textContent = message
    status.classList.toggle('is-ok', Boolean(ok))
    status.classList.toggle('is-error', !ok && Boolean(message))
    status.setAttribute('role', ok ? 'status' : message ? 'alert' : 'status')
  }

  const validate = (field) => {
    const rule = RULES[field.name]
    const message = rule ? rule(field.value) : ''
    if (message) setError(field, message)
    else clearError(field)
    return !message
  }

  fields.forEach((field) => {
    listen(field, 'blur', () => {
      if (field.tagName === 'SELECT' || field.value.trim()) validate(field)
    })
    const revalidate = () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field)
    }
    listen(field, 'input', revalidate)
    listen(field, 'change', revalidate)
  })

  const setSubmitting = (on) => {
    submitting = on
    form.setAttribute('aria-busy', String(on))
    if (submitBtn) submitBtn.disabled = on
    if (submitLabel) submitLabel.textContent = on ? messages.sending : messages.submit
    form.classList.toggle('is-submitting', on)
  }

  // Field-level errors returned by the server (400) reuse the same inline UI.
  const applyServerErrors = (errors) => {
    let first = null
    for (const field of fields) {
      const message = errors && typeof errors[field.name] === 'string' ? errors[field.name] : ''
      if (message) {
        setError(field, message)
        if (!first) first = field
      }
    }
    return first
  }

  listen(form, 'submit', async (e) => {
    e.preventDefault()
    if (submitting) return

    // Honeypot: a hidden field real visitors never see. Pretend success for bots
    // without sending anything to the server.
    if (honeypot && honeypot.value.trim() !== '') {
      setStatus(messages.success, true)
      form.reset()
      return
    }

    const invalid = fields.filter((field) => !validate(field))
    if (invalid.length) {
      setStatus(messages.error, false)
      invalid[0].focus({ preventScroll: false })
      invalid[0].scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }

    const fd = new FormData(form)
    const value = (key) => String(fd.get(key) ?? '').trim()
    const payload = {
      name: value('name'),
      email: value('email'),
      company: value('company'),
      service: value('service'),
      message: value('message'),
    }

    // True while the form still holds exactly what was sent. Edits made while
    // the request is in flight were never part of the payload, so a successful
    // send must not wipe them with form.reset().
    const unchangedSinceSubmit = () => {
      const now = new FormData(form)
      return [...fd.keys()].every((key) => String(now.get(key) ?? '') === String(fd.get(key) ?? ''))
    }

    setSubmitting(true)
    setStatus('', false)

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 20000)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'omit',
        signal: controller.signal,
      })
      let body = null
      try {
        body = await res.json()
      } catch {
        body = null
      }

      if (res.ok && body?.ok) {
        // Reset and clear field errors only if nothing was edited meanwhile;
        // a change the visitor made during the request is kept for them.
        if (unchangedSinceSubmit()) {
          form.reset()
          fields.forEach(clearError)
        }
        setStatus(messages.success, true)
        return
      }
      if (res.status === 429) {
        setStatus(messages.rateLimited, false)
        return
      }
      if (res.status === 400 && body?.errors) {
        const first = applyServerErrors(body.errors)
        setStatus(body.message && !first ? body.message : messages.error, false)
        if (first) first.focus({ preventScroll: false })
        return
      }
      setStatus(messages.network, false)
    } catch {
      setStatus(messages.network, false)
    } finally {
      window.clearTimeout(timer)
      setSubmitting(false)
    }
  })
}
