# Security

How FORM & FIELD handles secrets, which headers and CSP ship with the site, and what is deliberately not connected. This is a static Cloudflare Pages deployment with no server runtime, no database and no visitor accounts.

## Secrets and environment variables

| Secret or value | Where it lives | Where it must never go |
| --- | --- | --- |
| `SANITY_API_WRITE_TOKEN` | `cms/.env` (gitignored) or the migration shell, only for `cms/scripts/migrate.mjs --commit` | the site build, Cloudflare Pages, the browser bundle, Git |
| `SANITY_PROJECT_ID`, `SANITY_DATASET` | Cloudflare Pages env vars or local shell. The project id is public and read-only queries need no token | not secret, but still set per environment rather than committed |
| `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET` | `cms/.env` (gitignored). Sanity requires the `SANITY_STUDIO_` prefix for browser-visible Studio config | — |
| Cloudflare Deploy Hook URL | Cloudflare Pages settings and the Sanity webhook only | Git, docs, chat, client bundles |
| Real contact email or form-endpoint credentials (if ever added) | host env vars (server-side) | client code, Git |

Hygiene rules the repo enforces:

- `.env` and `.env.*` are gitignored at the root and under `cms/`. Only `.env.example` files (placeholders, no real values) are committed.
- The site build only reads `CONTENT_SOURCE`, `SITE_URL`, `SANITY_PROJECT_ID`, `SANITY_DATASET` and the optional `SANITY_API_VERSION`. `SANITY_API_WRITE_TOKEN` is only referenced by `cms/scripts/migrate.mjs`.
- The write token deliberately has no `SANITY_STUDIO_` prefix, so Vite and the Studio can never inline it into browser code.
- Use an Editor-role token scoped to this project for the migration, and revoke it when the migration is done (or rotate it if it might have leaked). Normal builds and deployments never need it.
- Don't paste real tokens into issues, pull requests, chat or commit messages. If a credential leaks, revoke or rotate it first, then clean up history.

## Security headers and Content-Security-Policy

`public/_headers` is copied to `dist/_headers` and applied by Cloudflare Pages. Every response gets:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://cdn.sanity.io; media-src 'self' https://cdn.sanity.io; font-src 'self'; connect-src 'self'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, payment, USB and similar are off; `autoplay=(self)`, `fullscreen=(self)`, `picture-in-picture=(self)` for same-origin media |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `Cache-Control` | `public, max-age=0, must-revalidate` for documents. Narrower rules detach and replace it for `/assets/*` (1 year, immutable), `/fonts/*` (1 year, immutable), `/media/*` (30 days + stale-while-revalidate) and `/favicon.svg` (1 day) |

There's no `unsafe-inline` or `unsafe-eval` anywhere in the CSP. `cdn.sanity.io` is allowed for images and media only, because published content can be served from Sanity's CDN when `CONTENT_SOURCE=sanity`. `connect-src` stays `'self'`: no analytics, no third-party fetches.

### Staying compatible with `style-src 'self'`

- All CSS ships as external stylesheets, never `<style>` tags or `style="…"` attributes. Theme overrides from Sanity Design Settings go into `src/styles/theme-overrides.css` at build time.
- GSAP, Lenis and Barba write inline styles through CSSOM property assignment (`element.style.transform = …`), which CSP allows. The HTML itself never contains inline styles.
- **Don't** use `setAttribute('style', …)`, `element.style.cssText = …`, or GSAP's `clearProps: 'all'` / `clearProps: true`. They're treated as inline style application and get blocked. In `lightbox.js` the FLIP only clears `clearProps: 'transform'` for that reason. Flip's own `clearProps` option is property-level and safe.
- No inline event handlers (`onclick=…`) and no inline `<script>` blocks. Every page has exactly two external scripts: `/boot.js` (the small plain script that owns the loader's scroll lock and its 8s recovery, so the intro can't get stuck if the module bundle fails) and the Vite module bundle under `/assets/`.

  The intro loader itself stays independent of JavaScript in two more ways: the CSS failsafe in `public/boot.css` hides the overlay after 8s, and `public/no-js.css` hides it straight away when scripting is off. `prefers-reduced-motion` skips the loader entirely.
- If a future feature needs an inline style or script, change the CSP on purpose with a nonce or hash. Don't add `unsafe-inline`.

## Content and CMS hardening

- Sanity schemas and the build-time validator enforce allowlisted Portable Text (no raw HTML), allowlisted palette-only design tokens, restricted link schemes (internal `/…`, `https://`, `mailto:`, `tel:` — no `javascript:` or protocol-relative `//`), email and link checks, unique slugs and cross-field rules (EPK media only when `epk` is on).
- The build only queries **published** documents (`!(_id in path("drafts.**"))`), and only published changes trigger the deploy webhook. Drafts stay private to the Studio dataset.
- Sanity CORS should list only the Studio origins you actually use. Public dataset read is fine because published content is public anyway; don't give anonymous users write access.
- Studio access follows Sanity project membership. The free tier has a small seat count — keep membership minimal and remove people who leave.

