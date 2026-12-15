import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { buildSeason, OWN_ID } from '../engine/schedule'
import { botVsBot, emptyCard, scoreVsBot, type CardEffects, type PlayerEvent } from '../engine/match'
import { MODULO_BY_CODE, MODULI, type Mode, type Role } from '../engine/rules'
import type { EventCode } from '../engine/events'
import { gialliSoglia, suspendedIds } from './selectors'
import type { Club, MarketState, MatchDraft, MatchRecord, Move, Player, SaveData } from './types'

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))

interface Actions {
  createClub: (club: Club) => void
  updateClub: (club: Club) => void
  addPlayer: (p: Omit<Player, 'id'>) => void
  updatePlayer: (p: Player) => void
  removePlayer: (id: string) => void
  startSeason: (opts: { mode: Mode; takeover: string; label?: string }) => void
  setModulo: (code: string) => void
  setLineupSlot: (index: number, playerId: string | null) => void
  autoLineup: () => void
  startDraft: (fixtureId: string) => void
  discardDraft: () => void
  draftAddEvent: (playerId: string, code: EventCode) => void
  draftRemoveEvent: (index: number) => void
  draftSetCard: (card: Partial<CardEffects>) => void
  draftSetNote: (note: string) => void
  draftSetSquilibrio: (n: number) => void
  finishMatch: () => string | null
  resolveBotFixture: (fixtureId: string, roll: number) => void
  simulateRound: (round: number) => void
  reopenFixture: (fixtureId: string) => void
  loadSave: (data: SaveData) => void
  setMarket: (patch: Partial<Omit<MarketState, 'moves'>>) => void
  addMove: (m: Omit<Move, 'id' | 'at'>, addToRoster?: Omit<Player, 'id'>) => void
  removeMove: (id: string) => void
  toggleStep: (key: string) => void
  resetAll: () => void
}

export const emptyMarket = (): MarketState => ({ presidents: 1, project: 'nessuno', moves: [], skipsUsed: 0, steps: {} })

export type Store = Omit<SaveData, 'market'> & { market: MarketState } & Actions

const initial = (): Omit<SaveData, 'market'> & { market: MarketState } => ({
  version: 1,
  club: null,
  roster: [],
  season: null,
  matches: {},
  draft: null,
  market: emptyMarket(),
  updatedAt: Date.now(),
})

