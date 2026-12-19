import { useEffect, useState, type ChangeEvent } from 'react'
import { Camera, Plus, Siren, Trash2, WandSparkles, X } from 'lucide-react'
import {
  addLot,
  addTicket,
  categories,
  conditions,
  firms,
  hour,
  minute,
  transport,
  units,
  urgency,
  type Part,
  type Requirement,
} from './model'
import { firmOptions, localDate, Modal, Notice, useApp } from './shared'

function initial(buyer: number, supplier: number) {
  return {
    name: '',
    make: '',
    code: '',
    category: categories[0],
    unit: 'pcs',
    specs: '',
    machine: '',
    target: undefined as number | undefined,
    description: '',
    photo: '',
    owner: supplier,
    qty: '1',
    floor: '0',
    destination: firms[buyer].site,
    condition: conditions[0],
    need: localDate(Date.now() + hour),
    urgency: urgency[0],
    transport: transport[0],
  }
}
type Draft = ReturnType<typeof initial>
export function Options({ items }: { items: readonly string[] }) {
  return items.map((value) => <option key={value}>{value}</option>)
}
export function Photo({ part }: { part: Part }) {
  const [expanded, setExpanded] = useState(false)
  if (!part.photo) return null
  return (
    <div>
      <button type="button" className="link" onClick={() => setExpanded(!expanded)}>
        <Camera />
        {expanded ? 'Hide photo' : 'Review photo'}
      </button>
      {expanded && <img className="evidence" src={part.photo} alt="Label or ledger for manual review" />}
    </div>
  )
}
export function Intake({
  sos,
  prefill,
  inline = false,
}: {
  sos: boolean
  prefill?: Partial<Requirement>
  inline?: boolean
}) {
  const { buyer, supplier, offline, edit, view, switchSupplier, go, modal, setError, toast } = useApp()
  const key =
    'sparesetu:draft:' +
    (sos ? 'sos-' + buyer + (prefill?.target ? '-lot-' + prefill.target : prefill ? '-search' : '') : 'stock')
  const [restored, setRestored] = useState(!!localStorage.getItem(key))
  const [draft, setDraft] = useState<Draft>(() => {
    const defaults = initial(buyer, supplier)
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    return {
      ...defaults,
      ...saved,
      ...(prefill && !saved
        ? { ...prefill, qty: String(prefill.qty || 1), need: localDate(Date.now() + hour) }
        : {}),
    }
  })
  const [reading, setReading] = useState(false)
  useEffect(() => {
    if (prefill && !localStorage.getItem(key)) {
      try {
        localStorage.setItem(key, JSON.stringify(draft))
      } catch {
        setError('Browser storage full. Remove an unused draft.')
      }
    }
  }, [key, prefill])
  function change(patch: Partial<Draft>) {
    const next = { ...draft, ...patch }
    setDraft(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError('')
    } catch {
      setError('Draft could not be saved. Try a smaller photo.')
    }
  }
  function field(name: keyof Draft) {
    return {
      value: draft[name],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        change({ [name]: name === 'owner' ? Number(e.target.value) : e.target.value }),
    }
  }
  function photo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 900000 || !['image/jpeg', 'image/webp', 'image/png'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP photo up to 900 KB.')
      return
    }
    const reader = new FileReader()
    setReading(true)
    reader.onload = () => {
      change({ photo: String(reader.result) })
      setReading(false)
    }
    reader.onerror = () => {
      setError('Cannot read photo.')
      setReading(false)
    }
    reader.readAsDataURL(file)
  }
  function clear() {
    setDraft(initial(buyer, supplier))
    setRestored(false)
    localStorage.removeItem(key)
    setError('')
  }
  function submit() {
    const {
      name,
      category,
      code,
      make,
      unit,
      description,
      photo,
      owner,
      condition,
      destination,
      transport,
      urgency,
      need,
    } = draft
    const qty = Number(draft.qty)
    const part = {
      name: name.trim(),
      category,
      code: code.trim(),
      make: make.trim(),
      unit,
      description,
      photo,
      specs: draft.specs.trim(),
    }
    let id = 0
    void edit(
      (s, now) => {
        if (sos)
          id = addTicket(
            s,
            {
              ...part,
              machine: draft.machine,
              target: draft.target,
              qty,
              destination,
              transport,
              urgency,
              need: Date.parse(need),
            },
            buyer,
            now,
          )
        else
          addLot(
            s,
            { ...part, owner, condition, count: qty, floor: Number(draft.floor), checked: 0, id: 0 },
            now,
          )
      },
      () => {
        clear()
        modal(null)
        if (sos) view(id)
        else {
          switchSupplier(owner)
          if (inline) go('Inventory')
          else go('Supplier desk', 'Stock')
          toast('Stock added to ' + firms[owner].name)
        }
      },
    )
  }
  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="form-body stack">
        {offline && (
          <Notice>
            Offline · This local draft has not been sent. Reopen it and submit after reconnecting.
          </Notice>
        )}
        {draft.target && (
          <Notice>Request for a selected listing. Verify all required fields before sending.</Notice>
        )}
        <div className="split">
          <small>{restored ? 'Draft restored' : sos ? firms[buyer].name : 'Quick inventory entry'}</small>
          {sos && !prefill && (
            <button
              className="link"
              type="button"
              onClick={() =>
                change({
                  ...initial(buyer, supplier),
                  name: 'Deep groove ball bearing',
                  make: 'SKF',
                  code: '6205-2RS1/C3',
                  need: localDate(Date.now() + 90 * minute),
                })
              }
            >
              <WandSparkles />
              Use sample bearing
            </button>
          )}
        </div>
        {!sos && (
          <label>
            Stock owner<select {...field('owner')}>{firmOptions()}</select>
          </label>
        )}
        <div className="form-grid">
          <label>
            Part name
            <input required placeholder="Deep groove ball bearing" {...field('name')} />
          </label>
          <label>
            Category
            <select {...field('category')}>
              <Options items={categories} />
            </select>
          </label>
          <label>
            Manufacturer
            <input placeholder="SKF" {...field('make')} />
          </label>
          <label>
            Full part number
            <input placeholder="6205-2RS1/C3" {...field('code')} />
          </label>
          <label>
            {sos ? 'Quantity' : 'On hand'}
            <input type="number" required min={sos ? 1 : 0} {...field('qty')} />
          </label>
          <label>
            Unit
            <select {...field('unit')}>
              <Options items={units} />
            </select>
          </label>
          {sos ? (
            <>
              <label>
                Urgency
                <select {...field('urgency')}>
                  <Options items={urgency} />
                </select>
              </label>
              <label>
                Required by
                <input type="datetime-local" required {...field('need')} />
              </label>
              <label>
                Destination
                <input required {...field('destination')} />
              </label>
              <label>
                Handover
                <select {...field('transport')}>
                  <Options items={transport} />
                </select>
              </label>
            </>
          ) : (
            <>
              <label>
                Minimum kept
                <input type="number" min="0" max={draft.qty} required {...field('floor')} />
              </label>
              <label>
                Condition
                <select {...field('condition')}>
                  <Options items={conditions} />
                </select>
              </label>
            </>
          )}
        </div>
        <label>
          Technical specifications
          <input placeholder="Dimensions, rating or clearance" {...field('specs')} />
        </label>
        {sos && (
          <label>
            Machine or equipment
            <input {...field('machine')} placeholder="Assembly line motor" />
          </label>
        )}
        <label>
          {sos ? 'Additional notes' : 'Original description'}
          <textarea
            rows={2}
            placeholder="Keep all suffixes. Leave unknown fields blank."
            {...field('description')}
          />
        </label>
        <div className="split">
          {draft.photo ? (
            <>
              <Photo part={draft} />
              <button type="button" className="link" onClick={() => change({ photo: '' })}>
                <X />
                Remove
              </button>
            </>
          ) : (
            <label className="upload">
              <Camera size={17} />
              Add label or ledger photo
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={photo} />
            </label>
          )}
          {!draft.photo && <small>Manual review · up to 900 KB</small>}
        </div>
        {(!draft.code.trim() || !draft.make.trim()) && (
          <Notice>Unknown identifiers require review before a match can be confirmed.</Notice>
        )}
      </div>
      <div className="modal-foot">
        <button
          type="button"
          className="link muted"
          onClick={() => {
            clear()
            if (prefill) modal(null)
          }}
        >
          <Trash2 />
          Clear draft
        </button>
        <button className={'btn ' + (sos ? 'sos' : '')} disabled={reading || offline}>
          {sos ? (
            <>
              <Siren />
              Submit SOS
            </>
          ) : (
            <>
              <Plus />
              Add to stock
            </>
          )}
        </button>
      </div>
    </form>
  )
  return inline ? (
    <div className="card">{form}</div>
  ) : (
    <Modal title={sos ? 'Raise SOS' : 'Add stock'}>{form}</Modal>
  )
}
