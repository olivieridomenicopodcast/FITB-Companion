import { MODULO_BY_CODE, REPARTO, type FormationSlot, type Role } from '../engine/rules'
import type { Player } from '../store/types'
import { cx, surname } from '../lib'

export interface SlotView {
  index: number
  accepted: FormationSlot
  player: Player | null
  /** ruolo effettivamente coperto (se il giocatore è fuori ruolo → conta come 3° slot) */
  outOfRole: boolean
}

export function slotViews(moduloCode: string, lineup: (string | null)[], roster: Player[]): SlotView[] {
  const m = MODULO_BY_CODE.get(moduloCode)
  if (!m) return []
  const byId = new Map(roster.map((p) => [p.id, p]))
  return m.slots.map((accepted, index) => {
    const player = lineup[index] ? (byId.get(lineup[index]!) ?? null) : null
    const fits = player ? accepted.includes(player.role) || (player.role2 ? accepted.includes(player.role2) : false) : true
    return { index, accepted, player, outOfRole: !fits }
  })
}

const ROW_ORDER = ['ATT', 'CEN', 'DIF', 'POR'] as const

export function Pitch({ views, onPick, flags, gialli }: { views: SlotView[]; onPick: (index: number) => void; flags?: (p: Player) => string | null; gialli?: (p: Player) => { n: number; alert: boolean } | null }) {
  const rows = ROW_ORDER.map((r) => views.filter((v) => REPARTO[v.accepted[0] as Role] === r)).filter((r) => r.length)
  return (
    <div
      className="relative mx-auto flex aspect-[3/4] max-h-[620px] w-full max-w-md flex-col justify-around overflow-hidden rounded-3xl border border-line p-3"
      style={{
        background:
          'repeating-linear-gradient(0deg, #14452b 0 42px, #176a39 42px 84px)',
      }}
    >
      {/* segni del campo */}
      <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-white/25" />
      <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t-2 border-white/25" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/25" />
      <div className="pointer-events-none absolute inset-x-[28%] bottom-3 h-[14%] rounded-t-md border-2 border-b-0 border-white/25" />
      <div className="pointer-events-none absolute inset-x-[28%] top-3 h-[14%] rounded-b-md border-2 border-t-0 border-white/25" />
      {rows.map((row, i) => (
        <div key={i} className="relative flex items-center justify-around">
          {row.map((v) => (
            <button
              key={v.index}
              onClick={() => onPick(v.index)}
              className="group flex w-[22%] min-w-[58px] flex-col items-center gap-1 outline-none"
              aria-label={`Posizione ${v.accepted.join('/')}: ${v.player?.name ?? 'vuota'}`}
            >
              <span
                className={cx(
                  'relative grid size-11 place-items-center rounded-full border-2 text-xs font-extrabold shadow-lg transition group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-white',
                  v.player ? (v.outOfRole ? 'border-dashed border-white bg-[#e8572a] text-white' : 'border-white bg-club text-[#04140a]') : 'border-dashed border-white/70 bg-black/30 text-white',
                )}
              >
                {v.player ? (v.player.slot === 1 ? '1' : v.player.slot === 2 ? '2' : '3') + (v.player.prime ? '★' : '') : '+'}
                {v.player && flags?.(v.player) && <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-bad text-[10px] text-white">!</span>}
                {v.player && gialli?.(v.player) && (
                  <span className={cx('absolute -bottom-1 -right-2 rounded-md px-1 text-[10px] font-extrabold leading-4 text-black', gialli(v.player)!.alert ? 'bg-bad text-white' : 'bg-gold')}>
                    🟨{gialli(v.player)!.n}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate rounded bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-white">
                {v.player ? surname(v.player.name) : v.accepted.join('/')}
              </span>
              {v.player && (
                <span className="-mt-0.5 text-[10px] font-bold text-white/80">
                  {v.outOfRole ? 'fuori ruolo' : v.accepted.join('/')}
                </span>
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
