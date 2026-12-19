// Uploads are judged by their bytes, not by the file name or the type the
// browser claims: magic-byte sniffing, declared-type agreement, the 4 MB cap
// and safe storage names.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ALLOWED_TYPES,
  MAX_UPLOAD_BYTES,
  sniffMime,
  kindForMime,
  readDimensions,
  validateUpload,
  safeName,
} from '../server/lib/media-types.js'
import { TINY_PNG } from './helpers/fake-supabase.mjs'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const bytes = (...parts) =>
  Buffer.concat(parts.map((p) => (typeof p === 'string' ? Buffer.from(p, 'latin1') : Buffer.from(p))))

const JPEG = bytes([0xff, 0xd8, 0xff, 0xe0], 'JFIF header padding bytes')
const WEBP = bytes('RIFF', [0x24, 0, 0, 0], 'WEBPVP8 ', Array(24).fill(0))
const MP4 = bytes([0, 0, 0, 0x18], 'ftypisom', [0, 0, 2, 0], 'isomiso2avc1mp41')
// EBML header: id 1A45DFA3, size 0x8B, EBMLVersion = 1 (42 86 81 01), then
// DocType (42 82) with its size and name — "webm" for WebM, "matroska" for MKV.
const ebml = (docType) =>
  bytes(
    [0x1a, 0x45, 0xdf, 0xa3, 0x80 | (4 + 3 + docType.length)],
    [0x42, 0x86, 0x81, 0x01],
    [0x42, 0x82, 0x80 | docType.length],
    docType,
  )
const WEBM = ebml('webm')
const MATROSKA = ebml('matroska')
// QuickTime and 3GP share the ISO box layout but are not MP4.
const QUICKTIME = bytes([0, 0, 0, 0x14], 'ftypqt  ', [0, 0, 0, 0], 'qt  ')
const THREEGP = bytes([0, 0, 0, 0x18], 'ftyp3gp4', [0, 0, 2, 0], '3gp4isom')
const TEXT = Buffer.from('<html><script>alert(1)</script></html>')
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')

test('sniffMime recognises each allowed format from its first bytes', () => {
  assert.equal(sniffMime(TINY_PNG), 'image/png')
  assert.equal(sniffMime(JPEG), 'image/jpeg')
  assert.equal(sniffMime(WEBP), 'image/webp')
  assert.equal(sniffMime(MP4), 'video/mp4')
  assert.equal(sniffMime(WEBM), 'video/webm')
  assert.equal(kindForMime('image/png'), 'photo')
  assert.equal(kindForMime('video/mp4'), 'video')
})

test('sniffMime refuses markup, scripts, empty buffers and unknown containers', () => {
  assert.equal(sniffMime(TEXT), '')
  assert.equal(sniffMime(SVG), '')
  assert.equal(sniffMime(Buffer.alloc(0)), '')
  assert.equal(sniffMime(Buffer.from('short')), '')
  assert.equal(sniffMime(bytes([0, 0, 0, 0x18], 'ftypheic', [0, 0, 0, 0], 'mif1heic')), '')
  assert.equal(sniffMime(bytes([0, 0, 0, 0x18], 'ftypavif', [0, 0, 0, 0], 'avifmif1')), 'image/avif')
})

test('sniffMime does not accept QuickTime, 3GP or Matroska files as MP4 or WebM', () => {
  // QuickTime (.mov) and 3GP/3G2 are separate formats, even when their
  // compatible brands mention isom/mp4.
  assert.equal(sniffMime(QUICKTIME), '')
  assert.equal(sniffMime(THREEGP), '')
  assert.equal(sniffMime(bytes([0, 0, 0, 0x18], 'ftyp3g2a', [0, 0, 2, 0], '3g2aisom')), '')
  assert.equal(sniffMime(MP4), 'video/mp4', 'genuine MP4 is still accepted')
  // A generic file type declared as octet-stream does not get around that.
  const movAsGeneric = validateUpload({ bytes: QUICKTIME, declaredType: 'application/octet-stream' })
  assert.equal(movAsGeneric.ok, false)
  assert.equal(movAsGeneric.status, 415)
  const tgpAsVideo = validateUpload({ bytes: THREEGP, declaredType: 'video/mp4' })
  assert.equal(tgpAsVideo.ok, false)

  // WebM and Matroska share the EBML magic; only DocType "webm" is WebM.
  assert.equal(sniffMime(WEBM), 'video/webm')
  assert.equal(sniffMime(MATROSKA), '')
  assert.equal(validateUpload({ bytes: WEBM, declaredType: 'video/webm' }).ok, true)
  const mkv = validateUpload({ bytes: MATROSKA, declaredType: 'application/octet-stream' })
  assert.equal(mkv.ok, false)
  assert.equal(mkv.status, 415)
  // EBML magic followed by garbage (no DocType element) is not WebM either.
  assert.equal(sniffMime(bytes([0x1a, 0x45, 0xdf, 0xa3], 'not an ebml header')), '')
})

