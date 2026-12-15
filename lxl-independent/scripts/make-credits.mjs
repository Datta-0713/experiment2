// Regenerates ASSET-CREDITS.md from media-credits.json and the video manifest.
// Run with: node scripts/make-credits.mjs
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const credits = JSON.parse(fs.readFileSync(path.join(root, 'media-credits.json'), 'utf8'))
const videos = JSON.parse(fs.readFileSync(path.join(root, 'public/media/video/sources.json'), 'utf8'))

const rows = Object.entries(credits)
  .map(([id, meta]) => ({ id, ...meta }))
  .sort((a, b) => (a.credit.name || '').localeCompare(b.credit.name || '') || a.id.localeCompare(b.id))

const byAuthor = new Map()
for (const row of rows) {
  const name = row.credit.name || 'Unknown'
  byAuthor.set(name, (byAuthor.get(name) || 0) + 1)
}

const shotTable = rows
  .map(
    (r) =>
      `| \`${r.id}\` | ${r.credit.name} | [Pexels](${r.credit.url}) | ${r.alt.replace(/\|/g, '\\|')} |`,
  )
  .join('\n')

const videoRows = videos
  .map((v) => {
    const author = [v.author.first_name, v.author.last_name].filter(Boolean).join(' ').replace(/\|/g, '\\|')
    const link = `https://www.pexels.com/video/${v.id}/`
    return `| \`${v.slot}.mp4\` | ${author} | [Pexels](${link}) | ${String(v.desc).replace(/\|/g, '\\|')} |`
  })
  .join('\n')

const md = `# Asset credits

Every photograph and video clip in this project comes from **Pexels** and is used
under the [Pexels licence](https://www.pexels.com/license/): free for commercial
use, no attribution required, no resale of the unmodified file as stock. Credits
are recorded here anyway, both as good practice and so the provenance of each
file can be traced.

- Photographs: **${rows.length}** originals from **${byAuthor.size}** photographers.
- Video clips: **${videos.length}** originals.
- Fonts: **Syne**, **Manrope** and **Kalam** from Google Fonts, all under the
  [SIL Open Font License 1.1](https://openfontlicense.org/). The \`.woff2\` files
  in \`public/fonts\` are the latin subsets served by Google Fonts, self-hosted so
  the site makes no third-party requests at runtime.

Each photograph is exported at 1600 / 1000 / 640 px wide in both AVIF and WebP
into \`public/media/photos/\`, named \`<pexels-id>-<width>.<ext>\`. Photographer
names, licence and description live in \`media-credits.json\`; the runtime index
the templates read from is \`src/data/photo-index.js\`.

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
console.log(`credits: ${rows.length} photos, ${byAuthor.size} photographers, ${videos.length} videos`)
