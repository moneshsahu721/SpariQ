import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, ChevronRight, CircleAlert, Package, X } from 'lucide-react'
import {
  current,
  firms,
  fresh,
  hour,
  minute,
  offers,
  type Lot,
  type Order,
  type Part,
  type State,
  type Ticket,
} from './model'
import { useDemo } from './store'

export type Page =
  | import('./routes').ExtraPage
  | 'Dashboard'
  | 'Requests'
  | 'Supplier desk'
  | 'Replenishment'
  | 'Coordinator'
  | 'Activity'
  | 'Rescue'
export type ToolSection = 'Directory' | 'Search' | 'How it works' | 'About' | 'Sign in' | 'Register'
export type Dialog =
  | { kind: 'tools'; section: ToolSection; query?: string; role?: 'buyer' | 'supplier' }
  | { kind: 'sos'; prefill?: Partial<import('./model').Requirement> }
  | { kind: 'stock' | 'guide' | 'reset' | 'roles' | 'activity' | 'menu' | 'csv' }
  | { kind: 'inspectLot'; lot: number; required: import('./model').Part; qty: number; urgency: string }
  | { kind: 'editLot'; lot: number }
  | { kind: 'floor'; lot: number }
  | { kind: 'confirm' | 'terms'; lot: number; id: number }
  | { kind: 'inspect' | 'problem' | 'release' | 'cancel'; id: number }
export const ctx = createContext<
  ReturnType<typeof useDemo> & {
    selectBuyer: (id: number) => void
    buyer: number
    supplier: number
    page: Page
    filter: string
    go: (page: Page, filter?: string) => void
    back: () => void
    view: (id: number) => void
    modal: (d: Dialog | null) => void
    switchSupplier: (id: number) => void
    toast: (message: string) => void
  }
>(null!)
export const useApp = () => useContext(ctx)
export function time(ms: number, seconds = false) {
  return new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: seconds ? '2-digit' : undefined,
  })
}
export const date = (ms: number) =>
  new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const stamp = (ms: number) => date(ms) + ', ' + time(ms)
export function age(ms: number, now: number) {
  const diff = Math.max(0, now - ms)
  return diff < minute
    ? 'Just now'
    : diff < hour
      ? Math.floor(diff / minute) + ' min ago'
      : diff < 24 * hour
        ? Math.floor(diff / hour) + ' hr ago'
        : Math.floor(diff / (24 * hour)) + ' days ago'
}
export const money = (value: number) => '₹' + value.toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const partNo = (p: Part) => (p.make || 'Unknown make') + ' ' + (p.code || 'Unknown code')
export const localDate = (ms: number) =>
  new Date(ms - new Date(ms).getTimezoneOffset() * minute).toISOString().slice(0, 16)
export const freshness = (l: Lot, now: number) =>
  !l.checked ? 'Never checked' : (fresh(l, now) ? 'Checked ' : 'Stale · ') + age(l.checked, now).toLowerCase()
export function Thumb({ part }: { part: Part }) {
  return (
    <div className="thumb">
      {part.photo ? (
        <img src={part.photo} alt="Uploaded label" />
      ) : !['Bearing', 'Belt', 'Motor', 'Valve'].includes(part.category) ? (
        <Package />
      ) : (
        <div className={'sprite ' + part.category} />
      )}
    </div>
  )
}
export function Identity({ part, sub }: { part: Part; sub?: ReactNode }) {
  return (
    <div className="identity">
      <Thumb part={part} />
      <div>
        <strong>{part.name}</strong>
        <small>
          {partNo(part)}
          {sub}
        </small>
      </div>
    </div>
  )
}
export function Tag({ tone = 'gray', children }: { tone?: string; children: ReactNode }) {
  return <span className={'tag ' + tone}>{children}</span>
}
export function Status({ t }: { t: Ticket }) {
  const { data, now } = useApp()
  const order = current(data, t.id)
  if (t.cancelled) return <Tag>Cancelled</Tag>
  if (order) return <Tag tone={order.stage === 'Restarted' ? 'green' : 'blue'}>{order.stage}</Tag>
  const n = offers(data, t, now).length
  return n ? (
    <Tag tone="green">
      {n} offer{n > 1 ? 's' : ''} confirmed
    </Tag>
  ) : t.escalation ? (
    <Tag tone="purple">{t.escalation}</Tag>
  ) : (
    <Tag tone="amber">Matching</Tag>
  )
}
export function Notice({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return (
    <div className={'notice ' + tone}>
      <CircleAlert size={17} />
      <div>{children}</div>
    </div>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function Back() {
  const { back } = useApp()
  return (
    <button className="link muted" onClick={back}>
      <ArrowLeft /> Back
    </button>
  )
}
export function Arrow() {
  return <ChevronRight className="arrow" size={17} />
}
export function Modal({ title, children }: { title: string; children: ReactNode }) {
  const { modal, error } = useApp()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={() => modal(null)}
      onClick={(e) => {
        if (e.target === ref.current) modal(null)
      }}
    >
      <div className="modal-inner">
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" className="icon-btn" onClick={() => modal(null)}>
            <X />
          </button>
        </header>
        {error && (
          <div className="dialog-error" role="alert">
            {error}
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}
export function orderPart(s: State, o: Order) {
  return s.lots.find((l) => l.id === o.offer.lot)!
}
export const firmOptions = (type?: string) =>
  firms.map(
    (org, i) =>
      (!type || org.type === type) && (
        <option key={i} value={i}>
          {org.name}
        </option>
      ),
  )
