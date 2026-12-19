// Declarative form engine for the CMS. A view describes its content as a tree
// of field descriptors; the builders below mutate a local draft object and call
// `onChange()` after every edit so the view can track unsaved changes.
//
// Field descriptors (all accept label / hint / wide):
//   text | textarea | url | email | number
//   checkbox | select | heading (text parts) | lines | paragraphs
//   pairs (value/label rows) | media (one media key) | mediaList (keys)
//   object (nested fields) | list (repeatable cards of fields) | group | note
import { h, clear, clone } from './dom.js'

let uid = 0
const nextId = () => `f${++uid}`

// Keys may be dotted paths ("form.fields.name.label") into nested objects.
function getIn(obj, path) {
  let cur = obj
  for (const part of String(path).split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    cur = cur[part]
  }
  return cur
}

function setIn(obj, path, value) {
  const parts = String(path).split('.')
  let cur = obj
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i]
    if (!cur[part] || typeof cur[part] !== 'object' || Array.isArray(cur[part])) cur[part] = {}
    cur = cur[part]
  }
  cur[parts[parts.length - 1]] = value
}

function unsetIn(obj, path) {
  const parts = String(path).split('.')
  let cur = obj
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur = cur?.[parts[i]]
    if (cur === null || cur === undefined || typeof cur !== 'object') return
  }
  delete cur[parts[parts.length - 1]]
}

// The container (array or object) stored at `path`, created on first use.
// A stored value of the wrong shape (for example `{}` where a list lives, or a
// list where an object lives) is replaced so the field always edits the shape
// the server expects instead of failing while rendering.
function container(obj, path, make) {
  const fresh = make()
  let value = getIn(obj, path)
  if (
    value === null ||
    value === undefined ||
    typeof value !== 'object' ||
    Array.isArray(value) !== Array.isArray(fresh)
  ) {
    value = fresh
    setIn(obj, path, value)
  }
  return value
}

const move = (arr, from, to) => {
  if (to < 0 || to >= arr.length) return
  const [item] = arr.splice(from, 1)
  arr.splice(to, 0, item)
}

function fieldWrap(label, control, { hint = '', error = '', id = '', required = false } = {}) {
  const wrap = h('div', { class: 'field' })
  if (label) {
    wrap.appendChild(
      h(
        'label',
        { class: 'field__label', for: id || null },
        label,
        required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null,
      ),
    )
  }
  wrap.appendChild(control)
  if (error) wrap.appendChild(h('p', { class: 'field__error' }, error))
  if (hint) wrap.appendChild(h('p', { class: 'field__hint' }, hint))
  return wrap
}

function smallBtn(label, title, onClick, { disabled = false, danger = false } = {}) {
  return h(
    'button',
    {
      type: 'button',
      class: `btn btn--icon${danger ? ' btn--danger' : ''}`,
      title,
      'aria-label': title,
      disabled,
      onclick: onClick,
    },
    label,
  )
}

// ---------------------------------------------------------------- scalars --

function textField(f, obj, ctx, onChange) {
  const id = nextId()
  const multiline = f.type === 'textarea'
  const control = h(multiline ? 'textarea' : 'input', {
    id,
    class: `${multiline ? 'textarea' : 'input'}${f.rows >= 6 ? ' textarea--tall' : ''}${f.mono ? (multiline ? ' textarea--mono' : ' input--mono') : ''}`,
    type: multiline
      ? null
      : f.type === 'number'
        ? 'number'
        : f.type === 'email'
          ? 'email'
          : f.type === 'url'
            ? 'url'
            : 'text',
    rows: multiline ? f.rows || 3 : null,
    maxlength: f.max || null,
    placeholder: f.placeholder || '',
    autocomplete: 'off',
    spellcheck: f.type === 'url' || f.type === 'email' ? 'false' : null,
    value: getIn(obj, f.key) ?? (f.type === 'number' ? '' : ''),
  })
  const commit = () => {
    setIn(obj, f.key, f.type === 'number' ? Number(control.value) || 0 : control.value)
    onChange()
  }
  control.addEventListener('input', commit)
  control.addEventListener('change', commit)
  return fieldWrap(f.label, control, { hint: f.hint, id, required: f.required, error: f.error })
}

