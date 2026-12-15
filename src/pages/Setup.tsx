import { useState } from 'react'
import { BASE_TEAMS, COEFFICIENTI } from '../data/teams'
import { MODE_INFO, type Mode } from '../engine/rules'
import { useStore } from '../store/store'
import { ClubForm, defaultClub } from '../components/ClubForm'
import { BackupPanel, SyncPanel } from '../components/SettingsPanels'
import { TeamCrest } from '../components/Crest'
import { Button, Card, H, Segmented, Field, inputCls } from '../components/ui'

export default function Setup() {
  const createClub = useStore((s) => s.createClub)
  const startSeason = useStore((s) => s.startSeason)
  const [club, setClub] = useState(defaultClub())
  const [mode, setMode] = useState<Mode>('SPRINT')
  const [takeover, setTakeover] = useState('udine-bn')
  const [open, setOpen] = useState(false)
  const t = BASE_TEAMS.find((x) => x.id === takeover)!

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-8">
      <header className="mb-6 text-center">
        <div className="display text-4xl font-extrabold tracking-wide">
          FITB <span className="text-club">Companion</span>
        </div>
        <p className="mt-1 text-mute">Il taccuino del Presidente. Le carte e i dadi restano sul tavolo: qui annoti, calcoli e ricordi.</p>
      </header>

      <div className="grid gap-4">
        <Card>
          <H>1 · Il tuo club</H>
          <ClubForm value={club} onChange={setClub} />
        </Card>

        <Card>
          <H>2 · Calendario</H>
          <Segmented<Mode>
            className="w-full"
            value={mode}
            onChange={setMode}
            options={(Object.keys(MODE_INFO) as Mode[]).map((m) => ({ value: m, label: MODE_INFO[m].label }))}
          />
          <p className="mt-2 text-sm text-mute">{MODE_INFO[mode].desc}.{mode === 'SPRINT' ? ' Il campionato più breve: 8 squadre, le BOT vengono scelte per fascia.' : ' 20 squadre.'}</p>
        </Card>

        <Card>
          <H>3 · Squadra di partenza</H>
          <Field label="Prendi il posto di…" hint="Il tuo club entra nel calendario al posto di questa squadra e perde i suoi coefficienti: il punteggio lo fai tu con i dadi.">
            <select className={inputCls} value={takeover} onChange={(e) => setTakeover(e.target.value)}>
              {(['A', 'B', 'C', 'D', 'E'] as const).map((f) => (
                <optgroup key={f} label={`Fascia ${f}`}>
                  {BASE_TEAMS.filter((x) => x.fascia === f).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <div className="mt-3 flex items-center gap-3 text-sm text-mute">
            <TeamCrest name={t.name} size={32} />
            <span>
              {t.name} · Fascia {t.fascia} (segnava {COEFFICIENTI[t.fascia].segnati}, salvava {COEFFICIENTI[t.fascia].salvati})
            </span>
          </div>
        </Card>

        <Button
          variant="primary"
          className="min-h-14 text-lg"
          disabled={!club.name.trim()}
          onClick={() => {
            createClub({ ...club, name: club.name.trim(), president: club.president.trim() })
            startSeason({ mode, takeover })
          }}
        >
          Crea il club e inizia la stagione
        </Button>

        <button className="text-sm text-mute underline" onClick={() => setOpen((v) => !v)}>
          {open ? 'Nascondi' : 'Ho già un salvataggio (GitHub o file)'}
        </button>
        {open && (
          <div className="grid gap-4">
            <SyncPanel />
            <BackupPanel />
          </div>
        )}
      </div>
    </div>
  )
}
