// Upload validation by content, not by the name or Content-Type the client
// claims: the first bytes of every file must match a supported image or video
// format, and the declared type must agree with what the bytes actually are.

export const ALLOWED_TYPES = {
  'image/avif': { kind: 'photo', ext: 'avif' },
  'image/webp': { kind: 'photo', ext: 'webp' },
  'image/jpeg': { kind: 'photo', ext: 'jpg' },
  'image/png': { kind: 'photo', ext: 'png' },
  'video/mp4': { kind: 'video', ext: 'mp4' },
  'video/webm': { kind: 'video', ext: 'webm' },
}

// Vercel functions cap request bodies at 4.5 MB, so the CMS upload limit is 4 MB.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

const ascii = (buf, start, end) => buf.subarray(start, end).toString('latin1')

function ftypBrand(buf) {
  if (buf.length < 12 || ascii(buf, 4, 8) !== 'ftyp') return ''
  return ascii(buf, 8, 12).toLowerCase()
}

// Major brands of real MP4 files (ISO base media / MPEG-4 / M4V / fragmented MP4).
const MP4_BRAND = /^(isom|iso2|iso3|iso4|iso5|iso6|mp41|mp42|avc1|m4v |f4v |dash|msnv)/
// Formats that share the ISO box layout but are not MP4: QuickTime (.mov),
// 3GP/3G2 and HEIF/HEIC. A compatible-brands list that happens to mention mp4
// must not turn these into MP4 files.
const NON_MP4_BRAND = /^(qt {2}|3gp|3g2|3ge|3gg|3gr|3gs|heic|heix|hevc|hevx|mif1|msf1)/

// Read an EBML variable-length integer at `at`. Returns { value, len } or null.
function ebmlVint(buf, at, keepMarker) {
  const first = buf[at]
  if (first === undefined || first === 0) return null
  let len = 1
  let mask = 0x80
  while (len <= 8 && !(first & mask)) {
    len += 1
    mask >>= 1
  }
  if (len > 8 || at + len > buf.length) return null
  let value = keepMarker ? first : first & (mask - 1)
  for (let i = 1; i < len; i += 1) value = value * 256 + buf[at + i]
  return { value, len }
}

/**
 * Document type of an EBML file ("webm", "matroska", ...), or '' when the
 * buffer is not an EBML document. WebM and Matroska share the EBML magic
 * (1A 45 DF A3), so the DocType element (id 0x4282) inside the EBML header is
 * what tells them apart.
 */
function ebmlDocType(buf) {
  if (buf.length < 8 || buf[0] !== 0x1a || buf[1] !== 0x45 || buf[2] !== 0xdf || buf[3] !== 0xa3) return ''
  const headerSize = ebmlVint(buf, 4, false)
  if (!headerSize) return ''
  const start = 4 + headerSize.len
  // Walk only inside the declared EBML header; an unknown size (all ones) or
  // one that runs past the upload is clamped to the bytes we have.
  const end = headerSize.value > 0 ? Math.min(buf.length, start + headerSize.value) : buf.length
  for (let at = start; at + 2 < end; at += 1) {
    if (buf[at] !== 0x42 || buf[at + 1] !== 0x82) continue
    const docSize = ebmlVint(buf, at + 2, false)
    if (!docSize || docSize.value === 0 || docSize.value > 32) return ''
    const from = at + 2 + docSize.len
    if (from + docSize.value > buf.length) return ''
    return ascii(buf, from, from + docSize.value)
      .replace(/\0+$/, '')
      .trim()
      .toLowerCase()
  }
  return ''
}

