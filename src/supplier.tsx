import { useState } from 'react'
import { Check, Inbox, Package, Pencil, ShieldCheck, Store, Truck } from 'lucide-react'
import { Clarification } from './operations'
import { AddStock } from './dashboard'
import { Options, Photo } from './intake'
import {
  conditions,
  confirm,
  eligible,
  firms,
  free,
  hour,
  key,
  match,
  minute,
  offerFor,
  reserved,
  respond,
  setFloor,
  sourcing,
  stock,
  req,
  transport,
  valid,
  type Lot,
  type Ticket,
  type Quote,
  dealerFor,
} from './model'
import {
  Arrow,
  Empty,
  firmOptions,
  freshness,
  Identity,
  localDate,
  Modal,
  Notice,
  partNo,
  stamp,
  Tag,
  useApp,
} from './shared'

export function Quantities({ lot }: { lot: Lot }) {
  const { data } = useApp()
  return (
    <div className="quantities">
      {['On hand', 'Reserved', 'Min. kept', 'Releasable'].map((name, i) => (
        <div key={name}>
          <small>{name}</small>
          <b>{[lot.count, reserved(data, lot), lot.floor, free(data, lot)][i]}</b>
        </div>
      ))}
    </div>
  )
}
export function Floor({ id }: { id: number }) {
  const { data, edit, modal } = useApp()
  const l = stock(data, id)
  const [value, setValue] = useState(String(l.floor))
  return (
    <Modal title="Protect stock">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void edit(
            (s, n) => setFloor(s, id, Number(value), n),
            () => modal(null),
          )
        }}
      >
        <div className="form-body stack">
          <Identity part={l} />
          <Quantities lot={l} />
          <label>
            Minimum kept
            <input
              type="number"
              min={0}
              max={l.count - reserved(data, l)}
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          <p>
            {l.count - reserved(data, l) - Number(value)} {l.unit} will be available for release.
          </p>
        </div>
        <div className="modal-foot">
          <small>{firms[l.owner].name}</small>
          <button className="btn">
            <ShieldCheck />
            Save minimum
          </button>
        </div>
      </form>
    </Modal>
  )
}
function InboxRow({ t, l }: { t: Ticket; l: Lot }) {
  const { data, edit, modal, view, now } = useApp()
  const type = match(t, l),
    offer = offerFor(data, t.id, l.id),
    response = data.responses[key(t.id, l.id)]
  const exact = type === 'Exact match'
  const canOffer = exact && free(data, l) >= t.qty
  return (
    <div className="card pad stack">
      <div className="split">
        <div>
          <strong>
            #{t.id} · {firms[t.owner].name}
          </strong>
          <small>
            {t.urgency} · By {stamp(t.need)}
          </small>
        </div>
        <Tag tone={offer && valid(data, offer, now) ? 'green' : 'gray'}>
          {offer
            ? valid(data, offer, now)
              ? 'Offer confirmed'
              : 'Recheck required'
            : response || 'No response'}
        </Tag>
      </div>
      <Identity part={t} sub={' · Qty ' + t.qty + ' ' + t.unit} />
      <div>
        <small>
          {type} · Listed as {partNo(l)}
        </small>
        <small>
          {free(data, l)} releasable · {freshness(l, now)}
        </small>
      </div>
      {t.specs && <small>Required · {t.specs}</small>}
      {l.specs && <small>Listed · {l.specs}</small>}
      {t.machine && <small>Machine · {t.machine}</small>}
      {!offer && <Clarification t={t} l={l} />}
      {!canOffer && (
        <Notice>
          {exact
            ? 'Protected or held stock cannot be released.'
            : 'Technical review required. Only complete, exact identifiers can be offered.'}
        </Notice>
      )}
      <div className="actions">
        <button
          className="btn small"
          disabled={!canOffer}
          onClick={() => modal({ kind: 'confirm', id: t.id, lot: l.id })}
        >
          {offer ? 'Reconfirm' : 'Confirm stock'}
        </button>
        {!offer && !response && (
          <button
            className="btn small secondary"
            onClick={() => edit((s, n) => respond(s, t.id, l.id, 'Acknowledged', n))}
          >
            Acknowledge
          </button>
        )}
        {response !== 'Declined' && (
          <button
            className="link muted"
            onClick={() => edit((s, n) => respond(s, t.id, l.id, 'Declined', n))}
          >
            Decline
          </button>
        )}
        {response !== 'Unavailable' && (
          <button
            className="link muted"
            onClick={() => edit((s, n) => respond(s, t.id, l.id, 'Unavailable', n))}
          >
            Unavailable
          </button>
        )}
        <button className="link" onClick={() => view(t.id)}>
          View SOS
        </button>
      </div>
    </div>
  )
}
export function SupplierDesk({ mode }: { mode?: 'Incoming requests' | 'Fulfilment' } = {}) {
  const { data, supplier, switchSupplier, filter, go, now, view } = useApp()
  const lots = data.lots.filter((l) => l.owner === supplier)
  const routed = data.tickets
    .filter((t) => sourcing(data, t))
    .flatMap((t) =>
      eligible(data, t)
        .filter((l) => l.owner === supplier)
        .map((l) => ({ t, l })),
    )
  const inventory = filter === 'Stock'
  const orderTab = mode === 'Fulfilment' || filter === 'Orders'
  const orders = data.orders.filter((o) => stock(data, o.offer.lot).owner === supplier)
  const org = firms[supplier]
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{mode || 'Supplier desk'}</h1>
          <p>
            {org.type} · {org.site} · {org.contact}
          </p>
        </div>
        <div className="actions">
          <label className="inline">
            <Store size={18} />
            <select
              aria-label="Supplier"
              value={supplier}
              onChange={(e) => switchSupplier(Number(e.target.value))}
            >
              {firmOptions()}
            </select>
          </label>
          <AddStock />
        </div>
      </div>
      {!mode && (
        <div className="tabs">
          <button className={!inventory && !orderTab ? 'selected' : ''} onClick={() => go('Supplier desk')}>
            <Inbox size={16} />
            Inbox ({routed.length})
          </button>
          <button className={orderTab ? 'selected' : ''} onClick={() => go('Supplier desk', 'Orders')}>
            <Truck size={16} />
            Orders ({orders.length})
          </button>
          <button className={inventory ? 'selected' : ''} onClick={() => go('Supplier desk', 'Stock')}>
            <Package size={16} />
            Stock ({lots.length})
          </button>
        </div>
      )}
      {orderTab ? (
        <div className="card section-space">
          {orders.map((o) => (
            <button className="list-item" key={o.id} onClick={() => view(o.offer.ticket)}>
              <Identity part={req(data, o.offer.ticket)} sub={' · SOS #' + o.offer.ticket} />
              <div>
                <strong>{o.stage}</strong>
                <small>{o.replacement ? 'Replacement · ' + o.replacement : 'Order #' + o.id}</small>
              </div>
              <Arrow />
            </button>
          ))}
          {!orders.length && <Empty>No orders for this supplier yet.</Empty>}
        </div>
      ) : inventory ? (
        <div className="grid-2">
          {lots.map((l) => (
            <StockCard key={l.id} l={l} now={now} />
          ))}
          {!lots.length && <Empty>Add stock to start receiving requests.</Empty>}
        </div>
      ) : (
        <div className="grid-2">
          {routed.map(({ t, l }) => (
            <InboxRow t={t} l={l} key={key(t.id, l.id)} />
          ))}
          {!routed.length && <Empty>No sourcing requests for your listed categories.</Empty>}
        </div>
      )}
    </>
  )
}
function StockCard({ l, now }: { l: Lot; now: number }) {
  const { modal } = useApp()
  return (
    <div className="card pad stack">
      <Identity part={l} sub={' · ' + l.unit} />
      <div>
        <small>{l.description}</small>
        <small>
          {l.condition} · {freshness(l, now)} {l.checked > 0 && '· ' + stamp(l.checked)}
        </small>
        <Photo part={l} />
      </div>
      <Quantities lot={l} />
      <button className="link" onClick={() => modal({ kind: 'floor', lot: l.id })}>
        <Pencil />
        Edit minimum kept
      </button>
    </div>
  )
}

