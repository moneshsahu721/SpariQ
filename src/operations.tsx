import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import {
  active,
  current,
  eligible,
  firms,
  free,
  fresh,
  key,
  log,
  offerFor,
  offers,
  respond,
  sourcing,
  stock,
  urgency,
  type Ticket,
  type Lot,
} from './model'
import { RequestsList, SOS, Timeline } from './dashboard'
import { Empty, Identity, Notice, stamp, Status, useApp, type Page } from './shared'
import { duration, Downtime } from './downtime'

export function Overview({ supply }: { supply: boolean }) {
  const { data, buyer, supplier, now, go } = useApp()
  const mine = data.tickets.filter((t) => t.owner === buyer && active(data, t))
  const lots = data.lots.filter((l) => l.owner === supplier)
  const incoming = data.tickets.filter(
    (t) => sourcing(data, t) && eligible(data, t).some((l) => l.owner === supplier),
  )
  const orders = data.orders.filter(
    (o) =>
      stock(data, o.offer.lot).owner === supplier &&
      current(data, o.offer.ticket) === o &&
      o.stage !== 'Restarted',
  )
  const stats: [string, number, Page][] = supply
    ? [
        ['Available listings', lots.filter((l) => free(data, l) > 0).length, 'Inventory'],
        ['Urgent requests', incoming.filter((t) => t.urgency === urgency[0]).length, 'Incoming requests'],
        ['Stale or unchecked', lots.filter((l) => !fresh(l, now)).length, 'Inventory'],
        ['Pending fulfilment', orders.length, 'Fulfilment'],
      ]
    : [
        ['Open sourcing', mine.filter((t) => sourcing(data, t)).length, 'Emergency requests'],
        ['Confirmed offers', mine.flatMap((t) => offers(data, t, now)).length, 'Procurement'],
        [
          'Pending responses',
          mine
            .filter((t) => sourcing(data, t))
            .reduce(
              (n, t) =>
                n +
                eligible(data, t).filter(
                  (l) => !data.responses[key(t.id, l.id)] && !offerFor(data, t.id, l.id),
                ).length,
              0,
            ),
          'Emergency requests',
        ],
      ]
  const events = data.events.filter(
    (e) =>
      e.ticket &&
      (supply
        ? e.actor === firms[supplier].name ||
          data.orders.some((o) => o.offer.ticket === e.ticket && stock(data, o.offer.lot).owner === supplier)
        : data.tickets.some((t) => t.id === e.ticket && t.owner === buyer)),
  )
  return (
    <div className="stack">
      <div className="split">
        <div>
          <h1>{supply ? 'Supplier' : 'Factory'} overview</h1>
          <p>{firms[supply ? supplier : buyer].name}</p>
        </div>
        <button className="btn" onClick={() => go(supply ? 'Add spare part' : 'Find spare parts')}>
          {supply ? 'Add spare part' : 'Find spare parts'}
          <ArrowRight />
        </button>
      </div>
      <div className="metric-grid">
        {stats.map(([title, count, to]) => (
          <button className="card pad stack" key={title} onClick={() => go(to)}>
            <small>{title}</small>
            <strong className="elapsed">{count}</strong>
          </button>
        ))}
      </div>
      <div className={supply ? 'stack' : 'grid-2'}>
        {!supply && <Downtime key={buyer} />}
        <section className="card">
          <div className="card-header">
            <h2>Recent procurement</h2>
          </div>
          <Timeline events={events.slice(0, 3)} compact />
        </section>
      </div>
      <section className="card">
        <div className="card-header">
          <h2>{supply ? 'Incoming requests' : 'Active requests'}</h2>
        </div>
        <RequestsList list={supply ? incoming : mine} />
      </section>
    </div>
  )
}
export function Milestones({ t }: { t: Ticket }) {
  const { data, now } = useApp()
  const o = current(data, t.id)
  const list = eligible(data, t)
  const answered = list.some((l) => data.responses[key(t.id, l.id)] || offerFor(data, t.id, l.id))
  const confirmed = offers(data, t, now).length > 0
  const stage = o
    ? o.stage === 'Restarted'
      ? 5
      : ['Reserved', 'Ready'].includes(o.stage)
        ? 3
        : 4
    : confirmed
      ? 3
      : answered
        ? 2
        : list.length
          ? 1
          : 0
  const end =
    o?.stage === 'Restarted'
      ? data.events.find((e) => e.ticket === t.id && e.title === 'Production restarted')?.time
      : t.cancelled
        ? data.events.find((e) => e.ticket === t.id && e.title === 'SOS cancelled')?.time
        : now
  return (
    <div className="stack">
      <small>
        {t.machine && t.machine + ' · '}
        {t.specs || 'No additional technical specifications'} · Elapsed {duration((end || now) - t.created)}
      </small>
      {!t.cancelled && (
        <div className="progress">
          {[
            'Created',
            'Broadcast',
            'Supplier responded',
            'Stock confirmed',
            'Pickup / delivery',
            'Completed',
          ].map((s, i) => (
            <div key={s} className={i <= stage ? 'done' : ''} aria-current={i === stage ? 'step' : undefined}>
              <span>{i <= stage ? <Check size={13} /> : i + 1}</span>
              {s}
            </div>
          ))}
        </div>
      )}
      {sourcing(data, t) &&
        list
          .filter((l) => data.responses[key(t.id, l.id)] === 'Clarification requested')
          .map((l) => <Clarification key={l.id} t={t} l={l} answer />)}
    </div>
  )
}
export function Clarification({ t, l, answer = false }: { t: Ticket; l: Lot; answer?: boolean }) {
  const { data, edit, toast } = useApp()
  const [open, set] = useState(false)
  const last = data.events.find(
    (e) =>
      e.ticket === t.id &&
      e.title === (answer ? 'Supplier question' : 'Factory reply') &&
      e.detail?.startsWith('#' + l.id + ' '),
  )
  return (
    <div className="stack">
      {(answer || data.responses[key(t.id, l.id)] === 'Clarified') && last && (
        <Notice>
          {last.actor} · {last.detail?.slice(String(l.id).length + 2)}
        </Notice>
      )}
      {!open ? (
        <button className="link" onClick={() => set(true)}>
          {answer ? 'Reply to supplier' : 'Request clarification'}
        </button>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const body = String(new FormData(e.currentTarget).get('message')).trim()
            if (!body) return
            void edit(
              (s, n) => {
                respond(s, t.id, l.id, answer ? 'Clarified' : 'Clarification requested', n)
                log(
                  s,
                  n,
                  t.id,
                  answer ? 'Factory reply' : 'Supplier question',
                  firms[answer ? t.owner : l.owner].name,
                  '#' + l.id + ' ' + body,
                )
              },
              () => {
                set(false)
                toast('Message recorded in demo')
              },
            )
          }}
        >
          <label>
            {answer ? 'Factory reply' : 'Question for factory'}
            <input required name="message" maxLength={300} />
          </label>
          <div className="actions">
            <button className="btn small">Send message</button>
            <button className="link" type="button" onClick={() => set(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
export function CommandCenter({ procurement = false }: { procurement?: boolean }) {
  const { buyer, data, now, view, modal, offline } = useApp()
  const [filter, set] = useState('Active')
  const drafts = Object.keys(localStorage).filter(
    (k) => k === 'sparesetu:draft:sos-' + buyer || k.startsWith('sparesetu:draft:sos-' + buyer + '-'),
  )
  const list = data.tickets
    .filter(
      (t) =>
        t.owner === buyer &&
        !t.cancelled &&
        (filter === 'Active') === active(data, t) &&
        (!procurement || current(data, t.id) || offers(data, t, now).length),
    )
    .sort((a, b) => urgency.indexOf(a.urgency) - urgency.indexOf(b.urgency) || a.need - b.need)
  return (
    <div className="stack">
      <div className="split">
        <h1>{procurement ? 'Procurement' : 'Emergency requests'}</h1>
        <SOS />
      </div>
      {!procurement &&
        drafts.map((k) => {
          const draft = JSON.parse(localStorage.getItem(k)!)
          return (
            <div key={k} className="card pad split">
              <strong>Unsent draft · {draft.name || 'Untitled'}</strong>
              <button
                className="link"
                onClick={() =>
                  modal({
                    kind: 'sos',
                    prefill: k.endsWith('-search') ? {} : draft.target ? { target: draft.target } : undefined,
                  })
                }
              >
                Resume draft
              </button>
            </div>
          )
        })}
      <div className="tabs">
        {['Active', 'Completed'].map((f) => (
          <button key={f} className={filter === f ? 'selected' : ''} onClick={() => set(f)}>
            {f}
          </button>
        ))}
      </div>
      {!list.length && (
        <Empty>
          No {filter.toLowerCase()} {procurement ? 'procurements' : 'requests'}.
        </Empty>
      )}
      {list.map((t) => {
        const o = current(data, t.id),
          approved = offers(data, t, now)
        const supplier = o
          ? stock(data, o.offer.lot).owner
          : approved.length
            ? stock(data, approved[0].lot).owner
            : undefined
        const next = o
          ? (
              {
                Reserved: 'Prepare pickup',
                Ready: 'Collect',
                Collected: 'Deliver',
                Delivered: 'Inspect',
                Accepted: 'Install',
                Installed: 'Record restart',
                Restarted: 'View outcome',
              } as Record<string, string>
            )[o.stage]
          : approved.length
            ? 'Review offers'
            : 'Check suppliers'
        return (
          <article className="card pad stack" key={t.id}>
            <div className="split">
              <Identity part={t} sub={' · #' + t.id + ' · ' + t.qty + ' ' + t.unit} />
              <Status t={t} />
            </div>
            <div className="split">
              <div>
                <strong>{t.urgency}</strong>
                <small>
                  Required by {stamp(t.need)} · {t.transport}
                </small>
              </div>
              <div>
                {supplier !== undefined ? (
                  <>
                    {firms[supplier].name} · {firms[supplier].contact}
                  </>
                ) : (
                  eligible(data, t).filter((l) => data.responses[key(t.id, l.id)]).length +
                  ' supplier responses'
                )}
              </div>
            </div>
            <Milestones t={t} />
            <button className="link" onClick={() => view(t.id)}>
              {offline ? 'View snapshot' : next}
              <ArrowRight />
            </button>
          </article>
        )
      })}
    </div>
  )
}