/** Detect the real media type from magic bytes. Returns '' when unknown. */
export function sniffMime(buf) {
  if (!buf || buf.length < 12) return ''
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (
    buf[0] === 0x89 &&
    ascii(buf, 1, 4) === 'PNG' &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (ascii(buf, 0, 4) === 'RIFF' && ascii(buf, 8, 12) === 'WEBP') return 'image/webp'
  if (ebmlDocType(buf) === 'webm') return 'video/webm'

  const brand = ftypBrand(buf)
  if (brand) {
    // ISO BMFF family: look at the major brand and the compatible brands list.
    const boxSize = Math.min(buf.length, buf.readUInt32BE(0) || buf.length, 64)
    const brands = ascii(buf, 8, Math.max(12, boxSize)).toLowerCase()
    if (/avif|avis/.test(brands)) return 'image/avif'
    if (NON_MP4_BRAND.test(brand)) return ''
    if (MP4_BRAND.test(brand)) return 'video/mp4'
    // Some MP4 writers use a less common major brand and list mp4/m4v among
    // the compatible brands; those are still MP4.
    if (/mp4|m4v/.test(brands)) return 'video/mp4'
  }
  return ''
}

export function kindForMime(mime) {
  return ALLOWED_TYPES[mime]?.kind || ''
}

/** Pixel dimensions for the formats that can be read without a decoder; null otherwise. */
export function readDimensions(buf, mime) {
  try {
    if (mime === 'image/png' && buf.length >= 24) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
    }
    if (mime === 'image/webp' && buf.length >= 30) {
      const chunk = ascii(buf, 12, 16)
      if (chunk === 'VP8X') {
        const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16))
        const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16))
        return { width, height }
      }
      if (chunk === 'VP8 ') {
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
      }
      if (chunk === 'VP8L' && buf[20] === 0x2f) {
        const bits = buf.readUInt32LE(21)
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
      }
    }
    if (mime === 'image/jpeg') {
      let offset = 2
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1
          continue
        }
        const marker = buf[offset + 1]
        if (marker === 0xff) {
          offset += 1
          continue
        }
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2
          continue
        }
        const length = buf.readUInt16BE(offset + 2)
        const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
        if (isSof && length >= 7) {
          return { width: buf.readUInt16BE(offset + 7), height: buf.readUInt16BE(offset + 5) }
        }
        if (length < 2) break
        offset += 2 + length
      }
    }
  } catch {
    return null
  }
  return null
}

/**
 * Validate an uploaded file against its declared type and the allowed kind.
 * Returns { ok: true, mime, ext, kind, width, height } or { ok: false, error }.
 */
export function validateUpload({ bytes, declaredType = '', allowedKinds = ['photo', 'video'] }) {
  if (!bytes || !bytes.length) return { ok: false, status: 400, error: 'The uploaded file is empty.' }
  if (bytes.length > MAX_UPLOAD_BYTES) {
    return { ok: false, status: 413, error: 'Files must be 4 MB or smaller. Compress the file and try again.' }
  }
  const mime = sniffMime(bytes)
  if (!mime) {
    return {
      ok: false,
      status: 415,
      error: 'Unsupported file. Upload an AVIF, WebP, JPEG or PNG image, or an MP4 or WebM video.',
    }
  }
  const meta = ALLOWED_TYPES[mime]
  if (!allowedKinds.includes(meta.kind)) {
    return { ok: false, status: 415, error: `This library slot only accepts ${allowedKinds.join(' or ')} files.` }
  }
  const declared = String(declaredType || '')
    .split(';')[0]
    .trim()
    .toLowerCase()
  // image/jpg is a common non-standard alias; accept it for JPEG only.
  const normalised = declared === 'image/jpg' ? 'image/jpeg' : declared
  if (normalised && normalised !== 'application/octet-stream' && normalised !== mime) {
    return {
      ok: false,
      status: 415,
      error: `The file content (${mime}) does not match the declared type (${declared}).`,
    }
  }
  const dims = meta.kind === 'photo' ? readDimensions(bytes, mime) : null
  const width = dims && dims.width > 0 && dims.width < 20000 ? dims.width : null
  const height = dims && dims.height > 0 && dims.height < 20000 ? dims.height : null
  return { ok: true, mime, ext: meta.ext, kind: meta.kind, width, height }
}

/** Safe file name fragment for storage paths. */
export function safeName(value, fallback = 'file') {
  const base = String(value || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return base || fallback
}
