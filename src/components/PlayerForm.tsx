import { useState } from 'react'
import { ABILITY_LABEL, ROLES, type Ability, type Role, type Slot } from '../engine/rules'
import type { Player } from '../store/types'
import { Button, Field, Modal, Segmented, inputCls } from './ui'

type Draft = Omit<Player, 'id'>

const blank = (over: Partial<Draft> = {}): Draft => ({ name: '', role: 'CC', slot: 3, prime: false, fragile: false, icona: false, ...over })

const ABILITY_ICON: Record<Ability, string> = { T: '🦶', M: '🧠', F: '💪' }
export const abilityIcon = (a?: Ability) => (a ? ABILITY_ICON[a] : '')

export function PlayerModal({
  open,
  onClose,
  player,
  onSave,
  onDelete,
}: {
  open: boolean
  onClose: () => void
  player: Player | null
  onSave: (p: Draft, keepOpen: boolean) => void
  onDelete?: () => void
}) {
  const [d, setD] = useState<Draft>(() => (player ? { ...player } : blank()))
  const [lastKey, setLastKey] = useState(player?.id ?? 'new')
  // riallinea il form quando cambia il calciatore aperto
  const key = player?.id ?? 'new'
  if (key !== lastKey) {
    setLastKey(key)
    setD(player ? { ...player } : blank())
  }
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const canPrime = d.slot !== 2
  const valid = d.name.trim().length > 0

  const submit = (keepOpen: boolean) => {
    if (!valid) return
    const clean: Draft = {
      ...d,
      name: d.name.trim(),
      role2: d.icona && d.role2 && d.role2 !== d.role ? d.role2 : undefined,
      prime: canPrime ? d.prime : false,
      ability: d.slot === 1 ? d.ability : undefined,
      clause: d.clause && d.clause > 0 ? d.clause : undefined,
    }
    onSave(clean, keepOpen)
    if (keepOpen) setD(blank({ role: d.role, slot: d.slot, prime: false }))
  }

  return (
    <Modal open={open} onClose={onClose} title={player ? 'Modifica calciatore' : 'Nuovo calciatore'}>
      <div className="grid gap-4">
        <Field label="Nome">
          <input autoFocus className={inputCls} value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Es. Marco Rossi" onKeyDown={(e) => e.key === 'Enter' && submit(!player)} />
        </Field>

        <Field label="Ruolo">
          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button key={r.code} type="button" title={r.label} onClick={() => set({ role: r.code })} className={`min-h-10 min-w-12 rounded-lg border px-3 text-sm font-bold ${d.role === r.code ? 'border-club bg-club text-[#04140a]' : 'border-line bg-panel2 text-ink'}`}>
                {r.code}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Slot">
          <Segmented<Slot>
            value={d.slot}
            onChange={(slot) => set({ slot, prime: slot === 2 ? false : d.prime })}
            options={[
              { value: 1, label: '1° Slot' },
              { value: 2, label: '2° Slot' },
              { value: 3, label: '3° Slot' },
            ]}
          />
        </Field>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className={`flex items-center gap-2 ${canPrime ? '' : 'opacity-40'}`}>
            <input type="checkbox" disabled={!canPrime} checked={d.prime} onChange={(e) => set({ prime: e.target.checked })} className="size-5 accent-[var(--color-club)]" />
            PRIME (stella *)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.fragile} onChange={(e) => set({ fragile: e.target.checked })} className="size-5 accent-[var(--color-club)]" />
            🩹 Fragilità fisica
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.icona} onChange={(e) => set({ icona: e.target.checked, role2: e.target.checked ? d.role2 : undefined })} className="size-5 accent-[var(--color-club)]" />
            ICONA
          </label>
        </div>

        {d.icona && (
          <Field label="Secondo ruolo (doppio ruolo)" hint="Opzionale: lo slot vale in entrambi i ruoli">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => set({ role2: undefined })} className={`min-h-10 rounded-lg border px-3 text-sm font-bold ${!d.role2 ? 'border-club bg-club text-[#04140a]' : 'border-line bg-panel2'}`}>
                Nessuno
              </button>
              {ROLES.filter((r) => r.code !== d.role).map((r) => (
                <button key={r.code} type="button" onClick={() => set({ role2: r.code as Role })} className={`min-h-10 min-w-12 rounded-lg border px-3 text-sm font-bold ${d.role2 === r.code ? 'border-club bg-club text-[#04140a]' : 'border-line bg-panel2'}`}>
                  {r.code}
                </button>
              ))}
            </div>
          </Field>
        )}

        {d.slot === 1 && (
          <Field label="Abilità" hint="Quella dell'allenatore: dà intesa per Overperformance e Doppia Chance">
            <Segmented<string>
              value={d.ability ?? ''}
              onChange={(v) => set({ ability: (v || undefined) as Ability | undefined })}
              options={[
                { value: '', label: 'Nessuna' },
                ...(['T', 'M', 'F'] as Ability[]).map((a) => ({ value: a, label: `${ABILITY_ICON[a]} ${ABILITY_LABEL[a]}` })),
              ]}
            />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Clausola (mln)" hint="Se la carta ha la clausola di rescissione">
            <input type="number" inputMode="numeric" min={0} className={inputCls} value={d.clause ?? ''} onChange={(e) => set({ clause: e.target.value ? Number(e.target.value) : undefined })} />
          </Field>
          <Field label="Nota">
            <input className={inputCls} value={d.note ?? ''} onChange={(e) => set({ note: e.target.value })} />
          </Field>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-1">
          {onDelete ? (
            <Button variant="danger" onClick={onDelete}>
              Elimina
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            {!player && (
              <Button disabled={!valid} onClick={() => submit(true)}>
                Salva e aggiungi altro
              </Button>
            )}
            <Button variant="primary" disabled={!valid} onClick={() => submit(false)}>
              Salva
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/** Inserimento rapido: una riga per calciatore, "Nome RUOLO SLOT[*]" (es. "Marco Rossi DC 1" o "Luca Neri PC 3*"). */
export function parseQuick(text: string): { ok: Draft[]; bad: string[] } {
  const ok: Draft[] = []
  const bad: string[] = []
  const roles = new Set(ROLES.map((r) => r.code as string))
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const m = /^(.*?)[\s,;]+([A-Za-z]{1,2})(?:\/([A-Za-z]{1,2}))?[\s,;]+([123])(\*?)\s*$/.exec(line)
    if (!m || !roles.has(m[2].toUpperCase()) || (m[3] && !roles.has(m[3].toUpperCase()))) {
      bad.push(line)
      continue
    }
    const slot = Number(m[4]) as Slot
    const prime = m[5] === '*' && slot !== 2
    ok.push({
      name: m[1].trim(),
      role: m[2].toUpperCase() as Role,
      role2: m[3] ? (m[3].toUpperCase() as Role) : undefined,
      icona: !!m[3],
      slot,
      prime,
      fragile: false,
    })
  }
  return { ok, bad }
}

export function QuickAddModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (p: Draft[]) => void }) {
  const [text, setText] = useState('')
  const { ok, bad } = parseQuick(text)
  return (
    <Modal open={open} onClose={onClose} title="Inserimento rapido">
      <p className="mb-2 text-sm text-mute">
        Una riga per calciatore: <b className="text-ink">Nome RUOLO SLOT</b>. Metti <b className="text-ink">*</b> dopo lo slot per i PRIME, e <b className="text-ink">DC/CC</b> per un doppio ruolo ICONA.
      </p>
      <textarea
        className={`${inputCls} h-48 py-2 font-mono text-sm`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'Marco Rossi P 1\nLuca Bianchi DC 2\nAndrea Verdi CC 3*\nPaolo Neri DC/CC 1'}
      />
      <div className="mt-2 text-sm">
        <span className="text-good">{ok.length} riconosciuti</span>
        {bad.length > 0 && <span className="ml-3 text-bad">{bad.length} da correggere: {bad.slice(0, 3).join(' · ')}{bad.length > 3 ? '…' : ''}</span>}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>Annulla</Button>
        <Button
          variant="primary"
          disabled={!ok.length}
          onClick={() => {
            onAdd(ok)
            setText('')
            onClose()
          }}
        >
          Aggiungi {ok.length || ''}
        </Button>
      </div>
    </Modal>
  )
}
