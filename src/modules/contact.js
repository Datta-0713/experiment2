import { onCleanup, listen } from '../lib/context.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const DEFAULTS = {
  name: 'Please add your name.',
  email: 'Please add an email address.',
  emailInvalid: 'That email address looks incomplete.',
  message: 'A sentence or two about the project helps us reply properly.',
  error: 'Please check the highlighted fields.',
  notConnected: 'This form is not connected yet — nothing was sent.',
  link: 'Open email draft',
  copyOk: 'Email address copied to the clipboard.',
  copyBlocked: 'Copying was blocked by the browser — the address is selected, press Ctrl+C.',
}

/**
 * Contact page. There is no backend: the form validates locally, then builds
 * a `mailto:` draft from the entered fields and says plainly that nothing was
 * sent. It never pretends to transmit or store a message. Copy-to-clipboard
 * remains available for the address. All visitor-facing strings come from the
 * form's data attributes (baked from CMS/fixture content).
 */
export function initContact(scope) {
  const form = scope.querySelector('[data-contact-form]')
  const status = scope.querySelector('[data-form-status]')

  // The status line is shared by the form (validation errors / mailto draft)
  // and the copy-address buttons. Ownership tokens keep a delayed copy reset
  // or a slow clipboard promise from overwriting form feedback.
  let statusOwner = null // 'form' | 'copy' | null
  let ownerToken = 0
  let formRevision = 0 // bumped on every submit so pending copy feedback is invalidated

  const claimStatus = (owner) => {
    statusOwner = owner
    ownerToken += 1
    return ownerToken
  }

  scope.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const original = btn.textContent
    let reset = 0

    const done = (ok, revision) => {
      btn.textContent = ok ? 'Copied' : 'Press Ctrl+C'
      let token = 0
      if (status && revision === formRevision && statusOwner !== 'form') {
        token = claimStatus('copy')
        status.classList.remove('is-ok')
        status.textContent = ok ? DEFAULTS.copyOk : DEFAULTS.copyBlocked
      }
      window.clearTimeout(reset)
      reset = window.setTimeout(() => {
        btn.textContent = original
        if (status && statusOwner === 'copy' && ownerToken === token) {
          status.textContent = ''
          statusOwner = null
        }
      }, 1800)
    }

    // If both clipboard paths fail, select the address in the visible mailto
    // link so the "Press Ctrl+C" label is actually true.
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
      // If a form message (error or draft link) owns the status, leave it in
      // place; only the button label reports the copy result.
      const revision = formRevision
      const value = btn.dataset.copyEmail
      try {
        await navigator.clipboard.writeText(value)
        done(true, revision)
      } catch {
        const temp = document.createElement('textarea')
        temp.value = value
        temp.className = 'clipboard-proxy'
        temp.setAttribute('readonly', '')
        document.body.appendChild(temp)
        temp.select()
        let ok = false
        try {
          ok = Boolean(document.execCommand('copy'))
        } catch {
          // execCommand unavailable or blocked: ok stays false
        }
        temp.remove()
        if (!ok) selectAddress(value)
        done(ok, revision)
      }
    })

    onCleanup(() => window.clearTimeout(reset))
  })

  if (!form) return

  const d = form.dataset
  const messages = {
    name: d.msgName || DEFAULTS.name,
    email: d.msgEmail || DEFAULTS.email,
    emailInvalid: d.msgEmailInvalid || DEFAULTS.emailInvalid,
    message: d.msgMessage || DEFAULTS.message,
    error: d.msgError || DEFAULTS.error,
    notConnected: d.msgNotConnected || DEFAULTS.notConnected,
    link: d.msgLink || DEFAULTS.link,
  }

  const RULES = {
    name: (v) => (v.trim().length >= 2 ? '' : messages.name),
    email: (v) => {
      if (!v.trim()) return messages.email
      return EMAIL.test(v.trim()) ? '' : messages.emailInvalid
    },
    message: (v) => (v.trim().length >= 10 ? '' : messages.message),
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

  const fields = [...form.querySelectorAll('input, textarea')].filter((el) => el.name in RULES)

  const validate = (field) => {
    const rule = RULES[field.name]
    const message = rule ? rule(field.value) : ''
    if (message) setError(field, message)
    else clearError(field)
    return !message
  }

  fields.forEach((field) => {
    listen(field, 'blur', () => {
      if (field.value.trim()) validate(field)
    })
    listen(field, 'input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field)
    })
  })

  const buildDraftHref = () => {
    const fd = new FormData(form)
    const value = (key) => String(fd.get(key) ?? '').trim()
    const name = value('name')
    const email = value('email')
    const company = value('company')
    const serviceSelect = form.querySelector('select[name="service"]')
    const serviceLabel =
      serviceSelect && serviceSelect.value ? serviceSelect.selectedOptions[0]?.textContent?.trim() || '' : ''
    const message = value('message')

    const baseSubject = (d.subject || 'Project brief').trim()
    const subject = `${baseSubject} — ${name}`
    const header = [`Name: ${name}`, `Email: ${email}`]
    if (company) header.push(`Company: ${company}`)
    if (serviceLabel) header.push(`Service: ${serviceLabel}`)
    const body = `${header.join('\r\n')}\r\n\r\n${message}`
    const to = (d.email || '').trim()
    return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const showDraft = (href) => {
    if (!status) return
    claimStatus('form')
    status.textContent = ''
    status.classList.add('is-ok')

    const text = document.createElement('span')
    text.textContent = `${messages.notConnected} `
    status.appendChild(text)

    const link = document.createElement('a')
    link.href = href
    link.className = 'form__status-link'
    link.dataset.formDraftLink = ''
    link.textContent = messages.link
    status.appendChild(link)
  }

  listen(form, 'submit', (e) => {
    e.preventDefault()
    // Invalidate any copy feedback that is still pending or showing; form
    // messages own the status line until the next submission.
    formRevision += 1
    const invalid = fields.filter((field) => !validate(field))
    if (invalid.length) {
      if (status) {
        claimStatus('form')
        status.classList.remove('is-ok')
        status.textContent = messages.error
      }
      invalid[0].focus({ preventScroll: false })
      invalid[0].scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }

    if (status) {
      claimStatus('form')
      status.classList.remove('is-ok')
      status.textContent = ''
    }
    showDraft(buildDraftHref())
  })
}
