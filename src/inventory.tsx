import { useState } from 'react'
import { FileUp, Pencil } from 'lucide-react'
import { addLot, conditions, firms, free, normalized, reserved, stock, updateStock, type Lot } from './model'
import { csvTemplate, parseInventory } from './csv'
import { Options, Photo } from './intake'
import { Empty, Modal, Notice, partNo, stamp, freshness, useApp } from './shared'

export function ImportCSV() {
  const { supplier, data, modal, edit, toast, offline } = useApp()
  const [rows, setRows] = useState<ReturnType<typeof parseInventory>>([])
  const [error, setError] = useState('')
  const exists = (lots: Lot[], l: Lot) =>
    lots.some((other) => other.owner === supplier && normalized(partNo(l)) === normalized(partNo(other)))
  const entries = rows.map((r) => ({
    ...r,
    issues: exists(data.lots, r.lot) ? [...r.issues, 'Already listed'] : r.issues,
  }))
  return (
    <Modal title="Import inventory">
      <div className="form-body stack">
        <p>
          Upload up to 500 rows for {firms[supplier].name}. Review all values before importing. New records
          start unchecked.
        </p>
        <a
          className="link"
          download="sparesetu-template.csv"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvTemplate)}
        >
          Download CSV template
        </a>
        <label>
          CSV file
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={async (e) => {
              setRows([])
              setError('')
              try {
                const f = e.target.files?.[0]
                if (!f) return
                if (f.size > 512000) throw Error('Choose a CSV up to 500 KB.')
                setRows(parseInventory(await f.text(), supplier))
              } catch (e) {
                setError((e as Error).message)
              }
            }}
          />
        </label>
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        {entries.map(({ row, lot: l, issues }) => (
          <div key={row} className="csv-line">
            <strong>
              Row {row} · {l.name} · {partNo(l)}
            </strong>
            <small>
              {l.category} · {l.specs} · {l.count} {l.unit} · {l.floor} protected · {l.condition}
            </small>
            {issues.length > 0 && <small className="danger">{issues.join(' · ')}</small>}
          </div>
        ))}
      </div>
      <div className="modal-foot">
        <button className="link" onClick={() => modal(null)}>
          Cancel
        </button>
        <button
          className="btn"
          disabled={offline || !entries.length || entries.some((r) => r.issues.length)}
          onClick={() =>
            edit(
              (s, n) => {
                for (const r of entries) {
                  if (exists(s.lots, r.lot)) throw Error('Inventory changed. Review duplicates.')
                  addLot(s, r.lot, n)
                }
              },
              () => {
                modal(null)
                toast('Imported ' + entries.length + ' listings')
              },
            )
          }
        >
          Import {entries.length} rows
        </button>
      </div>
    </Modal>
  )
}
export function EditLot({ id }: { id: number }) {
  const { data, modal, edit, toast, offline } = useApp()
  const l = stock(data, id)
  if (!l)
    return (
      <Modal title="Inventory">
        <Empty>Listing unavailable</Empty>
      </Modal>
    )
  return (
    <Modal title="Edit inventory">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const value = (k: string) => String(f.get(k)).trim()
          void edit(
            (s, n) => {
              if (JSON.stringify(stock(s, id)) !== JSON.stringify(l))
                throw Error('Stock changed. Reopen the listing.')
              updateStock(
                s,
                {
                  ...l,
                  name: value('name'),
                  make: value('make'),
                  code: value('code'),
                  specs: value('specs'),
                  count: +value('count'),
                  floor: +value('floor'),
                  condition: value('condition'),
                },
                n,
                f.has('checked'),
              )
            },
            () => {
              modal(null)
              toast('Inventory updated')
            },
          )
        }}
      >
        <div className="form-body stack">
          <div className="form-grid">
            {(['name', 'code', 'make', 'specs', 'count', 'floor'] as const).map((k, i) => (
              <label key={k}>
                {
                  [
                    'Component name',
                    'Part number',
                    'Manufacturer',
                    'Technical specifications',
                    'On hand',
                    'Minimum kept',
                  ][i]
                }
                <input required name={k} type={i > 3 ? 'number' : 'text'} min={0} defaultValue={l[k]} />
              </label>
            ))}
            <label>
              Condition
              <select name="condition" defaultValue={l.condition}>
                <Options items={conditions} />
              </select>
            </label>
          </div>
          <Notice>{reserved(data, l)} reserved. Quantity or specification changes require new offers.</Notice>
          <label className="check">
            <input type="checkbox" name="checked" />I physically checked this stock and its specifications.
          </label>
        </div>
        <div className="modal-foot">
          <button type="button" className="link" onClick={() => modal(null)}>
            Cancel
          </button>
          <button disabled={offline} className="btn">
            Save inventory
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function Inventory() {
  const { supplier, data, now, modal, go } = useApp()
  const [query, set] = useState('')
  const lots = data.lots.filter(
    (l) =>
      l.owner === supplier && normalized([l.name, l.specs, partNo(l)].join(' ')).includes(normalized(query)),
  )
  return (
    <div className="stack">
      <div className="split">
        <h1>Inventory</h1>
        <div className="actions">
          <button className="btn secondary" onClick={() => modal({ kind: 'csv' })}>
            <FileUp />
            Import CSV
          </button>
          <button className="btn" onClick={() => go('Add spare part')}>
            Add spare part
          </button>
        </div>
      </div>
      <label>
        Search {firms[supplier].name}
        <input type="search" value={query} onChange={(e) => set(e.target.value)} />
      </label>
      <div className="card">
        <table className="inventory">
          <thead>
            <tr>
              {['Component', 'Specifications', 'Stock', 'Updated', 'Action'].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lots.map((l) => (
              <tr key={l.id}>
                <th scope="row">
                  {l.name}
                  <small>{partNo(l)}</small>
                  <Photo part={l} />
                </th>
                <td>
                  {l.specs || 'Unknown'}
                  <small>{l.condition}</small>
                </td>
                <td>
                  {free(data, l) > 0 ? free(data, l) + ' releasable' : 'Protected or unavailable'}
                  <small>
                    {l.count} {l.unit} on hand · {l.floor} kept
                  </small>
                </td>
                <td>
                  {freshness(l, now)}
                  <small>
                    {l.updated || l.checked ? stamp(Math.max(l.updated || 0, l.checked)) : 'Unknown'}
                  </small>
                </td>
                <td>
                  <button className="link" onClick={() => modal({ kind: 'editLot', lot: l.id })}>
                    <Pencil />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lots.length && <Empty>No inventory found.</Empty>}
      </div>
    </div>
  )
}
