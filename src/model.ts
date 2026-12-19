export const minute = 60000
export const hour = 60 * minute
export const holdDuration = 30 * minute
export const categories = [
  'Bearing',
  'Belt',
  'Motor',
  'Valve',
  'Sensor',
  'Electrical relay',
  'Mechanical seal',
  'Other',
]
export const units = ['pcs', 'sets', 'm']
export const conditions = ['New', 'Unused old stock', 'Used', 'Repaired', 'Refurbished']
export const urgency = ['Production stopped', 'Degraded production', 'Planned maintenance']
export const transport = ['Arranged delivery', 'Self-pickup']
export const firms = [
  { name: 'Aarav Motors', type: 'Factory', site: 'Gate 2, C-14, Hingna MIDC', contact: 'Anil Rao', km: 0 },
  {
    name: 'Pragati Engineering',
    type: 'Factory',
    site: 'Stores, B-8, Hingna MIDC',
    contact: 'Neha Patil',
    km: 3.2,
  },
  { name: 'Vidarbha Spares', type: 'Dealer', site: 'Shop 8, Central Road', contact: 'Rahul Kale', km: 5.4 },
  { name: 'Orion Castings', type: 'Factory', site: 'Gate 1, A-9, Hingna MIDC', contact: 'Dev Roy', km: 1.6 },
  { name: 'Kiran Drives', type: 'Dealer', site: 'Unit 6, D-10, Hingna MIDC', contact: 'Sana Ali', km: 7.1 },
  {
    name: 'Axis Fabrication',
    type: 'Factory',
    site: 'Unit 12, F-6, Hingna MIDC',
    contact: 'Pranav Shah',
    km: 4.8,
  },
  {
    name: 'Nexa Repairs',
    type: 'Repair shop',
    site: 'Bay 4, F-2, Hingna MIDC',
    contact: 'Jai Singh',
    km: 6.3,
  },
  { name: 'Summit Automation', type: 'Dealer', site: 'Unit 18, MIHAN', contact: 'Zoya Khan', km: 11.8 },
  { name: 'Delta Pumps', type: 'Factory', site: 'Gate 3, Butibori MIDC', contact: 'Isha Roy', km: 19.5 },
]
export const areaOf = (owner: number) =>
  owner === 7 ? 'MIHAN' : owner === 8 ? 'Butibori MIDC' : 'Hingna MIDC'
export const coordinator = 'Cluster coordinator'
export const dealerFor = (supplier: number) => (supplier === 2 ? 4 : 2)
export type Part = {
  name: string
  make: string
  code: string
  category: string
  unit: string
  description: string
  photo?: string
  specs?: string
}
export type Lot = Part & {
  id: number
  owner: number
  condition: string
  count: number
  floor: number
  checked: number
  updated?: number
}
export type Requirement = Part & {
  qty: number
  need: number
  destination: string
  machine?: string
  target?: number
  urgency: string
  transport: string
}
export type Ticket = Requirement & {
  id: number
  owner: number
  created: number
  cancelled?: boolean
  escalation?: 'Coordinator' | 'Repair assessment'
}
export type Quote = {
  route: 'Buy' | 'Replenish'
  price: number
  delivery: number
  ready: number
  due: number
  condition: string
  actualCode: string
  available: number
}
export type Offer = Quote & {
  ticket: number
  lot: number
  confirmed: number
  expires: number
  dealerAccepted?: number
}
export const stages = [
  'Reserved',
  'Ready',
  'Collected',
  'Delivered',
  'Accepted',
  'Installed',
  'Restarted',
] as const
export const replacementStages = ['Dealer confirmed', 'Ordered', 'Received', 'Accepted'] as const
export type Order = {
  id: number
  offer: Offer
  stage: (typeof stages)[number] | 'Cancelled' | 'Expired' | 'Rejected' | 'Failed'
  replacement?: (typeof replacementStages)[number]
  until: number
  qty: number
  reserved: number
}
export type Log = { ticket?: number; title: string; actor: string; time: number; detail?: string }
export type State = {
  lots: Lot[]
  tickets: Ticket[]
  offers: Offer[]
  orders: Order[]
  events: Log[]
  responses: Record<
    string,
    'Acknowledged' | 'Declined' | 'Unavailable' | 'Clarification requested' | 'Clarified'
  >
}
export type Edit = (data: State, now: number) => void
export const req = (s: State, id: number) => s.tickets.find((t) => t.id === id)!
export const stock = (s: State, id: number) => s.lots.find((l) => l.id === id)!
export const held = (o: Order) => o.stage === 'Reserved' || o.stage === 'Ready'
export const current = (s: State, id: number) =>
  s.orders.find((o) => o.offer.ticket === id && stages.some((x) => x === o.stage))
