// Budget e regole di asta, Draft e mercato di riparazione (regolamento pp. 9-10, 14-16, 19).
// Solo numeri e regole già scritte nel manuale: dove manca qualcosa è segnato [DA CONFERMARE].

import type { Mode } from './rules'
import type { MarketPhase, Move, Project } from '../store/types'

export const PROJECT_LABEL: Record<Project, string> = {
  continuita: 'Continuità',
  rivoluzione: 'Rivoluzione',
  nessuno: 'Nessun progetto (single player)',
}

/** Costo del progetto, tolto dai 650 milioni iniziali (squadra + allenatore + progetto + potenziamenti). */
export const PROJECT_COST: Record<Project, number> = { continuita: 100, rivoluzione: 0, nessuno: 0 }

export const BUDGET_INIZIALE = 650

/** Budget disponibile in ciascuna fase. I milioni avanzati NON passano alla fase dopo. */
export function phaseBudget(project: Project, phase: MarketPhase, presidents: number): number {
  const rivo = project === 'rivoluzione'
  if (phase === 'asta') return rivo ? 750 : 650
  // Draft (mini asta di fine draft) e riparazione
  if (presidents === 1 && phase === 'draft') return 100 // single player
  if (presidents === 1 && phase === 'riparazione') return 100 // [DA CONFERMARE] in single player il manuale dà 100 solo per la mini asta del Draft
  return rivo ? 100 : 80
}

export const MAX_SVINCOLI: Record<MarketPhase, number | null> = { asta: null, draft: 2, riparazione: 5 }

export const SKIP_RIVOLUZIONE = 4

/** Giornata in cui si fa l'asta di riparazione. */
export function riparazioneAt(mode: Mode): string {
  if (mode === 'FULL') return 'a metà campionato (dopo la 19ª giornata)'
  if (mode === 'SMART') return 'tra la 9ª e la 10ª giornata'
  return 'a metà campionato (dopo la 7ª giornata)'
}

export interface PhaseSummary {
  budget: number
  speso: number
  rimasto: number
  acquisti: number
  svincoli: number
  svincoliMax: number | null
}

export function summarize(moves: Move[], phase: MarketPhase, budget: number): PhaseSummary {
  const m = moves.filter((x) => x.phase === phase)
  const speso = m.filter((x) => x.kind === 'acquisto' || x.kind === 'clausola' || x.kind === 'scambio').reduce((n, x) => n + x.price, 0)
  return {
    budget,
    speso,
    rimasto: budget - speso,
    acquisti: m.filter((x) => x.kind === 'acquisto').length,
    svincoli: m.filter((x) => x.kind === 'svincolo').length,
    svincoliMax: MAX_SVINCOLI[phase],
  }
}

/** Primi tre calciatori più pagati all'asta: servono se si finiscono i crediti prima di completare la rosa. */
export function topPaid(moves: Move[], n = 3): Move[] {
  return moves
    .filter((x) => x.phase === 'asta' && x.kind === 'acquisto')
    .sort((a, b) => b.price - a.price)
    .slice(0, n)
}

/** Controfferta in single player: primo lancio = decine, secondo = unità (es. 7 poi 2 → 72). */
export function controfferta(primo: number, secondo: number | null): { value: number | null; nota: string } {
  if (primo >= 10) return { value: null, nota: 'Il primo lancio è 10, 11 o 12: la controfferta si ferma lì e non si fa il secondo lancio. [DA CONFERMARE] il manuale non scrive quanti milioni sono.' }
  if (secondo === null) return { value: null, nota: 'Tira il secondo dado.' }
  if (secondo >= 10) return { value: null, nota: 'Secondo lancio 10-12: il manuale non dice come leggerlo. [DA CONFERMARE]' }
  return { value: primo * 10 + secondo, nota: `${primo} poi ${secondo} = ${primo * 10 + secondo} milioni.` }
}
