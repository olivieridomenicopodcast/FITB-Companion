import { OWN_ID, currentRound, type Fixture } from '../engine/schedule'
import { MODE_INFO } from '../engine/rules'
import type { MatchRecord, Player, SaveData } from './types'

export interface PlayerStats {
  player: Player
  gol: number
  assist: number
  salvati: number
  /** gialli totali in stagione */
  gialli: number
  /** gialli del ciclo in corso: si azzera quando scatta la squalifica per somma di gialli */
  gialliCiclo: number
  rossi: number
  presenze: number
  /** Salta il turno: rosso, oppure giallo che completa la soglia, nell'ultima partita giocata */
  saltaTurno: boolean
  motivoStop?: 'rosso' | 'gialli'
}

export function playerStats(data: Pick<SaveData, 'roster' | 'matches'>, soglia = 4): PlayerStats[] {
  const matches = Object.values(data.matches).sort((a, b) => a.round - b.round)
  const lastRound = matches.length ? matches[matches.length - 1] : null
  return data.roster.map((player) => {
    const s: PlayerStats = { player, gol: 0, assist: 0, salvati: 0, gialli: 0, gialliCiclo: 0, rossi: 0, presenze: 0, saltaTurno: false }
    for (const m of matches) {
      if (m.lineup.includes(player.id)) s.presenze++
      for (const e of m.events) {
        if (e.playerId !== player.id) continue
        if (e.code === 'Gol' || e.code === 'Gol*' || e.code === 'R.Pr+' || e.code === 'P.Pr+') s.gol++
        else if (e.code === 'Gx2') s.gol += 2
        else if (e.code === 'Ast') s.assist++
        else if (e.code === 'Sal' || e.code === 'R.Ca-') s.salvati++
        else if (e.code === 'C.Gi') s.gialli++
        else if (e.code === 'C.Ro') s.rossi++
      }
    }
    s.gialliCiclo = s.gialli % soglia
    if (lastRound) {
      const own = lastRound.events.filter((e) => e.playerId === player.id)
      if (own.some((e) => e.code === 'C.Ro')) {
        s.saltaTurno = true
        s.motivoStop = 'rosso'
      } else if (own.some((e) => e.code === 'C.Gi') && s.gialli > 0 && s.gialli % soglia === 0) {
        s.saltaTurno = true
        s.motivoStop = 'gialli'
      }
    }
    return s
  })
}

/** Calciatori che saltano la prossima partita (rosso, o gialli che completano la soglia, nell'ultima giornata giocata). */
export function suspendedIds(data: Pick<SaveData, 'roster' | 'matches'>, soglia = 4): Set<string> {
  return new Set(playerStats(data, soglia).filter((x) => x.saltaTurno).map((x) => x.player.id))
}

export function nextOwnFixture(fixtures: Fixture[]): Fixture | null {
  return fixtures.find((f) => !f.played && (f.home === OWN_ID || f.away === OWN_ID)) ?? null
}

export function gialliSoglia(mode: keyof typeof MODE_INFO) {
  return MODE_INFO[mode].gialliSqualifica
}

export { currentRound }
export type { MatchRecord }
