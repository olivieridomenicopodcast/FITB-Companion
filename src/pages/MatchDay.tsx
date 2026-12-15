import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { COEFFICIENTI } from '../data/teams'
import { bonusRow } from '../data/bonusTable'
import { EVENT_BY_CODE, EVENTS, type EventCode, type RawCode } from '../engine/events'
import { scoreVsBot, targetsVsBot } from '../engine/match'
import { MODE_INFO, MODULO_BY_CODE, type Role } from '../engine/rules'
import { OWN_ID, type SeasonTeam } from '../engine/schedule'
import { nextOwnFixture, playerStats } from '../store/selectors'
import { useStore } from '../store/store'
import type { Player } from '../store/types'
import { slotViews } from '../components/Pitch'
import { TeamCrest } from '../components/Crest'
import { Button, Card, Chip, Empty, H, Modal, Notice } from '../components/ui'
import { cx, surname } from '../lib'

export default function MatchDay() {
  const st = useStore()
  const { season, club, roster, draft, matches } = st
  const [finished, setFinished] = useState<string | null>(null)
  const stats = useMemo(() => playerStats({ roster, matches }, season ? MODE_INFO[season.mode].gialliSqualifica : 4), [roster, matches, season])

  if (!season || !club) return <Empty title="Serve una stagione" action={<Link to="/impostazioni"><Button variant="primary">Avvia una stagione</Button></Link>} />

  if (finished && matches[finished]) return <Report fixtureId={finished} onDone={() => setFinished(null)} />

  const next = nextOwnFixture(season.fixtures)
  if (!next) {
    return (
      <Empty title="Stagione conclusa 🏆" action={<Link to="/campionato"><Button variant="primary">Vedi la classifica</Button></Link>}>
        Hai giocato tutte le tue partite.
      </Empty>
    )
  }
  const home = next.home === OWN_ID
  const opp = season.teams.find((t) => t.id === (home ? next.away : next.home))!
  const views = slotViews(season.modulo, season.lineup, roster)
  const lineupFull = views.length > 0 && views.every((v) => v.player)
  const redOnes = stats.filter((s) => s.saltaTurno && season.lineup.includes(s.player.id))
  const active = draft && draft.fixtureId === next.id ? draft : null

  if (!active) {
    return (
      <div className="grid gap-4">
        <OpponentCard opp={opp} home={home} round={next.round} club={club} />
        <Card>
          <H right={<Link to="/rosa" className="text-xs font-semibold text-club">Modifica →</Link>}>Formazione · {MODULO_BY_CODE.get(season.modulo)?.label}</H>
          {lineupFull ? (
            <div className="flex flex-wrap gap-1.5">
              {views.map((v) => (
                <Chip key={v.index} tone={v.outOfRole ? 'gold' : 'neutral'}>
                  {v.accepted.join('/')} · {v.player!.name}
                </Chip>
              ))}
            </div>
          ) : (
            <Notice tone="warn">Formazione incompleta: mancano {views.filter((v) => !v.player).length} giocatori.</Notice>
          )}
          {redOnes.map((s) => (
            <div key={s.player.id} className="mt-2">
              <Notice tone="bad">🟥 {s.player.name} ha preso il rosso nell'ultima partita: salta questo turno.</Notice>
            </div>
          ))}
        </Card>
        <Button variant="primary" className="min-h-14 text-lg" disabled={!lineupFull} onClick={() => st.startDraft(next.id)}>
          🎲 Inizia la partita
        </Button>
      </div>
    )
  }

  return <Live opp={opp} home={home} onFinish={(id) => setFinished(id)} />
}