function checkboxField(f, obj, ctx, onChange) {
  const id = nextId()
  const input = h('input', { id, class: 'input', type: 'checkbox', checked: Boolean(getIn(obj, f.key)) })
  input.addEventListener('change', () => {
    setIn(obj, f.key, input.checked)
    onChange()
  })
  return fieldWrap(f.label, h('label', { class: 'check', for: id }, input, h('span', null, f.text || 'Enabled')), {
    hint: f.hint,
    error: f.error,
  })
}

function selectField(f, obj, ctx, onChange) {
  const id = nextId()
  const options = typeof f.options === 'function' ? f.options(ctx) : f.options || []
  // `unsetValue` is a UI-only option that removes the key from the draft
  // (used where the stored content treats a missing value as "none").
  const current = String(getIn(obj, f.key) ?? f.unsetValue ?? '')
  const select = h(
    'select',
    { id, class: 'select' },
    options.map((o) => h('option', { value: o.value, selected: current === String(o.value) }, o.label)),
  )
  if (!options.some((o) => String(o.value) === current)) {
    select.insertBefore(h('option', { value: current, selected: true }, current || '—'), select.firstChild)
  }
  select.addEventListener('change', () => {
    if (f.unsetValue && select.value === f.unsetValue) unsetIn(obj, f.key)
    else setIn(obj, f.key, select.value)
    onChange()
  })
  return fieldWrap(f.label, select, { hint: f.hint, id, error: f.error })
}

// ----------------------------------------------------------- text shapes --

// Rich heading parts: [{ text, hand?, em? }] — mirrors the allowlisted shape
// the templates render.
function headingField(f, obj, ctx, onChange) {
  const parts = container(obj, f.key, () => [])
  const list = h('div', { class: 'repeat' })
  const draw = () => {
    clear(list)
    parts.forEach((part, i) => {
      const input = h('input', {
        class: 'input',
        type: 'text',
        value: part.text || '',
        placeholder: 'Part text',
        'aria-label': `Part ${i + 1} text`,
      })
      input.addEventListener('input', () => {
        part.text = input.value
        onChange()
      })
      const toggle = (flag, label) => {
        const box = h('input', { class: 'input', type: 'checkbox', checked: Boolean(part[flag]) })
        box.addEventListener('change', () => {
          if (box.checked) part[flag] = true
          else delete part[flag]
          onChange()
        })
        return h('label', { class: 'check' }, box, label)
      }
      list.appendChild(
        h(
          'div',
          { class: 'part-row' },
          h('div', { class: 'part-row__text' }, input),
          toggle('hand', 'Handwritten'),
          toggle('em', 'Italic'),
          h(
            'div',
            { class: 'repeat__tools' },
            smallBtn(
              '↑',
              'Move part up',
              () => {
                move(parts, i, i - 1)
                draw()
                onChange()
              },
              { disabled: i === 0 },
            ),
            smallBtn(
              '↓',
              'Move part down',
              () => {
                move(parts, i, i + 1)
                draw()
                onChange()
              },
              { disabled: i === parts.length - 1 },
            ),
            smallBtn(
              '✕',
              'Remove part',
              () => {
                parts.splice(i, 1)
                draw()
                onChange()
              },
              { disabled: parts.length <= 1, danger: true },
            ),
          ),
        ),
      )
    })
  }
  draw()
  const add = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--small repeat-add',
      onclick: () => {
        parts.push({ text: '' })
        draw()
        onChange()
      },
    },
    '+ Add part',
  )
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field__label' }, f.label || 'Heading'),
    h('div', { class: 'stack' }, list, add),
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
    h('p', { class: 'field__hint' }, 'Tick “Handwritten” for script lettering and “Italic” for an emphasised word.'),
  )
}

