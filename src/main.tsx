import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Factory,
  FlaskConical,
  Headphones,
  LayoutDashboard,
  RefreshCw,
  RotateCcw,
  Store,
  X,
} from 'lucide-react'
import { ActivityPage, Coordinator, Dashboard, Requests, Timeline } from './dashboard'
import { Intake } from './intake'
import { Terms } from './matching'
import { firms } from './model'
import { Ledger, OrderDialog, Rescue } from './orders'
import { seed } from './sample'
import { ctx, firmOptions, Modal, Notice, useApp, type Dialog, type Page } from './shared'
import { useDemo } from './store'
import { Confirmation, Floor, SupplierDesk } from './supplier'
import logo from './assets/mark.svg?inline'
import './styles.css'
import './workflow.css'
import './extensions.css'
import { linkTo, route, buyerPages, supplierPages } from './routes'
import Workspace, { Drawer, Install } from './workspaces'
import { EditLot, ImportCSV } from './inventory'
import { Inspector } from './inspector'
const DashboardTools = lazy(() => import('./dashboard-tools'))

const nav = [
  ['Dashboard', LayoutDashboard],
  ['Requests', ClipboardList],
  ['Supplier desk', Store],
  ['Replenishment', RefreshCw],
] as const
function Header() {
  const { page, go, buyer, supplier, modal, data } = useApp()
  const partner = page in supplierPages || page === 'Supplier desk'
  const role = partner ? 'Supplying partner' : page === 'Coordinator' ? 'Coordinator' : 'Requesting factory'
  const name = page === 'Coordinator' ? 'Hingna MIDC' : firms[partner ? supplier : buyer].name
  const [seen, setSeen] = useState(Number(localStorage.getItem('sparesetu:last-seen')))
  return (
    <header className="top">
      <div className="wrap bar">
        <button className="brand" onClick={() => go('Dashboard')}>
          <img src={logo} alt="" />
          <span>
            Spare<b>Setu</b>
          </span>
        </button>
        <nav aria-label="Dashboard">
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={(page === 'Rescue' ? 'Requests' : page) === label ? 'active' : ''}
              onClick={() => go(label)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="account">
          <button
            className="icon-btn bell"
            aria-label="Notifications"
            onClick={() => {
              setSeen(Date.now())
              localStorage.setItem('sparesetu:last-seen', String(Date.now()))
              modal({ kind: 'activity' })
            }}
          >
            <Bell />
            {seen < data.events[0].time && <i />}
          </button>
          <button className="profile" aria-label="Switch demo role" onClick={() => modal({ kind: 'roles' })}>
            <span className="avatar">{page === 'Coordinator' ? <Headphones /> : <Factory />}</span>
            <span>
              <strong>{name}</strong>
              <small>{role}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}
function Popup({ dialog, onReset }: { dialog: Dialog; onReset: () => void }) {
  const { data, go, modal, edit, buyer, selectBuyer, supplier, switchSupplier, toast } = useApp()
  const close = () => modal(null)
  switch (dialog.kind) {
    case 'tools':
      return (
        <Suspense
          fallback={
            <Modal title="Rescue dashboard">
              <div className="pad" role="status">
                Loading…
              </div>
            </Modal>
          }
        >
          <DashboardTools key={dialog.section + (dialog.query || '')} {...dialog} />
        </Suspense>
      )
    case 'sos':
    case 'stock':
      return (
        <Intake sos={dialog.kind === 'sos'} prefill={dialog.kind === 'sos' ? dialog.prefill : undefined} />
      )
    case 'menu':
      return <Drawer />
    case 'csv':
      return <ImportCSV />
    case 'editLot':
      return <EditLot id={dialog.lot} />
    case 'inspectLot':
      return <Inspector {...dialog} />
    case 'floor':
      return <Floor id={dialog.lot} />
    case 'confirm':
      return <Confirmation id={dialog.id} lot={dialog.lot} />
    case 'terms':
      return <Terms id={dialog.id} lot={dialog.lot} />
    case 'cancel':
    case 'release':
    case 'inspect':
    case 'problem':
      return <OrderDialog kind={dialog.kind} id={dialog.id} />
    case 'roles':
      return (
        <Modal title="Switch demo role">
          <div className="form-body stack">
            <label>
              Requesting factory
              <select value={buyer} onChange={(e) => selectBuyer(Number(e.target.value))}>
                {firmOptions('Factory')}
              </select>
            </label>
            <button className="btn" onClick={() => go('Dashboard')}>
              <Building2 />
              Open dashboard
            </button>
            <label>
              Supplying partner
              <select value={supplier} onChange={(e) => switchSupplier(Number(e.target.value))}>
                {firmOptions()}
              </select>
            </label>
            <button className="btn secondary" onClick={() => go('Supplier desk')}>
              <Store />
              Open supplier desk
            </button>
            <button className="btn secondary" onClick={() => go('Coordinator')}>
              <Headphones />
              Coordinator queue
            </button>
            <div className="actions">
              <button className="link" onClick={() => go('Factory overview')}>
                Factory workspace
              </button>
              <button className="link" onClick={() => go('Supplier overview')}>
                Supplier workspace
              </button>
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'Directory' })}>
                Industrial network
              </button>
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'Sign in' })}>
                Sign in
              </button>
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'Register' })}>
                Register
              </button>
              <button
                className="link"
                onClick={() => modal({ kind: 'tools', section: 'Register', role: 'supplier' })}
              >
                Join the Supply Network
              </button>
            </div>
            <Install />
            <small>
              {JSON.parse(sessionStorage.getItem('sparesetu:session') || 'null')?.alias} · Demo roles share
              the same browser data. Profiles and locations are fictional.
            </small>
          </div>
        </Modal>
      )
    case 'activity':
      return (
        <Modal title="Notifications">
          <div className="pad">
            <small>Simulated network activity</small>
          </div>
          <Timeline events={data.events.slice(0, 6)} compact />
          <div className="modal-foot">
            <button className="link" onClick={() => go('Activity')}>
              View all activity
            </button>
          </div>
        </Modal>
      )
    case 'reset':
      return (
        <Modal title="Reset demo data?">
          <div className="form-body stack">
            <p>
              Replace this browser’s SpareSetu requests, stock, photos, orders and drafts with fresh sample
              data. This cannot be undone.
            </p>
          </div>
          <div className="modal-foot">
            <button className="link muted" onClick={close}>
              Keep data
            </button>
            <button
              className="btn sos"
              onClick={() =>
                edit(
                  (s, n) => Object.assign(s, seed(n)),
                  () => {
                    Object.keys(localStorage)
                      .filter((k) => k.startsWith('sparesetu:draft:') || k.startsWith('sparesetu:clock:'))
                      .forEach((k) => localStorage.removeItem(k))
                    sessionStorage.removeItem('sparesetu:search')
                    onReset()
                    selectBuyer(0)
                    switchSupplier(1)
                    go('Dashboard')
                    toast('Sample data restored')
                  },
                )
              }
            >
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </Modal>
      )
    case 'guide':
      return (
        <Modal title="Two-minute rescue">
          <div className="form-body stack">
            <Notice tone="green">
              Single-browser demo · Organizations, stock, prices, distances and times are illustrative.
              Alerts, dealer actions and delivery are simulated.
            </Notice>
            <div className="actions">
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'How it works' })}>
                How it works
              </button>
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'Directory' })}>
                Explore the network
              </button>
              <button className="link" onClick={() => modal({ kind: 'tools', section: 'About' })}>
                About SpareSetu
              </button>
            </div>
            <ol>
              <li>Raise an SOS with the sample bearing as Aarav Motors. Keep the full suffix.</li>
              <li>
                Compare the listings. Confirm as Pragati Engineering after checking the part. Keep two of
                three units.
              </li>
              <li>
                Choose replenishment. Simulate dealer acceptance, approve suitability and terms, then reserve
                one.
              </li>
              <li>Mark ready, collected and delivered. Inspect the receipt and accept the part.</li>
              <li>
                Record installation and restart. Track the supplier’s replacement until it is received and
                accepted.
              </li>
            </ol>
            <p>
              Use the factory menu to change roles or open the coordinator queue. Reset restores the initial
              scenario.
            </p>
          </div>
          <div className="modal-foot">
            <button className="link muted" onClick={() => modal({ kind: 'reset' })}>
              Reset data
            </button>
            <button
              className="btn"
              onClick={() => {
                selectBuyer(0)
                go('Dashboard')
                modal({ kind: 'sos' })
              }}
            >
              Start rescue
            </button>
          </div>
        </Modal>
      )
  }
}