test('the shipped seed videos are recognised as MP4 by their real bytes', () => {
  const dir = path.join(root, 'media/video')
  const mp4s = fs.readdirSync(dir).filter((f) => f.endsWith('.mp4'))
  assert.ok(mp4s.length >= 1)
  for (const file of mp4s) {
    const fd = fs.openSync(path.join(dir, file), 'r')
    const head = Buffer.alloc(64)
    fs.readSync(fd, head, 0, 64, 0)
    fs.closeSync(fd)
    assert.equal(sniffMime(head), 'video/mp4', file)
  }
})

test('PNG dimensions are read from the IHDR header', () => {
  assert.deepEqual(readDimensions(TINY_PNG, 'image/png'), { width: 1, height: 1 })
  assert.equal(readDimensions(Buffer.alloc(8), 'image/png'), null)
  assert.equal(readDimensions(TINY_PNG, 'video/mp4'), null)
})

test('validateUpload accepts a real PNG and returns its dimensions and extension', () => {
  const ok = validateUpload({ bytes: TINY_PNG, declaredType: 'image/png' })
  assert.deepEqual(ok, { ok: true, mime: 'image/png', ext: 'png', kind: 'photo', width: 1, height: 1 })
  // The non-standard image/jpg alias and generic octet-stream are tolerated for real JPEGs.
  assert.equal(validateUpload({ bytes: JPEG, declaredType: 'image/jpg' }).ok, true)
  assert.equal(validateUpload({ bytes: JPEG, declaredType: 'application/octet-stream' }).ok, true)
  assert.equal(validateUpload({ bytes: MP4, declaredType: 'video/mp4' }).ok, true)
})

test('validateUpload rejects a declared type that lies about the content', () => {
  const disguised = validateUpload({ bytes: TINY_PNG, declaredType: 'image/jpeg' })
  assert.equal(disguised.ok, false)
  assert.equal(disguised.status, 415)
  assert.match(disguised.error, /does not match the declared type/)

  const textAsImage = validateUpload({ bytes: TEXT, declaredType: 'image/png' })
  assert.equal(textAsImage.ok, false)
  assert.equal(textAsImage.status, 415)
  assert.match(textAsImage.error, /Unsupported file/)
})

test('validateUpload rejects empty files, files over 4 MB and the wrong library slot', () => {
  const empty = validateUpload({ bytes: Buffer.alloc(0), declaredType: 'image/png' })
  assert.equal(empty.status, 400)

  const big = Buffer.concat([TINY_PNG, Buffer.alloc(MAX_UPLOAD_BYTES)])
  const tooBig = validateUpload({ bytes: big, declaredType: 'image/png' })
  assert.equal(tooBig.ok, false)
  assert.equal(tooBig.status, 413)

  const photoOnly = validateUpload({ bytes: MP4, declaredType: 'video/mp4', allowedKinds: ['photo'] })
  assert.equal(photoOnly.ok, false)
  assert.equal(photoOnly.status, 415)
  assert.match(photoOnly.error, /only accepts photo files/)

  const videoSlot = validateUpload({ bytes: TINY_PNG, declaredType: 'image/png', allowedKinds: ['video'] })
  assert.equal(videoSlot.ok, false)
})

test('every allowed type maps to a photo or video slot and a safe extension', () => {
  for (const [mime, meta] of Object.entries(ALLOWED_TYPES)) {
    assert.ok(['photo', 'video'].includes(meta.kind), mime)
    assert.match(meta.ext, /^[a-z0-9]+$/)
  }
})

test('safeName produces storage-safe fragments', () => {
  assert.equal(safeName('My Holiday Photo.JPG'), 'my-holiday-photo')
  assert.equal(safeName('../../etc/passwd'), 'etc-passwd')
  assert.equal(safeName('  ???  '), 'file')
  assert.equal(safeName('', 'upload'), 'upload')
  assert.equal(safeName('Über Straße.png'), 'ber-stra-e')
  assert.ok(safeName('a'.repeat(90)).length <= 40)
})
