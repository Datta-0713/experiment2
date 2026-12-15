# Security

Security posture for FORM & FIELD: how secrets are handled, what headers and
CSP ship with the static site, what is intentionally not connected, and how the
setup was audited. This is a static Cloudflare Pages deployment with no server
runtime, no database and no visitor accounts.

## Secrets and environment variables

| Secret / value | Where it lives | Never goes to |
| --- | --- | --- |
| `SANITY_API_WRITE_TOKEN` | `cms/.env` (gitignored) or the migration shell, only for `cms/scripts/migrate.mjs --commit` | the site build, Cloudflare Pages, the browser bundle, Git |
| `SANITY_PROJECT_ID`, `SANITY_DATASET` | Cloudflare Pages env vars / local shell; project id is public and read-only query access needs no token | not secret, but still configured via env rather than committed per environment |
| `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET` | `cms/.env` (gitignored); Sanity requires the `SANITY_STUDIO_` prefix for browser-visible Studio config | — |
| Cloudflare Deploy Hook URL | Cloudflare Pages settings + Sanity webhook config only | Git, docs, chat, client bundles |
| Real contact email / form endpoint credentials (if ever added) | host env vars (server-side) | client code, Git |

Hygiene rules enforced by the repo:

- `.env`, `.env.*` are gitignored at the repository root and under `cms/`;
  only `.env.example` files (placeholders, no real values) are committed.
- The site build accepts only `CONTENT_SOURCE`, `SITE_URL`,
  `SANITY_PROJECT_ID`, `SANITY_DATASET` and optional `SANITY_API_VERSION`.
  `SANITY_API_WRITE_TOKEN` is referenced only by `cms/scripts/migrate.mjs`.
- The write token is deliberately **not** given a `SANITY_STUDIO_` prefix, so
  Vite/Studio can never inline it into browser code.
- The migration token should be an Editor-role token scoped to this project and
  revoked when migration is finished (or rotated if it might have been
  exposed). It is never required for normal site builds or deployments.
- Never paste real tokens into issues, pull requests, chat or commit messages.
  If a credential leaks, revoke/rotate it first, then clean history.

## Security headers and Content-Security-Policy

`public/_headers` is copied to `dist/_headers` and applied by Cloudflare Pages
(and mirrored by `tests/e2e/server.mjs` in the E2E suite). Every response gets:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://cdn.sanity.io; media-src 'self' https://cdn.sanity.io; font-src 'self'; connect-src 'self'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, payment, USB, etc. disabled; `autoplay=(self)`, `fullscreen=(self)`, `picture-in-picture=(self)` for same-origin media |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `Cache-Control` | `public, max-age=0, must-revalidate` for documents; narrower rules detach and replace it for `/assets/*` (1 year immutable), `/fonts/*` (1 year immutable), `/media/*` (30 days + stale-while-revalidate), `/favicon.svg` (1 day) |

There is no `unsafe-inline` or `unsafe-eval` anywhere in the CSP. `cdn.sanity.io`
is allowed only for images and media because published content can be served
from Sanity's CDN when `CONTENT_SOURCE=sanity`; `connect-src` stays `'self'`
(no analytics, no third-party fetches).

### How the site stays compatible with `style-src 'self'`

- All CSS is bundled or generated as external stylesheet files, never as
  `<style>` tags or `style="…"` attributes. Theme overrides from Sanity Design
  Settings are emitted into `src/styles/theme-overrides.css` at build time.
- Animation libraries (GSAP, Lenis, Barba) write inline styles through CSSOM
  property assignment (`element.style.transform = …`), which CSP allows; the
  HTML never contains inline styles.
- **Do not** use `setAttribute('style', …)`, `element.style.cssText = …`, or
  GSAP's `clearProps: 'all'` / `clearProps: true` on the CSSPlugin path — these
  are treated as inline style application and are blocked. In `lightbox.js`
  the FLIP clears only `clearProps: 'transform'` for that reason; Flip's own
  `clearProps` option (style-saver based) is property-level and safe.
- No inline event handlers (`onclick=…`) and no inline `<script>` blocks; the
  only script tag is the external module bundle.
- If a future feature needs an inline style or script, change the CSP
  deliberately with a nonce/hash strategy and update the security tests rather
  than adding `unsafe-inline`.

### Automated security checks

`tests/e2e/security.spec.mjs` (part of the 132-test E2E suite) verifies:

- pages, 404s and unknown routes carry all hardening headers;
- `_headers`/`_redirects` are configuration, not public assets (requesting them
  returns the 404 page, not their contents);
- cache rules are detached and re-set correctly for assets, fonts, media and
  favicon;
- `/…/index.html` URLs 301 to canonical directory URLs and unknown paths return
  a real HTTP 404 with the custom page;
- all 37 built HTML pages are free of inline scripts, inline styles, inline
  event handlers and unsafe URL schemes (`javascript:`, `data:text/html`, etc.);
- a live browser run of CSP-sensitive behaviour (theme tween, filters, work
  carousel inline transforms, showreel FLIP lightbox, Barba navigation, pinned
  zoom) completes with zero `securitypolicyviolation` events and zero console
  errors.

Unit tests also cover build-time content validation (`validateContent`) and
allowlisted rich-text rendering, so unsafe CMS input fails the build.

## Content and CMS hardening

- Sanity schemas and the build-time validator enforce allowlisted Portable
  Text (no raw HTML), allowlisted palette-only design tokens, restricted link
  schemes (internal `/…`, `https://`, `mailto:`, `tel:`; no `javascript:` /
  protocol-relative `//`), email/link validation, unique slugs and cross-field
  rules (EPK media only when `epk` is enabled).
