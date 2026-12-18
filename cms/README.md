# FORM & FIELD — Sanity Studio

Sanity v7 Studio, schemas and migration tooling for the FORM & FIELD site. This
folder has its own `package.json` and `node_modules`, completely isolated from
the site's Vite build in the repository root.

```
cms/
├── sanity.config.js          Studio config (SANITY_STUDIO_* env vars only)
├── sanity.cli.js             CLI project/dataset config
├── structure.js              Desk structure (singletons + Projects/Services lists)
├── schemaTypes/
│   ├── index.js              Exports schemaTypes + SINGLETON_TYPES
│   ├── lib/fields.js         Shared allowlisted field helpers (palette, slug, links…)
│   ├── objects/              videoAsset, headingPart
│   └── documents/            siteSettings, navigation, homepage, project, service,
│                             studioPage, aboutPage, contactPage, privacyPage,
│                             designSettings
├── scripts/
│   └── migrate.mjs           Fixture → Sanity drafts migration (dry-run by default)
└── .env.example
```

## Content model

| Document | Id | Kind | Notes |
| --- | --- | --- | --- |
| `siteSettings` | `siteSettings` | singleton | Studio identity, contact details, shared stats/copy, testimonials, showreel, `demoBuild` switch |
| `navigation` | `navigation` | singleton | Primary links (optional `work` / `services` mega menu) + footer link columns |
| `homepage` | `homepage` | singleton | Hero cycle, pinned zoom film, about, featured project references, why, studios band, CTA |
| `designSettings` | `designSettings` | singleton | Default theme + allowlisted palette tokens for dark / light / berry / studios |
| `studioPage` | `studioPage` | singleton | Studios hero, spaces, specs, drag gallery, hire block |
| `aboutPage` | `aboutPage` | singleton | Story (Portable Text), team grid, practice items |
| `contactPage` | `contactPage` | singleton | Contact copy + every visitor-facing form label/message |
| `privacyPage` | `privacyPage` | singleton | Privacy & credits sections (Portable Text) |
| `project` | `project-<slug>` | collection | Ordered case study, own `epkMedia` + `socialMedia` per project, references resolved through `order` |
| `service` | `service-<slug>` | collection | Ordered offering, references to featured `project` documents |

Objects: `videoAsset` (file + poster + label/meta + portrait/autoplay) and
`headingPart` (text with `hand`/`em` emphasis — no HTML).

### Validation & safety

- **Allowlisted rich text**: Portable Text with only `normal`, `h2`, `h3`,
  `blockquote` blocks, bullet/number lists, and `strong`/`em`/`code` decorators.
  Link annotations only accept internal `/paths`, `https://`, `mailto:` or
  `tel:` URLs (same rule as the build-time renderer in `scripts/lib/rich-text.mjs`).
- **Palette-only design tokens**: Design Settings fields are select lists of the
  nine allowlisted hex tokens. Free-form CSS never enters the site; the build
  writes the chosen tokens into a generated `theme-overrides.css`.
- **Safe links**: navigation links must be internal `/paths` (not `//`); footer
  links internal paths or `https://`; social links `https://` only; emails pass
  Sanity's email rule. No `javascript:` URLs can be saved.
- **Slugs**: lowercase words with single hyphens, unique per type (checked
  against published + draft documents of the same type).
- **Cross-field checks**: `epkMedia` is only editable and only required when
  `epk` is on; each project needs its own social film; services and homepage
  featured lists require at least one project reference.
- **Singletons**: fixed document ids; registered with `document.singletons` in
  `sanity.config.js` and their creation templates are filtered out with
  `schema.templates`, so they cannot be duplicated from the Studio.
- The same boundaries are re-enforced at build time by
  `scripts/lib/content/validate.mjs`; a document that slips past Studio
  validation still fails the site build loudly.

## First-time setup (owner tasks — external accounts)

1. Create a free Sanity account and a project at <https://www.sanity.io/manage>
   (free tier: 20 users, 2 public datasets, 10k documents, 100 GB assets).
2. Create a dataset named `production` (public read is fine for a public site;
   the content is public anyway).
3. Add a CORS origin for `http://localhost:3333` (Studio dev) and your Studio
   URL so the Studio can read the dataset.
4. Create an API token with **Editor** rights for the migration step only.
5. Copy `.env.example` to `.env` and fill in `SANITY_STUDIO_PROJECT_ID`,
   `SANITY_STUDIO_DATASET`, `SANITY_PROJECT_ID`, `SANITY_DATASET` and
   `SANITY_API_WRITE_TOKEN`.

## Commands

Run from `cms/`:

```bash
npm install
npm run dev            # Studio at http://localhost:3333
npm run build          # build the Studio bundle
npm run deploy         # optional: deploy Studio to sanity.studio
npm run migrate        # dry run: plan + write a local report, no network
npm run migrate:commit # upload assets + create UNPUBLISHED drafts (create-only)
npm run migrate:commit -- --overwrite  # also replace existing drafts
```

### Migration behaviour

- **Dry run by default.** `npm run migrate` never touches the network; it
  builds the full draft set and writes the report locally.
- **Drafts only.** Every document is written with a `drafts.` id
  (`drafts.homepage`, `drafts.project-nightshift`, …). Nothing is published;
  editors review and publish in Studio.
- **Media.** Photos are uploaded from `../public/media/photos/<id>-1600.webp`
  with alt text + photographer credit from `media-credits.json`. Videos and
  posters are uploaded from `../public/media/video/` with the credits in
  `sources.json` (posters get the Pexels clip description as alt text). Missing
  video files or posters are **required media**: the migration throws and stops
  before anything is uploaded or written.
- **Missing legacy photos** (two stock ids referenced three times by old
  project data that were never downloaded) are skipped and listed in the report
  — no replacement media is invented.
- **Create-only by default.** `migrate:commit` writes with `createIfNotExists`,
  so re-running it never overwrites drafts that already exist (and may contain
  Studio edits). Pass `--overwrite` (run
  `npm run migrate:commit -- --overwrite`) to replace the same draft ids with
  `createOrReplace`. Identical binaries are deduped by Sanity on upload, so
  re-running is safe.
- **Weak references.** Featured project references point at the published ids
  (`project-<slug>`) and are written with `_weak: true` and
  `_strengthenOnPublish`, so drafts can be created on an empty dataset before
  their targets exist. Publishing a referring document strengthens its
  references: publish **projects and services first**, then the homepage and
  any other documents that reference them.
- **Demo cutover.** The migration writes `demoBuild: true` on Site Settings, so
  the first Sanity build stays `noindex` with an empty sitemap. Before launch,
  open Site Settings → **Launch** and turn `demoBuild` off; publishing that
  change (with the webhook in place) triggers a rebuild.
- **No silent fallback.** The site build only uses Sanity when
  `CONTENT_SOURCE=sanity`; otherwise it builds from the local fixture data in
  explicit demo/noindex mode. See `../docs/DEPLOYMENT.md`.

### Token hygiene

- `SANITY_API_WRITE_TOKEN` is read only by `scripts/migrate.mjs`. It is never
  imported by `sanity.config.js` and never given the `SANITY_STUDIO_` prefix, so
  it can never be bundled into browser code.
- `.env` is gitignored at the repository root; only `.env.example` is committed.
- The site build and Cloudflare Pages only need `SANITY_PROJECT_ID` and
  `SANITY_DATASET` for public read-only queries — no write token in CI.
