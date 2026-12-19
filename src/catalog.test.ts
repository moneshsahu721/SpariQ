import { describe, expect, it } from 'vitest'
import { classification, canRequest, demoCatalog, requirement, type Criteria } from './catalog'
import { parseInventory, csvTemplate } from './csv'
import { addTicket, confirm, eligible, match, req, stock, updateStock } from './model'
import { seed } from './sample'

const now = Date.now()
const search: Criteria = {
  query: '',
  name: '',
  category: 'Bearing',
  urgency: 'Production stopped',
  code: '6205-2RS1/C3',
  specs: '25 x 52 x 15 mm, C3',
  qty: '1',
  make: 'SKF',
  area: '',
  sort: 'Distance',
}
describe('Technical discovery', () => {
  it('filters against quantity after protected stock, area and sorting', async () => {
    const s = seed(now)
    expect(await demoCatalog.search(s, 0, search)).toEqual([1, 2])
    expect(await demoCatalog.search(s, 0, { ...search, sort: 'Quantity' })).toEqual([2, 1])
    expect(await demoCatalog.search(s, 0, { ...search, qty: '2' })).toEqual([2])
    expect(await demoCatalog.search(s, 0, { ...search, area: 'MIHAN' })).toEqual([])
  })
  it('distinguishes missing, alternative and conflicting records from exact specifications', async () => {
    const s = seed(now)
    const required = requirement(search, stock(s, 1))
    const ids = await demoCatalog.search(s, 0, { ...search, compare: true })
    expect(ids).toContain(4)
    expect([1, 3, 5, 4].map((i) => classification(required, stock(s, i)))).toEqual([
      'Exact specification match',
      'Missing information',
      'Potential alternative',
      'Specification mismatch',
    ])
    expect(match({ ...required, specs: 'C2' }, stock(s, 1))).toBe('Mismatch')
    expect(canRequest({ ...required, specs: 'C2' }, stock(s, 1))).toBe(false)
    expect(classification({ ...required, specs: '' }, stock(s, 1))).toBe('Missing information')
  })
  it('routes a targeted SOS to the intended supplier only and checks changes on confirmation', () => {
    const s = seed(now),
      l = stock(s, 1)
    const id = addTicket(s, { ...req(s, 1044), target: 1, specs: l.specs }, 0, now)
    expect(eligible(s, req(s, id))).toEqual([l])
    const quote = { ...s.offers[0], actualCode: l.code, available: 1, ready: now }
    expect(() => confirm(s, id, 2, quote, now)).toThrow()
    expect(() => updateStock(s, { ...l, specs: 'C2' }, now, true)).toThrow()
    l.specs = 'C2'
    expect(() => confirm(s, id, 1, quote, now)).toThrow()
  })
  it('blocks quantity corrections that would consume an existing hold', () => {
    const s = seed(now),
      l = stock(s, 8)
    expect(() => updateStock(s, { ...l, count: 1 }, now, true)).toThrow()
  })
})
describe('Inventory preview', () => {
  it('preserves quoted values and rejects duplicate and malformed rows', () => {
    const text = csvTemplate + '\r\n' + csvTemplate.split('\n')[1]
    const rows = parseInventory(text, 2)
    expect(rows[0].lot.specs).toBe('10 mm, PNP')
    expect(rows[0].issues).toEqual([])
    expect(rows[1].issues).toContain('Duplicate part')
    expect(() => parseInventory(csvTemplate + '"', 2)).toThrow()
    expect(() => parseInventory('name,number\nPart,A', 2)).toThrow()
  })
  it('flags missing identity, non-integer quantity and stock below the floor', () => {
    for (const input of [
      csvTemplate.replace('PS-10', ''),
      csvTemplate.replace(',4,', ',1.2,'),
      csvTemplate.replace(',4,', ',0,'),
    ]) {
      expect(parseInventory(input, 1)[0].issues.length).toBeGreaterThan(0)
    }
  })
})
