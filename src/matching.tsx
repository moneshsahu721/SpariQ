import { useState } from 'react'
import { Check, Clock3, Handshake, MapPin, ShieldCheck, Wrench } from 'lucide-react'
import { Photo } from './intake'
import {
  arrival,
  dealerAccept,
  dealerFor,
  distance,
  eligible,
  escalate,
  firms,
  free,
  holdDuration,
  key,
  match,
  offerFor,
  offers,
  priceTotal,
  req,
  reserve,
  stock,
  valid,
  type Lot,
  type Offer,
  type Ticket,
} from './model'
import { Empty, freshness, Identity, Modal, money, Notice, partNo, stamp, Tag, time, useApp } from './shared'

const reasons = {
  'Exact match': 'Manufacturer, full number and unit match.',
  'Possible alternative': 'Manufacturer differs. Engineering review required.',
  Incomplete: 'Check missing identifiers or specifications.',
  Mismatch: 'Part number, specifications, suffix or unit differs.',
}
function Candidate({ t, l }: { t: Ticket; l: Lot }) {
  const { data, now, edit, modal, switchSupplier } = useApp()
  const o = offerFor(data, t.id, l.id),
    response = data.responses[key(t.id, l.id)]
  const ok = o && valid(data, o, now)
  const type = match(t, l),
    exact = type === 'Exact match'
  const available = free(data, l)
  const eta = ok ? arrival(data, o, now) : null
  const waiting = ok && o.route === 'Replenish' && !o.dealerAccepted
  const declined = response === 'Unavailable' || response === 'Declined'
  const label = declined
    ? response
    : available < t.qty
      ? 'Insufficient stock'
      : ok
        ? 'Confirmed'
        : o
          ? 'Recheck required'
          : response === 'Acknowledged'
            ? response
            : 'Awaiting confirmation'
  return (
    <article className="card pad stack">
      <div className="split">
        <h3>{firms[l.owner].name}</h3>
        <Tag tone={exact ? 'green' : type === 'Mismatch' ? 'red' : 'amber'}>{type}</Tag>
      </div>
      <div>
        <strong>{partNo(l)}</strong>
        <small>{reasons[type]}</small>
        {l.description && <small>{l.description}</small>}
        {l.specs && <small>{l.specs}</small>}
        <Photo part={l} />
      </div>
      <div className="mini-grid">
        <div>
          <small>Location</small>
          <strong>
            <MapPin size={14} />
            {distance(t, l)} km
          </strong>
        </div>
        <div>
          <small>Condition</small>
          <strong>{l.condition}</strong>
        </div>
        <div>
          <small>{ok ? 'Approved' : 'Releasable'}</small>
          <strong>
            {declined ? '—' : (ok ? Math.min(o.available, available) : available) + ' ' + l.unit}
          </strong>
        </div>
        <div>
          <small>Est. arrival</small>
          <strong>{eta ? time(eta.eta) : 'Unknown'}</strong>
        </div>
      </div>
      <div>
        <small>
          {freshness(l, now)} · {label}
        </small>
        {ok && (
          <small>
            Ready {time(o.ready)} · Expires {time(o.expires)} · {money(priceTotal(o))} total
          </small>
        )}
        {eta && eta.eta > t.need && <small className="danger">Estimated after deadline</small>}
      </div>
      {ok && o.route === 'Replenish' && (
        <Notice tone={waiting ? '' : 'green'}>
          {firms[dealerFor(l.owner)].name} · {waiting ? 'Pending dealer acceptance' : 'Dealer confirmed'}
          <br />
          {t.qty} × {partNo(t)} by {stamp(o.due)}
        </Notice>
      )}
      {exact && (
        <div className="actions">
          {ok ? (
            waiting ? (
              <button className="btn small" onClick={() => edit((s, n) => dealerAccept(s, o, n))}>
                <Handshake />
                Simulate dealer acceptance
              </button>
            ) : (
              <button className="btn small" onClick={() => modal({ kind: 'terms', lot: l.id, id: t.id })}>
                Review & reserve
              </button>
            )
          ) : (
            <button
              className="btn small secondary"
              disabled={available < t.qty}
              onClick={() => {
                switchSupplier(l.owner)
                modal({ kind: 'confirm', lot: l.id, id: t.id })
              }}
            >
              <ShieldCheck />
              {available < t.qty ? 'Stock protected' : 'Confirm as supplier'}
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export function Matches({ t }: { t: Ticket }) {
  const { data, now, edit, go } = useApp()
  const available = offers(data, t, now)
  const score = (l: Lot) => {
    const o = available.find((q) => q.lot === l.id)
    if (o) return arrival(data, o, now).eta - now
    const type = match(t, l)
    return (
      1e12 * (1 + Object.keys(reasons).indexOf(type)) + (free(data, l) < t.qty ? 1e11 : 0) + distance(t, l)
    )
  }
  const list = eligible(data, t).sort((a, b) => score(a) - score(b))
  return (
    <>
      <div className="page-head">
        <div>
          <h2>Matches & offers</h2>
          <p>
            {list.length} listings · {available.length} confirmed · Confirmed offers ranked by estimated
            arrival
          </p>
        </div>
        <button className="btn secondary small" onClick={() => go('Supplier desk')}>
          Supplier desk
        </button>
      </div>
      {!available.length && (
        <div className="card pad split fallback">
          <div>
            <strong>
              {t.escalation === 'Repair assessment'
                ? 'Assessment requested from Nexa Repairs'
                : t.escalation
                  ? 'In coordinator queue'
                  : 'No confirmed match'}
            </strong>
            <small>
              {t.escalation ? 'Follow up in the coordinator queue.' : 'Check physical stock or ask for help.'}
            </small>
          </div>
          <div className="actions">
            {t.escalation ? (
              <button className="link" onClick={() => go('Coordinator')}>
                View queue
              </button>
            ) : (
              <button className="link" onClick={() => edit((s, n) => escalate(s, t.id, 'Coordinator', n))}>
                Escalate
              </button>
            )}
            {t.escalation !== 'Repair assessment' && (
              <button
                className="btn small secondary"
                onClick={() => edit((s, n) => escalate(s, t.id, 'Repair assessment', n))}
              >
                <Wrench />
                Repair assessment
              </button>
            )}
          </div>
        </div>
      )}
      <div className="grid-2">
        {list.map((l) => (
          <Candidate key={l.id} t={t} l={l} />
        ))}
      </div>
      {!list.length && <Empty>No nearby listings for this category.</Empty>}
    </>
  )
}
export function Charges({ o }: { o: Offer }) {
  return (
    <div className="charges">
      <div className="split">
        <span>{o.route === 'Replenish' ? 'Dealer replacement' : 'Purchase'} · full quantity</span>
        <b>{money(o.price)}</b>
      </div>
      <div className="split">
        <span>Delivery</span>
        <b>{money(o.delivery)}</b>
      </div>
      <div className="split">
        <span>Coordination on fulfilment</span>
        <b>{money(399)}</b>
      </div>
      <div className="split">
        <strong>Quoted total</strong>
        <strong>{money(priceTotal(o))}</strong>
      </div>
    </div>
  )
}
export function Terms({ id, lot }: { id: number; lot: number }) {
  const { data, now, edit, modal, toast } = useApp()
  const t = req(data, id)
  const [o] = useState(() => offerFor(data, id, lot))
  const [checked, setChecked] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const l = stock(data, lot)
  if (!o || !valid(data, o, now) || offerFor(data, id, lot)?.confirmed !== o.confirmed)
    return (
      <Modal title="Offer unavailable">
        <div className="pad">Review current offers or request a new confirmation.</div>
      </Modal>
    )
  const { pickup, travel, eta } = arrival(data, o, now)
  const tooEarly = o.ready >= now + holdDuration
  return (
    <Modal title="Review & reserve">
      <div className="form-body stack">
        <Identity part={t} sub={' · ' + t.qty + ' ' + t.unit + ' · ' + o.condition} />
        <div>
          <strong>
            {firms[l.owner].name} · {firms[l.owner].contact}
          </strong>
          <small>
            {firms[l.owner].site} → {t.destination}
          </small>
          <small>
            {t.transport} · Ready {time(o.ready)} · Estimated arrival {stamp(eta)}
          </small>
          <small>
            Later of readiness and pickup ({pickup} min), plus {travel} min travel and 5 min handover.
          </small>
        </div>
        {o.route === 'Replenish' && (
          <Notice tone="green">
            Dealer confirmed · {firms[dealerFor(l.owner)].name} will supply {t.qty} × {partNo(t)} to{' '}
            {firms[l.owner].name} by {stamp(o.due)}. {firms[t.owner].name} pays for the replacement.
          </Notice>
        )}
        {tooEarly && (
          <Notice tone="red">
            This hold would expire before pickup. Confirm closer to the ready time or request another offer.
          </Notice>
        )}
        <Charges o={o} />
        <label className="check">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />I approve
          technical suitability, including the full code and condition.
        </label>
        <label className="check">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I accept the{' '}
          {o.route === 'Replenish' ? 'replacement' : 'purchase'} terms for {firms[t.owner].name}.
        </label>
      </div>
      <div className="modal-foot">
        <small>
          <Clock3 size={14} />
          Offer expires {time(o.expires)}
        </small>
        <button
          className="btn"
          disabled={!checked || !agreed || tooEarly}
          onClick={() =>
            edit(
              (s, n) => reserve(s, o, checked, agreed, n),
              () => {
                modal(null)
                toast('Stock reserved for 30 minutes')
                window.scrollTo(0, 0)
              },
            )
          }
        >
          <Check />
          Reserve for 30 min
        </button>
      </div>
    </Modal>
  )
}
