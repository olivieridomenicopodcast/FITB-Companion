// Codici degli eventi di un calciatore in una partita.
// "Raw" = come compaiono nella tabella BONUS/MALUS; "EventCode" = esito già risolto.

export type RawCode = 'Sal' | 'Aut' | 'R.Ca' | 'R.Pr' | 'Gx2' | 'P.Pr' | 'Ast' | 'Gol' | 'Gol*' | 'C.Gi' | 'C.Ro'

export type EventCode =
  | 'Gol'
  | 'Gol*' // gol senza bisogno di assist (1S PRIME)
  | 'Gx2' // doppietta
  | 'Ast'
  | 'Sal' // gol salvato
  | 'Aut' // autogol
  | 'R.Pr+' // rigore procurato, segnato
  | 'R.Pr-' // rigore procurato, sbagliato
  | 'R.Ca+' // rigore causato, gol subito
  | 'R.Ca-' // rigore causato, parato
  | 'P.Pr+' // punizione procurata, segnata
  | 'P.Pr-' // punizione procurata, fallita
  | 'C.Gi'
  | 'C.Ro'

export interface EventMeta {
  code: EventCode
  label: string
  short: string
  tone: 'good' | 'bad' | 'neutral'
  hint: string
}

export const EVENTS: EventMeta[] = [
  { code: 'Gol', label: 'Gol', short: 'Gol', tone: 'good', hint: 'Conta solo se ci sono altrettanti assist' },
  { code: 'Gol*', label: 'Gol senza assist', short: 'Gol*', tone: 'good', hint: '1S PRIME: segna da solo' },
  { code: 'Gx2', label: 'Doppietta', short: 'Gx2', tone: 'good', hint: 'Vale due gol (servono gli assist)' },
  { code: 'Ast', label: 'Assist', short: 'Ast', tone: 'good', hint: 'Serve per far valere i gol' },
  { code: 'Sal', label: 'Gol salvato', short: 'Sal', tone: 'good', hint: 'Annulla un gol avversario' },
  { code: 'R.Pr+', label: 'Rigore procurato: segnato', short: 'Rig ✓', tone: 'good', hint: 'Gol non salvabile' },
  { code: 'R.Pr-', label: 'Rigore procurato: sbagliato', short: 'Rig ✗', tone: 'neutral', hint: '' },
  { code: 'P.Pr+', label: 'Punizione: segnata', short: 'Pun ✓', tone: 'good', hint: 'Gol non salvabile' },
  { code: 'P.Pr-', label: 'Punizione: fallita', short: 'Pun ✗', tone: 'neutral', hint: '' },
  { code: 'R.Ca-', label: 'Rigore causato: parato', short: 'Par ✓', tone: 'good', hint: 'Il portiere ha parato' },
  { code: 'R.Ca+', label: 'Rigore causato: gol subito', short: 'Par ✗', tone: 'bad', hint: 'Gol subito non salvabile' },
  { code: 'Aut', label: 'Autogol', short: 'Aut', tone: 'bad', hint: 'Gol subito non salvabile' },
  { code: 'C.Gi', label: 'Cartellino giallo', short: 'Giallo', tone: 'bad', hint: '' },
  { code: 'C.Ro', label: 'Cartellino rosso', short: 'Rosso', tone: 'bad', hint: 'Salta il turno successivo' },
]

export const EVENT_BY_CODE = new Map(EVENTS.map((e) => [e.code, e]))
