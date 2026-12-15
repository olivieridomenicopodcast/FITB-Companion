import { useMemo, useState } from 'react'
import { MODE_INFO, MODULI, REPARTO, ROLES, ROSA_SIZE, MIN_PORTIERI, ROLE_LABEL, type Role } from '../engine/rules'
import { playerStats, type PlayerStats } from '../store/selectors'
import { useStore } from '../store/store'
import type { Player } from '../store/types'
import { Pitch, slotViews } from '../components/Pitch'
import { PlayerModal, QuickAddModal, abilityIcon } from '../components/PlayerForm'
import { Button, Card, Chip, Empty, H, Modal, Notice, Segmented } from '../components/ui'
import { cx } from '../lib'

const slotLabel = (p: Player) => `${p.slot}S${p.prime ? '★' : ''}`

export default function Rosa() {
  const [tab, setTab] = useState<'rosa' | 'formazione'>('rosa')
  return (
    <div className="grid gap-4">
      <Segmented
        className="w-full sm:w-80"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'rosa', label: 'Calciatori' },
          { value: 'formazione', label: 'Formazione' },
        ]}
      />
      {tab === 'rosa' ? <Calciatori /> : <Formazione />}
    </div>
  )
}

function Calciatori() {
  const { roster, matches, season, addPlayer, updatePlayer, removePlayer } = useStore()
  const [edit, setEdit] = useState<Player | 'new' | null>(null)
  const [quick, setQuick] = useState(false)
  const stats = useMemo(() => playerStats({ roster, matches }, season ? MODE_INFO[season.mode].gialliSqualifica : 4), [roster, matches, season])
  const statOf = new Map(stats.map((s) => [s.player.id, s]))
  const soglia = season ? MODE_INFO[season.mode].gialliSqualifica : 4

  const portieri = roster.filter((p) => p.role === 'P').length
  const groups = (['POR', 'DIF', 'CEN', 'ATT'] as const).map((rep) => ({
    rep,
    label: { POR: 'Portieri', DIF: 'Difensori', CEN: 'Centrocampisti', ATT: 'Attaccanti' }[rep],
    players: roster
      .filter((p) => REPARTO[p.role] === rep)
      .sort((a, b) => ROLES.findIndex((r) => r.code === a.role) - ROLES.findIndex((r) => r.code === b.role) || a.slot - b.slot || a.name.localeCompare(b.name)),
  }))
  const ok = roster.length === ROSA_SIZE && portieri >= MIN_PORTIERI

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={roster.length === ROSA_SIZE ? 'good' : 'gold'}>
            Rosa {roster.length}/{ROSA_SIZE}
          </Chip>
          <Chip tone={portieri >= MIN_PORTIERI ? 'good' : 'bad'}>
            Portieri {portieri}/{MIN_PORTIERI}
          </Chip>
          {roster.length > ROSA_SIZE && <Chip tone="bad">{roster.length - ROSA_SIZE} in più</Chip>}
          {ok && <span className="text-sm text-good">Rosa valida ✓</span>}
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setQuick(true)}>⚡ Inserimento rapido</Button>
          <Button variant="primary" onClick={() => setEdit('new')}>
            ＋ Calciatore
          </Button>
        </div>
      </Card>

      {roster.length === 0 ? (
        <Empty title="La rosa è vuota" action={<Button variant="primary" onClick={() => setQuick(true)}>⚡ Inserisci i 18 con l'inserimento rapido</Button>}>
          Dopo l'asta o il Draft, scrivi qui i tuoi calciatori: nome, ruolo e slot bastano. Il resto (abilità, clausola, fragilità) è facoltativo.
        </Empty>
      ) : (
        groups.map(
          (g) =>
            g.players.length > 0 && (
              <section key={g.rep}>
                <H right={<span className="num text-xs text-mute">{g.players.length}</span>}>{g.label}</H>
                <div className="grid gap-2 md:grid-cols-2">
                  {g.players.map((p) => (
                    <PlayerRow key={p.id} p={p} st={statOf.get(p.id)} soglia={soglia} onClick={() => setEdit(p)} />
                  ))}
                </div>
              </section>
            ),
        )
      )}

      <PlayerModal
        key={edit === 'new' ? 'new' : (edit?.id ?? 'none')}
        open={edit !== null}
        onClose={() => setEdit(null)}
        player={edit && edit !== 'new' ? edit : null}
        onSave={(p, keepOpen) => {
          if (edit && edit !== 'new') updatePlayer({ ...p, id: edit.id })
          else addPlayer(p)
          if (!keepOpen) setEdit(null)
        }}
        onDelete={edit && edit !== 'new' ? () => confirm(`Eliminare ${edit.name} dalla rosa?`) && (removePlayer(edit.id), setEdit(null)) : undefined}
      />
      <QuickAddModal open={quick} onClose={() => setQuick(false)} onAdd={(list) => list.forEach(addPlayer)} />
    </>
  )
}

