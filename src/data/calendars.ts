// Calendari ufficiali. Il primo nome di ogni partita è la squadra di casa.
// FULL = 19 giornate di andata + ritorno; SMART = solo andata; SPRINT = 8 squadre (numeri segnaposto).

const R = (s: string): [string, string][] =>
  s.split(';').map((m) => {
    const [h, a] = m.split(' - ').map((x) => x.trim())
    return [h, a] as [string, string]
  })

/** Andata (19 giornate x 10 partite), per etichetta squadra */
export const CALENDAR_ANDATA: [string, string][][] = [
  R('Salentina GR - Udine BN; Romana BC - Bolognese RB; Sarda RB - Torinese BN; Bergamasca NA - Lagunare AV; Genovese RB - Parmense GB; Monzese BR - Torinese G; Partenopea A - Comasca BB; Milanese NA - Sassolese NV; Romana GR - Ciociara GA; Milanese RN - Firenze V'),
  R('Udine BN - Romana BC; Salentina GR - Milanese RN; Ciociara GA - Firenze V; Sassolese NV - Romana GR; Comasca BB - Milanese NA; Torinese G - Partenopea A; Parmense GB - Monzese BR; Lagunare AV - Genovese RB; Torinese BN - Bergamasca NA; Bolognese RB - Sarda RB'),
  R('Romana BC - Salentina GR; Sarda RB - Udine BN; Bergamasca NA - Bolognese RB; Genovese RB - Torinese BN; Monzese BR - Lagunare AV; Partenopea A - Parmense GB; Milanese NA - Torinese G; Romana GR - Comasca BB; Firenze V - Sassolese NV; Milanese RN - Ciociara GA'),
  R('Udine BN - Bergamasca NA; Salentina GR - Sarda RB; Sassolese NV - Ciociara GA; Comasca BB - Firenze V; Torinese G - Romana GR; Parmense GB - Milanese NA; Lagunare AV - Partenopea A; Torinese BN - Monzese BR; Bolognese RB - Genovese RB; Romana BC - Milanese RN'),
  R('Sarda RB - Romana BC; Bergamasca NA - Salentina GR; Genovese RB - Udine BN; Monzese BR - Bolognese RB; Partenopea A - Torinese BN; Milanese NA - Lagunare AV; Romana GR - Parmense GB; Firenze V - Torinese G; Ciociara GA - Comasca BB; Milanese RN - Sassolese NV'),
  R('Udine BN - Monzese BR; Salentina GR - Genovese RB; Romana BC - Bergamasca NA; Sarda RB - Milanese RN; Comasca BB - Sassolese NV; Torinese G - Ciociara GA; Parmense GB - Firenze V; Lagunare AV - Romana GR; Torinese BN - Milanese NA; Bolognese RB - Partenopea A'),
  R('Bergamasca NA - Sarda RB; Genovese RB - Romana BC; Monzese BR - Salentina GR; Partenopea A - Udine BN; Milanese NA - Bolognese RB; Romana GR - Torinese BN; Firenze V - Lagunare AV; Ciociara GA - Parmense GB; Sassolese NV - Torinese G; Milanese RN - Comasca BB'),
  R('Udine BN - Milanese NA; Salentina GR - Partenopea A; Romana BC - Monzese BR; Sarda RB - Genovese RB; Torinese G - Comasca BB; Parmense GB - Sassolese NV; Lagunare AV - Ciociara GA; Torinese BN - Firenze V; Bolognese RB - Romana GR; Bergamasca NA - Milanese RN'),
  R('Genovese RB - Bergamasca NA; Monzese BR - Sarda RB; Partenopea A - Romana BC; Milanese NA - Salentina GR; Romana GR - Udine BN; Firenze V - Bolognese RB; Ciociara GA - Torinese BN; Sassolese NV - Lagunare AV; Comasca BB - Parmense GB; Milanese RN - Torinese G'),
  R('Udine BN - Firenze V; Salentina GR - Romana GR; Romana BC - Milanese NA; Sarda RB - Partenopea A; Bergamasca NA - Monzese BR; Genovese RB - Milanese RN; Parmense GB - Torinese G; Lagunare AV - Comasca BB; Torinese BN - Sassolese NV; Bolognese RB - Ciociara GA'),
  R('Monzese BR - Genovese RB; Partenopea A - Bergamasca NA; Milanese NA - Sarda RB; Romana GR - Romana BC; Firenze V - Salentina GR; Ciociara GA - Udine BN; Sassolese NV - Bolognese RB; Comasca BB - Torinese BN; Torinese G - Lagunare AV; Milanese RN - Parmense GB'),
  R('Udine BN - Sassolese NV; Salentina GR - Ciociara GA; Romana BC - Firenze V; Sarda RB - Romana GR; Bergamasca NA - Milanese NA; Genovese RB - Partenopea A; Lagunare AV - Parmense GB; Torinese BN - Torinese G; Bolognese RB - Comasca BB; Monzese BR - Milanese RN'),
  R('Partenopea A - Monzese BR; Milanese NA - Genovese RB; Romana GR - Bergamasca NA; Firenze V - Sarda RB; Ciociara GA - Romana BC; Sassolese NV - Salentina GR; Comasca BB - Udine BN; Torinese G - Bolognese RB; Parmense GB - Torinese BN; Milanese RN - Lagunare AV'),
  R('Udine BN - Torinese G; Salentina GR - Comasca BB; Romana BC - Sassolese NV; Sarda RB - Ciociara GA; Bergamasca NA - Firenze V; Genovese RB - Romana GR; Monzese BR - Milanese NA; Partenopea A - Milanese RN; Torinese BN - Lagunare AV; Bolognese RB - Parmense GB'),
  R('Milanese NA - Partenopea A; Romana GR - Monzese BR; Firenze V - Genovese RB; Ciociara GA - Bergamasca NA; Sassolese NV - Sarda RB; Comasca BB - Romana BC; Torinese G - Salentina GR; Parmense GB - Udine BN; Lagunare AV - Bolognese RB; Milanese RN - Torinese BN'),
  R('Udine BN - Lagunare AV; Salentina GR - Parmense GB; Romana BC - Torinese G; Sarda RB - Comasca BB; Bergamasca NA - Sassolese NV; Genovese RB - Ciociara GA; Monzese BR - Firenze V; Partenopea A - Romana GR; Bolognese RB - Torinese BN; Milanese NA - Milanese RN'),
  R('Romana GR - Milanese NA; Firenze V - Partenopea A; Ciociara GA - Monzese BR; Sassolese NV - Genovese RB; Comasca BB - Bergamasca NA; Torinese G - Sarda RB; Parmense GB - Romana BC; Lagunare AV - Salentina GR; Torinese BN - Udine BN; Milanese RN - Bolognese RB'),
  R('Udine BN - Bolognese RB; Salentina GR - Torinese BN; Romana BC - Lagunare AV; Sarda RB - Parmense GB; Bergamasca NA - Torinese G; Genovese RB - Comasca BB; Monzese BR - Sassolese NV; Partenopea A - Ciociara GA; Milanese NA - Firenze V; Romana GR - Milanese RN'),
  R('Firenze V - Romana GR; Ciociara GA - Milanese NA; Sassolese NV - Partenopea A; Comasca BB - Monzese BR; Torinese G - Genovese RB; Parmense GB - Bergamasca NA; Lagunare AV - Sarda RB; Torinese BN - Romana BC; Bolognese RB - Salentina GR; Milanese RN - Udine BN'),
]

/** Calendario SPRINT: 7 giornate da 4 partite tra i numeri segnaposto 1..8 (primo = casa). */
export const SPRINT_ANDATA: [number, number][][] = [
  [[6, 1], [3, 7], [5, 4], [8, 2]],
  [[1, 3], [6, 8], [4, 2], [7, 5]],
  [[3, 6], [5, 1], [2, 7], [8, 4]],
  [[1, 2], [6, 5], [7, 4], [3, 8]],
  [[5, 3], [2, 6], [4, 1], [8, 7]],
  [[1, 7], [6, 4], [3, 2], [5, 8]],
  [[2, 5], [4, 3], [7, 6], [8, 1]],
]
