// The plurals page: reads the number and the three forms (or a shared hash), shows pluralize with
// and without `format` and plural, and the matching developer snippet. A preset fills the forms.
import { type Units, units } from 'russkit/plural'
import { updateDevGroup } from './devblock'
import { byId, readControls, readHash, writeControls, writeHash } from './dom'
import { t } from './main'
import {
  PLURAL_DEFAULTS,
  formsOf,
  parseNumber,
  pluralResults,
  pluralState,
  pluralUses,
  presetOf,
} from './plural-view'

const IDS = Object.keys(PLURAL_DEFAULTS)
const OUTPUTS = ['out-pluralize', 'out-format', 'out-plural'].map((id) => byId(id))
const field = byId<HTMLInputElement>('n')
const preset = byId<HTMLSelectElement>('preset')
const problem = byId('problem')

function render(): void {
  const state = pluralState(readControls(IDS))
  writeHash({ ...state }, { ...PLURAL_DEFAULTS })
  const forms = formsOf(state)
  preset.value = presetOf(forms)
  const n = parseNumber(state.n)
  if (typeof n !== 'number') {
    // An empty field is not an error yet: the message only asks for a number.
    problem.textContent = t.plural![n === '' ? 'empty' : 'invalid']
    if (n === null) field.setAttribute('aria-invalid', 'true')
    else field.removeAttribute('aria-invalid')
    for (const output of OUTPUTS) output.textContent = '—'
    return
  }
  problem.textContent = ''
  field.removeAttribute('aria-invalid')
  for (const [i, text] of pluralResults(n, forms).entries()) OUTPUTS[i]!.textContent = text
  updateDevGroup('code', pluralUses(n, forms))
}

preset.addEventListener('change', () => {
  const forms = units[preset.value as keyof Units]
  if (forms) writeControls({ one: forms[0], few: forms[1], many: forms[2] })
  render()
})
writeControls(pluralState(readHash()))
for (const id of IDS) byId(id).addEventListener('input', render)
render()
