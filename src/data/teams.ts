// Squadre del gioco e relativa fascia. Dati strutturati (nessun testo del manuale).
export type Fascia = 'A' | 'B' | 'C' | 'D' | 'E'

export interface BaseTeam {
  id: string
  /** Etichetta usata nei calendari (es. "Milanese NA") */
  label: string
  name: string
  fascia: Fascia
}

const t = (id: string, label: string, name: string, fascia: Fascia): BaseTeam => ({ id, label, name, fascia })

export const BASE_TEAMS: BaseTeam[] = [
  t('milanese-na', 'Milanese NA', 'Milanese NerAzzurra', 'A'),
  t('partenopea-a', 'Partenopea A', 'Partenopea Azzurra', 'B'),
  t('milanese-rn', 'Milanese RN', 'Milanese RossoNera', 'B'),
  t('torinese-bn', 'Torinese BN', 'Torinese BiancoNera', 'B'),
  t('romana-gr', 'Romana GR', 'Romana GialloRossa', 'B'),
  t('romana-bc', 'Romana BC', 'Romana BiancoCeleste', 'B'),
  t('bergamasca-na', 'Bergamasca NA', 'Bergamasca NerAzzurra', 'B'),
  t('bolognese-rb', 'Bolognese RB', 'Bolognese RossoBlu', 'C'),
  t('firenze-v', 'Firenze V', 'Firenze Viola', 'C'),
  t('comasca-bb', 'Comasca BB', 'Comasca BiancoBlu', 'C'),
  t('torinese-g', 'Torinese G', 'Torinese Granata', 'C'),
  t('udine-bn', 'Udine BN', 'Udine BiancoNera', 'C'),
  t('genovese-rb', 'Genovese RB', 'Genovese RossoBlu', 'C'),
  t('sassolese-nv', 'Sassolese NV', 'Sassolese NeroVerde', 'D'),
  t('sarda-rb', 'Sarda RB', 'Sarda RossoBlu', 'D'),
  t('parmense-gb', 'Parmense GB', 'Parmense GialloBlu', 'D'),
  t('salentina-gr', 'Salentina GR', 'Salentina GialloRossa', 'D'),
  t('ciociara-ga', 'Ciociara GA', 'Ciociara GialloAzzurra', 'E'),
  t('monzese-br', 'Monzese BR', 'Monzese BiancoRossa', 'E'),
  t('lagunare-av', 'Lagunare AV', 'Lagunare ArancioVerde', 'E'),
]

export const TEAM_BY_ID = new Map(BASE_TEAMS.map((x) => [x.id, x]))
export const TEAM_BY_LABEL = new Map(BASE_TEAMS.map((x) => [x.label, x]))

/** Coefficienti delle squadre BOT per fascia (valgono solo per le squadre non acquistate da un Presidente). */
export const COEFFICIENTI: Record<Fascia, { segnati: number; salvati: number }> = {
  A: { segnati: 2, salvati: 1 },
  B: { segnati: 2, salvati: 0 },
  C: { segnati: 1, salvati: 0 },
  D: { segnati: 0, salvati: 1 },
  E: { segnati: 0, salvati: 0 },
}

/** Quali BOT aggiungere nel calendario SPRINT, per numero di squadre da aggiungere (1..7). */
export const SPRINT_BOT_PER_FASCIA: Record<number, Record<Fascia, number>> = {
  1: { A: 1, B: 0, C: 0, D: 0, E: 0 },
  2: { A: 1, B: 1, C: 0, D: 0, E: 0 },
  3: { A: 1, B: 1, C: 1, D: 0, E: 0 },
  4: { A: 1, B: 1, C: 1, D: 1, E: 0 },
  5: { A: 1, B: 1, C: 1, D: 1, E: 1 },
  6: { A: 1, B: 2, C: 1, D: 1, E: 1 },
  7: { A: 1, B: 2, C: 2, D: 1, E: 1 },
}
