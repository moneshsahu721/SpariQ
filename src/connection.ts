import { useEffect, useState } from 'react'
export const portable = location.protocol === 'file:'
export type Connection = 'Online' | 'Offline' | 'Reconnecting' | 'Local demo'
type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let installEvent: InstallPrompt | undefined
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installEvent = e as InstallPrompt
  window.dispatchEvent(new Event('install-ready'))
})
if (!portable && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('./sw.js').catch(() => window.dispatchEvent(new Event('no-worker'))),
  )
}
export function useConnection() {
  const [status, setStatus] = useState<Connection>(
    portable ? 'Local demo' : navigator.onLine ? 'Online' : 'Offline',
  )
  const [installable, available] = useState(!!installEvent)
  const [failed, fail] = useState(false)
  useEffect(() => {
    let timer = 0
    function update() {
      if (portable) return
      clearTimeout(timer)
      if (!navigator.onLine) {
        setStatus('Offline')
        return
      }
      setStatus('Reconnecting')
      timer = window.setTimeout(() => setStatus(navigator.onLine ? 'Online' : 'Offline'), 900)
    }
    const ready = () => available(true),
      error = () => fail(true)
    window.addEventListener('no-worker', error)
    window.addEventListener('install-ready', ready)
    window.addEventListener('offline', update)
    window.addEventListener('online', update)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('offline', update)
      window.removeEventListener('online', update)
      window.removeEventListener('install-ready', ready)
      window.removeEventListener('no-worker', error)
    }
  }, [])
  async function install() {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    installEvent = undefined
    available(false)
  }
  return { status, installable, install, failed, offline: status === 'Offline' || status === 'Reconnecting' }
}
