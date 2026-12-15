import { useRef, useState } from 'react'
import { backupLocal, fetchRemote, listBackups, parseSave, pullSave, pushSave, SyncError, useSync } from '../sync/github'
import { snapshot, useStore } from '../store/store'
import { fmtDate } from '../lib'
import { Button, Card, Field, H, Modal, Notice, inputCls } from './ui'

type Status = { tone: 'info' | 'good' | 'bad' | 'warn'; text: string } | null

export function SyncPanel() {
  const sync = useSync()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [conflict, setConflict] = useState(false)
  const [showToken, setShowToken] = useState(false)

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(true)
    setStatus({ tone: 'info', text: `${label}…` })
    try {
      await fn()
    } catch (e) {
      if (e instanceof SyncError && e.kind === 'conflict') {
        setConflict(true)
        setStatus({ tone: 'warn', text: e.message })
      } else {
        setStatus({ tone: 'bad', text: e instanceof Error ? e.message : 'Errore sconosciuto' })
      }
    } finally {
      setBusy(false)
    }
  }

  const push = (force = false) =>
    run('Invio al repository', async () => {
      await pushSave({ force })
      setConflict(false)
      setStatus({ tone: 'good', text: 'Salvataggio inviato al repository ✓' })
    })
  const pull = () =>
    run('Scarico dal repository', async () => {
      const ok = await pullSave()
      setConflict(false)
      setStatus(ok ? { tone: 'good', text: 'Salvataggio scaricato e applicato ✓ (copia di sicurezza locale creata)' } : { tone: 'warn', text: 'Sul repository non c\'è ancora nessun salvataggio: usa "Invia".' })
    })
  const test = () =>
    run('Controllo la connessione', async () => {
      const r = await fetchRemote()
      setStatus({ tone: 'good', text: r ? `Connessione ok. Salvataggio remoto trovato (${r.data.roster.length} calciatori).` : 'Connessione ok. Nessun salvataggio remoto ancora: il primo "Invia" lo crea.' })
    })

  return (
    <Card>
      <H>Sincronizzazione GitHub</H>
      <p className="mb-3 text-sm text-mute">
        Salva e ricarica la partita come file nel repository, sullo stesso branch. Così telefono, tablet e PC restano allineati.
      </p>
      <div className="grid gap-3">
        <Field label="Token GitHub" hint="Resta solo su questo dispositivo. Creane uno “fine-grained” limitato a questo repository con Contents: lettura e scrittura.">
          <div className="flex gap-2">
            <input type={showToken ? 'text' : 'password'} autoComplete="off" spellCheck={false} className={inputCls} value={sync.token} onChange={(e) => sync.set({ token: e.target.value.trim() })} placeholder="github_pat_…" />
            <Button onClick={() => setShowToken((v) => !v)} aria-label="Mostra o nascondi">
              {showToken ? '🙈' : '👁'}
            </Button>
          </div>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Proprietario">
            <input className={inputCls} value={sync.owner} onChange={(e) => sync.set({ owner: e.target.value.trim() })} />
          </Field>
          <Field label="Repository">
            <input className={inputCls} value={sync.repo} onChange={(e) => sync.set({ repo: e.target.value.trim() })} />
          </Field>
          <Field label="Branch">
            <input className={inputCls} value={sync.branch} onChange={(e) => sync.set({ branch: e.target.value.trim() })} />
          </Field>
          <Field label="File di salvataggio">
            <input className={inputCls} value={sync.path} onChange={(e) => sync.set({ path: e.target.value.trim() })} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={busy || !sync.token} onClick={() => push(false)}>
            ⬆ Push (invia)
          </Button>
          <Button disabled={busy || !sync.token} onClick={pull}>
            ⬇ Pull (scarica)
          </Button>
          <Button variant="ghost" disabled={busy || !sync.token} onClick={test}>
            Prova connessione
          </Button>
        </div>
        {sync.lastSyncAt && <p className="text-xs text-mute">Ultima sincronizzazione: {fmtDate(sync.lastSyncAt)}</p>}
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
        {sync.token && (
          <button className="self-start text-xs text-mute underline" onClick={() => confirm('Rimuovere il token da questo dispositivo?') && sync.clearToken()}>
            Rimuovi il token da questo dispositivo
          </button>
        )}
      </div>

      <Modal open={conflict} onClose={() => setConflict(false)} title="Salvataggi diversi">
        <p className="text-sm text-mute">Sul repository c'è un salvataggio che non corrisponde a quello che avevi scaricato (probabilmente inviato da un altro dispositivo). Nulla è stato sovrascritto.</p>
        <div className="mt-4 grid gap-2">
          <Button
            variant="primary"
            onClick={() => {
              setConflict(false)
              void pull()
            }}
          >
            ⬇ Tieni quello del repository (scarica)
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setConflict(false)
              void push(true)
            }}
          >
            ⬆ Tieni questo dispositivo (sovrascrivi il repository)
          </Button>
          <Button variant="ghost" onClick={() => setConflict(false)}>
            Annulla
          </Button>
        </div>
        <p className="mt-3 text-xs text-mute">Prima di scaricare viene creata una copia di sicurezza locale.</p>
      </Modal>
    </Card>
  )
}

export function BackupPanel() {
  const file = useRef<HTMLInputElement>(null)
  const loadSave = useStore((s) => s.loadSave)
  const [msg, setMsg] = useState<Status>(null)
  const [, force] = useState(0)

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `fitb-save-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importFile = async (f: File) => {
    try {
      const data = parseSave(await f.text())
      backupLocal('Prima di importare da file')
      loadSave(data)
      setMsg({ tone: 'good', text: 'Salvataggio importato ✓' })
      force((n) => n + 1)
    } catch (e) {
      setMsg({ tone: 'bad', text: e instanceof Error ? e.message : 'Importazione non riuscita' })
    }
  }
  const backups = listBackups()

  return (
    <Card>
      <H>Backup su file</H>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportFile}>⬇ Esporta file</Button>
        <Button onClick={() => file.current?.click()}>⬆ Importa file</Button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
      </div>
      {msg && (
        <div className="mt-3">
          <Notice tone={msg.tone}>{msg.text}</Notice>
        </div>
      )}
      {backups.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-mute">Copie di sicurezza locali</p>
          <ul className="grid gap-2">
            {backups.map((b) => (
              <li key={b.at} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg/50 px-3 py-2 text-sm">
                <span>
                  {fmtDate(b.at)} <span className="text-mute">· {b.reason}</span>
                </span>
                <Button
                  small
                  onClick={() => {
                    if (!confirm('Ripristinare questa copia? I dati attuali verranno sostituiti.')) return
                    const data = b.data
                    backupLocal('Prima di ripristinare una copia')
                    loadSave(data)
                    force((n) => n + 1)
                  }}
                >
                  Ripristina
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
