import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { computeStandings, tiedIds } from '../engine/standings'
import { OWN_ID, currentRound, roundsOf, type Fixture, type SeasonTeam } from '../engine/schedule'
import { playerStats } from '../store/selectors'
import { useStore } from '../store/store'
import { TeamCrest } from '../components/Crest'
import { Button, Card, Empty, Notice, Segmented } from '../components/ui'
import { Form } from './Dashboard'
import { cx } from '../lib'

export default function Campionato() {
  const [tab, setTab] = useState<'classifica' | 'calendario' | 'marcatori'>('classifica')
  const season = useStore((s) => s.season)
  if (!season) return <Empty title="Nessuna stagione" action={<Link to="/impostazioni"><Button variant="primary">Avvia una stagione</Button></Link>} />
  return (
    <div className="grid gap-4">
      <Segmented
        className="w-full sm:w-96"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'classifica', label: 'Classifica' },
          { value: 'calendario', label: 'Calendario' },
          { value: 'marcatori', label: 'Marcatori' },
        ]}
      />
      {tab === 'classifica' && <Classifica />}
      {tab === 'calendario' && <Calendario />}
      {tab === 'marcatori' && <Marcatori />}
    </div>
  )
}

function Classifica() {
  const season = useStore((s) => s.season)!
  const club = useStore((s) => s.club)!
  const rows = useMemo(() => computeStandings(season.teams, season.fixtures), [season])
  const ties = tiedIds(rows)
  const anyPlayed = season.fixtures.some((f) => f.played)
  return (
    <Card className="!p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
              <th className="w-9 py-2 pl-3 text-left">#</th>
              <th className="text-left">Squadra</th>
              <th className="px-1">Pt</th>
              <th className="px-1">G</th>
              <th className="px-1">V</th>
              <th className="px-1">N</th>
              <th className="px-1">P</th>
              <th className="px-1">GF</th>
              <th className="px-1">GS</th>
              <th className="px-1">DR</th>
              <th className="pr-3 text-left">Forma</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={cx('num border-b border-line/50 text-center', r.own && 'bg-club/15 font-bold')}>
                <td className="py-2 pl-3 text-left text-mute">{i + 1}</td>
                <td className="text-left">
                  <span className="flex items-center gap-2">
                    <TeamCrest name={r.name} size={22} club={r.own ? club : null} />
                    <span className="truncate">{r.name}</span>
                    {anyPlayed && ties.has(r.id) && (
                      <span title="Pari punti con una squadra vicina: nel gioco decide lo scontro diretto" className="text-gold">
                        ≈
                      </span>
                    )}
                  </span>
                </td>
                <td className="px-1 text-base font-extrabold">{r.pt}</td>
                <td className="px-1 text-mute">{r.pg}</td>
                <td className="px-1">{r.v}</td>
                <td className="px-1">{r.n}</td>
                <td className="px-1">{r.p}</td>
                <td className="px-1">{r.gf}</td>
                <td className="px-1">{r.gs}</td>
                <td className="px-1">{r.dr > 0 ? `+${r.dr}` : r.dr}</td>
                <td className="pr-3 text-left">
                  <Form forma={r.forma} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-2 text-xs text-mute">
        3 punti per la vittoria, 1 per il pareggio. <span className="text-gold">≈</span> A pari punti il gioco prevede lo scontro diretto: finché non lo giochi, l'ordine è provvisorio (differenza reti, poi gol fatti).
      </p>
    </Card>
  )
}

function Calendario() {
  const { season, club, resolveBotFixture, simulateRound, reopenFixture } = useStore()
  const s = season!
  const rounds = roundsOf(s.fixtures)
  const cur = currentRound(s.fixtures) ?? rounds[rounds.length - 1]
  const [round, setRound] = useState(cur)
  const teams = new Map<string, SeasonTeam>(s.teams.map((t) => [t.id, t]))
  const fixtures = s.fixtures.filter((f) => f.round === round)
  const botPending = fixtures.filter((f) => !f.played && f.home !== OWN_ID && f.away !== OWN_ID)

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <Button disabled={round <= rounds[0]} onClick={() => setRound(round - 1)} aria-label="Giornata precedente">
          ‹
        </Button>
        <div className="text-center">
          <div className="display text-xl font-bold">Giornata {round}</div>
          <div className="text-xs text-mute">
            di {rounds.length}
            {round === cur && <span className="ml-2 text-club">● in corso</span>}
          </div>
        </div>
        <Button disabled={round >= rounds[rounds.length - 1]} onClick={() => setRound(round + 1)} aria-label="Giornata successiva">
          ›
        </Button>
      </div>
      {round !== cur && (
        <button className="self-center text-xs font-semibold text-club underline" onClick={() => setRound(cur)}>
          Torna alla giornata in corso
        </button>
      )}

      <div className="grid gap-2">
        {fixtures.map((f) => (
          <FixtureRow key={f.id} f={f} teams={teams} club={club!} onRoll={(n) => resolveBotFixture(f.id, n)} onReopen={() => confirm('Riaprire questa partita? Il risultato verrà cancellato.') && reopenFixture(f.id)} />
        ))}
      </div>
      {botPending.length > 0 && (
        <div className="grid gap-2">
          <Button onClick={() => confirm(`Simulare con dadi virtuali le ${botPending.length} partite tra BOT?`) && simulateRound(round)}>🎲 Tira i dadi per tutte le partite BOT ({botPending.length})</Button>
          <Notice>Le partite tra due BOT si decidono con un solo dado: inserisci il numero uscito oppure lascia tirare all'app.</Notice>
        </div>
      )}
    </div>
  )
}

