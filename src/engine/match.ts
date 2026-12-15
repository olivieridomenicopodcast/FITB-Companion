// Calcolo del risultato di una partita.
import { COEFFICIENTI, type Fascia } from '../data/teams'
import type { EventCode } from './events'

export interface PlayerEvent {
  playerId: string
  code: EventCode
}

export interface CardEffects {
  /** Gol segnati dalla carta "Ultime dai Campi" (salvabili) */
  segnati: number
  /** Gol subiti dalla carta (salvabili) */
  subiti: number
  /** Gol salvati dalla carta */
  salvati: number
}

export interface MatchInput {
  events: PlayerEvent[]
  card: CardEffects
  /** Gol subiti per squilibrio da sostituzione fuori ruolo (non salvabili) */
  squilibrio: number
}

export interface Breakdown {
  gol: number
  assist: number
  golSenzaAssist: number // Gol*
  retiDaAzione: number // min(gol, assist) + Gol*
  assistSprecati: number
  golSprecati: number
  salvati: number
  /** Gol propri salvabili (azione + carte) */
  salvabiliPro: number
  /** Gol propri non salvabili (rigori e punizioni) */
  nonSalvabiliPro: number
  /** Gol subiti non salvabili (autogol, rigori causati, squilibrio) */
  nonSalvabiliContro: number
}

export const emptyCard = (): CardEffects => ({ segnati: 0, subiti: 0, salvati: 0 })

export function breakdown(input: MatchInput): Breakdown {
  const count = (c: EventCode) => input.events.filter((e) => e.code === c).length
  // [DA REGOLAMENTO] Gx2 = due gol che richiedono assist (ipotesi da confermare)
  const gol = count('Gol') + 2 * count('Gx2')
  const assist = count('Ast')
  const golStar = count('Gol*')
  const azione = Math.min(gol, assist)
  return {
    gol,
    assist,
    golSenzaAssist: golStar,
    retiDaAzione: azione + golStar,
    assistSprecati: Math.max(0, assist - gol),
    golSprecati: Math.max(0, gol - assist),
    salvati: count('Sal') + input.card.salvati,
    salvabiliPro: azione + golStar + input.card.segnati,
    nonSalvabiliPro: count('R.Pr+') + count('P.Pr+'),
    nonSalvabiliContro: count('Aut') + count('R.Ca+') + input.squilibrio,
  }
}

export interface Score {
  fatti: number
  subiti: number
  b: Breakdown
  /** gol del BOT prima dei salvataggi */
  golBot: number
  salvatiBot: number
}

/** Partita di un Presidente contro una squadra BOT: bisogna battere i suoi coefficienti. */
export function scoreVsBot(input: MatchInput, fascia: Fascia): Score {
  const b = breakdown(input)
  const coeff = COEFFICIENTI[fascia]
  const golBot = coeff.segnati + input.card.subiti
  const fatti = Math.max(0, b.salvabiliPro - coeff.salvati) + b.nonSalvabiliPro
  const subiti = Math.max(0, golBot - b.salvati) + b.nonSalvabiliContro
  return { fatti, subiti, b, golBot, salvatiBot: coeff.salvati }
}

/** Esito del dado nelle sfide tra due BOT: 1-6 alla squadra di casa, 7-12 alla squadra in trasferta. */
export const BOT_DIE: Record<number, { segna: number; salva: number }> = {
  1: { segna: 1, salva: 1 },
  2: { segna: 1, salva: 1 },
  3: { segna: 2, salva: 2 },
  4: { segna: 3, salva: 2 },
  5: { segna: 0, salva: 1 },
  6: { segna: 0, salva: 2 },
  7: { segna: 1, salva: 1 },
  8: { segna: 1, salva: 1 },
  9: { segna: 2, salva: 2 },
  10: { segna: 3, salva: 2 },
  11: { segna: 0, salva: 1 },
  12: { segna: 0, salva: 2 },
}

/**
 * [DA CONFERMARE] Il beneficio del dado va solo alla squadra indicata dalla fascia di numeri
 * (casa 1-6, trasferta 7-12). Gli esempi del manuale tornano con questa lettura.
 */
export function botVsBot(roll: number, home: Fascia, away: Fascia): { hg: number; ag: number } {
  const d = BOT_DIE[roll]
  if (!d) throw new Error(`Numero del dado non valido: ${roll}`)
  const ch = COEFFICIENTI[home]
  const ca = COEFFICIENTI[away]
  const homeDie = roll <= 6
  const homeSegna = ch.segnati + (homeDie ? d.segna : 0)
  const homeSalva = ch.salvati + (homeDie ? d.salva : 0)
  const awaySegna = ca.segnati + (homeDie ? 0 : d.segna)
  const awaySalva = ca.salvati + (homeDie ? 0 : d.salva)
  return { hg: Math.max(0, homeSegna - awaySalva), ag: Math.max(0, awaySegna - homeSalva) }
}

export interface Target {
  /** quanti gol avversari salvi */
  salvi: number
  /** gol effettivi minimi per vincere */
  vittoria: number
  /** gol effettivi minimi per non perdere */
  pareggio: number
}

/**
 * "Cosa serve per battere questo BOT": per ogni numero di gol salvati, i gol da segnare
 * (senza contare rigori/punizioni/autogol) per vincere o pareggiare.
 */
export function targetsVsBot(fascia: Fascia): Target[] {
  const { segnati: s, salvati: v } = COEFFICIENTI[fascia]
  const out: Target[] = []
  for (let salvi = 0; salvi <= s; salvi++) {
    const subiti = s - salvi
    out.push({ salvi, vittoria: v + subiti + 1, pareggio: subiti > 0 ? v + subiti : 0 })
  }
  return out
}
