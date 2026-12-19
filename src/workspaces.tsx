import { lazy, Suspense, useState } from 'react'
import {
  LayoutDashboard,
  Menu,
  Search,
  Siren,
  Truck,
  Factory,
  Activity,
  Settings,
  Warehouse,
  PackagePlus,
  Inbox,
  PanelLeft,
  ClipboardList,
  Download,
} from 'lucide-react'
import { buyerPages, supplierPages, labelFor, roleOf } from './routes'
import { firmOptions, Modal, useApp, type Page } from './shared'
import { ActivityPage, SOS } from './dashboard'
import { CommandCenter, Overview } from './operations'
import { Intake } from './intake'
import { SupplierDesk } from './supplier'
import { Inventory } from './inventory'
import { firms } from './model'
import Directory from './network'
const PartSearch = lazy(() => import('./search'))

function Navigation({ compact = false }: { compact?: boolean }) {
  const { page, go } = useApp()
  const supply = roleOf(page) === 'Supplier'
  const pages = Object.keys(supply ? supplierPages : buyerPages) as Page[]
  const icons = supply
    ? [LayoutDashboard, Warehouse, PackagePlus, Inbox, Truck, Activity, Settings]
    : [LayoutDashboard, Search, Siren, ClipboardList, Factory, Activity, Settings]
  return (
    <nav aria-label={roleOf(page) + ' workspace'} className="work-links">
      {pages.map((p, i) => {
        const Icon = icons[i]
        return (
          <button
            key={p}
            title={labelFor(p)}
            aria-label={labelFor(p)}
            aria-current={page === p ? 'page' : undefined}
            onClick={() => go(p)}
          >
            <Icon size={18} />
            {!compact && labelFor(p)}
          </button>
        )
      })}
    </nav>
  )
}
export function Drawer() {
  return (
    <Modal title="Workspace menu">
      <div className="pad">
        <Navigation />
      </div>
    </Modal>
  )
}
export function Install() {
  const { install, installable, failed } = useApp()
  return installable ? (
    <button className="btn secondary" onClick={install}>
      <Download />
      Install SpareSetu
    </button>
  ) : (
    <small>
      {failed
        ? 'Offline shell unavailable. Reload while connected.'
        : 'Installation appears here when supported on localhost or HTTPS in the built app.'}
    </small>
  )
}
function Preferences() {
  const { page, buyer, supplier, selectBuyer, switchSupplier, go, toast } = useApp()
  const supply = roleOf(page) === 'Supplier'
  const owner = supply ? supplier : buyer
  return (
    <div className="stack">
      <h1>{page}</h1>
      <div className="card pad stack">
        <label>
          Demo organization
          <select
            value={owner}
            onChange={(e) => {
              if (supply) switchSupplier(+e.target.value)
              else selectBuyer(+e.target.value)
              toast('Demo organization updated')
            }}
          >
            {firmOptions(supply ? undefined : 'Factory')}
          </select>
        </label>
        <p>
          {firms[owner].contact} · {firms[owner].site}
        </p>
        <button className="link" onClick={() => go(supply ? 'Factory overview' : 'Supplier overview')}>
          Switch to {supply ? 'factory' : 'supplier'}
        </button>
        <button
          className="link muted"
          onClick={() => {
            sessionStorage.removeItem('sparesetu:session')
            go('Dashboard')
          }}
        >
          Leave demo session
        </button>
      </div>
      <div className="card pad stack">
        <h2>Install and offline access</h2>
        <p>
          Only sample data belongs in this browser. Cached stock is a snapshot. Submit saved drafts after
          reconnecting.
        </p>
        <Install />
      </div>
    </div>
  )
}
function Content() {
  const { page, filter } = useApp()
  switch (page) {
    case 'Factory overview':
    case 'Supplier overview':
      return <Overview supply={page === 'Supplier overview'} />
    case 'Find spare parts':
      return <PartSearch key={filter} />
    case 'Directory':
      return <Directory />
    case 'Procurement':
    case 'Emergency requests':
      return <CommandCenter key={page} procurement={page === 'Procurement'} />
    case 'Inventory':
      return <Inventory />
    case 'Incoming requests':
    case 'Fulfilment':
      return <SupplierDesk mode={page} />
    case 'Add spare part':
      return (
        <div className="stack">
          <h1>Add spare part</h1>
          <Intake inline sos={false} />
        </div>
      )
    case 'Factory activity':
    case 'Supplier activity':
      return <ActivityPage />
    default:
      return <Preferences />
  }
}
export default function Workspace() {
  const { page, go, modal, status } = useApp()
  const [compact, toggle] = useState(localStorage.getItem('sparesetu:compact') === 'true')
  return (
    <div className={'workspace ' + (compact ? 'slim' : '')}>
      <aside className="card">
        <button
          className="icon-btn"
          aria-expanded={!compact}
          aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => {
            toggle(!compact)
            localStorage.setItem('sparesetu:compact', String(!compact))
          }}
        >
          <PanelLeft />
        </button>
        <Navigation compact={compact} />
      </aside>
      <div className="stack work-main">
        <div className="split work-bar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Open workspace menu"
            onClick={() => modal({ kind: 'menu' })}
          >
            <Menu />
          </button>
          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              go('Find spare parts', String(new FormData(e.currentTarget).get('q')).trim())
            }}
          >
            <input
              type="search"
              aria-label="Global spare-part search"
              name="q"
              placeholder="Search spare parts"
              required
            />
            <button className="icon-btn" aria-label="Search all parts">
              <Search />
            </button>
          </form>
          <small role="status">{status} · Demo</small>
          {page !== 'Emergency requests' && <SOS />}
        </div>
        <Suspense fallback={<p role="status">Loading workspace…</p>}>
          <Content />
        </Suspense>
      </div>
    </div>
  )
}
