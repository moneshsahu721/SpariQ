import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import Directory from './network'
import PartSearch from './search'
import { Modal, Notice, firmOptions, useApp, type Dialog } from './shared'

type Tools = Extract<Dialog, { kind: 'tools' }>

export default function DashboardTools({ section, query, role }: Tools) {
  const { modal } = useApp()
  const titles = {
    Directory: 'Industrial network',
    Search: 'Find spare parts',
    'How it works': 'How it works',
    About: 'About SpareSetu',
    'Sign in': 'Sign in',
    Register: 'Register',
  }
  return (
    <Modal title={titles[section]}>
      {section === 'Sign in' || section === 'Register' ? (
        <Auth register={section === 'Register'} initialRole={role} />
      ) : (
        <div className="form-body stack">
          {section === 'Search' && <PartSearch initialQuery={query ?? null} />}
          {section === 'Directory' && (
            <Directory
              partner={query ?? ''}
              onBrowse={(name) => modal({ kind: 'tools', section: 'Search', query: name })}
            />
          )}
          {section === 'How it works' && <Journey />}
          {section === 'About' && (
            <>
              <small>Team Kala Samrajya · Junction 2027 · Nagpur</small>
              <h2>The missing spare part</h2>
              <p>
                A nearby factory might hold the part a stopped production line needs. The owner also needs
                protection against its own next breakdown. Our hackathon project connects sourcing, protected
                stock, handover and replacement in one record.
              </p>
              <h2>How the prototype works</h2>
              <p>
                React and TypeScript compare identifiers and specifications. One browser stores the
                demonstration inventory and events. The installable build can reopen a cached snapshot and
                preserve drafts offline.
              </p>
              <h2>A local pilot</h2>
              <p>
                Start with a small group of maintenance teams, dealers and repair shops. Check response times,
                actual stock and replenishment before expanding. Organizations, quotes, network distances and
                delivery events here are fictional. Live operation requires shared inventory, identity checks
                and supplier integrations.
              </p>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

const steps = [
  [
    'Submit the requirement',
    'Record the machine, part number, technical specifications, quantity and restart deadline.',
  ],
  ['Discover the part', 'Search local inventory and compare distance and stock freshness.'],
  ['Check compatibility', 'Compare manufacturer codes, suffixes and specifications side by side.'],
  ['Confirm stock', 'The supplier checks the actual item, protects its own reserve and quotes a ready time.'],
  ['Arrange procurement', 'Review the quote, reserve the part and coordinate pickup or delivery.'],
  [
    'Record recovery',
    'Inspect the part, record installation and report restart. Track replacement separately.',
  ],
]
function Journey() {
  const [step, choose] = useState(0)
  const { modal } = useApp()
  return (
    <section className="card pad stack">
      <h2>From breakdown to recovery</h2>
      <div className="tabs">
        {steps.map(([title], i) => (
          <button
            key={title}
            className={i === step ? 'selected' : ''}
            aria-pressed={i === step}
            onClick={() => choose(i)}
          >
            <b>{i + 1}</b>
            {title}
          </button>
        ))}
      </div>
      <div className="split">
        <p aria-live="polite">{steps[step][1]}</p>
        <button
          className="link"
          onClick={() => (step < 5 ? choose(step + 1) : modal({ kind: 'tools', section: 'Search' }))}
        >
          {step < 5 ? 'Next step' : 'Find a part'} <ArrowRight />
        </button>
      </div>
    </section>
  )
}
type Profile = { alias: string; role: 'buyer' | 'supplier'; org: number }
function Auth({ register, initialRole }: { register: boolean; initialRole?: Profile['role'] }) {
  const { go, selectBuyer, switchSupplier, modal, toast } = useApp()
  const [role, set] = useState<Profile['role']>(initialRole ?? 'buyer')
  const [error, fail] = useState('')
  const profiles: Profile[] = JSON.parse(localStorage.getItem('sparesetu:profiles') || '[]')
  const [alias, change] = useState('')
  return (
    <form
      className="form-body stack"
      onSubmit={(e) => {
        e.preventDefault()
        const org = Number(new FormData(e.currentTarget).get('org'))
        const profile = { alias: alias.trim(), role, org }
        if (!profile.alias) {
          fail('Enter a fictional display name.')
          return
        }
        if (register) {
          if (profiles.some((p) => p.alias.toLowerCase() === profile.alias.toLowerCase())) {
            fail('That demo name already exists. Try signing in.')
            return
          }
          localStorage.setItem('sparesetu:profiles', JSON.stringify([...profiles, profile]))
        }
        sessionStorage.setItem('sparesetu:session', JSON.stringify(profile))
        if (role === 'supplier') switchSupplier(org)
        else selectBuyer(org)

        go(role === 'buyer' ? 'Dashboard' : 'Supplier desk')
        toast((register ? 'Demo profile created' : 'Signed in to demo') + ' · ' + profile.alias)
      }}
    >
      <Notice>
        Browser-only demo session. Choose a fictional profile. No passwords or identity verification.
      </Notice>
      {!register && profiles.length > 0 && (
        <label>
          Saved profiles
          <select
            value={profiles.findIndex((p) => p.alias === alias)}
            onChange={(e) => {
              const p = profiles[+e.target.value]
              change(p?.alias || '')
              if (p) set(p.role)
            }}
          >
            <option value="-1">Custom demo session</option>
            {profiles.map((p, i) => (
              <option key={i} value={i}>
                {p.alias}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Display name
        <input
          value={alias}
          maxLength={60}
          placeholder="Demo operator"
          required
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <label>
        Workspace
        <select value={role} onChange={(e) => set(e.target.value as Profile['role'])}>
          <option value="buyer">Factory / Buyer</option>
          <option value="supplier">Supplier / Inventory Partner</option>
        </select>
      </label>
      <label>
        Demo organization
        <select
          name="org"
          key={role + (profiles.find((p) => p.alias === alias)?.alias || '')}
          defaultValue={
            profiles.find((p) => p.alias === alias && p.role === role)?.org ?? (role === 'buyer' ? 0 : 1)
          }
        >
          {firmOptions(role === 'buyer' ? 'Factory' : undefined)}
        </select>
      </label>
      {error && (
        <p className="danger" role="alert">
          {error}
        </p>
      )}
      <button className="btn">{register ? 'Create demo profile' : 'Start demo session'}</button>
      <button
        type="button"
        className="link"
        onClick={() => modal({ kind: 'tools', section: register ? 'Sign in' : 'Register', role })}
      >
        {register ? 'Sign in instead' : 'Register a demo profile'}
      </button>
    </form>
  )
}
