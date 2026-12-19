import { useState } from 'react'
import { Factory, Store, Wrench, ArrowRight } from 'lucide-react'
import { areas } from './catalog'
import { areaOf, firms, free, fresh, normalized, offers } from './model'
import { Options } from './intake'
import { Empty, freshness, partNo, Tag, useApp } from './shared'

export function Radar() {
  const { data, now, buyer, modal, offline } = useApp()
  const [selected, set] = useState(1)
  const [list, showList] = useState(false)
  const peers = firms.map((_, i) => i).filter((i) => i !== buyer)
  const owner = peers.includes(selected) ? selected : peers[0]
  const org = firms[owner]
  const confirmed = data.tickets.filter((t) => t.owner === buyer).flatMap((t) => offers(data, t, now))
  const lots = (i: number) => data.lots.filter((l) => l.owner === i && free(data, l) > 0)
  const status = (i: number) =>
    firms[i].type === 'Repair shop'
      ? 'Assessment'
      : lots(i).length
        ? offline
          ? 'Cached'
          : lots(i).some((l) => confirmed.some((o) => o.lot === l.id))
            ? 'Offer confirmed'
            : lots(i).some((l) => fresh(l, now))
              ? 'Stock listed'
              : 'Check needed'
        : 'No surplus'
  return (
    <section id="rescue-radar" tabIndex={-1} aria-labelledby="radar-title" className="card stack pad radar">
      <div className="split">
        <h2 id="radar-title">Part Rescue Radar</h2>
        <div className="actions">
          <button className="link" onClick={() => modal({ kind: 'tools', section: 'Directory' })}>
            Directory
          </button>
          <button className="link" onClick={() => showList(!list)}>
            {list ? 'Show radar' : 'List view'}
          </button>
        </div>
      </div>
      <small>Simulated industrial network · Nagpur</small>
      {list ? (
        <div className="radar-list">
          {peers.map((i) => (
            <button key={i} className="split" onClick={() => set(i)} aria-pressed={i === owner}>
              {firms[i].name} <small>{status(i)}</small>
            </button>
          ))}
        </div>
      ) : (
        <div className="scope">
          <svg aria-hidden="true" viewBox="0 0 400 250" preserveAspectRatio="none">
            {[42, 81, 116].map((r) => (
              <ellipse cx="200" cy="125" key={r} rx={r * 1.6} ry={r} fill="none" stroke="#beded5" />
            ))}
            {peers.map((i, j) => (
              <line
                key={i}
                x1="200"
                y1="125"
                x2={200 + 156 * Math.sin((j * Math.PI) / 4)}
                y2={125 - 94 * Math.cos((j * Math.PI) / 4)}
                stroke={i === owner ? '#e74c26' : '#96c3b8'}
                strokeDasharray="4 4"
              />
            ))}
          </svg>
          <div className="hub" title={firms[buyer].name}>
            <Factory />
          </div>
          {peers.map((i, j) => {
            const Icon =
              firms[i].type === 'Repair shop' ? Wrench : firms[i].type === 'Factory' ? Factory : Store
            return (
              <button
                key={i}
                title={firms[i].name + ' · ' + status(i)}
                aria-label={firms[i].name + ' · ' + status(i)}
                aria-pressed={owner === i}
                onClick={() => set(i)}
                style={{
                  left: 50 + 39 * Math.sin((j * Math.PI) / 4) + '%',
                  top: 50 - 37.6 * Math.cos((j * Math.PI) / 4) + '%',
                }}
              >
                <Icon size={18} />
                <b>{lots(i).length}</b>
              </button>
            )
          })}
        </div>
      )}
      <div aria-live="polite" className="split">
        <div>
          <strong>{org.name}</strong>
          <small>
            {areaOf(owner)} · {status(owner)}
          </small>
          <small>
            {lots(owner)
              .map((l) => l.name)
              .join(', ') || org.type}
          </small>
        </div>
        <button
          className="link"
          onClick={() => modal({ kind: 'tools', section: 'Directory', query: org.name })}
        >
          Details
          <ArrowRight />
        </button>
      </div>
    </section>
  )
}
export default function Directory({
  partner,
  onBrowse,
}: { partner?: string; onBrowse?: (name: string) => void } = {}) {
  const { data, now, filter, go, offline, buyer } = useApp()
  const [query, set] = useState(partner ?? filter)
  const [area, choose] = useState('')
  const [kind, type] = useState('')
  const rows = firms
    .map((org, i) => ({ org, i, lots: data.lots.filter((l) => l.owner === i) }))
    .filter(
      ({ org, i, lots }) =>
        (!area || areaOf(i) === area) &&
        (!kind || org.type === kind) &&
        normalized(
          [org.name, org.contact, org.site, ...lots.map((l) => l.name + ' ' + partNo(l))].join(' '),
        ).includes(normalized(query)),
    )
  return (
    <div className="stack">
      <div>
        {!onBrowse && <h1>Industrial network</h1>}
        <p>Fictional organizations · Stock needs physical confirmation.</p>
      </div>
      <div className="card pad filter-fields">
        <label>
          Find a partner or part
          <input type="search" value={query} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          Industrial area
          <select value={area} onChange={(e) => choose(e.target.value)}>
            <option value="">All areas</option>
            <Options items={areas} />
          </select>
        </label>
        <label>
          Organization type
          <select value={kind} onChange={(e) => type(e.target.value)}>
            <option value="">All partners</option>
            <Options items={['Dealer', 'Factory', 'Repair shop']} />
          </select>
        </label>
      </div>
      <div className="grid-2">
        {rows.map(({ org, i, lots }) => {
          const available = lots.some((l) => free(data, l) > 0)
          return (
            <article key={org.name} className="card pad stack">
              <div className="split">
                <h3>{org.name}</h3>
                <Tag tone={available ? 'green' : 'gray'}>
                  {org.type === 'Repair shop'
                    ? 'Assessment'
                    : available
                      ? offline
                        ? 'Cached listing'
                        : 'Stock listed'
                      : 'No surplus'}
                </Tag>
              </div>
              <small>
                {org.type} · {areaOf(i)} · {org.km} km from Aarav Motors
              </small>
              <details open={rows.length === 1}>
                <summary>Organization details</summary>
                <p>
                  {org.contact} · {org.site}
                </p>
                {lots.map((l) => (
                  <p key={l.id}>
                    {partNo(l)} · {free(data, l)} {l.unit} · {freshness(l, now)}
                  </p>
                ))}
                {org.type === 'Repair shop' && <p>Motor and drive assessments by referral through an SOS.</p>}
              </details>
              {available && i !== buyer && (
                <button
                  className="link"
                  onClick={() => (onBrowse ? onBrowse(org.name) : go('Find spare parts', org.name))}
                >
                  Browse listings <ArrowRight />
                </button>
              )}
            </article>
          )
        })}
      </div>
      {!rows.length && <Empty>No partners match these filters.</Empty>}
    </div>
  )
}
