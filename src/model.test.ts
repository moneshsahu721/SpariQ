import { describe, expect, it } from 'vitest'
import {
  addTicket,
  arrival,
  confirm,
  current,
  dealerAccept,
  expire,
  free,
  fresh,
  match,
  minute,
  offers,
  priceTotal,
  progress,
  release,
  replenish,
  req,
  reserve,
  reserved,
  setFloor,
  sourcing,
  stock,
  valid,
  type State,
} from './model'
import { seed } from './sample'

const now = Date.parse('2026-12-19T10:00:00Z')
const bearing = 1044
function offer(s: State, ticket = bearing, lot = 1, exchange = true) {
  confirm(
    s,
    ticket,
    lot,
    {
      route: exchange ? 'Replenish' : 'Buy',
      actualCode: '6205-2RS1/C3',
      available: 1,
      price: 850,
      delivery: 150,
      ready: now + 5 * minute,
      due: now + 120 * minute,
      condition: 'New',
    },
    now,
  )
  return offers(s, req(s, ticket), now)[0]
}
function reservedState() {
  const s = seed(now)
  const o = offer(s)
  dealerAccept(s, o, now)
  reserve(s, o, true, true, now)
  return s
}
describe('Discovery', () => {
  it('keeps suffixes, unknowns and different manufacturers distinct', () => {
    const s = seed(now)
    const t = req(s, bearing)
    expect([1, 2, 3, 4, 5].map((id) => match(t, stock(s, id)))).toEqual([
      'Exact match',
      'Exact match',
      'Incomplete',
      'Mismatch',
      'Possible alternative',
    ])
    expect(match({ ...t, make: 'Unknown' }, stock(s, 1))).toBe('Incomplete')
    expect(match({ ...t, code: '6205-2RS1/C2' }, stock(s, 1))).toBe('Mismatch')
    expect(match({ ...t, unit: 'sets' }, stock(s, 1))).toBe('Mismatch')
    for (const id of [3, 4, 5]) expect(() => offer(s, bearing, id)).toThrow()
  })
  it('requires physical confirmation on stale stock and invalidates old offers', () => {
    const s = seed(now)
    const l = stock(s, 2)
    expect(fresh(l, now)).toBe(false)
    expect(offers(s, req(s, bearing), now)).toHaveLength(0)
    const o = offer(s, bearing, 2, false)
    expect(fresh(l, now)).toBe(true)
    expect(valid(s, o, now)).toBe(true)
    expect(() => reserve(s, o, true, true, now + 30 * minute)).toThrow()
  })
  it('uses the later of pickup and readiness, then travel and handover', () => {
    const s = seed(now)
    const o = offer(s)
    expect(arrival(s, o, now).eta).toBe(now + 25 * minute)
    expect(arrival(s, { ...o, ready: now + 40 * minute }, now).eta).toBe(now + 55 * minute)
  })
})
describe('Protected release', () => {
  it('keeps a later offer visible until a hold can cover its pickup', () => {
    const s = seed(now)
    const o = offer(s, bearing, 1, false)
    o.ready = now + 40 * minute
    expect(() => reserve(s, o, true, true, now)).toThrow(/before pickup/)
    reserve(s, o, true, true, now + 15 * minute)
    expect(s.orders[0].stage).toBe('Reserved')
  })
  it('requires an accepted dealer commitment and separate approvals', () => {
    const s = seed(now)
    const o = offer(s)
    expect(o.dealerAccepted).toBeUndefined()
    expect(() => reserve(s, o, true, true, now)).toThrow(/dealer/)
    dealerAccept(s, o, now)
    expect(() => reserve(s, o, true, false, now)).toThrow()
    expect(() => reserve(s, o, false, true, now)).toThrow()
    expect(priceTotal(o)).toBe(1399)
  })
  it('does not double allocate the last releasable unit across confirmed requests', () => {
    const s = seed(now)
    const id = addTicket(s, req(s, bearing), 0, now)
    const a = offer(s, bearing, 1, false),
      b = offer(s, id, 1, false)
    reserve(s, a, true, true, now)
    expect(free(s, stock(s, 1))).toBe(0)
    expect(() => reserve(s, b, true, true, now)).toThrow()
    expect(() => reserve(s, a, true, true, now)).toThrow()
    expect(() => offer(s, id)).toThrow()
    expect(() => setFloor(s, 1, 3, now)).toThrow()
    release(s, s.orders[0], now)
    expect(free(s, stock(s, 1))).toBe(1)
    reserve(s, b, true, true, now)
    expect(s.orders[0].replacement).toBeUndefined()
  })
  it('expires held stock until collection and clears the replacement', () => {
    const s = reservedState()
    const o = s.orders[0]
    progress(s, o, now)
    expire(s, now + 30 * minute)
    expect(o.stage).toBe('Expired')
    expect(o.replacement).toBeUndefined()
    expect(free(s, stock(s, 1))).toBe(1)
    expect(current(s, bearing)).toBeUndefined()
  })
})
describe('Fulfilment', () => {
  it('separates delivery, inspection, acceptance, installation, restart and replacement', () => {
    const s = reservedState(),
      l = stock(s, 1),
      o = s.orders[0]
    expect(reserved(s, l)).toBe(1)
    expect(() => replenish(s, o, now)).toThrow()
    progress(s, o, now)
    progress(s, o, now)
    expect(l.count).toBe(2)
    expect(reserved(s, l)).toBe(0)
    progress(s, o, now)
    expect(o.stage).toBe('Delivered')
    expect(() => progress(s, o, now, 1, false)).toThrow()
    expect(() => progress(s, o, now, 2, true)).toThrow()
    progress(s, o, now, 1, true)
    expect(o.stage).toBe('Accepted')
    progress(s, o, now)
    expect(o.stage).toBe('Installed')
    progress(s, o, now)
    expect(o.stage).toBe('Restarted')
    expect(o.replacement).toBe('Dealer confirmed')
    replenish(s, o, now)
    replenish(s, o, now)
    expect(l.count).toBe(2)
    replenish(s, o, now)
    expect(l.count).toBe(3)
    expect(() => replenish(s, o, now)).toThrow()
  })
  it.each(['Delivery failed', 'Wrong part', 'Damaged part'])(
    'reopens sourcing on %s without returning collected stock',
    (reason) => {
      const s = reservedState(),
        o = s.orders[0]
      progress(s, o, now)
      progress(s, o, now)
      if (reason !== 'Delivery failed') progress(s, o, now)
      progress(s, o, now, undefined, false, reason)
      expect(sourcing(s, req(s, bearing))).toBe(true)
      expect(stock(s, 1).count).toBe(2)
      expect(
        s.events.filter((e) => e.ticket === bearing).some((e) => e.title === 'Production restarted'),
      ).toBe(false)
    },
  )
})
