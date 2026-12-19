import { useEffect, useState } from 'react'
import { expire, held, type Edit, type State } from './model'
import { extendDemo, seed } from './sample'
import { useConnection } from './connection'

const dataKey = 'sparesetu:demo:v1'
export interface DemoRepository {
  load(): State
  save(data: State): void
}
const localRepository: DemoRepository = {
  save(data) {
    localStorage.setItem(dataKey, JSON.stringify(data))
  },
  load() {
    const raw = localStorage.getItem(dataKey)
    const data: State = raw ? JSON.parse(raw) : seed(Date.now())
    if (!raw || !data.lots.some((l) => l.id === -1)) this.save(extendDemo(data, Date.now()))
    return data
  },
}
const read = () => localRepository.load()
export function useDemo() {
  const connection = useConnection()
  const [data, setData] = useState(read)
  const [now, setNow] = useState(Date.now)
  const [error, setError] = useState('')
  async function edit(change: Edit, done?: () => void) {
    if (connection.offline) {
      setError('Offline snapshot. Reconnect before changing stock or submitting a request.')
      return
    }
    function commit() {
      // Read inside the browser lock so a competing hold is visible before validation.
      const next = read()
      const time = Date.now()
      expire(next, time)
      change(next, time)
      localRepository.save(next)
      setNow(time)
      setData(next)
      setError('')
      done?.()
    }
    try {
      if (navigator.locks) await navigator.locks.request(dataKey, commit)
      else commit()
    } catch (e) {
      setError(
        e instanceof DOMException
          ? 'Browser storage is full. Try a smaller photo or remove an unused draft.'
          : (e as Error).message,
      )
    }
  }
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === dataKey) setData(read())
    }
    window.addEventListener('storage', sync)
    const interval = setInterval(() => setNow(Date.now()), 5000)
    return () => {
      window.removeEventListener('storage', sync)
      clearInterval(interval)
    }
  }, [])
  useEffect(() => {
    if (!connection.offline && data.orders.some((o) => held(o) && o.until <= now)) void edit(() => {})
  }, [now, data, connection.offline])
  return { data, now, error, setError, edit, ...connection }
}