function App() {
  const demo = useDemo()
  const [resetId, setResetId] = useState(0)
  const [buyer, selectBuyer] = useState(() => Number(sessionStorage.getItem('sparesetu:buyer') || 0))
  const [supplier, switchSupplier] = useState(() => Number(sessionStorage.getItem('sparesetu:supplier') || 1))
  useEffect(() => {
    sessionStorage.setItem('sparesetu:buyer', String(buyer))
    sessionStorage.setItem('sparesetu:supplier', String(supplier))
  }, [buyer, supplier])
  const [locationState, navigate] = useState(route)
  const { page, filter } = locationState
  const ticket = Number(filter)
  useEffect(() => {
    const sync = () => {
      const destination = route()
      navigate(destination)
      show(destination.dialog ?? null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const [dialog, show] = useState<Dialog | null>(locationState.dialog ?? null)
  const [message, setMessage] = useState('')
  const last = useRef<{ page: Page; filter: string }>({ page: 'Dashboard', filter: '' })
  const modal = (d: Dialog | null) => {
    demo.setError('')
    show(d)
  }
  const go = (p: Page, f = '') => {
    modal(null)
    const hash = linkTo(p, f)
    if (location.hash !== hash) history.pushState(null, '', hash)
    navigate({ page: p, filter: f })
    window.scrollTo(0, 0)
  }
  const view = (id: number) => {
    if (page !== 'Rescue') last.current = { page, filter }
    go('Rescue', String(id))
  }
  const back = () => go(last.current.page, last.current.filter)
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [message])
  useEffect(() => {
    document.title = page + ' | SpareSetu'
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [page])
  return (
    <ctx.Provider
      value={{
        ...demo,
        selectBuyer,
        buyer,
        supplier,
        page,
        filter,
        go,
        back,
        view,
        modal,
        switchSupplier,
        toast: setMessage,
      }}
    >
      <button className="skip" onClick={() => document.querySelector('main')?.focus()}>
        Skip to content
      </button>
      <Header />
      <main className="wrap" tabIndex={-1}>
        {demo.offline && (
          <div className="offline" role="status">
            {demo.status} · Cached inventory only. Availability may have changed. Drafts stay in this browser.
          </div>
        )}
        <Suspense fallback={<p role="status">Loading…</p>}>
          {page in buyerPages || page in supplierPages ? (
            <Workspace />
          ) : page === 'Dashboard' ? (
            <Dashboard key={resetId} />
          ) : page === 'Requests' ? (
            <Requests />
          ) : page === 'Supplier desk' ? (
            <SupplierDesk />
          ) : page === 'Coordinator' ? (
            <Coordinator />
          ) : page === 'Replenishment' ? (
            <Ledger />
          ) : page === 'Activity' ? (
            <ActivityPage />
          ) : (
            <Rescue key={ticket} id={ticket} />
          )}
        </Suspense>
      </main>
      <footer className="wrap">
        <div>
          <button className="link" onClick={() => modal({ kind: 'guide' })}>
            <FlaskConical />
            Demo mode
          </button>
          <span>Sample data · Simulated logistics · Saved in this browser</span>
          {demo.installable && <Install />}
        </div>
        <div>
          <button className="link muted" onClick={() => modal({ kind: 'guide' })}>
            Demo guide
          </button>
          <button className="link muted" onClick={() => modal({ kind: 'reset' })}>
            <RotateCcw />
            Reset demo
          </button>
        </div>
      </footer>
      {dialog && <Popup dialog={dialog} onReset={() => setResetId((v) => v + 1)} />}
      {!dialog && (demo.error || message) && (
        <div className={'toast ' + (demo.error ? 'failure' : '')} role="status">
          <CheckCircle2 size={18} />
          {demo.error || message}
          <button
            aria-label="Dismiss"
            onClick={() => {
              demo.setError('')
              setMessage('')
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </ctx.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