function FixtureRow({ f, teams, club, onRoll, onReopen }: { f: Fixture; teams: Map<string, SeasonTeam>; club: NonNullable<ReturnType<typeof useStore.getState>['club']>; onRoll: (n: number) => void; onReopen: () => void }) {
  const h = teams.get(f.home)!
  const a = teams.get(f.away)!
  const mine = f.home === OWN_ID || f.away === OWN_ID
  const [pick, setPick] = useState(false)
  const side = (t: SeasonTeam, right?: boolean) => (
    <div className={cx('flex min-w-0 flex-1 items-center gap-2', right && 'flex-row-reverse text-right', t.own && 'font-bold')}>
      <TeamCrest name={t.name} size={26} club={t.own ? club : null} />
      <span className="truncate">{t.name}</span>
    </div>
  )
  return (
    <div className={cx('rounded-2xl border p-3', mine ? 'border-club/50 bg-club/10' : 'border-line bg-panel/80')}>
      <div className="flex items-center gap-2">
        {side(h)}
        <button
          disabled={!f.played}
          onClick={onReopen}
          title={f.played ? 'Tocca per riaprire la partita' : ''}
          className={cx('num min-w-[64px] rounded-lg px-2 py-1 text-center text-lg font-extrabold', f.played ? 'bg-bg/70' : 'text-mute')}
        >
          {f.played ? `${f.hg} - ${f.ag}` : 'vs'}
        </button>
        {side(a, true)}
      </div>
      {!f.played && mine && (
        <div className="mt-2 flex justify-end">
          <Link to="/match">
            <Button small variant="primary">
              Gioca nel Match Day →
            </Button>
          </Link>
        </div>
      )}
      {!f.played && !mine && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
          {pick ? (
            <div className="flex flex-wrap justify-end gap-1">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => (onRoll(n), setPick(false))} className="num size-9 rounded-lg border border-line bg-panel2 font-bold hover:border-club">
                  {n}
                </button>
              ))}
            </div>
          ) : (
            <>
              <Button small onClick={() => setPick(true)}>
                Inserisci il dado
              </Button>
              <Button small variant="ghost" onClick={() => onRoll(1 + Math.floor(Math.random() * 12))}>
                🎲 Tira per me
              </Button>
            </>
          )}
        </div>
      )}
      {f.played && f.roll != null && <div className="mt-1 text-right text-[11px] text-mute">dado: {f.roll}</div>}
    </div>
  )
}

function Marcatori() {
  const { roster, matches } = useStore()
  const stats = useMemo(() => playerStats({ roster, matches }).filter((s) => s.gol + s.assist + s.salvati + s.gialli + s.rossi > 0), [roster, matches])
  if (!stats.length) return <Empty title="Ancora nessun dato">I marcatori compaiono dopo la prima partita del Match Day.</Empty>
  const sorted = [...stats].sort((a, b) => b.gol - a.gol || b.assist - a.assist)
  return (
    <Card className="!p-0 overflow-hidden">
      <table className="num w-full text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
            <th className="py-2 pl-3 text-left">Calciatore</th>
            <th>⚽</th>
            <th>🅰️</th>
            <th>🧤</th>
            <th>🟨</th>
            <th className="pr-3">🟥</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.player.id} className="border-b border-line/50 text-center">
              <td className="py-2 pl-3 text-left font-semibold">
                {s.player.name} <span className="text-xs text-mute">{s.player.role}</span>
              </td>
              <td className="font-extrabold">{s.gol}</td>
              <td>{s.assist}</td>
              <td>{s.salvati}</td>
              <td>{s.gialli}</td>
              <td className="pr-3">{s.rossi}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line px-4 py-2 text-xs text-mute">
        Gol e assist sono quelli usciti dai dadi dei calciatori (compresi rigori e punizioni segnati): una rete in più può non essere valsa nel risultato se mancava l'assist.
      </p>
    </Card>
  )
}

