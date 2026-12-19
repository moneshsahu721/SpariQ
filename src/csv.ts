import { categories, conditions, units, unknown, type Lot } from './model'

export const csvTemplate =
  'name,number,manufacturer,specs,category,quantity,minimum,condition,unit\nProximity sensor,PS-10,Nagpur Components,"10 mm, PNP",Sensor,4,1,New,pcs'
export function parseInventory(text: string, owner: number) {
  const rows: string[][] = []
  let row: string[] = [],
    field = '',
    quoted = false,
    closed = false
  const csv = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  for (let i = 0; i <= csv.length; i++) {
    const c = csv[i] ?? '\n'
    if (quoted) {
      if (c !== '"') field += c
      else if (csv[i + 1] === '"') {
        field += '"'
        i++
      } else {
        quoted = false
        closed = true
      }
    } else if (c === ',' || c === '\n') {
      row.push(field.trim())
      field = ''
      closed = false
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else if (closed) throw Error('Unexpected character after quoted field.')
    else if (c === '"') {
      if (field) throw Error('Invalid quote in field.')
      quoted = true
    } else field += c
  }
  if (quoted) throw Error('Unclosed quoted field.')
  const header = rows.shift()?.map((x) => x.toLowerCase()) || []
  if (new Set(header).size !== header.length) throw Error('Duplicate column names.')
  for (const key of ['name', 'number', 'manufacturer', 'specs', 'category', 'quantity']) {
    if (!header.includes(key)) throw Error('Missing column ' + key)
  }
  if (!rows.length || rows.length > 500) throw Error('Provide 1 to 500 inventory rows.')
  const seen = new Set<string>()
  return rows.map((values, i) => {
    const r = Object.fromEntries(header.map((h, j) => [h, values[j] || '']))
    const issues: string[] = []
    if (values.length !== header.length) issues.push('Wrong column count')
    for (const k of ['name', 'number', 'manufacturer', 'specs'])
      if (unknown(r[k])) issues.push('Missing ' + k)
    const category = categories.find((c) => c.toLowerCase() === r.category.toLowerCase()) || ''
    if (!category) issues.push('Invalid category')
    const condition = r.condition || 'New',
      unit = r.unit || 'pcs'
    if (!conditions.includes(condition) || !units.includes(unit)) issues.push('Invalid condition or unit')
    const count = Number(r.quantity),
      floor = Number(r.minimum || 0)
    if (
      !/^\d+$/.test(r.quantity) ||
      !Number.isSafeInteger(count) ||
      !/^\d+$/.test(r.minimum || '0') ||
      !Number.isSafeInteger(floor) ||
      floor > count
    )
      issues.push('Invalid quantity or minimum')
    const key = [r.manufacturer, r.number].join('|').toUpperCase()
    if (seen.has(key)) issues.push('Duplicate part')
    seen.add(key)
    const lot: Lot = {
      id: 0,
      owner,
      name: r.name,
      make: r.manufacturer,
      code: r.number,
      specs: r.specs,
      description: r.specs,
      category,
      count,
      floor,
      unit,
      condition,
      checked: 0,
    }
    return { lot, issues, row: i + 2 }
  })
}
