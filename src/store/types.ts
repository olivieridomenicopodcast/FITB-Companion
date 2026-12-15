import type { Ability, Role, Slot, Mode } from '../engine/rules'
import type { CardEffects, PlayerEvent } from '../engine/match'
import type { Fixture, SeasonTeam } from '../engine/schedule'

export interface Player {
  id: string
  name: string
  role: Role
  /** Secondo ruolo (carte ICONA a doppio ruolo) */
  role2?: Role
  slot: Slot
  /** PRIME (stella *) */
  prime: boolean
  ability?: Ability
  fragile: boolean
  /** Clausola di rescissione, in milioni */
  clause?: number
  icona: boolean
  note?: string
}

export type CrestPattern = 'solid' | 'stripes' | 'half' | 'hoops'

export interface Club {
  name: string
  president: string
  primary: string
  secondary: string
  pattern: CrestPattern
}

export interface MatchRecord {
  fixtureId: string
  round: number
  opponentId: string
  home: boolean
  events: PlayerEvent[]
  card: CardEffects
  cardNote: string
  squilibrio: number
  modulo: string
  lineup: (string | null)[]
  fatti: number
  subiti: number
  playedAt: number
}

export interface MatchDraft {
  fixtureId: string
  events: PlayerEvent[]
  card: CardEffects
  cardNote: string
  squilibrio: number
}

export interface Season {
  label: string
  mode: Mode
  takeover: string
  teams: SeasonTeam[]
  fixtures: Fixture[]
  modulo: string
  lineup: (string | null)[]
}

export interface SaveData {
  version: 1
  club: Club | null
  roster: Player[]
  season: Season | null
  matches: Record<string, MatchRecord>
  draft: MatchDraft | null
  updatedAt: number
}