/** Assegna i giocatori alle posizioni del modulo: ruolo giusto per primi, miglior slot prima. */
export function bestLineup(allRoster: Player[], moduloCode: string, keep: (string | null)[] = [], exclude: Set<string> = new Set()): (string | null)[] {
  // i squalificati non vengono mai schierati dall'automatismo
  const roster = allRoster.filter((p) => !exclude.has(p.id))
  const modulo = MODULO_BY_CODE.get(moduloCode)
  if (!modulo) return []
  const result: (string | null)[] = modulo.slots.map(() => null)
  const used = new Set<string>()
  const byId = new Map(roster.map((p) => [p.id, p]))
  const fits = (p: Player, accepted: Role[]) => accepted.includes(p.role) || (p.role2 ? accepted.includes(p.role2) : false)
  const quality = (p: Player) => (p.slot === 1 ? 0 : p.slot === 2 ? 1 : 2) - (p.prime ? 0.5 : 0)

  // 1) conserva i giocatori già schierati se hanno il ruolo giusto
  keep.forEach((id) => {
    if (!id) return
    const p = byId.get(id)
    if (!p || used.has(id)) return
    const idx = modulo.slots.findIndex((s, i) => result[i] === null && fits(p, s))
    if (idx >= 0) {
      result[idx] = id
      used.add(id)
    }
  })
  // 2) riempi i buchi con i migliori disponibili del ruolo
  modulo.slots.forEach((s, i) => {
    if (result[i]) return
    const cand = roster.filter((p) => !used.has(p.id) && fits(p, s)).sort((a, b) => quality(a) - quality(b))[0]
    if (cand) {
      result[i] = cand.id
      used.add(cand.id)
    }
  })
  return result
}

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const touch = (patch: Partial<SaveData>) => set({ ...patch, updatedAt: Date.now() })
      return {
        ...initial(),

        createClub: (club) => touch({ club }),
        updateClub: (club) => {
          const s = get().season
          touch({
            club,
            season: s ? { ...s, teams: s.teams.map((t) => (t.own ? { ...t, name: club.name } : t)) } : s,
          })
        },

        addPlayer: (p) => touch({ roster: [...get().roster, { ...p, id: uid() }] }),
        updatePlayer: (p) => touch({ roster: get().roster.map((x) => (x.id === p.id ? p : x)) }),
        removePlayer: (id) => {
          const s = get().season
          touch({
            roster: get().roster.filter((p) => p.id !== id),
            season: s ? { ...s, lineup: s.lineup.map((x) => (x === id ? null : x)) } : s,
          })
        },

        startSeason: ({ mode, takeover, label }) => {
          const club = get().club
          if (!club) return
          const built = buildSeason({ mode, clubName: club.name, takeover })
          const modulo = get().season?.modulo ?? MODULI[2].code
          touch({
            season: {
              label: label ?? `Stagione ${new Date().getFullYear()}`,
              mode,
              takeover,
              teams: built.teams,
              fixtures: built.fixtures,
              modulo,
              lineup: bestLineup(get().roster, modulo),
            },
            matches: {},
            draft: null,
          })
        },

        setModulo: (code) => {
          const s = get().season
          if (!s) return
          touch({ season: { ...s, modulo: code, lineup: bestLineup(get().roster, code, s.lineup, suspendedIds(get(), gialliSoglia(s.mode))) } })
        },
        setLineupSlot: (index, playerId) => {
          const s = get().season
          if (!s) return
          const lineup = s.lineup.map((x) => (playerId && x === playerId ? null : x))
          lineup[index] = playerId
          touch({ season: { ...s, lineup } })
        },
        autoLineup: () => {
          const s = get().season
          if (!s) return
          touch({ season: { ...s, lineup: bestLineup(get().roster, s.modulo, [], suspendedIds(get(), gialliSoglia(s.mode))) } })
        },

        startDraft: (fixtureId) => {
          if (get().draft?.fixtureId === fixtureId) return
          touch({ draft: { fixtureId, events: [], card: emptyCard(), cardNote: '', squilibrio: 0 } })
        },
        discardDraft: () => touch({ draft: null }),
        draftAddEvent: (playerId, code) => {
          const d = get().draft
          if (!d) return
          touch({ draft: { ...d, events: [...d.events, { playerId, code }] } })
        },
        draftRemoveEvent: (index) => {
          const d = get().draft
          if (!d) return
          touch({ draft: { ...d, events: d.events.filter((_, i) => i !== index) } })
        },
        draftSetCard: (card) => {
          const d = get().draft
          if (!d) return
          touch({ draft: { ...d, card: { ...d.card, ...card } } })
        },
        draftSetNote: (cardNote) => {
          const d = get().draft
          if (!d) return
          touch({ draft: { ...d, cardNote } })
        },
        draftSetSquilibrio: (squilibrio) => {
          const d = get().draft
          if (!d) return
          touch({ draft: { ...d, squilibrio: Math.max(0, squilibrio) } })
        },

        finishMatch: () => {
          const { draft, season } = get()
          if (!draft || !season) return null
          const fx = season.fixtures.find((f) => f.id === draft.fixtureId)
          if (!fx) return null
          const home = fx.home === OWN_ID
          const oppId = home ? fx.away : fx.home
          const opp = season.teams.find((t) => t.id === oppId)
          if (!opp?.fascia) return null
          const score = scoreVsBot({ events: draft.events, card: draft.card, squilibrio: draft.squilibrio }, opp.fascia)
          const record: MatchRecord = {
            fixtureId: fx.id,
            round: fx.round,
            opponentId: oppId,
            home,
            events: draft.events,
            card: draft.card,
            cardNote: draft.cardNote,
            squilibrio: draft.squilibrio,
            modulo: season.modulo,
            lineup: season.lineup,
            fatti: score.fatti,
            subiti: score.subiti,
            playedAt: Date.now(),
          }
          touch({
            season: {
              ...season,
              fixtures: season.fixtures.map((f) =>
                f.id === fx.id ? { ...f, played: true, hg: home ? score.fatti : score.subiti, ag: home ? score.subiti : score.fatti } : f,
              ),
            },
            matches: { ...get().matches, [fx.id]: record },
            draft: null,
          })
          return fx.id
        },

        resolveBotFixture: (fixtureId, roll) => {
          const s = get().season
          if (!s) return
          const fx = s.fixtures.find((f) => f.id === fixtureId)
          const h = s.teams.find((t) => t.id === fx?.home)
          const a = s.teams.find((t) => t.id === fx?.away)
          if (!fx || !h?.fascia || !a?.fascia) return
          const { hg, ag } = botVsBot(roll, h.fascia, a.fascia)
          touch({ season: { ...s, fixtures: s.fixtures.map((f) => (f.id === fixtureId ? { ...f, played: true, hg, ag, roll } : f)) } })
        },
        simulateRound: (round) => {
          const s = get().season
          if (!s) return
          const teamBy = new Map(s.teams.map((t) => [t.id, t]))
          touch({
            season: {
              ...s,
              fixtures: s.fixtures.map((f) => {
                if (f.round !== round || f.played) return f
                const h = teamBy.get(f.home)
                const a = teamBy.get(f.away)
                if (!h?.fascia || !a?.fascia) return f
                const roll = 1 + Math.floor(Math.random() * 12)
                const { hg, ag } = botVsBot(roll, h.fascia, a.fascia)
                return { ...f, played: true, hg, ag, roll }
              }),
            },
          })
        },
        reopenFixture: (fixtureId) => {
          const s = get().season
          if (!s) return
          const { [fixtureId]: _removed, ...rest } = get().matches
          void _removed
          touch({
            season: { ...s, fixtures: s.fixtures.map((f) => (f.id === fixtureId ? { id: f.id, round: f.round, home: f.home, away: f.away, played: false } : f)) },
            matches: rest,
          })
        },

        loadSave: (data) =>
          set({
            version: 1,
            club: data.club,
            roster: data.roster ?? [],
            season: data.season,
            matches: data.matches ?? {},
            draft: data.draft ?? null,
            market: { ...emptyMarket(), ...(data.market ?? {}) },
            updatedAt: data.updatedAt ?? Date.now(),
          }),
        setMarket: (patch) => touch({ market: { ...get().market, ...patch } }),
        addMove: (m, addToRoster) => {
          const id = uid()
          let playerId = m.playerId
          let roster = get().roster
          if (addToRoster) {
            playerId = uid()
            roster = [...roster, { ...addToRoster, id: playerId }]
          }
          const mk = get().market
          touch({ roster, market: { ...mk, moves: [...mk.moves, { ...m, id, playerId, at: Date.now() }] } })
        },
        removeMove: (id) => {
          const mk = get().market
          touch({ market: { ...mk, moves: mk.moves.filter((x) => x.id !== id) } })
        },
        toggleStep: (key) => {
          const mk = get().market
          touch({ market: { ...mk, steps: { ...mk.steps, [key]: !mk.steps[key] } } })
        },
        resetAll: () => set({ ...initial() }),
      }
    },
    {
      name: 'fitb-save',
      version: 1,
      partialize: (s): SaveData => ({
        version: 1,
        club: s.club,
        roster: s.roster,
        season: s.season,
        matches: s.matches,
        draft: s.draft,
        updatedAt: s.updatedAt,
      }),
    },
  ),
)

export function snapshot(): SaveData {
  const s = useStore.getState()
  return { version: 1, club: s.club, roster: s.roster, season: s.season, matches: s.matches, draft: s.draft, market: s.market, updatedAt: s.updatedAt }
}

export type { MatchDraft, PlayerEvent }
