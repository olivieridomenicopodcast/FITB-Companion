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

export type Project = 'continuita' | 'rivoluzione' | 'nessuno'
export type MarketPhase = 'asta' | 'draft' | 'riparazione'
export type MoveKind = 'acquisto' | 'svincolo' | 'scambio' | 'clausola'

export interface Move {
  id: string
  phase: MarketPhase
  kind: MoveKind
  name: string
  role?: Role
  slot?: Slot
  prime?: boolean
  /** milioni pagati (acquisti, clausole) */
  price: number
  /** per i calciatori aggiunti alla rosa dall'app */
  playerId?: string
  note?: string
  at: number
}

export interface MarketState {
  /** Presidenti al tavolo (1 = single player → Asta Draft) */
  presidents: number
  project: Project
  moves: Move[]
  /** Scarti ("skip") usati al Draft con Rivoluzione */
  skipsUsed: number
  /** Passi del percorso già spuntati */
  steps: Record<string, boolean>
}

export interface SaveData {
  version: 1
  club: Club | null
  roster: Player[]
  season: Season | null
  matches: Record<string, MatchRecord>
  draft: MatchDraft | null
  market?: MarketState
  updatedAt: number
}