// Array of plain strings: single-line inputs or textareas.
function linesField(f, obj, ctx, onChange) {
  const items = container(obj, f.key, () => [])
  const multiline = f.multiline
  const wrap = h('div', { class: 'repeat' })
  const draw = () => {
    clear(wrap)
    items.forEach((value, i) => {
      const control = h(multiline ? 'textarea' : 'input', {
        class: multiline ? 'textarea' : 'input',
        rows: multiline ? 3 : null,
        type: multiline ? null : 'text',
        value: value ?? '',
        'aria-label': `${f.itemLabel || 'Item'} ${i + 1}`,
        placeholder: f.placeholder || '',
      })
      control.addEventListener('input', () => {
        items[i] = control.value
        onChange()
      })
      wrap.appendChild(
        h(
          'div',
          { class: 'repeat__item' },
          h('span', { class: 'repeat__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
          control,
          h(
            'div',
            { class: 'repeat__tools' },
            smallBtn(
              '↑',
              'Move up',
              () => {
                move(items, i, i - 1)
                draw()
                onChange()
              },
              { disabled: i === 0 },
            ),
            smallBtn(
              '↓',
              'Move down',
              () => {
                move(items, i, i + 1)
                draw()
                onChange()
              },
              { disabled: i === items.length - 1 },
            ),
            smallBtn(
              '✕',
              'Remove',
              () => {
                items.splice(i, 1)
                draw()
                onChange()
              },
              { disabled: items.length <= (f.min ?? 1), danger: true },
            ),
          ),
        ),
      )
    })
  }
  draw()
  const atMax = f.max && items.length >= f.max
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field__label' }, f.label),
    wrap,
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--small repeat-add',
        disabled: Boolean(atMax),
        onclick: () => {
          items.push('')
          draw()
          onChange()
        },
      },
      f.addLabel || '+ Add',
    ),
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
  )
}

// Ordered list of slugs chosen from a dropdown (featured projects/services).
function slugListField(f, obj, ctx, onChange) {
  const items = container(obj, f.key, () => [])
  const wrap = h('div', { class: 'repeat' })
  const draw = () => {
    clear(wrap)
    const options = ctx.slugOptions(f.source || 'projects')
    items.forEach((value, i) => {
      const known = options.some((o) => o.value === value)
      const select = h(
        'select',
        { class: 'select', 'aria-label': `${f.itemLabel || 'Entry'} ${i + 1}` },
        value && !known ? h('option', { value, selected: true }, `${value} (not found)`) : null,
        !value ? h('option', { value: '', selected: true }, 'Choose…') : null,
        options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)),
      )
      select.addEventListener('change', () => {
        items[i] = select.value
        onChange()
      })
      wrap.appendChild(
        h(
          'div',
          { class: 'repeat__item' },
          h('span', { class: 'repeat__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
          select,
          h(
            'div',
            { class: 'repeat__tools' },
            smallBtn(
              '↑',
              'Move up',
              () => {
                move(items, i, i - 1)
                draw()
                onChange()
              },
              { disabled: i === 0 },
            ),
            smallBtn(
              '↓',
              'Move down',
              () => {
                move(items, i, i + 1)
                draw()
                onChange()
              },
              { disabled: i === items.length - 1 },
            ),
            smallBtn(
              '✕',
              'Remove',
              () => {
                items.splice(i, 1)
                draw()
                onChange()
              },
              { disabled: items.length <= (f.min ?? 1), danger: true },
            ),
          ),
        ),
      )
    })
  }
  draw()
  const used = new Set(items)
  const hasFree = (ctx.slugOptions(f.source || 'projects') || []).some((o) => !used.has(o.value))
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field__label' }, f.label),
    wrap,
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--small repeat-add',
        disabled: Boolean(f.max && items.length >= f.max) || !hasFree,
        onclick: () => {
          items.push('')
          draw()
          onChange()
        },
      },
      f.addLabel || '+ Add',
    ),
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
  )
}

