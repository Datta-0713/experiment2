import { onCleanup, listen } from '../lib/context.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const RULES = {
  name: (v) => (v.trim().length >= 2 ? '' : 'Please add your name.'),
  email: (v) => {
    if (!v.trim()) return 'Please add an email address.'
    return EMAIL.test(v.trim()) ? '' : 'That email address looks incomplete.'
  },
  message: (v) =>
    v.trim().length >= 10 ? '' : 'A sentence or two about the project helps us reply properly.',
}

/**
 * Contact page: local-only validation, a clearly-labelled simulated send, and
 * copy-to-clipboard for the address. Nothing is transmitted or stored.
 */
export function initContact(scope) {
  const form = scope.querySelector('[data-contact-form]')
  const status = scope.querySelector('[data-form-status]')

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
    const el = field.parentElement.querySelector('.field__error')
    if (el) el.textContent = ''
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }

  if (form) {
    const fields = [...form.querySelectorAll('input, textarea')].filter((el) => el.name in RULES)

    const validate = (field) => {
      const rule = RULES[field.name]
      const message = rule(field.value)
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

    listen(form, 'submit', (e) => {
      e.preventDefault()
      const invalid = fields.filter((field) => !validate(field))
      if (invalid.length) {
        if (status) status.textContent = 'Please check the highlighted fields.'
        invalid[0].focus({ preventScroll: false })
        invalid[0].scrollIntoView({ block: 'center', behavior: 'smooth' })
        return
      }

      const submit = form.querySelector('[type="submit"]')
      const label = submit ? submit.innerHTML : ''
      if (submit) {
        submit.disabled = true
        submit.textContent = 'Sending…'
      }
      if (status) status.textContent = ''

      const timer = window.setTimeout(() => {
        if (submit) {
          submit.disabled = false
          submit.innerHTML = label
        }
        form.reset()
        fields.forEach(clearError)
        if (status) {
          status.textContent =
            'Demo only — nothing was sent or stored. Email hello@formandfield.studio to reach a real person.'
        }
      }, 900)

      onCleanup(() => {
        window.clearTimeout(timer)
        if (submit) submit.disabled = false
      })
    })
  }

  // Copy the studio address, with a fallback for browsers without the async API.
  scope.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const original = btn.textContent
    let reset = 0

    const done = (ok) => {
      btn.textContent = ok ? 'Copied' : 'Press Ctrl+C'
      btn.setAttribute('aria-live', 'polite')
      if (status && ok) status.textContent = 'Email address copied to the clipboard.'
      window.clearTimeout(reset)
      reset = window.setTimeout(() => {
        btn.textContent = original
        if (status) status.textContent = ''
      }, 1800)
    }

    listen(btn, 'click', async () => {
      const value = btn.dataset.copyEmail
      try {
        await navigator.clipboard.writeText(value)
        done(true)
      } catch {
        const temp = document.createElement('textarea')
        temp.value = value
        temp.setAttribute('readonly', '')
        temp.style.position = 'fixed'
        temp.style.top = '-1000px'
        document.body.appendChild(temp)
        temp.select()
        let ok = false
        try {
          ok = document.execCommand('copy')
        } catch {
          ok = false
        }
        temp.remove()
        done(ok)
      }
    })

    onCleanup(() => window.clearTimeout(reset))
  })
}
