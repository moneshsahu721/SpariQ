import { useState } from 'react'
import { Radar } from './network'
import { Downtime } from './downtime'
import {
  Activity,
  ArrowRight,
  BellRing,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  Handshake,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Siren,
  Truck,
  Wrench,
} from 'lucide-react'
import {
  active,
  current,
  firms,
  held,
  offers,
  openReplacement,
  req,
  sourcing,
  urgency,
  type Log,
  type Ticket,
} from './model'
import { age, Arrow, date, Empty, Identity, partNo, Status, time, useApp } from './shared'

export function SOS() {
  const { modal } = useApp()
  return (
    <button className="btn sos" onClick={() => modal({ kind: 'sos' })}>
      <Siren />
      Raise SOS
    </button>
  )
}
export function AddStock() {
  const { modal } = useApp()
  return (
    <button className="btn secondary" onClick={() => modal({ kind: 'stock' })}>
      <Plus />
      Add stock
    </button>
  )
}
export function RequestsList({ list }: { list: Ticket[] }) {
  const { now, view } = useApp()
  if (!list.length) return <Empty>No requests here yet.</Empty>
  return (
    <div className="requests">
      <div className="req-row column-head">
        <div>Part details</div>
        <div>Required by</div>
        <div>Status</div>
        <div />
      </div>
      {list.map((t) => (
        <button key={t.id} className="req-row" onClick={() => view(t.id)}>
          <Identity part={t} sub={<span className="qty">Qty {t.qty}</span>} />
          <div className="need">
            <strong className={t.need < now ? 'danger' : ''}>
              <Clock3 size={14} />
              {time(t.need)}
            </strong>
            <small>{date(t.need) === date(now) ? 'Today' : date(t.need)}</small>
          </div>
          <div className="status">
            <Status t={t} />
          </div>
          <Arrow />
        </button>
      ))}
    </div>
  )
}
function eventStyle(title: string) {
  if (title.includes('restarted')) return [Check, 'green'] as const
  if (title.includes('SOS') || /[Ff]ailed|[Rr]ejected/.test(title)) return [Siren, 'red'] as const
  if (title.includes('Offer')) return [CircleCheck, 'green'] as const
  if (title.includes('tock') || title === 'Ready') return [PackageCheck, 'blue'] as const
  if (title.includes('eplacement')) return [RefreshCw, 'purple'] as const
  if (title === 'Delivered' || title === 'Collected') return [Truck, 'blue'] as const
  return [Activity, 'green'] as const
}
export function Timeline({ events, compact = false }: { events: Log[]; compact?: boolean }) {
  const { now, data, view, page } = useApp()
  if (!events.length) return <Empty>No activity yet.</Empty>
  return (
    <div className={'timeline ' + (compact ? 'compact' : '')}>
      {events.map((e, i) => {
        const [Icon, tone] = eventStyle(e.title)
        const t = e.ticket ? req(data, e.ticket) : undefined
        const body = (
          <>
            <span className={'event-icon ' + tone}>
              <Icon size={16} />
            </span>
            <div className="event-body">
              <div className="event-line">
                <strong>{e.title}</strong>
                <span>{compact ? age(e.time, now) : date(e.time) + ' · ' + time(e.time, true)}</span>
              </div>
              <small>
                {compact
                  ? e.title === 'Offer confirmed'
                    ? e.actor
                    : t
                      ? partNo(t)
                      : e.detail
                  : [page !== 'Rescue' && t && '#' + t.id + ' · ' + partNo(t), e.actor, e.detail]
                      .filter(Boolean)
                      .join(' · ')}
              </small>
            </div>
          </>
        )
        return t && page !== 'Rescue' ? (
          <button className="event" key={i} onClick={() => view(t.id)}>
            {body}
          </button>
        ) : (
          <div className="event" key={i}>
            {body}
          </div>
        )
      })}
    </div>
  )
}
export function Dashboard() {
  const { data, now, buyer, go, modal } = useApp()
  const showNetwork = () => modal({ kind: 'tools', section: 'Directory' })
  const tickets = data.tickets.filter((t) => t.owner === buyer && active(data, t))
  const stats = [
    { name: 'Active SOS', n: tickets.length, icon: Siren, tone: 'red', target: 'Active' },
    {
      name: 'Confirmed offers',
      n: tickets.reduce((n, t) => n + offers(data, t, now).length, 0),
      icon: Handshake,
      tone: 'green',
      target: 'Offers',
    },
    {
      name: 'Reserved parts',
      n: data.orders.reduce(
        (n, o) => (held(o) && req(data, o.offer.ticket).owner === buyer ? n + o.qty : n),
        0,
      ),
      icon: PackageCheck,
      tone: 'blue',
      target: 'Reserved',
    },
    {
      name: 'Open replacements',
      n: data.orders.filter(openReplacement).length,
      icon: RefreshCw,
      tone: 'purple',
      target: 'Open',
    },
  ]
  return (
    <>
      <section className="hero">
        <div className="hero-art">
          <button
            type="button"
            aria-label="Open Part Rescue Radar"
            title="Open Part Rescue Radar"
            aria-controls="rescue-radar"
            onClick={() => {
              const radar = document.getElementById('rescue-radar')
              radar?.focus({ preventScroll: true })
              radar?.scrollIntoView({ block: 'center' })
            }}
          />
        </div>
        <div className="hero-content">
          <button
            type="button"
            className="location"
            title="Explore the industrial network"
            aria-haspopup="dialog"
            onClick={showNetwork}
          >
            <MapPin size={16} />
            Hingna MIDC, Nagpur
          </button>
          <h1>Rescue dashboard</h1>
          <div className="actions">
            <SOS />
            <AddStock />
          </div>
        </div>
      </section>
      <div className="stats">
        {stats.map(({ name, n, icon: Icon, tone, target }) => (
          <button
            className="card stat"
            key={name}
            onClick={() => go(target === 'Open' ? 'Replenishment' : 'Requests', target)}
          >
            <span className={'stat-icon ' + tone}>
              <Icon />
            </span>
            <div>
              <small>{name}</small>
              <b>{n}</b>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <h2>Active requests</h2>
            <button className="link" onClick={() => go('Requests')}>
              View all <ArrowRight />
            </button>
          </div>
          <RequestsList list={tickets.slice(0, 4)} />
        </section>
        <section className="card">
          <div className="card-header">
            <h2>Recent activity</h2>
            <button className="link" onClick={() => go('Activity')}>
              View all <ArrowRight />
            </button>
          </div>
          <Timeline events={data.events.slice(0, 4)} compact />
        </section>
      </div>
      <div className="dashboard-grid section-space sourcing">
        <Radar key={buyer} />
        <div className="stack">
          <form
            className="card pad stack"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              modal({
                kind: 'tools',
                section: 'Search',
                query: String(new FormData(e.currentTarget).get('q')).trim(),
              })
            }}
          >
            <div className="split">
              <h2>Find spare parts</h2>
              <button className="link" type="submit" aria-haspopup="dialog">
                Search <ArrowRight />
              </button>
            </div>
            <label className="search">
              <Search size={17} />
              <input
                type="search"
                name="q"
                aria-label="Search local stock"
                placeholder="Part, code or supplier"
              />
            </label>
          </form>
          <Downtime key={buyer} />
        </div>
      </div>
      <div className="action-strip actions">
        <button className="link" onClick={() => go('Factory overview')}>
          Factory workspace
        </button>
        <button className="link" onClick={() => go('Supplier overview')}>
          Supplier workspace
        </button>
        <button
          className="link"
          aria-haspopup="dialog"
          onClick={() => modal({ kind: 'tools', section: 'Register', role: 'supplier' })}
        >
          Join the Supply Network <ArrowRight />
        </button>
      </div>
    </>
  )
}
export function Requests() {
  const { data, now, buyer, go, filter } = useApp()
  const [query, setQuery] = useState('')
  const tabs = ['All', 'Active', 'Offers', 'Reserved', 'Restarted', 'Cancelled']
  const list = data.tickets.filter((t) => {
    if (
      t.owner !== buyer ||
      !(t.name + ' ' + partNo(t) + ' #' + t.id).toLowerCase().includes(query.toLowerCase())
    )
      return false
    const order = current(data, t.id)
    switch (filter) {
      case 'Active':
        return active(data, t)
      case 'Offers':
        return offers(data, t, now).length > 0
      case 'Reserved':
        return !!order && held(order)
      case 'Restarted':
        return order?.stage === 'Restarted'
      case 'Cancelled':
        return t.cancelled
      default:
        return true
    }
  })
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Requests</h1>
          <p>
            {firms[buyer].name} · {firms[buyer].site}
          </p>
        </div>
        <SOS />
      </div>
      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {tabs.map((tab) => (
              <button
                className={(filter || 'All') === tab ? 'selected' : ''}
                key={tab}
                onClick={() => go('Requests', tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search requests"
              placeholder="Search requests"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <RequestsList list={list} />
      </div>
    </>
  )
}
export function ActivityPage() {
  const { data } = useApp()
  return (
    <div className="narrow">
      <div className="page-head">
        <div>
          <h1>Network activity</h1>
          <p>Simulated notifications and recorded actions across the demo network</p>
        </div>
      </div>
      <div className="card">
        <Timeline events={data.events} />
      </div>
    </div>
  )
}
export function Coordinator() {
  const { data, now, view } = useApp()
  const items = data.tickets.flatMap((t) => {
    const tasks: string[] = []
    if (sourcing(data, t) && !offers(data, t, now).length)
      tasks.push(
        t.escalation === 'Repair assessment'
          ? 'Repair assessment · ' + firms[6].name
          : t.escalation
            ? 'Escalated for sourcing'
            : 'No confirmed offer',
      )
    if (active(data, t) && t.need < now) tasks.push('Past deadline')
    if (data.orders.some((o) => o.offer.ticket === t.id && openReplacement(o) && o.offer.due < now))
      tasks.push('Overdue replacement')
    if (
      data.offers.some(
        (o) => o.ticket === t.id && o.route === 'Replenish' && !o.dealerAccepted && o.expires > now,
      )
    )
      tasks.push('Dealer approval pending')
    return tasks.length ? [{ t, tasks }] : []
  })
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Coordinator queue</h1>
          <p>Unanswered requests, escalations and overdue actions across the cluster</p>
        </div>
        <BellRing />
      </div>
      <div className="card">
        {items.map(({ t, tasks }) => (
          <button key={t.id} className="list-item" onClick={() => view(t.id)}>
            <Identity part={t} sub={' · ' + firms[t.owner].name} />
            <div>
              <strong>{tasks.join(' · ')}</strong>
              <small>{urgency.includes(t.urgency) && t.urgency}</small>
            </div>
            <Arrow />
          </button>
        ))}
        {!items.length && <Empty>All caught up.</Empty>}
      </div>
      <div className="page-head">
        <h2>Demo network</h2>
      </div>
      <div className="grid-3">
        {firms.map((org) => (
          <div className="card pad" key={org.name}>
            <h3>{org.name}</h3>
            <p>
              {org.type} · {org.contact}
            </p>
            <small>{org.site}</small>
            {org.type === 'Repair shop' && (
              <small>
                <Wrench size={14} /> Motor and drive assessments
              </small>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