- Only **published** documents are queried by the build (`!(_id in path("drafts.**"))`)
  and only published changes trigger the deploy webhook; drafts stay private to
  the Studio dataset.
- Sanity CORS should list only the Studio origins you actually use. Dataset
  read can be public because the published site content is public anyway; do
  not grant write access to anonymous users.
- Studio access is controlled by Sanity project membership (free tier is small;
  keep membership minimal and remove departed users).

## Contact form: honest by construction

The contact form is **not connected to any backend**. It:

- validates name, email, service and message locally in the browser;
- never calls `fetch`/`XMLHttpRequest`/`sendBeacon`, never stores or logs the
  input, and sets no cookies;
- shows an explicit "not connected yet — nothing was sent" message and offers
  to prepare an email draft / select or copy the email address so the visitor
  can send from their own mail client;
- never claims a message was sent, delivered or received.

### If you later wire a real endpoint

Treat this as a new feature with security work, not just a `fetch()` call:

1. **Server-side validation and sanitisation** of every field (do not trust
   the client-side validation); cap field lengths and request body size;
   reject unexpected content types.
2. **Spam and abuse protection** such as Cloudflare Turnstile on the form plus
   a **rate limit** per IP/session (e.g. a Cloudflare Pages Function or Worker
   with a KV/D1 limiter, or a hosted form service) — note these add platform
   configuration and may have free-tier limits; re-check cost before enabling.
3. **Email delivery** through an authenticated transactional provider from the
   server only; keep API keys server-side, never in the browser bundle.
4. **Privacy & policy updates**: document what is collected, why, retention and
   the processor in the privacy page; update the demo copy in Contact Page
   content and the claim that the form is not connected.
5. **CSP/header updates**: same-origin `form-action`/`connect-src` if the
   endpoint is on the same origin; allow the Turnstile script/frame origins
   explicitly if used, and update `tests/e2e/security.spec.mjs`.
6. **Tests and accessibility**: success/error/network-failure states, focus
   handling and status announcements (`role="status"`/`alert`), plus an honest
   message that remains truthful if delivery fails.

Do not change the copy to say a message was sent until a real endpoint has
been tested end to end.

## Analytics, cookies, privacy

The site ships with **no analytics, no tag managers, no advertising pixels, no
cookies and no consent banner**, and self-hosts fonts so there are no runtime
third-party requests in fixture mode. In Sanity mode images/videos may load from
`cdn.sanity.io` (allowed in the CSP).

Adding any analytics or third-party embed requires, before merge:

- a privacy-policy update describing the tool, data collected, cookies and
  legal basis, plus a consent mechanism if required (EU/UK visitors);
- a CSP update (`script-src`, `connect-src`, `img-src`) and updated security
  tests;
- consideration of `prefers-reduced-motion`/performance impact and disclosure
  in the README.

## Dependencies and audit

Run `npm audit` in both packages when reviewing releases.

| Package | Audit result | Notes |
| --- | --- | --- |
| `form-and-field` (the deployed site) | **0 vulnerabilities** (`npm audit`, also with `--omit=dev`) | GSAP, Lenis, Barba + Vite/ESLint/Prettier/Vitest/Playwright dev tooling |
| `form-and-field/cms` (Studio + migration, editor tooling only) | **17 advisories** (15 moderate, 2 high) — all **transitive** through Sanity CLI/Studio tooling | High: `js-yaml` (prototype pollution in merge, via `@sanity/cli-core`/`@oclif`) and `smol-toml` (DoS, via nested `@vercel/frameworks`). Moderate include `@oclif/core`, `@oclif/plugin-help`, `@oclif/plugin-not-found`, `@sanity/blueprints`, `@sanity/cli`, `@sanity/cli-build`, `@sanity/cli-core`, `@sanity/cli-setup`, `@sanity/runtime-cli`, `@sanity/vision`, `@sanity/workbench-cli`, `@sanity/workflows-cli`, `@vercel/frameworks`, `minimatch`, `sanity` |

Important notes about the CMS advisories:

- **Do not run `npm audit fix --force` in `cms/`.** It would install
  `sanity@6.1.0`, a breaking downgrade, instead of a patched v7.
- The CMS package is not part of the static site build or deployment artifact
  (`form-and-field/` is built and deployed alone); these packages are CLI and
  Studio tooling used by editors locally or on a Studio host, not code served
  by the public site.
- Re-run `cd cms && npm audit` after upgrading Sanity v7 and its CLI packages;
  remove the advisories when upstream releases patched transitive versions.
- Never commit `node_modules`; lockfiles are committed and `npm ci` is used for
  reproducible installs.

## Accounts and operational security (owner tasks)

- Enable **two-factor authentication** on GitHub (the repository/review
  account), Cloudflare and Sanity; use a password manager, avoid SMS-only 2FA,
  and review active sessions/authorized apps periodically.
- Use least-privilege access: migration uses an Editor token only; CI/Cloudflare
  only reads published content over the public query API; no write token in
  Cloudflare.
- Protect the Cloudflare account with a strong unique password and 2FA; enable
  Cloudflare's account-level email notifications for new deployments/members.
- Treat the Cloudflare Deploy Hook URL as a secret (anyone with it can trigger a
  build); rotate it if it leaks.
- Sanity webhook: use only the published-documents GROQ filter from
  `docs/DEPLOYMENT.md` so saving drafts does not trigger deployments.
- Keep repository access limited; CodeRabbit review is required on a dedicated
  PR before merging to `main`.

## Reporting a vulnerability

Before a public launch, add a security contact (for example a dedicated email
address or a `/.well-known/security.txt`) and a response-time expectation to
this document and the privacy page. Until then, report issues privately to the
repository owner rather than opening a public issue with exploit details.
