# FORM & FIELD — Sanity Studio

Sanity v7 Studio, schemas and migration tooling for the FORM & FIELD site. This folder has its own `package.json` and `node_modules`, completely separate from the site's Vite build in the repository root.

```
cms/
├── sanity.config.js          Studio config (SANITY_STUDIO_* env vars only)
├── sanity.cli.js             CLI project/dataset config
├── structure.js              Desk structure (singletons + Projects/Services lists)
├── schemaTypes/
│   ├── index.js              Exports schemaTypes + SINGLETON_TYPES
│   ├── lib/fields.js         Shared field helpers (palette, slug, links…)
│   ├── objects/              videoAsset, headingPart
│   └── documents/            siteSettings, navigation, homepage, project, service,
│                             studioPage, aboutPage, contactPage, privacyPage,
│                             designSettings
├── scripts/
│   └── migrate.mjs           Fixture → Sanity drafts migration (dry run by default)
└── .env.example
```

## Content model

| Document | Id | Kind | Notes |
| --- | --- | --- | --- |
| `siteSettings` | `siteSettings` | singleton | Studio identity, contact details, shared stats and copy, testimonials, showreel, `demoBuild` switch |
| `navigation` | `navigation` | singleton | Primary links (optional `work` / `services` mega menu) and footer link columns |
| `homepage` | `homepage` | singleton | Hero cycle, pinned zoom film, about, featured project references, why, studios band, CTA |
| `designSettings` | `designSettings` | singleton | Default theme and allowlisted palette tokens for dark / light / berry / studios |
| `studioPage` | `studioPage` | singleton | Studios hero, spaces, specs, drag gallery, hire block |
| `aboutPage` | `aboutPage` | singleton | Story (Portable Text), team grid, practice items |
| `contactPage` | `contactPage` | singleton | Contact copy, plus every visitor-facing form label and message |
| `privacyPage` | `privacyPage` | singleton | Privacy and credits sections (Portable Text) |
| `project` | `project-<slug>` | collection | Ordered case study with its own `epkMedia` and `socialMedia`; references resolved through `order` |
| `service` | `service-<slug>` | collection | Ordered offering with references to featured `project` documents |

Objects: `videoAsset` (file, poster, label/meta, portrait/autoplay) and `headingPart` (text with `hand`/`em` emphasis — no HTML).

### Validation and safety

- **Allowlisted rich text**: Portable Text with only `normal`, `h2`, `h3`, `blockquote` blocks, bullet and number lists, and `strong`/`em`/`code` decorators. Link annotations only accept internal `/paths`, `https://`, `mailto:` or `tel:` URLs, the same rule as the build-time renderer in `scripts/lib/rich-text.mjs`.
- **Palette-only design tokens**: Design Settings fields are select lists of the nine allowlisted hex tokens. Free-form CSS never reaches the site; the build writes the chosen tokens into a generated `theme-overrides.css`.
- **Safe links**: navigation links must be internal `/paths` (not `//`); footer links are internal paths or `https://`; social links are `https://` only; emails go through Sanity's email rule. No `javascript:` URL can be saved.
- **Slugs**: lowercase words separated by single hyphens, unique per type (checked against published and draft documents of that type).
- **Cross-field checks**: `epkMedia` can only be edited, and is only required, when `epk` is on. Each project needs its own social film. Services and homepage featured lists need at least one project reference.
- **Singletons**: fixed document ids, registered with `document.singletons` in `sanity.config.js`, and their creation templates are filtered out with `schema.templates`, so they can't be duplicated in the Studio.
- The same checks run again at build time in `scripts/lib/content/validate.mjs`, so a document that slips past Studio validation still stops the site build.

## First-time setup (owner tasks — external accounts)

1. Create a free Sanity account and a project at <https://www.sanity.io/manage> (free tier: 20 users, 2 public datasets, 10k documents, 100 GB assets).
2. Create a dataset called `production`. Public read is fine for a public site.
3. Add a CORS origin for `http://localhost:3333` (Studio dev) and your Studio URL, so the Studio can read the dataset.
4. Create an API token with **Editor** rights for the migration only.
5. Copy `.env.example` to `.env` and fill in `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, `SANITY_PROJECT_ID`, `SANITY_DATASET` and `SANITY_API_WRITE_TOKEN`.

## Commands

Run these from `cms/`:

```bash
npm install
npm run dev            # Studio at http://localhost:3333
npm run build          # build the Studio bundle
npm run deploy         # optional: deploy Studio to sanity.studio
npm run migrate        # dry run: plan + write a local report, no network
npm run migrate:commit # upload assets + create UNPUBLISHED drafts (create-only)
npm run migrate:commit -- --overwrite  # also replace existing drafts
```

### How the migration behaves

- **Dry run by default.** `npm run migrate` makes no network calls. It builds the full draft set and writes the report locally.
- **Drafts only.** Every document is written with a `drafts.` id (`drafts.homepage`, `drafts.project-nightshift`, …). Nothing is published; editors review and publish in the Studio.
- **Media.** Photos are uploaded from `../public/media/photos/<id>-1600.webp` with alt text and photographer credit from `media-credits.json`. Videos and posters come from `../public/media/video/` with credits from `sources.json` (posters get the Pexels clip description as alt text). Missing video files or posters are required media: the migration throws and stops before uploading or writing anything.
- **Missing legacy photos.** Two stock ids referenced three times by old project data were never downloaded. They're skipped and listed in the report; no replacement media is invented.
- **Create-only by default.** `migrate:commit` writes with `createIfNotExists`, so re-running it never overwrites drafts that already exist (which may have Studio edits in them). Pass `--overwrite` (`npm run migrate:commit -- --overwrite`) to replace the same draft ids with `createOrReplace`. Sanity dedupes identical binaries on upload, so re-running is safe.
- **Weak references.** Featured project references point at the published ids (`project-<slug>`) and are written with `_weak: true` and `_strengthenOnPublish`, so drafts can be created on an empty dataset before their targets exist. Publishing a document that references others strengthens those references: publish **projects and services first**, then the homepage and anything else that references them.
- **Demo cutover.** The migration writes `demoBuild: true` on Site Settings, so the first Sanity build stays `noindex` with an empty sitemap. Before launch, open Site Settings → **Launch**, switch `demoBuild` off and publish. With the webhook in place, that triggers a rebuild.
- **No silent fallback.** The site only uses Sanity when `CONTENT_SOURCE=sanity`. Otherwise it builds from the local fixture data in explicit demo/noindex mode. See `../docs/DEPLOYMENT.md`.

### Token hygiene

- `SANITY_API_WRITE_TOKEN` is only read by `scripts/migrate.mjs`. It's never imported by `sanity.config.js` and never gets the `SANITY_STUDIO_` prefix, so it can't end up in browser code.
- `.env` is gitignored; only `.env.example` is committed.
- The site build and Cloudflare Pages only need `SANITY_PROJECT_ID` and `SANITY_DATASET` for public read-only queries. No write token in CI.
