// Regenerates ASSET-CREDITS.md from the media the seeded content actually uses.
// Run with: node scripts/make-credits.mjs
import fs from 'node:fs'
import path from 'node:path'
import { buildSeed } from './lib/content/seed.mjs'

const root = path.resolve(import.meta.dirname, '..')
const credits = JSON.parse(fs.readFileSync(path.join(root, 'media-credits.json'), 'utf8'))
const videos = JSON.parse(fs.readFileSync(path.join(root, 'media/video/sources.json'), 'utf8'))

// Only media referenced by the seeded content is credited. Anything unused is
// never uploaded to the Supabase Storage bucket or served by the website.
const seed = buildSeed({ storageBase: 'https://example.invalid/media' })
const keys = seed.media.map((m) => m.key)
const photoIds = new Set(keys.filter((k) => k.startsWith('photo-')).map((k) => k.slice('photo-'.length)))
const videoSlots = new Set(keys.filter((k) => k.startsWith('video-')).map((k) => k.slice('video-'.length)))
const posterSlots = new Set(keys.filter((k) => k.startsWith('poster-')).map((k) => k.slice('poster-'.length)))

const missingCredits = [...photoIds].filter((id) => !credits[id])
if (missingCredits.length) {
  throw new Error(`Seeded photos have no credit record in media-credits.json: ${missingCredits.join(', ')}`)
}
const bySlot = new Map(videos.map((v) => [v.slot, v]))
for (const slot of [...videoSlots, ...posterSlots]) {
  if (!bySlot.has(slot)) throw new Error(`Seeded video "${slot}" is missing from media/video/sources.json`)
}

const rows = [...photoIds]
  .map((id) => ({ id, ...credits[id] }))
  .sort((a, b) => (a.credit.name || '').localeCompare(b.credit.name || '') || a.id.localeCompare(b.id))

const byAuthor = new Map()
for (const row of rows) {
  const name = row.credit.name || 'Unknown'
  byAuthor.set(name, (byAuthor.get(name) || 0) + 1)
}

const shotTable = rows
  .map((r) => `| \`${r.id}\` | ${r.credit.name} | [Pexels](${r.credit.url}) | ${r.alt.replace(/\|/g, '\\|')} |`)
  .join('\n')

const videoRows = [...videoSlots]
  .map((slot) => bySlot.get(slot))
  .sort((a, b) => String(a.slot).localeCompare(String(b.slot)))
  .map((v) => {
    const author = [v.author.first_name, v.author.last_name]
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\|/g, '\\|')
    const link = `https://www.pexels.com/video/${v.id}/`
    return `| \`${v.slot}.mp4\` | ${author} | [Pexels](${link}) | ${String(v.desc).replace(/\|/g, '\\|')} |`
  })
  .join('\n')

const md = `# Asset credits

Every photograph and video clip in this project comes from **Pexels** and is used
under the [Pexels licence](https://www.pexels.com/license/): free for commercial
use, no attribution required, no resale of the unmodified file as stock. Credits
are recorded here anyway, both as good practice and so the provenance of each
file can be traced. Pexels is a stock library, not an open-source project; the
only open-source assets here are the typefaces below.

- Photographs: **${rows.length}** originals from **${byAuthor.size}** photographers.
- Video clips: **${videoSlots.size}** originals, each with a poster frame taken from the clip.
- Fonts: **Syne**, **Manrope** and **Kalam** from Google Fonts, all under the
  [SIL Open Font License 1.1](https://openfontlicense.org/). The \`.woff2\` files
  in \`public/fonts\` are the latin subsets served by Google Fonts, self-hosted so
  the site makes no third-party requests at runtime.

## Where the files live

The source files sit in \`media/\` in the repository. \`npm run seed\` uploads them
to the \`media\` bucket in Supabase Storage under the same paths, and the website
then loads them from Supabase rather than from the build output:

- Photographs: 1600 / 1000 / 640 px wide in both AVIF and WebP, under
  \`photos/<pexels-id>-<width>.<ext>\`.
- Posters: \`video/<slot>-poster.jpg\`.
- Video clips: H.264 MP4 under \`video/<slot>.mp4\`.

Photographer names, licence and description live in \`media-credits.json\`; the
video sources and authors live in \`media/video/sources.json\`. The seed reads its
media list from \`src/data/photo-index.js\` and \`src/data/media.js\`. Regenerate
this file with \`node scripts/make-credits.mjs\` whenever the seeded media changes.

## Video

| File | Author | Source | Description |
| --- | --- | --- | --- |
${videoRows}

## Photographs

| Pexels ID | Photographer | Source | Description |
| --- | --- | --- | --- |
${shotTable}
`

fs.writeFileSync(path.join(root, 'ASSET-CREDITS.md'), md)
console.log(
  `credits: ${rows.length} photos, ${byAuthor.size} photographers, ${videoSlots.size} videos, ${posterSlots.size} posters`,
)
