// Fetches and encodes one background clip by Pexels id.
// node scripts/fetch-video.mjs <slot> <pexelsVideoId> [startSeconds] [duration]
// Writes public/media/video/<slot>.mp4 + <slot>-poster.jpg and updates sources.json.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// Pexels' public web key is not committed; pass your own via the environment:
//   PEXELS_KEY=... node scripts/fetch-video.mjs <slot> <pexelsVideoId>
const KEY = process.env.PEXELS_KEY
const OUT = path.resolve('public/media/video')
const [slot = 'zoom', idArg = '34677880', startArg = '0.5', durArg = '8'] = process.argv.slice(2)
const id = Number(idArg)
const start = Number(startArg)
const dur = Number(durArg)

fs.mkdirSync(OUT, { recursive: true })
const tmp = path.join(OUT, `_src-${slot}.mp4`)

const r = await fetch(
  'https://www.pexels.com/en-us/api/v3/search/videos?query=' +
    encodeURIComponent(slot === 'zoom' ? 'film crew camera dramatic lighting' : 'studio') +
    '&per_page=40',
  { headers: { 'User-Agent': 'Mozilla/5.0', 'Secret-Key': KEY } },
)
if (!r.ok) throw new Error('search failed ' + r.status)
const d = await r.json()
const hit = (d.data || []).find((x) => x.attributes.id === id)
if (!hit) throw new Error(`video ${id} not in search results`)

const a = hit.attributes
const files = (a.video?.video_files || []).filter((f) => f.file_type === 'video/mp4')
files.sort((x, y) => Math.abs(x.width - 1920) - Math.abs(y.width - 1920))
const file = files[0]
console.log(`source ${file.width}x${file.height} ${a.duration}s — ${a.description || a.title}`)

fs.writeFileSync(tmp, Buffer.from(await (await fetch(file.link)).arrayBuffer()))

const out = path.join(OUT, `${slot}.mp4`)
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-ss',
    String(start),
    '-t',
    String(dur),
    '-i',
    tmp,
    '-vf',
    "scale='min(1600,iw)':-2",
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '27',
    '-preset',
    'slow',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    out,
  ],
  { stdio: 'pipe' },
)
execFileSync(
  'ffmpeg',
  ['-y', '-ss', '0.4', '-i', out, '-frames:v', '1', '-q:v', '3', path.join(OUT, `${slot}-poster.jpg`)],
  { stdio: 'pipe' },
)
fs.unlinkSync(tmp)

const sourcesPath = path.join(OUT, 'sources.json')
const list = fs.existsSync(sourcesPath) ? JSON.parse(fs.readFileSync(sourcesPath, 'utf8')) : []
const next = list.filter((s) => s.slot !== slot)
next.push({ slot, id, author: a.user, desc: a.description || a.title, width: file.width })
fs.writeFileSync(sourcesPath, JSON.stringify(next, null, 2))

const kb = Math.round(fs.statSync(out).size / 1024)
console.log(`done ${slot}: ${kb}KB`)
