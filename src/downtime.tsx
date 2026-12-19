import { useEffect, useState } from 'react'
import { Clock3 } from 'lucide-react'
import { hour } from './model'
import { money, useApp } from './shared'

export function duration(ms: number) {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':')
}
export function Downtime() {
  const { buyer } = useApp()
  const storage = 'sparesetu:clock:' + buyer
  const [timer, set] = useState<{
    name: string
    rate: string
    start: number
    elapsed: number
    done: boolean
  }>(
    () =>
      JSON.parse(localStorage.getItem(storage) || 'null') || {
        name: '',
        rate: '',
        start: 0,
        elapsed: 0,
        done: false,
      },
  )
  const [tick, update] = useState(Date.now)
  useEffect(() => {
    if (!timer.start) return
    const id = setInterval(() => update(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer.start])
  function change(patch: Partial<typeof timer>) {
    const next = { ...timer, ...patch }
    set(next)
    localStorage.setItem(storage, JSON.stringify(next))
    update(Date.now())
  }
  const elapsed = (now: number) => timer.elapsed + (timer.start ? Math.max(0, now - timer.start) : 0)
  return (
    <section className="card pad stack">
      <div className="split">
        <h2>
          <Clock3 size={19} /> Downtime clock
        </h2>
        <strong className="elapsed">{duration(elapsed(tick))}</strong>
      </div>
      <div className="form-grid">
        <label>
          Machine
          <input placeholder="Line 1" value={timer.name} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label>
          Hourly cost (₹)
          <input
            type="number"
            min="0"
            step="any"
            value={timer.rate}
            onChange={(e) => change({ rate: e.target.value })}
          />
        </label>
      </div>
      <div>
        {timer.done ? 'Resolved' : timer.start ? 'Active downtime' : timer.elapsed ? 'Paused' : 'Ready'} ·
        Estimated loss{' '}
        {timer.rate && +timer.rate >= 0 ? money((elapsed(tick) / hour) * Number(timer.rate)) : '—'}
      </div>
      <div className="actions">
        {timer.start ? (
          <button className="btn small" onClick={() => change({ start: 0, elapsed: elapsed(Date.now()) })}>
            Pause
          </button>
        ) : (
          <button
            className="btn small"
            onClick={() =>
              change({ start: Date.now(), done: false, elapsed: timer.done ? 0 : timer.elapsed })
            }
          >
            {timer.done ? 'Start new' : timer.elapsed ? 'Resume' : 'Start'}
          </button>
        )}
        <button
          className="btn small secondary"
          disabled={timer.done || (!timer.start && !timer.elapsed)}
          onClick={() => change({ done: true, elapsed: elapsed(Date.now()), start: 0 })}
        >
          Resolve
        </button>
      </div>
    </section>
  )
}
