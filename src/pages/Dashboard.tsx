import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { COEFFICIENTI } from '../data/teams'
import { computeStandings } from '../engine/standings'
import { MODE_INFO } from '../engine/rules'
import { OWN_ID, roundsOf } from '../engine/schedule'
import { targetsVsBot } from '../engine/match'
import { playerStats, nextOwnFixture } from '../store/selectors'
import { useStore } from '../store/store'
import { Crest, TeamCrest } from '../components/Crest'
import { Button, Card, Chip, Empty, H, Notice } from '../components/ui'
import { cx } from '../lib'

export default function Dashboard() {
  const { club, season, roster, matches } = useStore()
  const rows = useMemo(() => (season ? computeStandings(season.teams, season.fixtures) : []), [season])
  const stats = useMemo(() => playerStats({ roster, matches }, season ? MODE_INFO[season.mode].gialliSqualifica : 4), [roster, matches, season])
  if (!club) return null
  if (!season) {
    return (
      <Empty title="Nessuna stagione in corso" action={<Link to="/impostazioni"><Button variant="primary">Avvia una stagione</Button></Link>}>
        Crea una stagione dalle impostazioni per vedere classifica e calendario.
      </Empty>
    )
  }

  const pos = rows.findIndex((r) => r.id === OWN_ID) + 1
  const me = rows.find((r) => r.id === OWN_ID)!
  const next = nextOwnFixture(season.fixtures)
  const oppId = next ? (next.home === OWN_ID ? next.away : next.home) : null
  const opp = oppId ? season.teams.find((t) => t.id === oppId) : null
  const totalRounds = roundsOf(season.fixtures).length
  const ownPlayed = season.fixtures.filter((f) => f.played && (f.home === OWN_ID || f.away === OWN_ID)).length
  const portieri = roster.filter((p) => p.role === 'P').length
  const rosaOk = roster.length === 18 && portieri >= 2
  const squal = stats.filter((s) => s.saltaTurno)
  const lineupFull = season.lineup.length > 0 && season.lineup.every(Boolean)

  const topRows = (() => {
    const top = rows.slice(0, 5)
    return pos > 5 ? [...top, me] : top
  })()

  return (
    <div className="grid gap-4">
      <Card className="flex flex-wrap items-center gap-4">
        <Crest {...club} size={72} />
        <div className="min-w-0 flex-1">
          <div className="display truncate text-2xl font-extrabold leading-tight">{club.name}</div>
          <div className="text-sm text-mute">
            Presidente {club.president || '—'} · {season.label} · Calendario {MODE_INFO[season.mode].label}
          </div>
          <div className="mt-1 text-sm">
            Giornata <b className="num">{Math.min(ownPlayed + 1, totalRounds)}</b> di <span className="num">{totalRounds}</span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Posizione" value={`${pos}°`} sub={`su ${rows.length}`} accent />
        <Stat label="Punti" value={me.pt} sub={`${me.pg} giocate`} />
        <Stat label="V · N · P" value={`${me.v}·${me.n}·${me.p}`} sub={<Form forma={me.forma} />} />
        <Stat label="Differenza reti" value={me.dr > 0 ? `+${me.dr}` : me.dr} sub={`${me.gf} fatti · ${me.gs} subiti`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <H right={next && <Chip tone="club">Giornata {next.round}</Chip>}>Prossima partita</H>
          {next && opp ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <TeamCrest name={opp.name} size={52} />
                  <div className="min-w-0">
                    <div className="display truncate text-xl font-bold">{opp.name}</div>
                    <div className="text-sm text-mute">{next.home === OWN_ID ? '🏠 In casa' : '✈️ In trasferta'}</div>
                  </div>
                </div>
                {opp.fascia && (
                  <div className="text-right">
                    <Chip tone="gold">Fascia {opp.fascia}</Chip>
                    <div className="mt-1 text-xs text-mute">
                      segna {COEFFICIENTI[opp.fascia].segnati} · salva {COEFFICIENTI[opp.fascia].salvati}
                    </div>
                  </div>
                )}
              </div>
              {opp.fascia && (
                <p className="mt-3 rounded-xl bg-panel2/70 p-3 text-sm">
                  Per vincere: salvi tutti i gol avversari e segni{' '}
                  <b>almeno {targetsVsBot(opp.fascia).at(-1)!.vittoria}</b>
                  {targetsVsBot(opp.fascia).length > 1 && <> (oppure salvi meno gol e ne segni di più: vedi Match Day)</>}.
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link to="/match">
                  <Button variant="primary">🎲 Vai al Match Day</Button>
                </Link>
                {!lineupFull && <Chip tone="bad">Formazione incompleta</Chip>}
              </div>
            </>
          ) : (
            <Notice tone="good">Stagione conclusa: hai giocato tutte le partite. 🏆</Notice>
          )}
        </Card>

        <Card>
          <H right={<Link to="/campionato" className="text-xs font-semibold text-club">Classifica completa →</Link>}>Classifica</H>
          <ol className="grid gap-1">
            {topRows.map((r) => (
              <li key={r.id} className={cx('flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm', r.own && 'bg-club/15 font-bold')}>
                <span className="num w-6 text-mute">{rows.indexOf(r) + 1}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="num text-mute">{r.pg} g</span>
                <span className="num w-8 text-right font-bold">{r.pt}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {(!rosaOk || squal.length > 0) && (
        <Card>
          <H>Da sistemare</H>
          <div className="grid gap-2">
            {!rosaOk && (
              <Notice tone="warn">
                Rosa: {roster.length}/18 calciatori, {portieri}/2 portieri. <Link to="/rosa" className="font-bold underline">Apri la rosa</Link>
              </Notice>
            )}
            {squal.map((s) => (
              <Notice key={s.player.id} tone="bad">
                {s.motivoStop === 'gialli' ? '🟨' : '🟥'} {s.player.name} salta il turno ({s.motivoStop === 'gialli' ? 'soglia di gialli raggiunta' : 'rosso'} nell'ultima partita).
              </Notice>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: React.ReactNode; sub?: React.ReactNode; accent?: boolean }) {
  return (
    <Card className="!p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-mute">{label}</div>
      <div className={cx('display num text-3xl font-extrabold leading-tight', accent && 'text-club')}>{value}</div>
      <div className="text-xs text-mute">{sub}</div>
    </Card>
  )
}

export function Form({ forma }: { forma: ('V' | 'N' | 'P')[] }) {
  if (!forma.length) return <span>—</span>
  return (
    <span className="inline-flex gap-0.5">
      {forma.slice(0, 5).map((f, i) => (
        <span key={i} className={cx('grid size-4 place-items-center rounded text-[9px] font-black text-black', f === 'V' ? 'bg-good' : f === 'N' ? 'bg-gold' : 'bg-bad')}>
          {f}
        </span>
      ))}
    </span>
  )
}
