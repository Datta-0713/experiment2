// Sign-in, password reset request and "choose a new password" screens.
// Credentials are posted to /api/admin, which talks to Supabase Auth and sets
// an HttpOnly session cookie. No Supabase key or token is kept in the browser.
import { h, clear } from './dom.js'
import { api, ApiError } from './api.js'

function errorBox() {
  const box = h('div', { class: 'notice notice--bad', role: 'alert', hidden: true })
  return {
    node: box,
    set(message) {
      clear(box)
      box.appendChild(h('span', { class: 'pre' }, message))
      box.hidden = !message
    },
  }
}

function field({ id, label, type = 'text', autocomplete, placeholder = '', value = '', hint = '' }) {
  const input = h('input', { id, class: 'input', type, name: id, autocomplete, placeholder, value, required: true })
  const wrap = h('div', { class: 'field' }, h('label', { class: 'field__label', for: id }, label), input)
  if (hint) wrap.appendChild(h('p', { class: 'field__hint' }, hint))
  return { wrap, input }
}

function card(nodes) {
  return h('main', { class: 'login', id: 'cms-main' }, h('div', { class: 'login__card' }, nodes))
}

function busy(button, isBusy, label) {
  button.disabled = isBusy
  button.textContent = isBusy ? 'Please wait…' : label
}

// -------------------------------------------------------------------- login --

export function loginView({ onSignedIn, notice = '' }) {
  const err = errorBox()
  if (notice) err.set(notice)
  const email = field({
    id: 'login-email',
    label: 'Email',
    type: 'email',
    autocomplete: 'username',
    placeholder: 'you@studio.com',
  })
  const password = field({
    id: 'login-password',
    label: 'Password',
    type: 'password',
    autocomplete: 'current-password',
  })
  const submit = h('button', { type: 'submit', class: 'btn btn--primary', style: 'width:100%' }, 'Sign in')
  const forgot = h('button', { type: 'button', class: 'link-btn' }, 'Forgot your password?')
  const form = h('form', { class: 'stack', novalidate: true }, err.node, email.wrap, password.wrap, submit)

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    err.set('')
    if (!email.input.value.trim() || !password.input.value) {
      err.set('Enter your email address and password.')
      return
    }
    busy(submit, true)
    try {
      const res = await api('login', { email: email.input.value.trim(), password: password.input.value })
      password.input.value = ''
      await onSignedIn(res.user)
    } catch (error) {
      err.set(error instanceof ApiError ? error.message : 'Sign-in failed. Please try again.')
    } finally {
      busy(submit, false, 'Sign in')
    }
  })

  forgot.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('cms:auth-view', { detail: { mode: 'forgot' } }))
  })

  return card([
    h('p', { class: 'login__brand' }, 'Form & Field · Studio CMS'),
    h('h1', { class: 'login__title' }, 'Sign in'),
    h(
      'p',
      { class: 'login__lede' },
      'This area is private. Admin accounts are created by the site owner in Supabase — there is no public sign-up.',
    ),
    form,
    h('div', { class: 'login__links' }, forgot, h('a', { href: '/' }, 'Back to the website')),
  ])
}

// --------------------------------------------------------------- forgot --

export function forgotView() {
  const err = errorBox()
  const done = h('div', { class: 'notice notice--ok', role: 'status', hidden: true })
  const email = field({
    id: 'forgot-email',
    label: 'Admin email',
    type: 'email',
    autocomplete: 'username',
    placeholder: 'you@studio.com',
  })
  const submit = h('button', { type: 'submit', class: 'btn btn--primary', style: 'width:100%' }, 'Send reset link')
  const back = h('button', { type: 'button', class: 'link-btn' }, 'Back to sign in')
  const form = h('form', { class: 'stack', novalidate: true }, err.node, done, email.wrap, submit)

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    err.set('')
    done.hidden = true
    if (!email.input.value.trim()) {
      err.set('Enter the email address of your admin account.')
      return
    }
    busy(submit, true)
    try {
      const res = await api('forgot-password', { email: email.input.value.trim() })
      done.textContent = res.message || 'If that email belongs to an admin account, a reset link is on its way.'
      done.hidden = false
    } catch (error) {
      err.set(error instanceof ApiError ? error.message : 'The reset link could not be requested. Please try again.')
    } finally {
      busy(submit, false, 'Send reset link')
    }
  })
  back.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('cms:auth-view', { detail: { mode: 'login' } }))
  })

  return card([
    h('p', { class: 'login__brand' }, 'Form & Field · Studio CMS'),
    h('h1', { class: 'login__title' }, 'Reset your password'),
    h(
      'p',
      { class: 'login__lede' },
      'Enter the email address of your admin account and we will send a link to choose a new password.',
    ),
    form,
    h('div', { class: 'login__links' }, back, h('a', { href: '/' }, 'Back to the website')),
  ])
}

// ---------------------------------------------------------------- reset --

export function resetView({ accessToken, onDone }) {
  const err = errorBox()
  const done = h('div', { class: 'notice notice--ok', role: 'status', hidden: true })
  const pw = field({
    id: 'reset-password',
    label: 'New password',
    type: 'password',
    autocomplete: 'new-password',
    hint: 'At least 10 characters.',
  })
  const pw2 = field({
    id: 'reset-password-2',
    label: 'Repeat new password',
    type: 'password',
    autocomplete: 'new-password',
  })
  const submit = h('button', { type: 'submit', class: 'btn btn--primary', style: 'width:100%' }, 'Save new password')
  const signIn = h(
    'button',
    { type: 'button', class: 'btn btn--cream', hidden: true, style: 'width:100%' },
    'Go to sign in',
  )
  const form = h('form', { class: 'stack', novalidate: true }, err.node, done, pw.wrap, pw2.wrap, submit)

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    err.set('')
    const password = pw.input.value
    if (password.length < 10) {
      err.set('Choose a password with at least 10 characters.')
      return
    }
    if (password !== pw2.input.value) {
      err.set('The two passwords do not match.')
      return
    }
    busy(submit, true)
    try {
      const res = await api('reset-password', { accessToken, password })
      pw.input.value = ''
      pw2.input.value = ''
      form.hidden = true
      done.textContent = res.message || 'Password updated. You can sign in with your new password now.'
      done.hidden = false
      signIn.hidden = false
    } catch (error) {
      err.set(
        error instanceof ApiError
          ? error.message
          : 'The password could not be updated. Request a new reset link and try again.',
      )
      busy(submit, false, 'Save new password')
    }
  })
  signIn.addEventListener('click', () => onDone())

  return card([
    h('p', { class: 'login__brand' }, 'Form & Field · Studio CMS'),
    h('h1', { class: 'login__title' }, 'Choose a new password'),
    h(
      'p',
      { class: 'login__lede' },
      'Pick something long and unique to this CMS. You will use it with your admin email to sign in.',
    ),
    form,
    signIn,
  ])
}
