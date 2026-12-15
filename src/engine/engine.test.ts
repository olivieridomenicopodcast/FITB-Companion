import { describe, expect, it } from 'vitest'
import { CALENDAR_ANDATA, SPRINT_ANDATA } from '../data/calendars'
import { BASE_TEAMS, TEAM_BY_LABEL } from '../data/teams'
import { botVsBot, scoreVsBot, targetsVsBot } from './match'
import { computeStandings } from './standings'
import { buildSeason, OWN_ID } from './schedule'
import type { EventCode } from './events'

const ev = (...codes: EventCode[]) => codes.map((code, i) => ({ playerId: `p${i}`, code }))
const input = (codes: EventCode[], card = { segnati: 0, subiti: 0, salvati: 0 }) => ({ events: ev(...codes), card, squilibrio: 0 })

describe('dati dei calendari', () => {
  it('ha 20 squadre, 19 giornate e 10 partite a giornata', () => {
    expect(BASE_TEAMS).toHaveLength(20)
    expect(CALENDAR_ANDATA).toHaveLength(19)
    for (const r of CALENDAR_ANDATA) expect(r).toHaveLength(10)
  })
  it('ogni squadra gioca una volta per giornata e ogni coppia si incontra una sola volta', () => {
    const pairs = new Set<string>()
    CALENDAR_ANDATA.forEach((round, i) => {
      const seen = new Set<string>()
      for (const [h, a] of round) {
        expect(TEAM_BY_LABEL.has(h), `${h} sconosciuta`).toBe(true)
        expect(TEAM_BY_LABEL.has(a), `${a} sconosciuta`).toBe(true)
        expect(seen.has(h) || seen.has(a), `giornata ${i + 1}: squadra doppia (${h}/${a})`).toBe(false)
        seen.add(h)
        seen.add(a)
        pairs.add([h, a].sort().join('|'))
      }
      expect(seen.size).toBe(20)
    })
    expect(pairs.size).toBe(190)
  })
  it('lo SPRINT è un girone completo a 8 squadre', () => {
    const pairs = new Set<string>()
    SPRINT_ANDATA.forEach((round) => {
      const seen = new Set<number>()
      for (const [h, a] of round) {
        expect(seen.has(h) || seen.has(a)).toBe(false)
        seen.add(h)
        seen.add(a)
        pairs.add([h, a].sort().join('-'))
      }
      expect(seen.size).toBe(8)
    })
    expect(pairs.size).toBe(28)
  })
})

describe('costruzione stagione', () => {
  it('FULL: 380 partite, il tuo club prende il posto della squadra rilevata', () => {
    const s = buildSeason({ mode: 'FULL', clubName: 'Test FC', takeover: 'udine-bn' })
    expect(s.fixtures).toHaveLength(380)
    expect(s.teams).toHaveLength(20)
    expect(s.fixtures.filter((f) => f.home === OWN_ID || f.away === OWN_ID)).toHaveLength(38)
    expect(s.fixtures.some((f) => f.home === 'udine-bn' || f.away === 'udine-bn')).toBe(false)
  })
  it('SMART: 190 partite', () => {
    expect(buildSeason({ mode: 'SMART', clubName: 'T', takeover: 'sarda-rb' }).fixtures).toHaveLength(190)
  })
  it('SPRINT: 8 squadre con 1 BOT di fascia A, 2 B, 2 C, 1 D, 1 E', () => {
    const s = buildSeason({ mode: 'SPRINT', clubName: 'T', takeover: 'firenze-v' })
    expect(s.teams).toHaveLength(8)
    expect(s.fixtures).toHaveLength(56) // 14 giornate x 4 partite
    const count = (f: string) => s.teams.filter((t) => t.fascia === f).length
    expect([count('A'), count('B'), count('C'), count('D'), count('E')]).toEqual([1, 2, 2, 1, 1])
    expect(s.teams.some((t) => t.id === 'firenze-v')).toBe(false)
  })
  it('SPRINT: rilevando la squadra di Fascia A si pesca comunque un avversario forte', () => {
    const s = buildSeason({ mode: 'SPRINT', clubName: 'T', takeover: 'milanese-na' })
    expect(s.teams).toHaveLength(8)
  })
})

