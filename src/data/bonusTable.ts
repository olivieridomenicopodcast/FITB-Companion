// Tabella BONUS/MALUS per ruolo e slot (colonne = numero del dado, 1..12).
//
// [DA REGOLAMENTO] I 24 x 12 valori vanno trascritti da una foto dritta della pagina
// dedicata e poi ricontrollati insieme: finché la tabella non è compilata, il Match Day
// usa l'inserimento diretto dell'evento per ogni calciatore.
//
// Struttura prevista: BONUS_TABLE['DC-1S'][7] -> 'Sal' | 'Ast' | 'Gol' | ... | undefined (neutro)

import type { RawCode } from '../engine/events'

export type BonusKey = string // es. "PC-1S*"
export type BonusRow = Partial<Record<number, RawCode>>

export const BONUS_TABLE: Record<BonusKey, BonusRow> | null = null

export const BONUS_TABLE_READY = BONUS_TABLE !== null
