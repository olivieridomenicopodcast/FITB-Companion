import { OWN_ID, currentRound, type Fixture } from '../engine/schedule'
import { MODE_INFO } from '../engine/rules'
import type { MatchRecord, Player, SaveData } from './types'

export interface PlayerStats {
  player: Player
  gol: number
  assist: number
  salvati: number
  gialli: number
  rossi: number
  presenze: number
  /** Ha preso il rosso nell'ultima partita giocata: salta il turno */
  saltaTurno: boolean
}

export function playerStats(data: Pick<SaveData, 'roster' | 'matches'>): PlayerStats[] {
  const matches = Object.values(data.matches).sort((a, b) => a.round - b.round)
  const lastRound = matches.length ? matches[matches.length - 1] : null
  return data.roster.map((player) => {
    const s: PlayerStats = { player, gol: 0, assist: 0, salvati: 0, gialli: 0, rossi: 0, presenze: 0, saltaTurno: false }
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
    if (lastRound) s.saltaTurno = lastRound.events.some((e) => e.playerId === player.id && e.code === 'C.Ro')
    return s
  })
}

/** Calciatori che saltano la prossima partita (rosso nell'ultima giornata giocata). */
export function suspendedIds(data: Pick<SaveData, 'roster' | 'matches'>): Set<string> {
  return new Set(playerStats(data).filter((x) => x.saltaTurno).map((x) => x.player.id))
}

export function nextOwnFixture(fixtures: Fixture[]): Fixture | null {
  return fixtures.find((f) => !f.played && (f.home === OWN_ID || f.away === OWN_ID)) ?? null
}

export function gialliSoglia(mode: keyof typeof MODE_INFO) {
  return MODE_INFO[mode].gialliSqualifica
}

export { currentRound }
export type { MatchRecord }
