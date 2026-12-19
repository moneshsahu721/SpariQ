import { areaOf, firms, free, match, normalized, type State, type Part, type Lot } from './model'

export const areas = [...new Set(firms.map((_, i) => areaOf(i)))]
export const km = (buyer: number, l: Lot) => Number((firms[buyer].km + firms[l.owner].km).toFixed(1))
export type Criteria = {
  query: string
  name: string
  code: string
  make: string
  specs: string
  qty: string
  category: string
  area: string
  urgency: string
  sort: string
  compare?: boolean
}
export interface CatalogService {
  search(s: State, buyer: number, c: Criteria): Promise<number[]>
}
const includes = (value: string, query: string) => normalized(value).includes(normalized(query))
export function requirement(c: Criteria, l: Lot): Part {
  return {
    name: c.name,
    category: c.category || l.category,
    unit: l.unit,
    make: c.make,
    code: c.code,
    specs: c.specs,
    description: '',
  }
}
export function canRequest(required: Part, l: Lot) {
  const type = match(required, l)
  return (
    type !== 'Mismatch' &&
    type !== 'Possible alternative' &&
    match(l, l) === 'Exact match' &&
    !!l.specs &&
    (!required.make || normalized(required.make) === normalized(l.make)) &&
    (!required.code || normalized(required.code) === normalized(l.code))
  )
}
export function classification(required: Part, l: Lot) {
  const m = match(required, l)
  if (m === 'Exact match' && required.specs?.trim()) return 'Exact specification match'
  if (m === 'Mismatch') return 'Specification mismatch'
  if (m === 'Possible alternative') return 'Potential alternative'
  return 'Missing information'
}
export const demoCatalog: CatalogService = {
  async search(s, buyer, c) {
    const rows = s.lots.filter(
      (l) =>
        l.owner !== buyer &&
        (!c.area || c.area === areaOf(l.owner)) &&
        (!c.category || l.category === c.category) &&
        includes(l.name, c.name) &&
        (c.compare && c.code.trim()
          ? includes(l.code, c.code.trim().split(/[-/ ]/)[0])
          : includes(l.make, c.make) && includes(l.code, c.code) && includes(l.specs || '', c.specs)) &&
        includes([l.name, l.make, l.code, l.category, l.specs, firms[l.owner].name].join(' '), c.query) &&
        free(s, l) >= Number(c.qty),
    )
    const score = (l: Lot) =>
      c.sort === 'Quantity' ? -free(s, l) : c.sort === 'Freshness' ? -l.checked : km(buyer, l)
    return rows.sort((a, b) => score(a) - score(b)).map((l) => l.id)
  },
}