## Contact form: honest by design

The contact form **isn't connected to any backend**. It:

- checks name, email, service and message in the browser;
- never calls `fetch`, `XMLHttpRequest` or `sendBeacon`, never stores or logs what's typed, and sets no cookies;
- shows a clear "not connected yet — nothing was sent" message, and offers to prepare an email draft or let the visitor copy the email address so they can send it from their own mail app;
- never claims a message was sent, delivered or received.

### If you later wire up a real endpoint

Treat that as a new feature with security work behind it, not just a `fetch()` call:

1. **Validate and sanitise on the server.** Don't trust the client-side checks. Cap field lengths and request body size, and reject unexpected content types.
2. **Handle spam and abuse.** For example Cloudflare Turnstile on the form plus a **rate limit** per IP or session (a Pages Function or Worker with a KV/D1 limiter, or a hosted form service). These add platform configuration and may have free-tier limits — check the cost before turning them on.
3. **Send email from the server** through an authenticated transactional provider. Keep API keys server-side, never in the browser bundle.
4. **Update privacy and policy text.** Say what's collected, why, how long it's kept and who processes it on the privacy page. Update the Contact Page content and remove the claim that the form isn't connected.
5. **Update CSP and headers** if needed: same-origin `form-action`/`connect-src` for a same-origin endpoint, or explicit Turnstile script and frame origins.
6. **Handle every state accessibly**: success, error and network failure, focus handling, and status announcements (`role="status"`/`alert`). Keep the message honest if delivery fails.

Don't change the copy to say a message was sent until a real endpoint has been tested end to end.

## Analytics, cookies, privacy

The site has **no analytics, tag managers, ad pixels, cookies or consent banner**, and self-hosts its fonts, so there are no third-party requests at runtime in fixture mode. In Sanity mode, images and videos may load from `cdn.sanity.io` (allowed in the CSP).

Adding analytics or a third-party embed needs, before merge:

- a privacy policy update covering the tool, what it collects, cookies, legal basis and a consent mechanism where required (EU/UK visitors);
- a CSP update (`script-src`, `connect-src`, `img-src`) and a re-run of the security checks;
- a think about `prefers-reduced-motion` and performance, and a note in the README.

## Dependencies and audit

Run `npm audit` in both packages when reviewing releases.

| Package | Audit result | Notes |
| --- | --- | --- |
| Site package (what gets deployed) | **0 vulnerabilities** (`npm audit`, also with `--omit=dev`) | GSAP, Lenis, Barba, plus Vite/ESLint/Prettier dev tooling |
| `cms/` (Studio + migration, editor tooling only) | **17 advisories** (15 moderate, 2 high), all **transitive** through Sanity CLI/Studio tooling | High: `js-yaml` and `smol-toml` (via `@sanity/cli-core`/`@oclif` and `@vercel/frameworks`) |

A few things to know about the CMS advisories:

- **Don't run `npm audit fix --force` in `cms/`.** It would install `sanity@6.1.0`, a breaking downgrade, instead of a patched v7.
- The CMS package isn't part of the static site build or deployment. Only the site root is built and deployed. Those packages are CLI and Studio tooling that editors run locally or on a Studio host, not code served by the public site.
- Re-run `cd cms && npm audit` after upgrading Sanity v7 and its CLI packages, and drop the advisories as upstream releases patched transitive versions.
- Never commit `node_modules`. Lockfiles are committed and `npm ci` is used for reproducible installs.

## Accounts and operational security (owner tasks)

- Turn on **two-factor authentication** for GitHub, Cloudflare and Sanity. Use a password manager, avoid SMS-only 2FA, and check active sessions and authorised apps now and then.
- Keep access to a minimum: the migration uses an Editor token only; Cloudflare only reads published content through the public query API; no write token in Cloudflare.
- Protect the Cloudflare account with a strong unique password and 2FA, and turn on Cloudflare's account-level email notifications for new deployments and members.
- Treat the Deploy Hook URL as a secret (anyone who has it can trigger a build) and rotate it if it leaks.
- Use only the published-documents GROQ filter from `docs/DEPLOYMENT.md` for the Sanity webhook, so saving a draft doesn't trigger a deployment.
- Keep repository access limited.

## Reporting a vulnerability

Before a public launch, add a security contact (a dedicated email address, or a `/.well-known/security.txt`) and a response-time expectation to this document and the privacy page. Until then, report issues privately to the repository owner rather than opening a public issue with exploit details.
