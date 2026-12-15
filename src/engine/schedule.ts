// Costruzione del calendario di una stagione.
import { CALENDAR_ANDATA, SPRINT_ANDATA } from '../data/calendars'
import { BASE_TEAMS, SPRINT_BOT_PER_FASCIA, TEAM_BY_LABEL, type Fascia } from '../data/teams'
import type { Mode } from './rules'

export const OWN_ID = 'own'

export interface SeasonTeam {
  id: string
  name: string
  fascia: Fascia | null // null = squadra di un Presidente (nessun coefficiente)
  own?: boolean
}

export interface Fixture {
  id: string
  round: number
  home: string
  away: string
  played: boolean
  hg?: number
  ag?: number
  /** Come è stato deciso il risultato di una partita tra BOT: numero del dado */
  roll?: number
}

export interface BuiltSeason {
  teams: SeasonTeam[]
  fixtures: Fixture[]
}

export interface BuildOptions {
  mode: Mode
  clubName: string
  /** id della squadra di partenza che il Presidente "rileva" (prende il suo posto in calendario) */
  takeover: string
  rng?: () => number
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Il ritorno non è stampato: si assume lo stesso calendario con casa/trasferta invertiti. [DA CONFERMARE] */
function withReturnLeg(andata: [string, string][][]): [string, string][][] {
  return [...andata, ...andata.map((r) => r.map(([h, a]) => [a, h] as [string, string]))]
}

export function buildSeason(opts: BuildOptions): BuiltSeason {
  const rng = opts.rng ?? Math.random
  const own: SeasonTeam = { id: OWN_ID, name: opts.clubName, fascia: null, own: true }
  const swap = (id: string) => (id === opts.takeover ? OWN_ID : id)

  if (opts.mode === 'SPRINT') {
    const n = 7 // 1 Presidente + 7 BOT
    const plan = SPRINT_BOT_PER_FASCIA[n]
    const pool = BASE_TEAMS.filter((t) => t.id !== opts.takeover)
    const chosen: typeof pool = []
    const order: Fascia[] = ['A', 'B', 'C', 'D', 'E']
    for (const f of order) {
      let need = plan[f]
      const candidates = shuffle(pool.filter((t) => t.fascia === f && !chosen.includes(t)), rng)
      while (need > 0 && candidates.length) {
        chosen.push(candidates.shift()!)
        need--
      }
      // Se la fascia non basta (es. hai rilevato la Fascia A) si pesca dalla fascia inferiore
      if (need > 0) {
        const lower = shuffle(pool.filter((t) => order.indexOf(t.fascia) > order.indexOf(f) && !chosen.includes(t)), rng)
        while (need > 0 && lower.length) {
          chosen.push(lower.shift()!)
          need--
        }
      }
    }
    const teams: SeasonTeam[] = [own, ...chosen.map((t) => ({ id: t.id, name: t.name, fascia: t.fascia }))]
    // numeri segnaposto 1..8: il tuo club è il numero 1, i BOT vengono mescolati
    const numbered = [OWN_ID, ...shuffle(chosen.map((t) => t.id), rng)]
    const idOf = (num: number) => numbered[num - 1]
    const andata = SPRINT_ANDATA.map((r) => r.map(([h, a]) => [idOf(h), idOf(a)] as [string, string]))
    const all = withReturnLeg(andata)
    return { teams, fixtures: toFixtures(all) }
  }

  const teams: SeasonTeam[] = BASE_TEAMS.map((t) =>
    t.id === opts.takeover ? own : { id: t.id, name: t.name, fascia: t.fascia },
  )
  const andata = CALENDAR_ANDATA.map((r) =>
    r.map(([h, a]) => [swap(TEAM_BY_LABEL.get(h)!.id), swap(TEAM_BY_LABEL.get(a)!.id)] as [string, string]),
  )
  const rounds = opts.mode === 'FULL' ? withReturnLeg(andata) : andata
  return { teams, fixtures: toFixtures(rounds) }
}

function toFixtures(rounds: [string, string][][]): Fixture[] {
  const out: Fixture[] = []
  rounds.forEach((matches, r) => {
    matches.forEach(([home, away], i) => {
      out.push({ id: `r${r + 1}m${i + 1}`, round: r + 1, home, away, played: false })
    })
  })
  return out
}

export function roundsOf(fixtures: Fixture[]): number[] {
  return [...new Set(fixtures.map((f) => f.round))].sort((a, b) => a - b)
}

/** Prima giornata in cui il tuo club non ha ancora giocato. */
export function currentRound(fixtures: Fixture[]): number | null {
  const next = fixtures.find((f) => !f.played && (f.home === OWN_ID || f.away === OWN_ID))
  return next ? next.round : null
}