export function Confirmation({ id, lot }: { id: number; lot: number }) {
  const { data, now, modal, edit, view, toast } = useApp()
  const l = stock(data, lot),
    t = req(data, id)
  const [route, setRoute] = useState<Quote['route']>(firms[l.owner].type === 'Dealer' ? 'Buy' : 'Replenish')
  const [floor, setMin] = useState(String(l.floor))
  const [qty, setQty] = useState(String(t.qty))
  const [ready, setReady] = useState('10')
  const [due, setDue] = useState(localDate(now + 48 * hour))
  const available = l.count - reserved(data, l) - Number(floor)
  const exchange = route === 'Replenish'
  return (
    <Modal title="Confirm physical stock">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const actualCode = String(form.get('code'))
          const condition = String(form.get('condition'))
          const price = Number(form.get('price')),
            delivery = Number(form.get('delivery'))
          void edit(
            (s, n) => {
              if (Number(floor) !== l.floor) setFloor(s, lot, Number(floor), n)
              confirm(
                s,
                id,
                lot,
                {
                  actualCode,
                  condition,
                  route,
                  price,
                  delivery,
                  ready: n + Number(ready) * minute,
                  available: Number(qty),
                  due: Date.parse(due),
                },
                n,
              )
            },
            () => {
              modal(null)
              view(id)
              toast('Supplier confirmed · Offer valid for 30 minutes')
            },
          )
        }}
      >
        <div className="form-body stack">
          <div className="split">
            <strong>{firms[l.owner].name}</strong>
            <Tag tone="green">Supplier view</Tag>
          </div>
          <Identity part={t} sub={' · Requested ' + t.qty + ' ' + t.unit} />
          <small>
            #{id} · {firms[t.owner].name} · {t.transport} to {t.destination} by {stamp(t.need)}
          </small>
          {t.description && <small>{t.description}</small>}
          <Photo part={t} />
          <Quantities lot={{ ...l, floor: Number(floor) }} />
          <div className="form-grid">
            <label>
              Minimum kept
              <input
                type="number"
                min="0"
                max={l.count - reserved(data, l)}
                value={floor}
                required
                onChange={(e) => setMin(e.target.value)}
              />
            </label>
            <label>
              Approved quantity
              <input
                type="number"
                min={t.qty}
                max={Math.max(0, available)}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </label>
            <label>
              Actual part number
              <input name="code" required defaultValue={l.code} />
            </label>
            <label>
              Condition
              <select name="condition" defaultValue={l.condition}>
                <Options items={conditions} />
              </select>
            </label>
            <label>
              Ready in minutes
              <input
                type="number"
                min="0"
                value={ready}
                required
                onChange={(e) => setReady(e.target.value)}
              />
            </label>
            <label>
              Release terms
              <select value={route} onChange={(e) => setRoute(e.target.value as Quote['route'])}>
                <option value="Replenish">Use now & replenish</option>
                <option>Buy</option>
              </select>
            </label>
            <label>
              {exchange ? 'Replacement' : 'Purchase'} total (₹)
              <input name="price" type="number" min={0} required defaultValue={850 * t.qty} />
            </label>
            {t.transport === transport[0] && (
              <label>
                Delivery charge (₹)
                <input name="delivery" type="number" min={0} required defaultValue={150} />
              </label>
            )}
            {exchange && (
              <label>
                Replace by
                <input type="datetime-local" value={due} required onChange={(e) => setDue(e.target.value)} />
              </label>
            )}
          </div>
          {exchange && (
            <small>
              {firms[dealerFor(l.owner)].name} must accept before reservation. {firms[t.owner].name} funds{' '}
              {t.qty} × {partNo(t)}.
            </small>
          )}
          {available < t.qty ? (
            <Notice tone="red">Insufficient stock after protected and reserved units.</Notice>
          ) : (
            <label className="check">
              <input type="checkbox" required />I checked the actual {l.make} item, code, condition and
              available quantity.
            </label>
          )}
        </div>
        <div className="modal-foot">
          <button
            type="button"
            className="link muted"
            onClick={() => {
              void edit(
                (s, n) => respond(s, id, lot, 'Unavailable', n),
                () => modal(null),
              )
            }}
          >
            Mark unavailable
          </button>
          <button className="btn" disabled={available < t.qty}>
            <Check />
            Confirm offer
          </button>
        </div>
      </form>
    </Modal>
  )
}
