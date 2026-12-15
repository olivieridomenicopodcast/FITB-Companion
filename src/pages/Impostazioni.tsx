import { useState } from 'react'
import { BASE_TEAMS } from '../data/teams'
import { BONUS_TABLE_READY } from '../data/bonusTable'
import { MODE_INFO, type Mode } from '../engine/rules'
import { useStore } from '../store/store'
import type { Club } from '../store/types'
import { ClubForm } from '../components/ClubForm'
import { BackupPanel, SyncPanel } from '../components/SettingsPanels'
import { Button, Card, Field, H, Modal, Notice, Segmented, inputCls } from '../components/ui'

const OPEN_POINTS = [
  'Tabella bonus/malus: trascritta da foto, da ricontrollare con la pagina. Esito di rigori/punizioni (secondo tiro) e stato del 2° slot si scelgono a mano.',
  'Dado: si assume a 12 facce (numeri 1-12).',
  'BOT contro BOT: il beneficio del dado va solo alla squadra indicata (casa 1-6, trasferta 7-12). Torna con l\'esempio del manuale.',
  'Ritorno del calendario FULL e SPRINT: stesso calendario con casa/trasferta invertiti.',
  'Doppietta (Gx2): contata come due gol che richiedono assist.',
  'Pari punti in classifica: il gioco prevede lo scontro diretto; qui l\'ordine è provvisorio (differenza reti, poi gol fatti).',
  'Cartellini: la soglia dei gialli (4 in SPRINT/SMART, 5 in FULL) squalifica per un turno e poi il conteggio riparte da zero; il rosso dell\'ultima partita fa saltare il turno: “Schiera i migliori” non schiera i squalificati. Il ricominciare da zero dopo la squalifica è [DA CONFERMARE] (il manuale lo dà per implicito).',
  'Presidente contro Presidente, Coppa di Lega, mercato, clausole, asta e Draft: non ancora presenti.',
]

export default function Impostazioni() {
  const { club, season, updateClub, startSeason, resetAll } = useStore()
  const [draft, setDraft] = useState<Club>(club!)
  const [saved, setSaved] = useState(false)
  const [newSeason, setNewSeason] = useState(false)
  const [mode, setMode] = useState<Mode>(season?.mode ?? 'SPRINT')
  const [takeover, setTakeover] = useState(season?.takeover ?? 'udine-bn')
  const [label, setLabel] = useState('')

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <Card>
        <H>Il club</H>
        <ClubForm
          value={draft}
          onChange={(c) => {
            setDraft(c)
            setSaved(false)
          }}
        />
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="primary"
            disabled={!draft.name.trim()}
            onClick={() => {
              updateClub({ ...draft, name: draft.name.trim() })
              setSaved(true)
            }}
          >
            Salva
          </Button>
          {saved && <span className="text-sm text-good">Salvato ✓</span>}
        </div>
      </Card>

      <Card>
        <H>Stagione</H>
        {season ? (
          <p className="text-sm text-mute">
            {season.label} · Calendario {MODE_INFO[season.mode].label} · rilevata: {BASE_TEAMS.find((t) => t.id === season.takeover)?.name}
          </p>
        ) : (
          <p className="text-sm text-mute">Nessuna stagione in corso.</p>
        )}
        <div className="mt-3">
          <Button onClick={() => setNewSeason(true)}>{season ? 'Nuova stagione…' : 'Avvia una stagione'}</Button>
        </div>
      </Card>

      <SyncPanel />
      <BackupPanel />

      <Card>
        <H>Cosa è ancora da confermare</H>
        <ul className="grid gap-2 text-sm text-mute">
          {OPEN_POINTS.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="text-gold">•</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <Notice tone={BONUS_TABLE_READY ? 'good' : 'warn'}>{BONUS_TABLE_READY ? 'Tabella bonus/malus caricata.' : 'Tabella bonus/malus non ancora caricata.'}</Notice>
        </div>
      </Card>

      <Card>
        <H>Zona pericolosa</H>
        <Button
          variant="danger"
          onClick={() => {
            if (confirm('Cancellare TUTTO (club, rosa, stagione) da questo dispositivo? Il salvataggio su GitHub non viene toccato.')) resetAll()
          }}
        >
          Cancella tutti i dati di questo dispositivo
        </Button>
      </Card>

      <Modal open={newSeason} onClose={() => setNewSeason(false)} title="Nuova stagione">
        <div className="grid gap-4">
          {season && <Notice tone="warn">Risultati e classifica attuali verranno azzerati. La rosa resta.</Notice>}
          <Field label="Nome">
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={`Stagione ${new Date().getFullYear()}`} />
          </Field>
          <Segmented<Mode> value={mode} onChange={setMode} options={(Object.keys(MODE_INFO) as Mode[]).map((m) => ({ value: m, label: MODE_INFO[m].label }))} />
          <Field label="Squadra rilevata">
            <select className={inputCls} value={takeover} onChange={(e) => setTakeover(e.target.value)}>
              {BASE_TEAMS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (Fascia {t.fascia})
                </option>
              ))}
            </select>
          </Field>
          <Button
            variant="primary"
            onClick={() => {
              startSeason({ mode, takeover, label: label.trim() || undefined })
              setNewSeason(false)
            }}
          >
            Avvia
          </Button>
        </div>
      </Modal>
    </div>
  )
}
