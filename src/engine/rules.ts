// Ruoli, slot, moduli e costanti di gioco.
import type { Fascia } from '../data/teams'

export type Role = 'P' | 'DC' | 'DE' | 'CC' | 'CE' | 'SP' | 'PC'
export type Slot = 1 | 2 | 3
export type Mode = 'FULL' | 'SMART' | 'SPRINT'

export const ROLES: { code: Role; label: string; reparto: 'POR' | 'DIF' | 'CEN' | 'ATT' }[] = [
  { code: 'P', label: 'Portiere', reparto: 'POR' },
  { code: 'DC', label: 'Difensore centrale', reparto: 'DIF' },
  { code: 'DE', label: 'Difensore esterno', reparto: 'DIF' },
  { code: 'CC', label: 'Centrocampista centrale', reparto: 'CEN' },
  { code: 'CE', label: 'Centrocampista esterno', reparto: 'CEN' },
  { code: 'SP', label: 'Seconda punta', reparto: 'ATT' },
  { code: 'PC', label: 'Punta centrale', reparto: 'ATT' },
]
export const ROLE_LABEL: Record<Role, string> = Object.fromEntries(ROLES.map((r) => [r.code, r.label])) as Record<Role, string>
export const REPARTO: Record<Role, 'POR' | 'DIF' | 'CEN' | 'ATT'> = Object.fromEntries(ROLES.map((r) => [r.code, r.reparto])) as never

export const SLOT_LABEL: Record<Slot, string> = { 1: '1° Slot', 2: '2° Slot', 3: '3° Slot' }

export const ROSA_SIZE = 18
export const MIN_PORTIERI = 2

export type Ability = 'T' | 'M' | 'F'
export const ABILITY_LABEL: Record<Ability, string> = { T: 'Tecnica', M: 'Mentale', F: 'Fisica' }

export const MODE_INFO: Record<Mode, { label: string; giornate: number; desc: string; teams: number; gialliSqualifica: number }> = {
  FULL: { label: 'FULL', giornate: 38, desc: 'Andata e ritorno, 38 giornate', teams: 20, gialliSqualifica: 5 },
  SMART: { label: 'SMART', giornate: 19, desc: 'Solo andata, 19 giornate', teams: 20, gialliSqualifica: 4 },
  SPRINT: { label: 'SPRINT', giornate: 14, desc: '8 squadre, 14 giornate', teams: 8, gialliSqualifica: 4 },
}

/** Posizione in campo: ruolo richiesto (uno o due ruoli accettati). */
export type FormationSlot = Role[]

const s = (x: string): FormationSlot => x.split('/').map((r) => r.toUpperCase() as Role)

function mod(code: string, label: string, ruoli: string): { code: string; label: string; slots: FormationSlot[] } {
  return { code, label, slots: ruoli.split(' ').map(s) }
}

/** Moduli disponibili, dal portiere all'attacco (11 posizioni ciascuno). */
export const MODULI = [
  mod('343', '3-4-3', 'p dc dc dc ce cc cc ce sp pc/sp sp'),
  mod('352', '3-5-2', 'p dc dc dc ce cc cc cc ce pc/sp pc/sp'),
  mod('433', '4-3-3', 'p de dc dc de cc cc cc sp pc/sp sp'),
  mod('4312', '4-3-1-2', 'p de dc dc de cc cc cc cc pc/sp pc/sp'),
  mod('442', '4-4-2', 'p de dc dc de ce cc cc ce pc/sp pc/sp'),
  mod('4231', '4-2-3-1', 'p de dc dc de ce cc cc cc ce pc/sp'),
]
export const MODULO_BY_CODE = new Map(MODULI.map((m) => [m.code, m]))

export const FASCE: Fascia[] = ['A', 'B', 'C', 'D', 'E']