export const active = (s: State, t: Ticket) => !t.cancelled && current(s, t.id)?.stage !== 'Restarted'
export const sourcing = (s: State, t: Ticket) => !t.cancelled && !current(s, t.id)
export const reserved = (s: State, l: Lot) =>
  s.orders.reduce((n, o) => (held(o) && o.offer.lot === l.id ? n + o.qty : n), 0)
export const free = (s: State, l: Lot) => Math.max(0, l.count - reserved(s, l) - l.floor)
export const fresh = (l: Lot, now: number) => l.checked > 0 && now - l.checked < 24 * hour
export const openReplacement = (o: Order) => !!o.replacement && o.replacement !== 'Accepted'
export const priceTotal = (o: Quote) => o.price + 399 + o.delivery
export const key = (t: number, l: number) => t + '-' + l
export const offerFor = (s: State, t: number, l: number) =>
  s.offers.find((o) => o.ticket === t && o.lot === l)
export const eligible = (s: State, t: Ticket) =>
  s.lots.filter((l) => l.category === t.category && l.owner !== t.owner && (!t.target || t.target === l.id))
export const normalized = (v: string) => v.trim().replace(/\s+/g, ' ').toUpperCase()
export const unknown = (value: string) =>
  /^(UNKNOWN|N\/?A|UNSURE|UNSPECIFIED|-|TBD|NONE|NULL|NOT KNOWN)?$|\?/.test(normalized(value))
export function match(t: Part, l: Part) {
  if (l.category !== t.category || l.unit !== t.unit) return 'Mismatch'
  if (t.specs?.trim()) {
    if (!l.specs?.trim() || unknown(l.specs) || unknown(t.specs)) return 'Incomplete'
    if (normalized(l.specs) !== normalized(t.specs)) return 'Mismatch'
  }
  if ([l.code, t.code, t.make, l.make].some(unknown)) return 'Incomplete'
  if (normalized(t.code) !== normalized(l.code)) return 'Mismatch'
  if (normalized(t.make) !== normalized(l.make)) return 'Possible alternative'
  return 'Exact match'
}
export const valid = (s: State, o: Offer, now: number) => {
  const l = stock(s, o.lot),
    t = req(s, o.ticket)
  return (
    sourcing(s, t) &&
    o.expires > now &&
    fresh(l, now) &&
    match(t, l) === 'Exact match' &&
    l.condition === o.condition &&
    o.available >= t.qty &&
    free(s, l) >= t.qty &&
    (o.route === 'Buy' || o.due > now)
  )
}
export const offers = (s: State, t: Ticket, now: number) =>
  s.offers.filter((o) => o.ticket === t.id && valid(s, o, now))