// Rows of { value, label } (or [value, label] when f.tuple). Optional third
// `body` column for items that carry a short description.
function pairsField(f, obj, ctx, onChange) {
  const rows = container(obj, f.key, () => [])
  const tuple = f.tuple
  // Tuple rows are arrays ([value, label]); ordinary rows are objects with
  // named properties ({ value, label, body }). Slots map to names for the
  // latter so existing content loads into the right inputs.
  const SLOT_KEYS = ['value', 'label', 'body']
  const get = (row, slot) => (tuple ? row[slot] : row[SLOT_KEYS[slot]])
  const set = (row, slot, value) => {
    if (tuple) row[slot] = value
    else row[SLOT_KEYS[slot]] = value
  }
  const cols = f.body
    ? 'minmax(0, 0.7fr) minmax(0, 1fr) minmax(0, 1.3fr)'
    : f.valueWidth || f.labelWidth
      ? `${f.valueWidth || 'minmax(0,1fr)'} ${f.labelWidth || 'minmax(0,1fr)'}`
      : 'minmax(0, 1fr) minmax(0, 1.2fr)'
  const wrap = h('div', { class: 'repeat' })
  const draw = () => {
    clear(wrap)
    const head = h(
      'div',
      { class: 'repeat__item', style: null },
      h('span', { class: 'repeat__num' }),
      h(
        'div',
        { class: 'field__hint', style: `display:grid;grid-template-columns:${cols};gap:8px` },
        h('span', null, f.valueLabel || 'Value'),
        h('span', null, f.labelLabel || 'Label'),
        f.body ? h('span', null, f.bodyLabel || 'Supporting line') : null,
      ),
      h('span'),
    )
    wrap.appendChild(head)
    rows.forEach((row, i) => {
      const cell = (slot, aria, placeholder = '') => {
        const input = h('input', {
          class: 'input',
          type: 'text',
          value: get(row, slot) ?? '',
          'aria-label': `${aria} ${i + 1}`,
          placeholder,
          maxlength: 80,
        })
        input.addEventListener('input', () => {
          set(row, slot, input.value)
          onChange()
        })
        return input
      }
      const grid = h(
        'div',
        { class: 'stack', style: `display:grid;grid-template-columns:${cols};gap:8px` },
        cell(0, f.valueLabel || 'Value'),
        cell(1, f.labelLabel || 'Label'),
        f.body ? cell(2, f.bodyLabel || 'Supporting line') : null,
      )
      wrap.appendChild(
        h(
          'div',
          { class: 'repeat__item' },
          h('span', { class: 'repeat__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
          grid,
          h(
            'div',
            { class: 'repeat__tools' },
            smallBtn(
              '↑',
              'Move up',
              () => {
                move(rows, i, i - 1)
                draw()
                onChange()
              },
              { disabled: i === 0 },
            ),
            smallBtn(
              '↓',
              'Move down',
              () => {
                move(rows, i, i + 1)
                draw()
                onChange()
              },
              { disabled: i === rows.length - 1 },
            ),
            smallBtn(
              '✕',
              'Remove',
              () => {
                rows.splice(i, 1)
                draw()
                onChange()
              },
              { disabled: rows.length <= (f.min ?? 1), danger: true },
            ),
          ),
        ),
      )
    })
  }
  draw()
  return h(
    'div',
    { class: 'field' },
    f.label ? h('span', { class: 'field__label' }, f.label) : null,
    wrap,
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--small repeat-add',
        disabled: Boolean(f.max && rows.length >= f.max),
        onclick: () => {
          rows.push(tuple ? ['', ''] : { value: '', label: '', ...(f.body ? { body: '' } : {}) })
          draw()
          onChange()
        },
      },
      f.addLabel || '+ Add row',
    ),
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
  )
}

// ---------------------------------------------------------------- media --

function MediaControl(f, obj, ctx, onChange) {
  const wrap = h('div', { class: 'picker' })
  const draw = () => {
    clear(wrap)
    const key = getIn(obj, f.key) || ''
    const asset = key ? ctx.asset(key) : null
    const kind = f.kind || 'photo' // 'photo' | 'video' | 'poster'
    const current = h('div', { class: 'picker__current' })
    if (key && !asset) {
      current.appendChild(
        h(
          'div',
          { class: 'picker__meta' },
          h('span', { class: 'picker__key' }, key),
          h('span', { class: 'picker__alt' }, 'Missing from the media library — choose another file.'),
        ),
      )
    } else if (asset) {
      const isVideo = asset.kind === 'video'
      const thumb = h('div', {
        class: `picker__thumb${isVideo ? ' picker__thumb--video' : ''}`,
        style: isVideo ? null : `background-image:url("${ctx.assetPreview(asset)}")`,
      })
      current.appendChild(thumb)
      current.appendChild(
        h(
          'div',
          { class: 'picker__meta' },
          h('span', { class: 'picker__key' }, asset.key),
          h(
            'span',
            { class: 'picker__alt', title: asset.alt || '' },
            asset.alt || asset.meta?.label || 'No description yet',
          ),
        ),
      )
    } else {
      current.appendChild(
        h('div', { class: 'picker__meta' }, h('span', { class: 'picker__alt' }, f.emptyText || 'Nothing chosen yet.')),
      )
    }
    current.appendChild(
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn--small',
            onclick: async () => {
              const picked = await ctx.pickMedia({ kind, current: key, title: f.label || 'Choose media' })
              if (picked === null) return
              setIn(obj, f.key, picked)
              draw()
              onChange()
            },
          },
          key ? 'Replace' : 'Choose',
        ),
        key
          ? h(
              'button',
              {
                type: 'button',
                class: 'btn btn--small btn--ghost',
                onclick: () => {
                  setIn(obj, f.key, '')
                  draw()
                  onChange()
                },
              },
              'Clear',
            )
          : null,
      ),
    )
    wrap.appendChild(current)
    if (key && !asset) wrap.appendChild(h('p', { class: 'picker__empty' }, `“${key}” is not in the media library.`))
  }
  draw()
  return wrap
}

