// Tabella BONUS/MALUS per ruolo e slot (colonne = numero del dado, 1..12).
// Trascritta dalla pagina dedicata del regolamento e corretta confrontandola con le card fisiche
// (le righe 3S/1S delle prime 12 righe erano sfasate per la curvatura della foto).
// Celle vuote = nessun effetto.
// Chiave: "<RUOLO>-<SLOT>[*]", es. "PC-1S*" (l'asterisco indica lo slot PRIME).

import type { RawCode } from '../engine/events'
import type { Role } from '../engine/rules'

export type BonusKey = string
export type BonusRow = Partial<Record<number, RawCode>>

// helper: r({ 1: 'Sal', 2: 'Sal' })
const r = (x: BonusRow): BonusRow => x
const CG: BonusRow = { 12: 'C.Gi' }

export const BONUS_TABLE: Record<BonusKey, BonusRow> = {
  'P-3S': r({ 1: 'Sal', 2: 'Sal', 11: 'C.Gi', 12: 'C.Gi' }),
  'P-1S': r({ 1: 'Sal', 2: 'Sal', 7: 'Sal', 8: 'Sal', 11: 'C.Gi', 12: 'C.Gi' }),
  'DC-3S': r({ 1: 'Sal', 2: 'Sal', 5: 'Aut', 6: 'R.Ca', 9: 'C.Gi', 10: 'C.Ro', 11: 'C.Gi', 12: 'C.Gi' }),
  'DC-3S*': r({ 1: 'Sal', 2: 'Sal', 8: 'Sal', 9: 'C.Gi', 11: 'C.Gi', 12: 'C.Gi' }),
  'DC-1S': r({ 1: 'Sal', 2: 'Sal', 6: 'C.Gi', 7: 'Sal', 8: 'Sal', 11: 'C.Gi', 12: 'C.Gi' }),
  'DE-3S': r({ 1: 'Sal', 2: 'Sal', 5: 'C.Gi', 6: 'C.Gi', 10: 'C.Gi', 11: 'C.Gi', 12: 'C.Gi' }),
  'DE-3S*': r({ 1: 'Sal', 2: 'Sal', 5: 'C.Gi', 6: 'C.Gi', 7: 'Ast', 8: 'Ast', 11: 'C.Gi', 12: 'C.Gi' }),
  'DE-1S': r({ 1: 'Sal', 2: 'Sal', 4: 'Ast', 6: 'C.Gi', 7: 'Ast', 8: 'Ast', 11: 'C.Gi', 12: 'C.Gi' }),
  'CC-3S': r({ 1: 'Ast', 2: 'Ast', 5: 'Aut', 6: 'R.Ca', 9: 'C.Gi', 10: 'C.Ro', 11: 'C.Gi', 12: 'C.Gi' }),
  'CC-3S*': r({ 1: 'Ast', 2: 'Ast', 7: 'Gol', 8: 'Gol', 9: 'C.Gi', 11: 'C.Gi', 12: 'C.Gi' }),
  'CC-1S': r({ 1: 'Ast', 2: 'Ast', 4: 'Gol', 5: 'R.Pr', 6: 'R.Pr', 7: 'Ast', 9: 'Gol', 10: 'Gol', ...CG }),
  'CC-1S*': r({ 1: 'Ast', 2: 'Ast', 4: 'Gol', 5: 'R.Pr', 6: 'R.Pr', 7: 'Ast', 9: 'Gol*', 10: 'Gol*', ...CG }),
  'CE-3S': r({ 1: 'Ast', 2: 'Ast', 5: 'C.Gi', 6: 'C.Gi', 11: 'C.Gi', 12: 'C.Gi' }),
  'CE-3S*': r({ 1: 'Ast', 2: 'Ast', 7: 'Gol', 8: 'Gol', 11: 'C.Gi', 12: 'C.Gi' }),
  'CE-1S': r({ 1: 'Ast', 2: 'Ast', 3: 'Gol', 5: 'P.Pr', 6: 'P.Pr', 8: 'Ast', 9: 'Gol', 10: 'Gol', ...CG }),
  'CE-1S*': r({ 1: 'Ast', 2: 'Ast', 3: 'Gol', 5: 'P.Pr', 6: 'P.Pr', 8: 'Ast', 9: 'Gol*', 10: 'Gol*', ...CG }),
  'PC-3S': r({ 1: 'Ast', 2: 'Ast', 7: 'Gol', 8: 'Gol', ...CG }),
  'PC-3S*': r({ 1: 'Ast', 2: 'Ast', 4: 'Gol', 7: 'Ast', 9: 'Gol', 10: 'Gol', ...CG }),
  'PC-1S': r({ 1: 'Ast', 2: 'Ast', 5: 'Gx2', 6: 'Gx2', 7: 'Gol', 8: 'Gol', 10: 'Gol', 11: 'Gol', ...CG }),
  'PC-1S*': r({ 1: 'Ast', 2: 'Ast', 5: 'Gx2', 6: 'Gx2', 7: 'Gol*', 8: 'Gol*', 10: 'Gol', 11: 'Gol', ...CG }),
  'SP-3S': r({ 1: 'Ast', 2: 'Ast', 7: 'Gol', 8: 'Gol', ...CG }),
  'SP-3S*': r({ 1: 'Ast', 2: 'Ast', 4: 'Gol', 7: 'Gol', 8: 'Ast', 9: 'Gol', ...CG }),
  'SP-1S': r({ 1: 'Ast', 2: 'Ast', 5: 'R.Pr', 6: 'R.Pr', 7: 'Gol', 8: 'Gol', 10: 'Gol', 11: 'Gol', ...CG }),
  'SP-1S*': r({ 1: 'Ast', 2: 'Ast', 5: 'R.Pr', 6: 'R.Pr', 7: 'Gol', 8: 'Gol', 10: 'Gol*', 11: 'Gol*', ...CG }),
}

export const BONUS_TABLE_READY = true

/** Riga della tabella per ruolo + slot (1 o 3) + PRIME. Se la riga PRIME non esiste usa quella normale. */
export function bonusRow(role: Role, slot: 1 | 3, prime: boolean): { key: string; row: BonusRow } | null {
  const base = `${role}-${slot}S`
  if (prime && BONUS_TABLE[base + '*']) return { key: base + '*', row: BONUS_TABLE[base + '*'] }
  return BONUS_TABLE[base] ? { key: base, row: BONUS_TABLE[base] } : null
}