function OpponentCard({ opp, home, round, club }: { opp: SeasonTeam; home: boolean; round: number; club: { name: string } }) {
  const targets = opp.fascia ? targetsVsBot(opp.fascia) : []
  return (
    <Card>
      <H right={<Chip tone="club">Giornata {round}</Chip>}>Avversario</H>
      <div className="flex items-center gap-3">
        <TeamCrest name={opp.name} size={64} />
        <div className="min-w-0 flex-1">
          <div className="display truncate text-2xl font-extrabold">{opp.name}</div>
          <div className="text-sm text-mute">
            {home ? `🏠 ${club.name} gioca in casa` : `✈️ ${club.name} gioca in trasferta`}
            {home && ' · Doppia Chance disponibile'}
          </div>
        </div>
        {opp.fascia && <Chip tone="gold">Fascia {opp.fascia}</Chip>}
      </div>
      {opp.fascia && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-panel2/70 p-2">
              <div className="text-[11px] uppercase tracking-wider text-mute">Gol segnati (coef.)</div>
              <div className="display num text-3xl font-extrabold">{COEFFICIENTI[opp.fascia].segnati}</div>
            </div>
            <div className="rounded-xl bg-panel2/70 p-2">
              <div className="text-[11px] uppercase tracking-wider text-mute">Gol salvati (coef.)</div>
              <div className="display num text-3xl font-extrabold">{COEFFICIENTI[opp.fascia].salvati}</div>
            </div>
          </div>
          <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wider text-mute">Cosa serve per battere questo avversario</p>
          <table className="num w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase text-mute">
                <th className="py-1 text-left">Se salvi…</th>
                <th>per vincere segna</th>
                <th>per pareggiare</th>
              </tr>
            </thead>
            <tbody>
              {[...targets].reverse().map((t) => (
                <tr key={t.salvi} className="border-t border-line/50 text-center">
                  <td className="py-1.5 text-left">{t.salvi} gol</td>
                  <td className="font-extrabold text-good">≥ {t.vittoria}</td>
                  <td className="text-gold">{t.pareggio === 0 ? 'già pari' : `≥ ${t.pareggio}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-mute">Gol validi = reti con assist (più Gol* e rigori/punizioni, che non si salvano).</p>
        </>
      )}
    </Card>
  )
}

function Live({ opp, home, onFinish }: { opp: SeasonTeam; home: boolean; onFinish: (id: string) => void }) {
  const st = useStore()
  const { season, club, roster, draft } = st
  const d = draft!
  const [picker, setPicker] = useState<Player | null>(null)
  const [subOpen, setSubOpen] = useState(false)
  const [subs, setSubs] = useState<string[]>([])
  const lineupIds = (season!.lineup.filter(Boolean) as string[])
  const byId = new Map(roster.map((p) => [p.id, p]))
  const views = slotViews(season!.modulo, season!.lineup, roster)

  // subentrati: scelti a mano oppure con eventi registrati
  const extra = [...new Set([...subs, ...d.events.map((e) => e.playerId).filter((id) => !lineupIds.includes(id))])]
  const bench = roster.filter((p) => !lineupIds.includes(p.id) && !extra.includes(p.id))

  const score = useMemo(() => scoreVsBot({ events: d.events, card: d.card, squilibrio: d.squilibrio }, opp.fascia!), [d.events, d.card, d.squilibrio, opp.fascia])
  const myName = club!.name
  const left = home ? { name: myName, g: score.fatti, me: true } : { name: opp.name, g: score.subiti, me: false }
  const right = home ? { name: opp.name, g: score.subiti, me: false } : { name: myName, g: score.fatti, me: true }
  const result = score.fatti > score.subiti ? 'Vittoria' : score.fatti < score.subiti ? 'Sconfitta' : 'Pareggio'

  // ruolo "di campo" per la tabella: se è fuori ruolo vale il 3° slot del ruolo della posizione
  const ctxFor = (p: Player): { role: Role; outOfRole: boolean } => {
    const v = views.find((x) => x.player?.id === p.id)
    if (!v) return { role: p.role, outOfRole: false }
    if (v.outOfRole) return { role: v.accepted[0], outOfRole: true }
    return { role: v.accepted.includes(p.role) ? p.role : p.role2 && v.accepted.includes(p.role2) ? p.role2 : p.role, outOfRole: false }
  }

  const rowFor = (p: Player, label: string, isSub = false) => {
    const evs = d.events.map((e, i) => ({ ...e, i })).filter((e) => e.playerId === p.id)
    return (
      <div key={p.id} className={cx('scroll-mb-28 scroll-mt-32 rounded-2xl border p-3', evs.length ? 'border-club/40 bg-panel' : 'border-line bg-panel/70')}>
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-panel2 text-xs font-extrabold">{label}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold">{p.name}</div>
            <div className="text-xs text-mute">
              {p.slot}° slot{p.prime ? ' ★' : ''}
              {isSub && ' · subentrato'}
            </div>
          </div>
          <Button small onClick={() => setPicker(p)}>
            ＋ Esito
          </Button>
        </div>
        {evs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {evs.map((e) => {
              const meta = EVENT_BY_CODE.get(e.code)!
              return (
                <button
                  key={e.i}
                  onClick={() => st.draftRemoveEvent(e.i)}
                  title="Tocca per togliere"
                  className={cx('min-h-8 rounded-lg px-2.5 text-sm font-bold ring-1', meta.tone === 'good' && 'bg-good/15 text-good ring-good/30', meta.tone === 'bad' && 'bg-bad/15 text-bad ring-bad/30', meta.tone === 'neutral' && 'bg-panel2 text-mute ring-line')}
                >
                  {meta.short} ✕
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const b = score.b
  return (
    <div className="grid gap-4">
      {/* Risultato in tempo reale */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className={cx('flex min-w-0 flex-1 items-center justify-end gap-2 text-right', left.me && 'font-bold text-club')}>
            <span className="truncate">{left.name}</span>
            <TeamCrest name={left.name} size={30} club={left.me ? club : null} />
          </div>
          <div className="display num whitespace-nowrap text-4xl font-extrabold">
            {left.g} <span className="text-mute">-</span> {right.g}
          </div>
          <div className={cx('flex min-w-0 flex-1 items-center gap-2', right.me && 'font-bold text-club')}>
            <TeamCrest name={right.name} size={30} club={right.me ? club : null} />
            <span className="truncate">{right.name}</span>
          </div>
        </div>
        <div className="mt-1 text-center text-xs text-mute">
          {result} · {opp.name} (Fascia {opp.fascia}: segna {COEFFICIENTI[opp.fascia!].segnati}, salva {COEFFICIENTI[opp.fascia!].salvati})
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-3xl gap-4">
        <Card>
          <H>① Ultime dai Campi</H>
          <p className="mb-3 text-sm text-mute">Pesca la carta e riporta qui il suo effetto (vale solo per questa giornata).</p>
          <div className="grid grid-cols-3 gap-2">
            <Stepper label="Gol segnati" value={d.card.segnati} onChange={(v) => st.draftSetCard({ segnati: v })} />
            <Stepper label="Gol subiti" value={d.card.subiti} onChange={(v) => st.draftSetCard({ subiti: v })} />
            <Stepper label="Gol salvati" value={d.card.salvati} onChange={(v) => st.draftSetCard({ salvati: v })} />
          </div>
          <input
            className="mt-3 min-h-11 w-full rounded-xl border border-line bg-bg/70 px-3 text-sm outline-none focus:border-club"
            placeholder="Appunto sulla carta (facoltativo): es. “Rossi squalificato”"
            value={d.cardNote}
            onChange={(e) => st.draftSetNote(e.target.value)}
          />
        </Card>

        <div>
          <H right={<span className="text-xs text-mute">Tocca “＋ Esito” e scegli cosa è uscito dal dado</span>}>② I dadi dei calciatori</H>
          <div className="grid gap-2">
            {views.map((v) => rowFor(v.player!, v.accepted.join('/')))}
            {extra.map((id) => byId.get(id) && rowFor(byId.get(id)!, 'SUB', true))}
          </div>
          <div className="mt-2">
            <Button small variant="ghost" onClick={() => setSubOpen(true)}>
              🔁 Aggiungi un subentrato
            </Button>
          </div>
        </div>

        <Card>
          <H>③ Altri eventi</H>
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-semibold">Gol subito per squilibrio</div>
              <div className="text-xs text-mute">Sostituto fuori ruolo con esito neutro (non salvabile)</div>
            </div>
            <Stepper value={d.squilibrio} onChange={st.draftSetSquilibrio} compact />
          </div>
        </Card>

        <Card>
          <H>Come si arriva al risultato</H>
          <ul className="grid gap-1.5 text-sm">
            <li>
              <b className="num">{b.assist}</b> assist e <b className="num">{b.gol}</b> gol → <b className="num">{Math.min(b.gol, b.assist)}</b> {Math.min(b.gol, b.assist) === 1 ? 'rete valida' : 'reti valide'}
              {b.assistSprecati > 0 && <span className="text-mute"> ({b.assistSprecati} assist senza finalizzazione)</span>}
              {b.golSprecati > 0 && <span className="text-mute"> ({b.golSprecati} gol senza assist non valgono)</span>}
              {b.golSenzaAssist > 0 && <span> + {b.golSenzaAssist} Gol* senza assist</span>}
            </li>
            {d.card.segnati > 0 && <li>+ {d.card.segnati} dalla carta Ultime dai Campi</li>}
            <li>
              {opp.name} salva <b className="num">{score.salvatiBot}</b> → tuoi gol salvabili {b.salvabiliPro} − {score.salvatiBot} = <b className="num">{Math.max(0, b.salvabiliPro - score.salvatiBot)}</b>
              {b.nonSalvabiliPro > 0 && <> + {b.nonSalvabiliPro} da rigori/punizioni (non salvabili)</>}
            </li>
            <li>
              Loro segnano <b className="num">{score.golBot}</b>, tu ne salvi <b className="num">{b.salvati}</b> → <b className="num">{Math.max(0, score.golBot - b.salvati)}</b>
              {b.nonSalvabiliContro > 0 && <> + {b.nonSalvabiliContro} non salvabili (autogol, rigori, squilibrio)</>}
            </li>
          </ul>
        </Card>

        <div className="flex flex-wrap justify-between gap-2 pb-4">
          <Button variant="danger" onClick={() => confirm('Annullare la partita in corso? Gli esiti inseriti andranno persi.') && st.discardDraft()}>
            Annulla partita
          </Button>
          <Button
            variant="primary"
            className="min-h-12 px-6 text-lg"
            onClick={() => {
              const id = st.finishMatch()
              if (id) onFinish(id)
            }}
          >
            ✅ Concludi · {myName} {score.fatti}-{score.subiti} {opp.name.split(' ')[0]}
          </Button>
        </div>
      </div>

      <EventPicker key={picker?.id ?? 'none'} player={picker} ctx={picker ? ctxFor(picker) : null} onClose={() => setPicker(null)} onPick={(code) => picker && (st.draftAddEvent(picker.id, code), setPicker(null))} />

      <Modal open={subOpen} onClose={() => setSubOpen(false)} title="Chi subentra?">
        <div className="grid gap-1.5">
          {bench.length === 0 && <p className="text-sm text-mute">Nessun calciatore in panchina.</p>}
          {bench.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setSubs((s) => [...s, p.id])
                setSubOpen(false)
              }}
              className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-panel2 px-3 text-left hover:border-club/60"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-bg/60 text-xs font-bold">{p.role}</span>
              <span className="flex-1 font-semibold">{surname(p.name)}</span>
              <Chip>{p.slot}S{p.prime ? '★' : ''}</Chip>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-mute">Chi esce e chi entra vale la metà dei bonus (solo numeri pari): inserisci gli esiti che escono con le regole del cambio.</p>
      </Modal>
    </div>
  )
}

function Stepper({ label, value, onChange, compact }: { label?: string; value: number; onChange: (v: number) => void; compact?: boolean }) {
  return (
    <div className={cx('rounded-xl bg-panel2/70 p-2 text-center', compact && 'bg-transparent p-0')}>
      {label && <div className="mb-1 text-[11px] uppercase tracking-wider text-mute">{label}</div>}
      <div className="flex items-center justify-center gap-2">
        <button aria-label="meno" onClick={() => onChange(Math.max(0, value - 1))} className="size-10 rounded-lg border border-line bg-bg/60 text-xl font-bold active:scale-95">
          −
        </button>
        <span className="display num w-6 text-2xl font-extrabold">{value}</span>
        <button aria-label="più" onClick={() => onChange(value + 1)} className="size-10 rounded-lg border border-line bg-bg/60 text-xl font-bold active:scale-95">
          ＋
        </button>
      </div>
    </div>
  )
}

const GROUPS: { title: string; codes: EventCode[] }[] = [
  { title: 'Azione', codes: ['Gol', 'Gol*', 'Gx2', 'Ast', 'Sal'] },
  { title: 'Rigori e punizioni', codes: ['R.Pr+', 'R.Pr-', 'P.Pr+', 'P.Pr-', 'R.Ca-', 'R.Ca+'] },
  { title: 'Malus e cartellini', codes: ['Aut', 'C.Gi', 'C.Ro'] },
]

const FOLLOW: Partial<Record<RawCode, { title: string; options: EventCode[] }>> = {
  'R.Pr': { title: 'Rigore procurato: com\'è andato?', options: ['R.Pr+', 'R.Pr-'] },
  'P.Pr': { title: 'Punizione procurata: com\'è andata?', options: ['P.Pr+', 'P.Pr-'] },
  'R.Ca': { title: 'Rigore causato: com\'è andato?', options: ['R.Ca+', 'R.Ca-'] },
}

function EventPicker({ player, ctx, onClose, onPick }: { player: Player | null; ctx: { role: Role; outOfRole: boolean } | null; onClose: () => void; onPick: (c: EventCode) => void }) {
  const [manual, setManual] = useState(false)
  const [state2, setState2] = useState<1 | 3>(3)
  const [follow, setFollow] = useState<RawCode | null>(null)
  const [lastDie, setLastDie] = useState<number | null>(null)
  const close = () => {
    setFollow(null)
    setLastDie(null)
    setManual(false)
    onClose()
  }
  if (!player || !ctx) return null

  const slot: 1 | 3 = ctx.outOfRole ? 3 : player.slot === 1 ? 1 : player.slot === 3 ? 3 : state2
  const info = bonusRow(ctx.role, slot, !ctx.outOfRole && player.prime)
  const press = (n: number) => {
    const code = info?.row[n]
    setLastDie(n)
    if (!code) return // neutro
    if (FOLLOW[code]) return setFollow(code)
    onPick(code as EventCode)
    setFollow(null)
    setLastDie(null)
  }

  return (
    <Modal open onClose={close} title={`Esito · ${player.name}`}>
      {follow ? (
        <div className="grid gap-3">
          <p className="text-sm font-semibold">{FOLLOW[follow]!.title}</p>
          <p className="text-xs text-mute">[DA REGOLAMENTO] Il tiro di verifica si fa coi dadi/carte: segna qui il risultato.</p>
          <div className="grid grid-cols-2 gap-2">
            {FOLLOW[follow]!.options.map((c) => {
              const meta = EVENT_BY_CODE.get(c)!
              return (
                <button key={c} onClick={() => (onPick(c), setFollow(null), setLastDie(null))} className="min-h-12 rounded-xl border border-line bg-panel2 px-3 py-2 text-left font-bold hover:border-club/60">
                  {meta.label}
                </button>
              )
            })}
          </div>
          <Button onClick={() => setFollow(null)}>← Indietro</Button>
        </div>
      ) : !manual ? (
        <div className="grid gap-3">
          <div className="text-sm text-mute">
            Riga della tabella: <b className="text-text">{ctx.role} {slot}S{info?.key.endsWith('*') ? '★' : ''}</b>
            {ctx.outOfRole && ' (fuori ruolo → 3° slot)'}
          </div>
          {!ctx.outOfRole && player.slot === 2 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-mute">2° slot, in questa partita vale:</span>
              {([1, 3] as const).map((n) => (
                <button key={n} onClick={() => setState2(n)} className={cx('min-h-9 rounded-lg border px-3 font-bold', state2 === n ? 'border-club bg-club/20' : 'border-line bg-panel2')}>
                  {n}S
                </button>
              ))}
            </div>
          )}
          <p className="text-sm">Che numero è uscito sul dado?</p>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <button key={n} onClick={() => press(n)} className="display num min-h-14 rounded-xl border border-line bg-panel2 text-2xl font-extrabold active:scale-95 hover:border-club/60">
                {n}
              </button>
            ))}
          </div>
          {lastDie !== null && !info?.row[lastDie] && (
            <Notice>Il {lastDie} è neutro per questo calciatore: nessun effetto.</Notice>
          )}
          <Button small onClick={() => setManual(true)}>Scegli a mano l'esito</Button>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-sm text-mute">Scelta manuale dell'esito (carte speciali, correzioni).</p>
          <div className="grid gap-4">
            {GROUPS.map((g) => (
              <div key={g.title}>
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-mute">{g.title}</div>
                <div className="grid grid-cols-2 gap-2">
                  {g.codes.map((c) => {
                    const meta = EVENTS.find((e) => e.code === c)!
                    return (
                      <button
                        key={c}
                        onClick={() => onPick(c)}
                        className={cx(
                          'min-h-12 rounded-xl border px-3 py-1.5 text-left transition active:scale-[.98]',
                          meta.tone === 'good' && 'border-good/30 bg-good/10 hover:bg-good/20',
                          meta.tone === 'bad' && 'border-bad/30 bg-bad/10 hover:bg-bad/20',
                          meta.tone === 'neutral' && 'border-line bg-panel2 hover:border-club/60',
                        )}
                      >
                        <div className="text-sm font-bold">{meta.label}</div>
                        {meta.hint && <div className="text-[11px] leading-tight text-mute">{meta.hint}</div>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <Button small onClick={() => setManual(false)}>← Tastiera dado</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function Report({ fixtureId, onDone }: { fixtureId: string; onDone: () => void }) {
  const { matches, season, roster, club, simulateRound } = useStore()
  const m = matches[fixtureId]
  const fx = season!.fixtures.find((f) => f.id === fixtureId)!
  const opp = season!.teams.find((t) => t.id === m.opponentId)!
  const byId = new Map(roster.map((p) => [p.id, p]))
  const pending = season!.fixtures.filter((f) => f.round === fx.round && !f.played && f.home !== OWN_ID && f.away !== OWN_ID)
  const result = m.fatti > m.subiti ? 'Vittoria' : m.fatti < m.subiti ? 'Sconfitta' : 'Pareggio'
  const rows = [...new Set(m.events.map((e) => e.playerId))].map((id) => ({ p: byId.get(id), evs: m.events.filter((e) => e.playerId === id) }))

  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <Card className="text-center">
        <div className="display text-sm tracking-widest text-mute">Giornata {m.round} · Triplice fischio</div>
        <div className="my-3 flex items-center justify-center gap-4">
          <div className="text-right font-bold">{m.home ? club!.name : opp.name}</div>
          <div className="display num text-5xl font-extrabold">
            {m.home ? m.fatti : m.subiti} - {m.home ? m.subiti : m.fatti}
          </div>
          <div className="text-left font-bold">{m.home ? opp.name : club!.name}</div>
        </div>
        <Chip tone={result === 'Vittoria' ? 'good' : result === 'Sconfitta' ? 'bad' : 'gold'}>{result}</Chip>
      </Card>

      {rows.length > 0 && (
        <Card>
          <H>Referto</H>
          <ul className="grid gap-1.5 text-sm">
            {rows.map(({ p, evs }, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2">
                <b className="min-w-28">{p?.name ?? 'Calciatore eliminato'}</b>
                {evs.map((e, j) => (
                  <Chip key={j} tone={EVENT_BY_CODE.get(e.code)!.tone === 'good' ? 'good' : EVENT_BY_CODE.get(e.code)!.tone === 'bad' ? 'bad' : 'neutral'}>
                    {EVENT_BY_CODE.get(e.code)!.label}
                  </Chip>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pending.length > 0 && (
        <Card>
          <H>Le altre partite del turno</H>
          <p className="mb-3 text-sm text-mute">Restano {pending.length} partite tra squadre BOT da decidere con un dado.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => simulateRound(fx.round)}>🎲 Tira per me</Button>
            <Link to="/campionato"><Button>Inserisci i dadi a mano</Button></Link>
          </div>
        </Card>
      )}
      {pending.length === 0 && <Notice tone="good">Tutte le partite di questa giornata sono state giocate.</Notice>}

      <div className="flex flex-wrap gap-2">
        <Link to="/campionato"><Button>🏆 Classifica</Button></Link>
        <Button variant="primary" onClick={onDone}>Prossima partita →</Button>
      </div>
    </div>
  )
}
