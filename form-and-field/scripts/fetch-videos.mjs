// scripts/fetch-videos.mjs — download source clips from Pexels, trim, compress, poster
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// Pexels' public web key is not committed; pass your own via the environment:
//   PEXELS_KEY=... node scripts/fetch-video.mjs <slot> <pexelsVideoId>
const KEY = process.env.PEXELS_KEY
const OUT = path.resolve('public/media/video')
const RAW = path.resolve('media-raw-video')
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(RAW, { recursive: true })

// slot -> pexels video id, trim start (s), duration (s), max width
const VIDEOS = [
  { slot: 'showreel', id: 36604691, query: 'cinematic film set', start: 0.5, dur: 9, width: 1600 },
  { slot: 'zoom', id: 31512200, query: 'fashion photoshoot studio', start: 1.0, dur: 12, width: 1600 },
  { slot: 'epk', id: 39077567, query: 'cinematic film set', start: 0.5, dur: 8, width: 1280 },
  { slot: 'social', id: 35088439, query: 'woman portrait studio', start: 2.0, dur: 9, width: 720 },
  { slot: 'crowd', id: 39204687, query: 'concert crowd stage lights', start: 1.0, dur: 10, width: 1280 },
]

async function findFile(v) {
  const r = await fetch(
    `https://www.pexels.com/en-us/api/v3/search/videos?query=${encodeURIComponent(v.query)}&per_page=24`,
    { headers: { 'User-Agent': 'Mozilla/5.0', 'Secret-Key': KEY } },
  )
  const d = await r.json()
  const hit = (d.data || []).find((x) => x.attributes.id === v.id)
  const a = hit?.attributes
  if (!a) return {}
  const files = (a.video?.video_files || []).filter((f) => f.file_type === 'video/mp4')
  files.sort((x, y) => y.width - x.width)
  return { file: files[0], author: a.user, dur: a.duration, desc: a.description || a.title }
}

for (const v of VIDEOS) {
  const src = path.join(RAW, `${v.slot}-src.mp4`)
  const out = path.join(OUT, `${v.slot}.mp4`)
  if (fs.existsSync(out)) {
    console.log('exists', v.slot)
    continue
  }
  const info = await findFile(v)
  if (!info.file) {
    console.log('no file', v.slot, v.id)
    continue
  }
  console.log('fetch', v.slot, info.file.width + 'x' + info.file.height)
  const res = await fetch(info.file.link)
  fs.writeFileSync(src, Buffer.from(await res.arrayBuffer()))
  const scale = `scale='min(${v.width},iw)':-2`
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-ss',
      String(v.start),
      '-t',
      String(v.dur),
      '-i',
      src,
      '-vf',
      scale,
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
    { stdio: 'inherit' },
  )
  execFileSync(
    'ffmpeg',
    ['-y', '-ss', '0.4', '-i', out, '-frames:v', '1', '-q:v', '3', path.join(OUT, `${v.slot}-poster.jpg`)],
    { stdio: 'inherit' },
  )
  fs.writeFileSync(
    path.join(OUT, 'sources.json'),
    JSON.stringify(
      [
        ...(fs.existsSync(path.join(OUT, 'sources.json'))
          ? JSON.parse(fs.readFileSync(path.join(OUT, 'sources.json'), 'utf8'))
          : []),
        { slot: v.slot, id: v.id, author: info.author, desc: info.desc, width: info.file.width },
      ],
      null,
      2,
    ),
  )
  fs.unlinkSync(src)
  console.log('done', v.slot)
}
