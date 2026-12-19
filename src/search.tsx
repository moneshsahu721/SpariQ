import { useEffect, useState } from 'react'
import { Filter, Search, Siren } from 'lucide-react'
import { areas, canRequest, demoCatalog, km, requirement, type Criteria } from './catalog'
import { categories, firms, free, stock, urgency } from './model'
import { Empty, freshness, Identity, useApp } from './shared'
import { Options } from './intake'

import { MatchTag } from './inspector'
const blank: Criteria = {
  query: '',
  code: '',
  name: '',
  make: '',
  specs: '',
  qty: '1',
  category: '',
  area: '',
  urgency: urgency[0],
  sort: 'Distance',
}
const sampleSearch = {
  ...blank,
  code: '6205-2RS1/C3',
  make: 'SKF',
  category: 'Bearing',
  specs: '25 x 52 x 15 mm, C3',
}
export default function PartSearch({ initialQuery }: { initialQuery?: string | null } = {}) {
  const { data, buyer, now, modal, filter: routeFilter, offline } = useApp()
  const filter = initialQuery ?? routeFilter
  const [c, set] = useState<Criteria>(() =>
    filter || initialQuery === ''
      ? { ...blank, query: filter }
      : { ...blank, ...JSON.parse(sessionStorage.getItem('sparesetu:search') || '{}') },
  )
  const [expanded, toggleFilters] = useState(
    Boolean(
      c.code ||
      c.name ||
      c.make ||
      c.specs ||
      c.category ||
      c.area ||
      c.qty !== '1' ||
      c.urgency !== blank.urgency,
    ),
  )
  const showFilters = initialQuery === undefined || expanded
  const [ids, results] = useState<number[] | null>(null)
  const [failure, fail] = useState(false)
  const valid = Number.isSafeInteger(Number(c.qty)) && Number(c.qty) > 0
  useEffect(() => {
    sessionStorage.setItem('sparesetu:search', JSON.stringify(c))
    let active = true
    results(null)
    fail(false)
    const timer = setTimeout(
      () =>
        demoCatalog
          .search(data, buyer, c)
          .then((ids) => {
            if (active) results(ids)
          })
          .catch(() => {
            if (active) fail(true)
          }),
      120,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [c, buyer, data])
  function field(k: Exclude<keyof Criteria, 'compare'>) {
    return {
      value: c[k],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        set({ ...c, [k]: e.target.value }),
    }
  }
  const emergency = () =>
    modal({
      kind: 'sos',
      prefill: {
        name: c.name || c.query,
        make: c.make,
        code: c.code,
        specs: c.specs,
        qty: Number(c.qty) || 1,
        category: c.category || 'Other',
        urgency: c.urgency,
      },
    })
  return (
    <div className="stack">
      <div className="split">
        {initialQuery === undefined ? <h1>Find spare parts</h1> : <strong>Local inventory</strong>}
        <button
          className="link"
          onClick={() => {
            set(sampleSearch)
            toggleFilters(true)
          }}
        >
          Use sample bearing
        </button>
      </div>
      <div className="card pad stack">
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Search inventory"
            placeholder="Part number, name, supplier or specification"
            type="search"
            {...field('query')}
          />
        </label>
        {initialQuery !== undefined && (
          <button className="link" aria-expanded={expanded} onClick={() => toggleFilters(!expanded)}>
            <Filter />
            {expanded ? 'Hide technical filters' : 'Technical filters'}
          </button>
        )}
        {showFilters && (
          <div className="filter-fields">
            {(['code', 'name', 'make', 'specs'] as const).map((k, i) => (
              <label key={k}>
                {['Part number', 'Component name', 'Manufacturer', 'Technical specifications'][i]}
                <input {...field(k)} />
              </label>
            ))}
            <label>
              Category
              <select {...field('category')}>
                <option value="">All categories</option>
                <Options items={categories} />
              </select>
            </label>
            <label>
              Industrial area
              <select {...field('area')}>
                <option value="">All areas</option>
                <Options items={areas} />
              </select>
            </label>
            <label>
              Minimum quantity
              <input type="number" min="1" required {...field('qty')} />
            </label>
            <label>
              Urgency
              <select {...field('urgency')}>
                <Options items={urgency} />
              </select>
            </label>
          </div>
        )}
        {c.code.trim() && (
          <label className="check">
            <input
              type="checkbox"
              checked={!!c.compare}
              onChange={(e) => set({ ...c, compare: e.target.checked })}
            />
            Compare other manufacturers and specifications with the same base number
          </label>
        )}
        <div className="split">
          <button className="link" onClick={() => set(blank)}>
            <Filter />
            Clear filters
          </button>
          <label className="inline">
            Sort by
            <select {...field('sort')}>
              <Options items={['Distance', 'Quantity', 'Freshness']} />
            </select>
          </label>
        </div>
      </div>
      <div className="split">
        <strong role="status">
          {!valid
            ? 'Enter a positive whole quantity'
            : failure
              ? 'Search unavailable'
              : ids === null
                ? 'Searching…'
                : ids.length + ' listings · ' + (offline ? 'Offline snapshot' : 'Supplier check required')}
        </strong>
        <button className="btn sos small" disabled={!valid} onClick={emergency}>
          <Siren />
          {offline ? 'Prepare SOS draft' : 'Raise sourcing SOS'}
        </button>
      </div>
      {valid && ids?.length === 0 && (
        <Empty>No matching stock. Broaden your filters or send the requirement to the network.</Empty>
      )}
      {valid &&
        ids?.map((id) => {
          const l = stock(data, id)
          if (!l) return null
          const required = requirement(c, l)
          const distance = km(buyer, l)
          const open = () =>
            modal({ kind: 'inspectLot', lot: l.id, required, qty: Number(c.qty), urgency: c.urgency })
          return (
            <article key={l.id} className="card pad stack">
              <div className="split">
                <Identity part={l} />
                <MatchTag required={required} l={l} />
              </div>
              <div className="filter-fields">
                <div>
                  <small>Specifications</small>
                  {l.specs || 'Unknown'}
                </div>
                <div>
                  <small>Supplier · {distance} km</small>
                  {firms[l.owner].name}
                </div>
                <div>
                  <small>{freshness(l, now)}</small>
                  {free(data, l)} {l.unit} listed
                </div>
                <div>
                  <small>Readiness unknown</small>~{Math.ceil(distance * 3) + 5} min after pickup
                </div>
              </div>
              <div className="split">
                <small>Travel estimate · 3 min/km + 5 min handover</small>
                <div className="actions">
                  <button className="link" onClick={open}>
                    View details
                  </button>
                  <button className="btn small secondary" disabled={!canRequest(required, l)} onClick={open}>
                    {offline ? 'Review for draft' : 'Request confirmation'}
                  </button>
                </div>
              </div>
            </article>
          )
        })}
    </div>
  )
}