function mediaField(f, obj, ctx, onChange) {
  const control = MediaControl(f, obj, ctx, onChange)
  return fieldWrap(f.label, control, { hint: f.hint, error: f.error })
}

// Ordered list of media keys (hero strips, galleries).
function mediaListField(f, obj, ctx, onChange) {
  const keys = container(obj, f.key, () => [])
  const wrap = h('div', { class: 'stack' })
  const draw = () => {
    clear(wrap)
    keys.forEach((key, i) => {
      const holder = { k: key }
      const proxy = {}
      Object.defineProperty(proxy, 'k', {
        get: () => holder.k,
        set: (v) => {
          holder.k = v
          keys[i] = v
        },
      })
      const control = MediaControl({ key: 'k', kind: f.kind || 'photo' }, proxy, ctx, () => {
        onChange()
        draw()
      })
      wrap.appendChild(
        h(
          'div',
          { class: 'entry-card' },
          h(
            'div',
            { class: 'entry-card__head' },
            h('span', { class: 'repeat__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
            // Keep the control's own spacer column from shifting the header.
            h('span', { class: 'entry-card__title' }, ''),
            smallBtn(
              '↑',
              'Move earlier',
              () => {
                move(keys, i, i - 1)
                draw()
                onChange()
              },
              { disabled: i === 0 },
            ),
            smallBtn(
              '↓',
              'Move later',
              () => {
                move(keys, i, i + 1)
                draw()
                onChange()
              },
              { disabled: i === keys.length - 1 },
            ),
            smallBtn(
              '✕',
              'Remove',
              () => {
                keys.splice(i, 1)
                draw()
                onChange()
              },
              { disabled: keys.length <= (f.min ?? 1), danger: true },
            ),
          ),
          control,
        ),
      )
    })
  }
  draw()
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field__label' }, f.label),
    wrap,
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--small repeat-add',
        disabled: Boolean(f.max && keys.length >= f.max),
        onclick: async () => {
          // Adding the same image again is allowed by the content model; just
          // avoid accidental duplicates by checking the last pick.
          const picked = await ctx.pickMedia({
            kind: f.kind || 'photo',
            current: '',
            title: `Add to ${f.label || 'list'}`,
          })
          if (!picked) return
          keys.push(picked)
          draw()
          onChange()
        },
      },
      f.addLabel || '+ Add image',
    ),
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
  )
}

// ------------------------------------------------------------- composites --

function objectField(f, obj, ctx, onChange) {
  const target = container(obj, f.key, () => ({}))
  const node = renderFields({ fields: f.fields, target, ctx, onChange })
  if (f.flat) return node
  return h(
    'div',
    { class: 'stack' },
    f.label ? h('h4', { class: 'field__label' }, f.label) : null,
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
    node,
  )
}

function listField(f, obj, ctx, onChange) {
  const items = container(obj, f.key, () => [])
  const wrap = h('div', { class: 'stack' })
  const draw = () => {
    clear(wrap)
    items.forEach((item, i) => {
      const head = h(
        'div',
        { class: 'entry-card__head' },
        h('span', { class: 'repeat__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
        h(
          'span',
          { class: 'entry-card__title' },
          (f.itemTitle ? f.itemTitle(item, i) : `${f.itemName || 'Item'} ${i + 1}`) ||
            `${f.itemName || 'Item'} ${i + 1}`,
        ),
        smallBtn(
          '↑',
          'Move up',
          () => {
            move(items, i, i - 1)
            draw()
            onChange()
          },
          { disabled: i === 0 },
        ),
        smallBtn(
          '↓',
          'Move down',
          () => {
            move(items, i, i + 1)
            draw()
            onChange()
          },
          { disabled: i === items.length - 1 },
        ),
        smallBtn(
          '✕',
          'Remove',
          () => {
            items.splice(i, 1)
            draw()
            onChange()
          },
          { disabled: items.length <= (f.min ?? 1), danger: true },
        ),
      )
      const body = renderFields({
        fields: f.fields,
        target: item,
        ctx,
        onChange: () => {
          // Keep the card title in step with the name field as the user types.
          if (f.itemTitle) {
            const t = head.querySelector('.entry-card__title')
            if (t) t.textContent = f.itemTitle(item, i) || `${f.itemName || 'Item'} ${i + 1}`
          }
          onChange()
        },
      })
      wrap.appendChild(h('div', { class: 'entry-card' }, head, body))
    })
    wrap.appendChild(
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn--small repeat-add',
          disabled: Boolean(f.max && items.length >= f.max),
          onclick: () => {
            items.push(f.newItem ? f.newItem() : {})
            draw()
            onChange()
          },
        },
        f.addLabel || `+ Add ${f.itemName || 'item'}`,
      ),
    )
  }
  draw()
  return h(
    'div',
    { class: 'field' },
    f.label ? h('span', { class: 'field__label' }, f.label) : null,
    wrap,
    f.hint ? h('p', { class: 'field__hint' }, f.hint) : null,
  )
}

