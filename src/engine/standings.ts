import type { Fixture, SeasonTeam } from './schedule'

export interface Row {
  id: string
  name: string
  own: boolean
  pg: number
  v: number
  n: number
  p: number
  gf: number
  gs: number
  dr: number
  pt: number
  /** Ultimi risultati, dal più recente: V/N/P */
  forma: ('V' | 'N' | 'P')[]
}

/**
 * Classifica automatica: 3 punti vittoria, 1 pareggio, 0 sconfitta.
 * [DA REGOLAMENTO] A pari punti il gioco prevede lo scontro diretto: qui l'ordine provvisorio è
 * differenza reti, poi gol fatti, e i pari punti vengono segnalati.
 */
export function computeStandings(teams: SeasonTeam[], fixtures: Fixture[]): Row[] {
  const rows = new Map<string, Row>(
    teams.map((t) => [
      t.id,
      { id: t.id, name: t.name, own: !!t.own, pg: 0, v: 0, n: 0, p: 0, gf: 0, gs: 0, dr: 0, pt: 0, forma: [] },
    ]),
  )
  const played = fixtures.filter((f) => f.played).sort((a, b) => a.round - b.round)
  for (const f of played) {
    const h = rows.get(f.home)
    const a = rows.get(f.away)
    if (!h || !a || f.hg == null || f.ag == null) continue
    h.pg++
    a.pg++
    h.gf += f.hg
    h.gs += f.ag
    a.gf += f.ag
    a.gs += f.hg
    if (f.hg > f.ag) {
      h.v++
      h.pt += 3
      a.p++
      h.forma.unshift('V')
      a.forma.unshift('P')
    } else if (f.hg < f.ag) {
      a.v++
      a.pt += 3
      h.p++
      a.forma.unshift('V')
      h.forma.unshift('P')
    } else {
      h.n++
      a.n++
      h.pt++
      a.pt++
      h.forma.unshift('N')
      a.forma.unshift('N')
    }
  }
  const list = [...rows.values()]
  for (const r of list) r.dr = r.gf - r.gs
  return list.sort((x, y) => y.pt - x.pt || y.dr - x.dr || y.gf - x.gf || x.name.localeCompare(y.name))
}

/** id delle squadre a pari punti con la squadra precedente o successiva in classifica */
export function tiedIds(rows: Row[]): Set<string> {
  const s = new Set<string>()
  rows.forEach((r, i) => {
    if ((rows[i - 1] && rows[i - 1].pt === r.pt) || (rows[i + 1] && rows[i + 1].pt === r.pt)) s.add(r.id)
  })
  return s
}