function PlayerRow({ p, st, soglia, onClick }: { p: Player; st?: PlayerStats; soglia: number; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-line bg-panel/90 p-3 text-left transition hover:border-club/60 active:scale-[.99]">
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-panel2 text-sm font-extrabold">
        {p.role}
        {p.role2 && <span className="-ml-0.5 text-[10px] text-gold">/{p.role2}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{p.name}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1">
          <Chip tone={p.slot === 1 ? 'club' : p.slot === 2 ? 'gold' : 'neutral'}>{slotLabel(p)}</Chip>
          {p.icona && <Chip tone="gold">ICONA</Chip>}
          {p.ability && <span title="Abilità">{abilityIcon(p.ability)}</span>}
          {p.fragile && <span title="Fragilità fisica">🩹</span>}
          {p.clause && <Chip>💰 {p.clause} mln</Chip>}
          {st && st.gialliCiclo > 0 && <Chip tone={st.gialliCiclo >= soglia - 1 ? 'bad' : 'neutral'}>🟨 {st.gialliCiclo}/{soglia}</Chip>}
          {st?.saltaTurno && <Chip tone="bad">{st.motivoStop === 'gialli' ? `🟨×${soglia} squalificato` : '🟥 salta il turno'}</Chip>}
        </div>
      </div>
      {st && (st.gol > 0 || st.assist > 0) && (
        <div className="num text-right text-xs text-mute">
          ⚽ {st.gol}
          <br />
          🅰️ {st.assist}
        </div>
      )}
    </button>
  )
}

function Formazione() {
  const { roster, season, matches, setModulo, setLineupSlot, autoLineup } = useStore()
  const [picking, setPicking] = useState<number | null>(null)
  const stats = useMemo(() => playerStats({ roster, matches }, season ? MODE_INFO[season.mode].gialliSqualifica : 4), [roster, matches, season])
  if (!season) return <Empty title="Serve una stagione">Avvia una stagione dalle impostazioni per schierare la formazione.</Empty>
  const views = slotViews(season.modulo, season.lineup, roster)
  const inLineup = new Set(season.lineup.filter(Boolean) as string[])
  const bench = roster.filter((p) => !inLineup.has(p.id))
  const statOf = new Map(stats.map((s) => [s.player.id, s]))
  const flag = (p: Player) => (statOf.get(p.id)?.saltaTurno ? 'rosso' : null)
  const soglia = MODE_INFO[season.mode].gialliSqualifica
  const yellow = (p: Player) => {
    const n = statOf.get(p.id)?.gialliCiclo ?? 0
    return n > 0 ? { n, alert: n >= soglia - 1 } : null
  }
  const ammoniti = roster.filter((p) => (statOf.get(p.id)?.gialliCiclo ?? 0) > 0).sort((a, b) => (statOf.get(b.id)?.gialliCiclo ?? 0) - (statOf.get(a.id)?.gialliCiclo ?? 0))
  const squalificatiInCampo = views.filter((v) => v.player && statOf.get(v.player.id)?.saltaTurno)
  const outOfRole = views.filter((v) => v.outOfRole)
  const empty = views.filter((v) => !v.player)
  const pickingView = picking != null ? views[picking] : null

  const sortedCandidates = (accepted: Role[]) =>
    [...roster].sort((a, b) => {
      const fit = (p: Player) => (accepted.includes(p.role) || (p.role2 && accepted.includes(p.role2)) ? 0 : 1)
      return fit(a) - fit(b) || a.slot - b.slot || a.name.localeCompare(b.name)
    })

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-1.5">
          {MODULI.map((m) => (
            <button
              key={m.code}
              onClick={() => setModulo(m.code)}
              className={cx('min-h-10 rounded-xl border px-3 text-sm font-bold transition', season.modulo === m.code ? 'border-club bg-club text-[#04140a]' : 'border-line bg-panel2 text-ink hover:border-club/60')}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Pitch views={views} onPick={setPicking} flags={flag} gialli={yellow} />
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={autoLineup}>✨ Schiera i migliori</Button>
          {empty.length > 0 && <Chip tone="bad">{empty.length} posizioni vuote</Chip>}
          {outOfRole.length > 0 && <Chip tone="gold">{outOfRole.length} fuori ruolo</Chip>}
        </div>
        {squalificatiInCampo.length > 0 && (
          <Notice tone="warn">
            🟥 Squalificati in formazione: {squalificatiInCampo.map((v) => v.player!.name).join(', ')}. Premi “Schiera i migliori” per sostituirli col migliore disponibile.
          </Notice>
        )}
        {ammoniti.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-mute">Ammoniti</span>
            {ammoniti.map((p) => {
              const n = statOf.get(p.id)!.gialliCiclo
              return (
                <Chip key={p.id} tone={n >= soglia - 1 ? 'bad' : 'neutral'}>
                  🟨 {p.name} {n}/{soglia}
                </Chip>
              )
            })}
          </div>
        )}
        {outOfRole.length > 0 && <Notice tone="warn">Un calciatore fuori ruolo conta come 3° Slot del ruolo in cui gioca.</Notice>}
      </div>

      <div>
        <H right={<span className="num text-xs text-mute">{bench.length}</span>}>In panchina</H>
        {bench.length === 0 ? (
          <p className="text-sm text-mute">Tutti i calciatori sono schierati o la rosa è vuota.</p>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {bench.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl border border-line bg-panel/80 px-3 py-2 text-sm">
                <span className="grid size-8 place-items-center rounded-lg bg-panel2 text-xs font-bold">{p.role}</span>
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <Chip>{slotLabel(p)}</Chip>
                {(statOf.get(p.id)?.gialliCiclo ?? 0) > 0 && <Chip tone={(statOf.get(p.id)?.gialliCiclo ?? 0) >= soglia - 1 ? 'bad' : 'neutral'}>🟨 {statOf.get(p.id)?.gialliCiclo}/{soglia}</Chip>}
                {statOf.get(p.id)?.saltaTurno && <span title="Squalificato">🟥</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={picking !== null} onClose={() => setPicking(null)} title={pickingView ? `Posizione ${pickingView.accepted.join(' / ')}` : ''}>
        {pickingView && (
          <div className="grid gap-1.5">
            {pickingView.player && (
              <Button
                variant="danger"
                onClick={() => {
                  setLineupSlot(pickingView.index, null)
                  setPicking(null)
                }}
              >
                Libera la posizione
              </Button>
            )}
            {sortedCandidates(pickingView.accepted).map((p) => {
              const fits = pickingView.accepted.includes(p.role) || (p.role2 ? pickingView.accepted.includes(p.role2) : false)
              const here = season.lineup[pickingView.index] === p.id
              const elsewhere = inLineup.has(p.id) && !here
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setLineupSlot(pickingView.index, p.id)
                    setPicking(null)
                  }}
                  className={cx('flex min-h-12 items-center gap-3 rounded-xl border px-3 text-left', here ? 'border-club bg-club/15' : 'border-line bg-panel2 hover:border-club/60', !fits && 'opacity-70')}
                >
                  <span className="grid size-8 place-items-center rounded-lg bg-bg/60 text-xs font-bold">{p.role}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                  <Chip>{slotLabel(p)}</Chip>
                  {!fits && <Chip tone="gold">fuori ruolo ({ROLE_LABEL[p.role].split(' ')[0]})</Chip>}
                  {elsewhere && <Chip>già schierato</Chip>}
                  {statOf.get(p.id)?.saltaTurno && <Chip tone="bad">🟥 salta il turno</Chip>}
                </button>
              )
            })}
            {roster.length === 0 && <p className="text-sm text-mute">Aggiungi prima dei calciatori alla rosa.</p>}
          </div>
        )}
      </Modal>
    </div>
  )
}
