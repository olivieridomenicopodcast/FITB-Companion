import { useCallback, useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { cx } from '../lib'

/** In basso a sinistra: numero di build e tasto aggiornamento. */
export function BuildBadge({ className }: { className?: string }) {
  const reg = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      reg.current = r
    },
  })

  const check = useCallback(async () => {
    setBusy(true)
    setMsg(null)
    try {
      await reg.current?.update()
      // il service worker segnala la novità in modo asincrono
      await new Promise((r) => setTimeout(r, 1500))
      setMsg((m) => m ?? 'Sei aggiornato')
    } catch {
      setMsg('Controllo non riuscito')
    } finally {
      setBusy(false)
    }
  }, [])

  // ricontrolla quando torni sull'app
  useEffect(() => {
    const v = () => document.visibilityState === 'visible' && reg.current?.update().catch(() => {})
    document.addEventListener('visibilitychange', v)
    return () => document.removeEventListener('visibilitychange', v)
  }, [])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 4000)
    return () => clearTimeout(t)
  }, [msg])

  const onClick = () => {
    if (needRefresh) {
      updateServiceWorker(true)
      setTimeout(() => location.reload(), 2500) // rete di sicurezza
    } else if (reg.current) {
      void check()
    } else {
      location.reload()
    }
  }

  return (
    <div className={cx('flex items-center gap-2 rounded-xl border border-line bg-panel/95 px-2 py-1.5 text-[11px] text-mute shadow-lg backdrop-blur', className)}>
      <span className="num font-semibold" title={`Compilata il ${new Date(__BUILD_DATE__).toLocaleString('it-IT')}`}>
        Build #{__BUILD_NUMBER__}
        <span className="ml-1 opacity-60">{__BUILD_HASH__}</span>
      </span>
      <button
        onClick={onClick}
        disabled={busy}
        className={cx(
          'rounded-lg px-2 py-1 font-bold transition',
          needRefresh ? 'pulse-ring bg-gold text-black' : 'bg-panel2 text-ink hover:text-club',
        )}
      >
        {needRefresh ? '⬆ Aggiorna ora' : busy ? '…' : '↻ Aggiorna'}
      </button>
      {(msg || needRefresh) && <span className={needRefresh ? 'text-gold' : ''}>{needRefresh ? 'Nuova versione!' : msg}</span>}
    </div>
  )
}