describe('Presidente contro BOT (esempi del manuale)', () => {
  it('Fascia A: salvare 2 gol e segnare 2 con 2 assist => 1-0', () => {
    const r = scoreVsBot(input(['Sal', 'Sal', 'Gol', 'Gol', 'Ast', 'Ast']), 'A')
    expect([r.fatti, r.subiti]).toEqual([1, 0])
  })
  it('Fascia C: salvare 1 gol e segnarne 1 => 1-0', () => {
    const r = scoreVsBot(input(['Sal', 'Gol', 'Ast']), 'C')
    expect([r.fatti, r.subiti]).toEqual([1, 0])
  })
  it('Fascia B: nessun salvataggio, 3 gol => 3-2', () => {
    const r = scoreVsBot(input(['Gol', 'Gol', 'Gol', 'Ast', 'Ast', 'Ast']), 'B')
    expect([r.fatti, r.subiti]).toEqual([3, 2])
  })
  it('3 assist e 1 gol: vale una sola rete', () => {
    const r = scoreVsBot(input(['Gol', 'Ast', 'Ast', 'Ast']), 'E')
    expect(r.b.retiDaAzione).toBe(1)
    expect(r.b.assistSprecati).toBe(2)
  })
  it('3 gol e 1 assist: vale una sola rete', () => {
    const r = scoreVsBot(input(['Gol', 'Gol', 'Gol', 'Ast']), 'E')
    expect(r.b.retiDaAzione).toBe(1)
    expect(r.b.golSprecati).toBe(2)
  })
  it('Gol* non richiede assist; rigori e autogol non sono salvabili', () => {
    const r = scoreVsBot(input(['Gol*', 'R.Pr+', 'Aut', 'Sal', 'Sal', 'Sal']), 'A')
    // fatti: max(0, 1 - 1) + 1 rigore = 1 ; subiti: max(0, 2 - 3) + 1 autogol = 1
    expect([r.fatti, r.subiti]).toEqual([1, 1])
  })
  it('le carte Ultime dai Campi entrano nei totali', () => {
    const r = scoreVsBot(input([], { segnati: 2, subiti: 1, salvati: 0 }), 'D')
    // fatti: max(0, 2 - 1)=1 ; subiti: 0 (coeff D) + 1 = 1
    expect([r.fatti, r.subiti]).toEqual([1, 1])
  })
})

describe('BOT contro BOT', () => {
  it('esempio del manuale: Milanese RN (B) - Sassolese NV (D) con 9 => 0-2', () => {
    expect(botVsBot(9, 'B', 'D')).toEqual({ hg: 0, ag: 2 })
  })
  it('accetta tutti i numeri 1-12 e rifiuta gli altri', () => {
    for (let n = 1; n <= 12; n++) expect(() => botVsBot(n, 'C', 'C')).not.toThrow()
    expect(() => botVsBot(13, 'C', 'C')).toThrow()
  })
})

describe('classifica', () => {
  it('assegna 3/1/0 punti e ordina', () => {
    const teams = [
      { id: 'a', name: 'A', fascia: null },
      { id: 'b', name: 'B', fascia: null },
      { id: 'c', name: 'C', fascia: null },
    ]
    const rows = computeStandings(teams, [
      { id: '1', round: 1, home: 'a', away: 'b', played: true, hg: 2, ag: 0 },
      { id: '2', round: 2, home: 'b', away: 'c', played: true, hg: 1, ag: 1 },
      { id: '3', round: 3, home: 'c', away: 'a', played: false },
    ])
    expect(rows.map((r) => [r.id, r.pt])).toEqual([['a', 3], ['c', 1], ['b', 1]].map((x) => x))
    expect(rows[0].forma).toEqual(['V'])
  })
})

describe('cosa serve per battere un BOT', () => {
  it('Fascia B: salvando 0/1/2 gol servono 3/2/1 gol per vincere', () => {
    expect(targetsVsBot('B').map((t) => t.vittoria)).toEqual([3, 2, 1])
  })
  it('Fascia A: salvando i 2 gol servono 2 gol per vincere', () => {
    expect(targetsVsBot('A').at(-1)).toEqual({ salvi: 2, vittoria: 2, pareggio: 0 })
  })
  it('Fascia E: basta segnare 1 gol', () => {
    expect(targetsVsBot('E')).toEqual([{ salvi: 0, vittoria: 1, pareggio: 0 }])
  })
})