export function distance(t: Ticket, l: Lot) {
  return Math.round((firms[t.owner].km + firms[l.owner].km) * 10) / 10
}
export function arrival(s: State, o: Offer, now: number) {
  const t = req(s, o.ticket)
  const travel = Math.ceil(distance(t, stock(s, o.lot)) * 3)
  const pickup = t.transport === transport[1] ? travel : 10
  return { travel, pickup, eta: Math.max(now + pickup * minute, o.ready) + (travel + 5) * minute }
}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
export function log(
  s: State,
  time: number,
  ticket: number | undefined,
  title: string,
  actor: string,
  detail?: string,
) {
  s.events.unshift({ ticket, time, title, actor, detail })
}
const whole = (n: number) => Number.isSafeInteger(n) && n >= 0
export function addTicket(s: State, input: Requirement, owner: number, now: number) {
  check(input.need > now, 'Choose a future required-by time.')
  check(
    whole(input.qty) && input.qty > 0 && input.destination.trim(),
    'Enter a positive quantity and destination.',
  )
  check(
    input.name.trim() &&
      (!unknown(input.code) || input.description.trim() || input.specs?.trim() || input.photo),
    'Add a description or photo for an unknown part number.',
  )
  const t = { ...input, owner, id: (s.tickets[0]?.id ?? 1040) + 1, created: now }
  if (t.target) {
    const l = stock(s, t.target)
    check(
      l && l.owner !== owner && match(t, l) === 'Exact match' && free(s, l) >= t.qty,
      'Listing changed or insufficient stock. Review the requirement or raise a general SOS.',
    )
  }
  s.tickets.unshift(t)
  log(s, now, t.id, 'SOS raised', firms[owner].name)
  return t.id
}
export function addLot(s: State, input: Lot, now: number) {
  check(
    input.name.trim() && whole(input.floor) && whole(input.count) && input.floor <= input.count,
    'Check the part name and stock quantities.',
  )
  s.lots.unshift({ ...input, id: Math.max(0, ...s.lots.map((l) => l.id)) + 1, checked: 0, updated: now })
  log(s, now, undefined, 'Stock added', firms[input.owner].name, input.name)
}
export function updateStock(s: State, lot: Lot, now: number, verified: boolean) {
  const l = stock(s, lot.id)
  check(
    l &&
      lot.owner === l.owner &&
      whole(lot.count) &&
      whole(lot.floor) &&
      lot.count >= reserved(s, l) + lot.floor,
    'Quantity must cover protected and reserved units.',
  )
  check(lot.name.trim() && conditions.includes(lot.condition), 'Check the part and condition.')
  const identityChanged = ['code', 'make', 'specs', 'name', 'condition'].some(
    (k) => l[k as keyof Lot] !== lot[k as keyof Lot],
  )
  check(
    !identityChanged ||
      (!s.orders.some((o) => o.offer.lot === l.id && (held(o) || openReplacement(o))) &&
        !s.tickets.some((t) => t.target === l.id && sourcing(s, t))),
    'Keep specifications unchanged while a request, hold or replacement is open.',
  )
  if (identityChanged || l.count !== lot.count) s.offers = s.offers.filter((o) => o.lot !== l.id)
  Object.assign(l, lot, { checked: verified ? now : 0, updated: now })
  log(s, now, undefined, verified ? 'Stock verified' : 'Stock updated', firms[l.owner].name, l.name)
}
export function setFloor(s: State, id: number, floor: number, now: number) {
  const l = stock(s, id)
  check(
    whole(floor) && floor <= l.count - reserved(s, l),
    'Minimum kept cannot include held units or exceed stock.',
  )
  l.floor = floor
  l.updated = now
  log(s, now, undefined, 'Stock floor updated', firms[l.owner].name, l.name + ' · ' + floor + ' protected')
}
function clearOffers(s: State, id: number) {
  s.offers = s.offers.filter((o) => o.ticket !== id)
  for (const k of Object.keys(s.responses)) if (k.startsWith(id + '-')) delete s.responses[k]
}
export function respond(
  s: State,
  id: number,
  lot: number,
  response: State['responses'][string],
  now: number,
) {
  check(sourcing(s, req(s, id)), 'This request is no longer sourcing.')
  s.responses[key(id, lot)] = response
  s.offers = s.offers.filter((o) => o.ticket !== id || o.lot !== lot)
  log(s, now, id, response, firms[stock(s, lot).owner].name)
}
export function confirm(s: State, id: number, lot: number, quote: Quote, now: number) {
  const t = req(s, id),
    l = stock(s, lot)
  check(sourcing(s, t) && eligible(s, t).includes(l), 'This request is no longer available.')
  check(
    match(t, l) === 'Exact match' && normalized(quote.actualCode) === normalized(l.code),
    'Check the full manufacturer and code, including suffixes.',
  )
  check(
    whole(quote.available) && quote.available >= t.qty && quote.available <= free(s, l),
    'Insufficient releasable stock. Check the minimum kept and held units.',
  )
  check(quote.ready >= now && whole(quote.price) && whole(quote.delivery), 'Check readiness and charges.')
  check(quote.route === 'Buy' || quote.due > quote.ready, 'Replacement must be due after pickup readiness.')
  l.checked = now
  l.condition = quote.condition
  s.offers = s.offers.filter((o) => o.ticket !== id || o.lot !== lot)
  s.offers.push({ ...quote, ticket: id, lot, confirmed: now, expires: now + 30 * minute })
  delete s.responses[key(id, lot)]
  log(
    s,
    now,
    id,
    'Offer confirmed',
    firms[l.owner].name,
    quote.route === 'Buy' ? 'Purchase' : 'Replacement pending dealer approval',
  )
}
export function dealerAccept(s: State, offer: Offer, now: number) {
  const o = offerFor(s, offer.ticket, offer.lot)
  check(
    o && o.confirmed === offer.confirmed && valid(s, o, now) && o.route === 'Replenish' && !o.dealerAccepted,
    'Review the latest offer first.',
  )
  o.dealerAccepted = now
  log(s, now, o.ticket, 'Dealer confirmed', firms[dealerFor(stock(s, o.lot).owner)].name)
}
export function reserve(s: State, offer: Offer, technical: boolean, terms: boolean, now: number) {
  check(technical && terms, 'Approve both suitability and terms first.')
  const o = offerFor(s, offer.ticket, offer.lot)
  check(
    o && o.confirmed === offer.confirmed && valid(s, o, now),
    'Offer expired, changed or insufficient releasable stock. Request a fresh confirmation.',
  )
  check(o.route === 'Buy' || o.dealerAccepted, 'Waiting for dealer acceptance.')
  check(o.ready < now + holdDuration, 'This hold would expire before pickup.')
  const t = req(s, o.ticket)
  s.orders.unshift({
    id: (s.orders[0]?.id ?? 0) + 1,
    offer: { ...o },
    qty: t.qty,
    stage: 'Reserved',
    reserved: now,
    until: now + holdDuration,
    replacement: o.route === 'Replenish' ? 'Dealer confirmed' : undefined,
  })
  t.escalation = undefined
  clearOffers(s, t.id)
  log(s, now, t.id, 'Stock reserved', firms[t.owner].name, 'Suitability and terms accepted · 30 min hold')
}
export function cancel(s: State, id: number, now: number) {
  const t = req(s, id)
  check(sourcing(s, t), 'Release the hold before cancelling this SOS.')
  clearOffers(s, id)
  t.cancelled = true
  log(s, now, id, 'SOS cancelled', firms[t.owner].name)
}
export function escalate(s: State, id: number, kind: NonNullable<Ticket['escalation']>, now: number) {
  const t = req(s, id)
  check(sourcing(s, t), 'This SOS is no longer sourcing.')
  t.escalation = kind
  if (kind === 'Coordinator') t.target = undefined
  log(
    s,
    now,
    id,
    kind === 'Coordinator' ? 'Escalated to coordinator' : 'Repair assessment requested',
    kind === 'Coordinator' ? coordinator : firms[6].name,
  )
}
export function release(s: State, order: Order, now: number, expired = false) {
  const o = s.orders.find((v) => v.id === order.id)
  check(o && held(o), 'Hold already released or collected.')
  o.stage = expired ? 'Expired' : 'Cancelled'
  o.replacement = undefined
  log(
    s,
    now,
    o.offer.ticket,
    expired ? 'Hold expired' : 'Hold cancelled',
    'Stock released',
    'Sourcing reopened',
  )
}
export function expire(s: State, now: number) {
  for (const o of s.orders) if (held(o) && o.until <= now) release(s, o, now, true)
}
export function progress(
  s: State,
  order: Order,
  now: number,
  received?: number,
  inspected?: boolean,
  problem?: string,
) {
  const o = s.orders.find((v) => v.id === order.id)
  check(
    o && o.stage === order.stage && o.stage !== 'Restarted' && current(s, o.offer.ticket) === o,
    'Order status changed. Review the latest details.',
  )
  const l = stock(s, o.offer.lot),
    t = req(s, o.offer.ticket)
  check(!held(o) || o.until > now, 'The hold expired.')
  if (problem) {
    check(o.stage === 'Delivered' || o.stage === 'Collected', 'Cannot reject this order.')
    o.stage = o.stage === 'Delivered' ? 'Rejected' : 'Failed'
    t.target = undefined
    log(
      s,
      now,
      t.id,
      o.stage === 'Failed' ? 'Delivery failed' : 'Part rejected',
      firms[t.owner].name,
      problem + ' · Sourcing reopened',
    )
    return
  }
  if (o.stage === 'Delivered')
    check(inspected && received === o.qty, 'Inspect the part and verify the full quantity before accepting.')
  if (o.stage === 'Ready') {
    check(l.count - reserved(s, l) >= l.floor, 'Protected stock cannot be released.')
    l.count -= o.qty
    l.updated = now
  }
  o.stage = stages[stages.findIndex((x) => x === o.stage) + 1]
  const actor =
    o.stage === 'Ready'
      ? firms[l.owner].name
      : ['Collected', 'Delivered'].includes(o.stage)
        ? 'Simulated handover'
        : firms[t.owner].name
  log(
    s,
    now,
    t.id,
    o.stage === 'Restarted' ? 'Production restarted' : o.stage,
    actor,
    o.stage === 'Accepted' ? received + ' inspected' : undefined,
  )
}
export function replenish(s: State, order: Order, now: number) {
  const o = s.orders.find((v) => v.id === order.id)
  check(
    o && openReplacement(o) && o.replacement === order.replacement && !held(o),
    'Collection must take place first. Check the current replacement status.',
  )
  const l = stock(s, o.offer.lot)
  o.replacement = replacementStages[replacementStages.findIndex((x) => x === o.replacement) + 1]
  if (o.replacement === 'Accepted') {
    l.count += o.qty
    l.checked = now
  }
  log(
    s,
    now,
    o.offer.ticket,
    'Replacement ' + o.replacement.toLowerCase(),
    firms[o.replacement === 'Ordered' ? dealerFor(l.owner) : l.owner].name,
  )
}
