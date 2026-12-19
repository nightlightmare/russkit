// The amount-in-words page: reads the controls (or a shared hash), calls amountInWords or
// amountWithVat, and shows the result and the matching developer snippet.
import { type AmountOptions, amountInWords, amountWithVat } from 'russkit/words'
import { updateDevBlock } from './devblock'
import { byId, readControls, readHash, showResult, writeControls, writeHash } from './dom'
import { t } from './main'
import { catalogue } from './snippets'
import { AMOUNT_DEFAULTS, amountCall, amountProblem, amountState } from './view'

const IDS = Object.keys(AMOUNT_DEFAULTS)
const field = byId<HTMLInputElement>('amount')
const result = byId('result')
const vat = byId<HTMLSelectElement>('vat')

function render(): void {
  const state = amountState(readControls(IDS))
  // «Included / added» means nothing without a rate.
  vat.disabled = !state.rate || state.rate === 'null'
  writeHash({ ...state }, { ...AMOUNT_DEFAULTS })
  const { id, call } = amountCall(state)
  updateDevBlock([{ entry: catalogue[id], call }])
  try {
    const text =
      id === 'amountWithVat'
        ? amountWithVat(state.amount, {
            ...(call.options as AmountOptions),
            rate: state.rate === 'null' ? null : state.rate,
          })
        : amountInWords(state.amount, call.options as AmountOptions)
    showResult(result, field, { ok: true, text })
  } catch (error) {
    const problem = amountProblem(state.amount, error)
    // An empty field is not an error yet: the message only asks for an amount.
    showResult(result, field, { ok: problem === 'empty', text: t.amount![problem] })
  }
}

writeControls(amountState(readHash()))
for (const id of IDS) byId(id).addEventListener('input', render)
render()
