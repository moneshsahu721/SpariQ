import { useState } from 'react'
import { canRequest, classification } from './catalog'
import { firms, free, normalized, stock, type Part, type Lot } from './model'
import { Empty, freshness, Identity, Modal, Notice, Tag, useApp } from './shared'
import { Photo } from './intake'
export function MatchTag({ required, l }: { required: Part; l: Lot }) {
  const label = classification(required, l)
  return (
    <Tag
      tone={
        label === 'Exact specification match' ? 'green' : label === 'Specification mismatch' ? 'red' : 'amber'
      }
    >
      {label}
    </Tag>
  )
}
export function Inspector({
  lot,
  required: initial,
  qty,
  urgency,
}: {
  lot: number
  required: Part
  qty: number
  urgency: string
}) {
  const { data, modal, offline, now, page } = useApp()
  const [specs, setSpecs] = useState(initial.specs ?? '')
  const required = { ...initial, specs }
  const l = stock(data, lot)
  if (!l)
    return (
      <Modal title="Listing unavailable">
        <Empty>Return to search.</Empty>
      </Modal>
    )
  const allowed = canRequest(required, l) && free(data, l) >= qty
  return (
    <Modal title="Compatibility inspector">
      <div className="form-body stack">
        {page === 'Dashboard' && (
          <button className="link" onClick={() => modal({ kind: 'tools', section: 'Search' })}>
            Back to search
          </button>
        )}
        <Identity part={l} sub={' · ' + firms[l.owner].name} />
        <label>
          Required specifications
          <input
            value={specs}
            onChange={(e) => setSpecs(e.target.value)}
            placeholder="Enter the machine requirement"
          />
        </label>
        <div aria-live="polite">
          <MatchTag required={required} l={l} />
        </div>
        <table className="comparison">
          <thead>
            <tr>
              <th>Field</th>
              <th>Required</th>
              <th>Listed</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Manufacturer', required.make, l.make],
              ['Part number', required.code, l.code],
              ['Specifications', required.specs, l.specs],
              ['Category', required.category, l.category],
              ['Quantity', String(qty), String(free(data, l))],
            ].map(([title, a, b]) => (
              <tr key={title}>
                <th scope="row">{title}</th>
                <td>{a || 'Unknown'}</td>
                <td>
                  {b || 'Unknown'}
                  {a && b && title !== 'Quantity' && normalized(a) !== normalized(b) && (
                    <small className="danger">Different</small>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <small>
          {l.condition} · {freshness(l, now)} · {firms[l.owner].site}
        </small>
        <Photo part={l} />
        <Notice tone={allowed ? '' : 'red'}>
          {allowed
            ? 'Supplier confirmation required. Check the full listed identifier and specifications before submitting. Missing fields will be proposed from the listing for your review.'
            : 'This listing needs further technical review or stock. Raise a general SOS to continue sourcing.'}
        </Notice>
      </div>
      <div className="modal-foot">
        <button
          className="link"
          onClick={() => modal({ kind: 'sos', prefill: { ...required, qty, urgency } })}
        >
          General SOS
        </button>
        <button
          className="btn"
          disabled={!allowed}
          onClick={() =>
            modal({
              kind: 'sos',
              prefill: {
                name: l.name,
                category: l.category,
                unit: l.unit,
                code: l.code,
                make: l.make,
                specs: l.specs,
                qty,
                urgency,
                target: l.id,
              },
            })
          }
        >
          {offline ? 'Prepare draft' : 'Request confirmation'}
        </button>
      </div>
    </Modal>
  )
}
