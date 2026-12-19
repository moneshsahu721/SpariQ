import { useState } from 'react'
import { ArrowRight, Check, CircleCheck, ClipboardCheck, RefreshCw, Truck } from 'lucide-react'
import { Milestones } from './operations'
import { Timeline } from './dashboard'
import { Photo } from './intake'
import { Charges, Matches } from './matching'
import {
  cancel,
  current,
  dealerFor,
  firms,
  held,
  openReplacement,
  progress,
  release,
  replenish,
  replacementStages,
  req,
  sourcing,
  stages,
  stock,
  type Order,
} from './model'
import {
  Back,
  Empty,
  Identity,
  money,
  Modal,
  Notice,
  orderPart,
  partNo,
  stamp,
  Status,
  Tag,
  useApp,
} from './shared'
import { Quantities } from './supplier'

export function Rescue({ id }: { id: number }) {
  const { data, modal } = useApp()
  const t = req(data, id)
  if (!t)
    return (
      <>
        <Back />
        <Empty>This request no longer exists.</Empty>
      </>
    )
  const order = current(data, id)
  const events = data.events.filter((e) => e.ticket === id)
  return (
    <>
      <Back />
      <div className="page-head">
        <div className="actions">
          <h1>SOS #{id}</h1>
          <Status t={t} />
        </div>
        {sourcing(data, t) && (
          <button className="link muted" onClick={() => modal({ kind: 'cancel', id })}>
            Cancel SOS
          </button>
        )}
      </div>
      <section className="card pad stack">
        <div className="split">
          <Identity part={t} sub={' · Qty ' + t.qty + ' ' + t.unit} />
          <div>
            <strong>{firms[t.owner].name}</strong>
            <small>
              {t.transport} · {t.destination}
            </small>
          </div>
          <div>
            <strong>{t.urgency}</strong>
            <small>Required by {stamp(t.need)}</small>
          </div>
        </div>
        {t.description && t.description !== t.name && <p>{t.description}</p>}
        <Photo part={t} />
        <Milestones t={t} />
      </section>
      {order && <Tracking o={order} />}
      {sourcing(data, t) && <Matches t={t} />}
      {data.orders
        .filter((o) => o.offer.ticket === id && o.replacement)
        .map((o) => (
          <Replacement o={o} key={o.id} />
        ))}
      <div className="grid-2 section-space">
        <div className="card">
          <div className="card-header">
            <h2>Event times</h2>
            <small>Local demo</small>
          </div>
          <Timeline events={events} />
        </div>
        <div className="stack">
          {order && (
            <div className="card pad stack">
              <h2>Agreed charges</h2>
              <Charges o={order.offer} />
              <small>Sample quote · No payments collected</small>
            </div>
          )}
          <Estimate />
        </div>
      </div>
    </>
  )
}
function Estimate() {
  const [values, setValues] = useState(['8', '1.5', '10000', '2000'])
  const [usual, assisted, rate, extra] = values.map(Number)
  return (
    <div className="card pad stack">
      <h2>Illustrative estimate</h2>
      <p>
        Compare both restart times including installation. These assumptions are independent of the demo event
        times.
      </p>
      <div className="form-grid">
        {['Usual restart (h)', 'Assisted restart (h)', 'Avoidable cost (₹/h)', 'Extra expense (₹)'].map(
          (name, i) => (
            <label key={name}>
              {name}
              <input
                type="number"
                min={0}
                step="any"
                value={values[i]}
                onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))}
              />
            </label>
          ),
        )}
      </div>
      {values.every((v) => v && Number(v) >= 0) ? (
        <div>
          <strong>Estimated net benefit · {money((usual - assisted) * rate - extra)}</strong>
          <small>
            ({usual} − {assisted}) × {money(rate)} − {money(extra)}
          </small>
        </div>
      ) : (
        <small>Enter four non-negative values.</small>
      )}
    </div>
  )
}
function Progress({ steps, stage }: { steps: readonly string[]; stage: string }) {
  const index = steps.indexOf(stage)
  return (
    <div className="progress">
      {steps.map((v, i) => (
        <div className={i <= index ? 'done' : ''} key={v}>
          <span>{i <= index ? <Check size={13} /> : i + 1}</span>
          {v}
        </div>
      ))}
    </div>
  )
}
function Tracking({ o }: { o: Order }) {
  const { data, edit, modal, now } = useApp()
  const l = stock(data, o.offer.lot),
    supplier = firms[l.owner],
    t = req(data, o.offer.ticket)
  const next = [
    'Mark ready',
    'Mark collected',
    'Mark delivered',
    'Inspect receipt',
    'Record installation',
    'Confirm restart',
  ]
  const i = stages.findIndex((v) => v === o.stage)
  const remaining = Math.max(0, Math.ceil((o.until - now) / 60000))
  return (
    <div className="card pad stack section-space">
      <div className="split">
        <h2>Rescue order #{o.id}</h2>
        <Tag tone="blue">Simulated handover</Tag>
      </div>
      <Progress steps={stages} stage={o.stage} />
      <div className="split">
        <div>
          <strong>
            {supplier.name} · {supplier.contact}
          </strong>
          <small>
            Collect at {supplier.site} · {o.offer.condition}
          </small>
          {held(o) && (
            <small>
              Hold expires {stamp(o.until)} · {remaining} min left
            </small>
          )}
        </div>
        <div className="actions">
          {held(o) && (
            <button className="link muted" onClick={() => modal({ kind: 'release', id: t.id })}>
              Cancel hold
            </button>
          )}
          {o.stage === 'Collected' && (
            <button className="link danger" onClick={() => modal({ kind: 'problem', id: t.id })}>
              Delivery failed
            </button>
          )}
          {o.stage === 'Restarted' ? (
            <Tag tone="green">Restart reported</Tag>
          ) : (
            <button
              className="btn"
              onClick={() =>
                o.stage === 'Delivered'
                  ? modal({ kind: 'inspect', id: t.id })
                  : edit((s, n) => progress(s, o, n))
              }
            >
              {i < 3 ? <Truck /> : <ClipboardCheck />}
              {next[i]}
            </button>
          )}
        </div>
      </div>
      <Quantities lot={l} />
      {o.stage === 'Restarted' && (
        <Notice tone="green">
          Production restart recorded for {firms[t.owner].name}.
          {openReplacement(o) ? ' The supplier still has an open replacement.' : ''}
        </Notice>
      )}
    </div>
  )
}
function Replacement({ o, link = false }: { o: Order; link?: boolean }) {
  const { data, edit, now, view } = useApp()
  const l = orderPart(data, o),
    t = req(data, o.offer.ticket)
  const open = openReplacement(o)
  const actions = ['Mark ordered', 'Mark received', 'Accept replacement']
  return (
    <div className="card pad stack section-space">
      <div className="split">
        <h2>Replacement · SOS #{t.id}</h2>
        <Tag tone={!open ? 'green' : o.offer.due < now ? 'red' : 'purple'}>
          {!open ? 'Stock restored' : o.offer.due < now ? 'Overdue' : 'Open'}
        </Tag>
      </div>
      <div className="split">
        <Identity part={l} sub={' · Qty ' + o.qty + ' ' + l.unit} />
        <div>
          <strong>
            {firms[dealerFor(l.owner)].name} → {firms[l.owner].name}
          </strong>
          <small>
            Due {stamp(o.offer.due)} · Funded by {firms[t.owner].name}
          </small>
        </div>
      </div>
      {['Failed', 'Rejected'].includes(o.stage) && (
        <Notice>
          {o.stage} handover · Stock was collected. Review the outstanding replacement with the coordinator.
        </Notice>
      )}
      <Progress steps={replacementStages} stage={o.replacement!} />
      <div className="split">
        {link ? (
          <button className="link" onClick={() => view(t.id)}>
            View rescue <ArrowRight />
          </button>
        ) : (
          <small>
            {firms[l.owner].name} · {l.count} {l.unit} on hand
          </small>
        )}
        {open &&
          (held(o) ? (
            <small>Ordering starts after collection</small>
          ) : (
            <button className="btn small" onClick={() => edit((s, n) => replenish(s, o, n))}>
              <RefreshCw />
              {actions[replacementStages.indexOf(o.replacement!)]}
            </button>
          ))}
      </div>
    </div>
  )
}
export function Ledger() {
  const { data, go, filter } = useApp()
  const list = data.orders.filter(
    (o) =>
      o.replacement &&
      (filter === 'Open' ? openReplacement(o) : filter === 'Accepted' ? !openReplacement(o) : true),
  )
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Replenishment</h1>
          <p>Replacement commitments across the network</p>
        </div>
      </div>
      <div className="tabs">
        {['All', 'Open', 'Accepted'].map((tab) => (
          <button
            key={tab}
            className={(filter || 'All') === tab ? 'selected' : ''}
            onClick={() => go('Replenishment', tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {list.map((o) => (
        <Replacement key={o.id} o={o} link />
      ))}
      {!list.length && <Empty>No replacement orders here.</Empty>}
    </>
  )
}
export function OrderDialog({
  id,
  kind,
}: {
  id: number
  kind: 'inspect' | 'release' | 'problem' | 'cancel'
}) {
  const { data, edit, modal } = useApp()
  const o = current(data, id)
  const [qty, setQty] = useState(String(o?.qty || ''))
  const [checked, setChecked] = useState(false)
  const [reason, setReason] = useState('Wrong part')
  const t = req(data, id)
  const close = () => modal(null)
  if (!t || (!o && kind !== 'cancel'))
    return (
      <Modal title="Order changed">
        <p className="pad">Check the latest request status.</p>
      </Modal>
    )
  if (kind === 'inspect' && o)
    return (
      <Modal title="Inspect receipt">
        <div className="form-body stack">
          <Identity part={t} sub={' · Expected ' + t.qty + ' ' + t.unit} />
          <label>
            Received quantity
            <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <label className="check">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />I
            inspected the part and verified the code, condition and quantity.
          </label>
          <label>
            If rejecting
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option>Wrong part</option>
              <option>Damaged part</option>
              <option>Quantity mismatch</option>
            </select>
          </label>
        </div>
        <div className="modal-foot">
          <button
            className="link danger"
            onClick={() => edit((s, n) => progress(s, o, n, undefined, false, reason), close)}
          >
            Reject & reopen
          </button>
          <button
            className="btn"
            disabled={!checked || Number(qty) !== o.qty}
            onClick={() => edit((s, n) => progress(s, o, n, Number(qty), checked), close)}
          >
            <CircleCheck />
            Accept part
          </button>
        </div>
      </Modal>
    )
  const title =
    kind === 'release' ? 'Cancel hold' : kind === 'cancel' ? 'Cancel SOS' : 'Record failed delivery'
  return (
    <Modal title={title}>
      <div className="form-body stack">
        <strong>
          #{id} · {partNo(t)}
        </strong>
        <p>
          {kind === 'release'
            ? 'The hold will be released and sourcing will reopen.'
            : kind === 'cancel'
              ? 'This ends sourcing and withdraws all offers.'
              : 'Sourcing will reopen. Collected stock stays out of inventory until reconciled.'}
        </p>
      </div>
      <div className="modal-foot">
        <button className="link muted" onClick={close}>
          Go back
        </button>
        <button
          className="btn sos"
          onClick={() =>
            edit(
              (s, n) =>
                kind === 'cancel'
                  ? cancel(s, id, n)
                  : kind === 'release'
                    ? release(s, o!, n)
                    : progress(s, o!, n, undefined, false, 'Delivery failed'),
              close,
            )
          }
        >
          {title}
        </button>
      </div>
    </Modal>
  )
}
