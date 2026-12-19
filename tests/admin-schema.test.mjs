// The CMS editor schemas describe fields by dotted path into a content document
// (e.g. "hero.heading.before", "navigation.links"). If a path drifts from the
// content shape the editor silently shows empty inputs, so every key in every
// schema is checked against the seeded content here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { demoSeed } from './helpers/fixtures.mjs'
import {
  PAGE_ORDER,
  PAGE_VIEWS,
  PROJECT_FIELDS,
  SERVICE_FIELDS,
  SETTINGS_FIELDS,
  SETTINGS_SECTIONS,
} from '../public/admin/js/schema.js'

const has = (doc, path) => {
  let cur = doc
  for (const part of String(path).split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return false
    cur = cur[part]
  }
  return cur !== undefined
}

// Keys that name a value inside the document. `list` fields own an array in the
// document themselves, but their nested `fields` describe one item and are
// checked only through the list key.
function documentKeys(descriptors, out = []) {
  for (const f of descriptors || []) {
    if (!f || f.type === 'note') continue
    if (f.type === 'group') {
      documentKeys(f.fields, out)
    } else if (f.type === 'list') {
      if (f.key) out.push({ key: f.key, type: 'list' })
    } else if (f.key) {
      out.push({ key: f.key, type: f.type })
    }
  }
  return out
}

const missing = (descriptors, doc) =>
  documentKeys(descriptors)
    .filter(({ key }) => !has(doc, key))
    .map(({ key }) => key)

test('every page editor field path exists in the seeded page content', () => {
  const seed = demoSeed()
  for (const page of PAGE_ORDER) {
    const row = seed.pages.find((p) => p.page === page)
    assert.ok(row, `seed has a row for page "${page}"`)
    const absent = missing(PAGE_VIEWS[page].fields(), row.data)
    assert.deepEqual(absent, [], `page "${page}" fields missing from content: ${absent.join(', ')}`)
  }
})

test('every site settings editor field path exists in the seeded settings', () => {
  const settings = demoSeed().siteSettings.data
  const groups = [...SETTINGS_FIELDS, ...SETTINGS_SECTIONS]
  for (const group of groups) {
    const absent = missing(group.fields, settings)
    assert.deepEqual(absent, [], `settings group "${group.label}" fields missing from content: ${absent.join(', ')}`)
  }
})

test('project and service editor fields exist in every seeded entry', () => {
  const seed = demoSeed()
  for (const [kind, fields, rows] of [
    ['project', PROJECT_FIELDS, seed.projects],
    ['service', SERVICE_FIELDS, seed.services],
  ]) {
    for (const row of rows) {
      const absent = missing(fields, row.data)
      assert.deepEqual(absent, [], `${kind} "${row.slug}" fields missing from content: ${absent.join(', ')}`)
    }
  }
})
