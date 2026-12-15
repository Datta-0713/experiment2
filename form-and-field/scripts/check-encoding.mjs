// node tools/check-encoding.mjs — flags UTF-8 read as CP1252 (mojibake)
import fs from 'node:fs'

const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue
    const p = d + '/' + e.name
    e.isDirectory() ? walk(p, out) : out.push(p)
  }
  return out
}

// Mojibake shows up as these CP1252 characters where UTF-8 punctuation belonged.
const suspects = ['\u00c2', '\u00c3', '\u00e2', '\u0192', '\u201e', '\u2020', '\u2013\u201a', '\ufffd']
const files = [...walk('src'), ...walk('scripts'), ...walk('public')].filter(
  (f) => !/\.(woff2|avif|webp|mp4|jpg|png|ico)$/.test(f),
)

let bad = 0
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8')
  const hits = suspects.filter((c) => s.includes(c))
  if (hits.length) {
    bad++
    console.log(f, hits.map((h) => 'U+' + h.codePointAt(0).toString(16).toUpperCase()).join(', '))
  }
  if (s.charCodeAt(0) === 0xfeff) console.log(f, 'BOM')
}
console.log(`scanned ${files.length} files, ${bad} suspicious`)