function groupField(f, obj, ctx, onChange) {
  // `f.prefix` lets a whole group address keys inside a nested object, so an
  // entry's content fields can edit `row.data.*` while the card header edits
  // the row's own `slug` and `status`.
  const inner = renderFields({ fields: f.fields, target: obj, ctx, onChange, prefix: f.prefix || '' })
  if (f.plain) return inner
  return h(
    'section',
    { class: 'card' },
    h(
      'div',
      { class: 'card__head' },
      h('h3', { class: 'card__title' }, f.label),
      f.hint ? h('p', { class: 'card__hint' }, f.hint) : null,
    ),
    inner,
  )
}

function noteField(f) {
  return h('div', { class: `notice${f.tone ? ` notice--${f.tone}` : ''}` }, h('div', { class: 'pre' }, f.text))
}

function groupFields(fields) {
  // Fields flagged `half: true` sit two per row; everything else is full width.
  const out = []
  let pair = null
  const flush = () => {
    if (pair) {
      out.push(h('div', { class: 'grid grid--2' }, pair))
      pair = null
    }
  }
  for (const node of fields) {
    if (!node) continue
    if (node.dataset && node.dataset.half === '1') {
      if (!pair) pair = []
      pair.push(node)
      if (pair.length === 2) flush()
    } else {
      flush()
      out.push(node)
    }
  }
  flush()
  return out
}

/**
 * Render descriptors into a fragment bound to `target`.
 * `onChange` is called after every mutation of the draft. `prefix` is prepended
 * to the top-level field keys (dotted path), e.g. "data".
 */
export function renderFields({ fields, target, ctx, onChange, prefix = '' }) {
  const frag = document.createDocumentFragment()
  const nodes = []
  for (const raw of fields) {
    const f = prefix && raw.key ? { ...raw, key: `${prefix}.${raw.key}` } : raw
    let node
    switch (f.type) {
      case 'text':
      case 'textarea':
      case 'url':
      case 'email':
      case 'number':
        node = textField(f, target, ctx, onChange)
        break
      case 'checkbox':
        node = checkboxField(f, target, ctx, onChange)
        break
      case 'select':
        node = selectField(f, target, ctx, onChange)
        break
      case 'heading':
        node = headingField(f, target, ctx, onChange)
        break
      case 'lines':
        node = linesField(f, target, ctx, onChange)
        break
      case 'pairs':
        node = pairsField(f, target, ctx, onChange)
        break
      case 'slugList':
        node = slugListField(f, target, ctx, onChange)
        break
      case 'media':
        node = mediaField(f, target, ctx, onChange)
        break
      case 'mediaList':
        node = mediaListField(f, target, ctx, onChange)
        break
      case 'object':
        node = objectField(f, target, ctx, onChange)
        break
      case 'list':
        node = listField(f, target, ctx, onChange)
        break
      case 'group':
        node = groupField(f, target, ctx, onChange)
        break
      case 'note':
        node = noteField(f)
        break
      default:
        node = h('p', { class: 'field__error' }, `Unknown field type "${f.type}".`)
    }
    if (!node) continue
    if (f.half) {
      if (node.dataset) node.dataset.half = '1'
      else {
        const wrap = h('div', { dataset: { half: '1' } })
        wrap.appendChild(node)
        node = wrap
      }
    }
    nodes.push(node)
  }
  for (const n of groupFields(nodes)) frag.appendChild(n)
  return frag
}

/** Deep clone helper re-exported so views only import from one module. */
export { clone }
