import {
  addTicket,
  confirm,
  dealerAccept,
  firms,
  hour,
  minute,
  offerFor,
  progress,
  replenish,
  reserve,
  stock,
  transport,
  urgency,
  type Lot,
  type State,
} from './model'

export function extendDemo(s: State, now: number) {
  if (s.lots.some((l) => l.id === -1)) return s
  const specs = [
    '25 x 52 x 15 mm, C3',
    '25 x 52 x 15 mm, C3',
    '',
    '25 x 52 x 15 mm, CN',
    '25 x 52 x 15 mm, C3',
    'BX, 42 in',
    'BX, 42 in',
    '1.5 kW, 4 pole',
    '25 mm, brass',
    '1.5 kW, 4 pole',
    'BX, 42 in',
  ]
  for (const l of s.lots) if (l.id > 0 && l.id <= specs.length) l.specs ??= specs[l.id - 1]
  const extra: [number, string, string, string, string, string, number][] = [
    [7, 'Sensor', 'Inductive proximity sensor', 'Omron', 'E2E-X5ME1', 'M18, NPN, 5 mm', 5],
    [7, 'Electrical relay', 'Control relay', 'Omron', 'MY2N-GS', '24 V DC, DPDT', 9],
    [8, 'Mechanical seal', 'Pump mechanical seal', 'Flowserve', 'MS-25', '25 mm shaft, EPDM', 2],
    [8, 'Bearing', 'Deep groove ball bearing', 'SKF', '6205-2RS', '25 x 52 x 15 mm, CN', 4],
    [7, 'Belt', 'Industrial V-belt', 'Gates', 'B-72', 'B section, 72 in', 6],
  ]
  extra.forEach(([owner, category, name, make, code, spec, count], i) =>
    s.lots.push({
      id: -i - 1,
      owner,
      category,
      name,
      make,
      code,
      specs: spec,
      description: name,
      count,
      floor: 1,
      checked: now - (i + 1) * 25 * minute,
      unit: 'pcs',
      condition: 'New',
    }),
  )
  return s
}
export function seed(now: number) {
  const s: State = { lots: [], tickets: [], orders: [], offers: [], responses: {}, events: [] }
  function lot(
    owner: number,
    category: string,
    name: string,
    make: string,
    code: string,
    count: number,
    floor: number,
    age: number,
  ): Lot {
    const l = {
      id: s.lots.length + 1,
      owner,
      category,
      name,
      make,
      code,
      count,
      floor,
      checked: age ? now - age * minute : 0,
      description: name,
      unit: 'pcs',
      condition: 'New',
    }
    s.lots.push(l)
    return l
  }
  const bearing = lot(1, 'Bearing', 'Deep groove ball bearing', 'SKF', '6205-2RS1/C3', 3, 2, 12)
  lot(2, 'Bearing', bearing.name, 'SKF', bearing.code, 6, 0, 2880)
  lot(3, 'Bearing', bearing.name, '', bearing.code, 1, 0, 0)
  lot(4, 'Bearing', bearing.name, 'SKF', '6205-2RS1', 8, 0, 45)
  lot(5, 'Bearing', bearing.name, 'NTN', bearing.code, 3, 1, 60)
  const belt = lot(1, 'Belt', 'Cogged V-belt', 'Gates', 'BX42', 8, 3, 42)
  lot(4, 'Belt', belt.name, 'Gates', 'BX42', 5, 1, 90)
  const motor = lot(5, 'Motor', 'Induction motor', 'ABB', 'M2BAX 90S 4', 2, 1, 60)
  const valve = lot(1, 'Valve', 'Brass gate valve', 'Zoloto', '1001-25', 4, 1, 1440)
  lot(0, 'Motor', motor.name, motor.make, motor.code, 2, 1, 180)
  lot(0, 'Belt', belt.name, belt.make, belt.code, 2, 2, 60)
  const request = (l: Lot, qty: number, ago: number, need: number, status: number) =>
    addTicket(
      s,
      {
        category: l.category,
        name: l.name,
        make: l.make,
        code: l.code,
        description: l.description,
        unit: l.unit,
        qty,
        need: now + need * minute,
        destination: firms[0].site,
        urgency: urgency[status],
        transport: transport[0],
      },
      0,
      now - ago * minute,
    )
  function quote(id: number, l: Lot, ago: number, price: number, exchange = false) {
    const time = now - ago * minute
    confirm(
      s,
      id,
      l.id,
      {
        route: exchange ? 'Replenish' : 'Buy',
        price,
        delivery: 150,
        condition: l.condition,
        actualCode: l.code,
        available: s.tickets[0].qty,
        ready: time + 10 * minute,
        due: time + 48 * hour,
      },
      time,
    )
    const o = offerFor(s, id, l.id)!
    if (exchange) dealerAccept(s, o, time + minute)
    return o
  }
  const done = request(valve, 1, 230, -70, 0)
  reserve(s, quote(done, valve, 212, 950, true), true, true, now - 208 * minute)
  for (const ago of [202, 190, 160, 157, 140, 137])
    progress(s, { ...s.orders[0] }, now - ago * minute, 1, true)
  replenish(s, { ...s.orders[0] }, now - 120 * minute)
  const held = request(motor, 1, 54, 210, 2)
  reserve(s, quote(held, motor, 27, 7800), true, true, now - 18 * minute)
  const open = request(belt, 2, 16, 100, 1)
  quote(open, stock(s, 7), 11, 1240)
  quote(open, belt, 7, 1180)
  request(bearing, 1, 2, 45, 0)
  return extendDemo(s, now)
}
