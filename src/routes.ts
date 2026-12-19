import type { Page, Dialog, ToolSection } from './shared'

// Old bookmarks resolve to the dashboard, where the tools now live.
const bookmarks = new Map<string, ToolSection | null>([
  ['home', null],
  ['features', null],
  ['network', 'Directory'],
  ['how-it-works', 'How it works'],
  ['about', 'About'],
  ['signin', 'Sign in'],
  ['register', 'Register'],
])
export const buyerPages = {
  'Factory overview': 'buyer/overview',
  'Find spare parts': 'buyer/search',
  'Emergency requests': 'buyer/emergency',
  Procurement: 'buyer/procurement',
  Directory: 'buyer/network',
  'Factory activity': 'buyer/activity',
  'Factory settings': 'buyer/settings',
}
export const supplierPages = {
  'Supplier overview': 'supplier/overview',
  Inventory: 'supplier/inventory',
  'Add spare part': 'supplier/add',
  'Incoming requests': 'supplier/requests',
  Fulfilment: 'supplier/fulfilment',
  'Supplier activity': 'supplier/activity',
  'Supplier settings': 'supplier/settings',
}
export type ExtraPage = keyof typeof buyerPages | keyof typeof supplierPages
const paths: Record<Page, string> = {
  ...buyerPages,
  ...supplierPages,
  Dashboard: 'dashboard',
  Requests: 'requests',
  'Supplier desk': 'desk',
  Replenishment: 'replenishment',
  Coordinator: 'coordinator',
  Activity: 'activity',
  Rescue: 'rescue',
}
export const linkTo = (page: Page, filter = '') =>
  '#/' + paths[page] + (filter ? '?' + new URLSearchParams({ q: filter }) : '')
export function route(): { page: Page; filter: string; dialog?: Dialog } {
  const [path, query] = location.hash.slice(2).split('?')
  const filter = new URLSearchParams(query).get('q') || ''
  if (bookmarks.has(path)) {
    const section = bookmarks.get(path)
    history.replaceState(null, '', linkTo('Dashboard'))
    return {
      page: 'Dashboard',
      filter: '',
      dialog: section
        ? {
            kind: 'tools',
            section,
            role: filter === 'supplier' ? 'supplier' : 'buyer',
            query: section === 'Directory' ? filter : undefined,
          }
        : undefined,
    }
  }
  const page = (Object.keys(paths) as Page[]).find((p) => paths[p] === path) ?? 'Dashboard'
  return { page, filter }
}
export const roleOf = (page: Page) => (page in supplierPages ? 'Supplier' : 'Factory')
export const labelFor = (page: Page) =>
  page === 'Directory'
    ? 'Industrial network'
    : page.replace(
        /^(Factory|Supplier) (overview|settings|activity)$/,
        (_, __, s) => s[0].toUpperCase() + s.slice(1),
      )
