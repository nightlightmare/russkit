// The requisites page (the site root): each field is validated on its own as the visitor types,
// with its status line, the valid value and the matching developer snippet. Nothing is written
// to the URL or to storage: requisites stay in the inputs (ADR 0025).
import { messages } from 'russkit/requisites'
import { updateDevGroup } from './devblock'
import { byId } from './dom'
import { t } from './main'
import {
  type FieldId,
  type GroupId,
  GROUPS,
  FIELDS,
  fieldView,
  groupCalls,
  statusText,
} from './requisites-view'
import { catalogue } from './snippets'

// Russian pages show the library's `messages`; English pages embed their own texts (Q20).
const texts = { ...t.requisites!, errors: t.errors ?? messages }
const input = (field: FieldId): HTMLInputElement => byId<HTMLInputElement>(`${field}-input`)

/** Fields that have lost focus with a value in them: their errors show before full length. */
const blurred = new Set<FieldId>()

function renderField(field: FieldId, values: Readonly<Record<FieldId, string>>): void {
  const view = fieldView(field, values[field], { blurred: blurred.has(field), bik: values.bik })
  const status = byId(`${field}-status`)
  const text = statusText(field, view, texts)
  // Rewriting the same text would make some screen readers announce it again.
  if (status.textContent !== text) status.textContent = text
  status.classList.toggle('problem', view.state === 'invalid')
  status.classList.toggle('ok', view.state === 'valid')
  if (view.state === 'invalid') input(field).setAttribute('aria-invalid', 'true')
  else input(field).removeAttribute('aria-invalid')
  byId(`${field}-box`).hidden = view.state !== 'valid'
  byId(`${field}-value`).textContent = view.state === 'valid' ? view.value : ''
}

function renderGroup(group: GroupId): void {
  const values = Object.fromEntries(FIELDS.map((field) => [field, input(field).value])) as Record<
    FieldId,
    string
  >
  for (const field of GROUPS[group]) renderField(field, values)
  updateDevGroup(
    `dev-${group}`,
    groupCalls(group, values).map(({ id, call }) => ({ entry: catalogue[id], call })),
  )
}

for (const [group, fields] of Object.entries(GROUPS) as [GroupId, readonly FieldId[]][]) {
  for (const field of fields) {
    const control = input(field)
    control.addEventListener('input', () => {
      if (!control.value.trim()) blurred.delete(field)
      renderGroup(group)
    })
    control.addEventListener('blur', () => {
      if (control.value.trim() && !blurred.has(field)) {
        blurred.add(field)
        renderGroup(group)
      }
    })
  }
  // A browser may restore typed values on reload or back navigation.
  renderGroup(group)
}