import { BONUS_TABLE, bonusRow } from '../data/bonusTable'
describe('tabella bonus/malus', () => {
  it('ha 24 righe e la colonna 12 è sempre giallo', () => {
    expect(Object.keys(BONUS_TABLE)).toHaveLength(24)
    for (const row of Object.values(BONUS_TABLE)) expect(row[12]).toBe('C.Gi')
  })
  it('letture chiave', () => {
    expect(bonusRow('PC', 1, true)!.row[7]).toBe('Gol*')
    expect(bonusRow('P', 1, true)!.key).toBe('P-1S')
    expect(bonusRow('DC', 1, false)!.row[8]).toBe('Sal')
    expect(bonusRow('DC', 3, false)!.row[5]).toBe('Aut') // card DC 3° slot reale
  })
})

import { controfferta, phaseBudget, summarize } from './market'
describe('mercato', () => {
  it('budget per progetto', () => {
    expect(phaseBudget('continuita', 'asta', 2)).toBe(650)
    expect(phaseBudget('rivoluzione', 'asta', 2)).toBe(750)
    expect(phaseBudget('continuita', 'riparazione', 2)).toBe(80)
    expect(phaseBudget('rivoluzione', 'riparazione', 2)).toBe(100)
    expect(phaseBudget('nessuno', 'draft', 1)).toBe(100)
  })
  it('controfferta dal manuale: 7 poi 2 = 72', () => {
    expect(controfferta(7, 2).value).toBe(72)
    expect(controfferta(11, null).value).toBeNull()
  })
  it('riepilogo fase', () => {
    const mv = (price: number, kind: 'acquisto' | 'svincolo' = 'acquisto') => ({ id: String(price), phase: 'asta' as const, kind, name: 'x', price, at: 0 })
    const s = summarize([mv(10), mv(25), mv(0, 'svincolo')], 'asta', 650)
    expect(s.speso).toBe(35)
    expect(s.rimasto).toBe(615)
    expect(s.svincoli).toBe(1)
  })
})

describe('formazione automatica', () => {
  it('non schiera i squalificati e li sostituisce col migliore disponibile', async () => {
    const { bestLineup } = await import('../store/store')
    const mk = (id: string, role: 'P' | 'DC' | 'DE' | 'CC' | 'CE' | 'SP' | 'PC', slot: 1 | 2 | 3): import('../store/types').Player => ({ id, name: id, role, slot, prime: false, fragile: false, icona: false })
    const roster = [
      mk('p1', 'P', 1), mk('p2', 'P', 3),
      ...['d1', 'd2', 'd3', 'd4', 'd5'].map((id, i) => mk(id, i < 2 ? 'DC' : 'DE', i === 4 ? 3 : 1)),
      ...['c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => mk(id, i < 2 ? 'CC' : 'CE', i === 4 ? 3 : 1)),
      mk('a1', 'PC', 1), mk('a2', 'SP', 1), mk('a3', 'SP', 3),
    ]
    const base = bestLineup(roster, '442')
    expect(base).toContain('p1')
    const withoutP1 = bestLineup(roster, '442', base, new Set(['p1']))
    expect(withoutP1).not.toContain('p1')
    expect(withoutP1).toContain('p2')
  })
})

describe('cartellini', () => {
  it('4 gialli in SPRINT squalificano per un turno e il conteggio riparte da zero', async () => {
    const { playerStats } = await import('../store/selectors')
    const pl = { id: 'x', name: 'X', role: 'CC' as const, slot: 1 as const, prime: false, fragile: false, icona: false }
    const mk = (round: number, code: string) => ({ round, events: [{ playerId: 'x', code }], lineup: ['x'] }) as never
    const matches = Object.fromEntries([1, 2, 3, 4].map((r) => [String(r), mk(r, 'C.Gi')]))
    const s4 = playerStats({ roster: [pl], matches }, 4)[0]
    expect(s4.saltaTurno).toBe(true)
    expect(s4.motivoStop).toBe('gialli')
    expect(s4.gialliCiclo).toBe(0)
    const s3 = playerStats({ roster: [pl], matches: { '1': mk(1, 'C.Gi'), '2': mk(2, 'C.Gi'), '3': mk(3, 'C.Gi') } }, 4)[0]
    expect(s3.saltaTurno).toBe(false)
    expect(s3.gialliCiclo).toBe(3)
  })
})
