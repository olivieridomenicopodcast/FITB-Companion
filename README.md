# FITB Companion

Webapp personale che accompagna il gioco da tavolo **Football in the Box**.
Carte e dadi restano sul tavolo: l'app annota, calcola e ricorda (il "taccuino del Presidente").

## Cosa fa (versione 0.1)
- Club con stemma e colori, rosa da 18 con ruoli/slot/PRIME/ICONA, moduli e formazione sul campo.
- Calendari FULL / SMART / SPRINT, classifica automatica, partite BOT contro BOT con il dado.
- **Match Day** guidato contro le squadre BOT (coefficienti per fascia), con carta "Ultime dai Campi" inserita a mano, esiti dei dadi per calciatore e risultato calcolato in diretta.
- Sincronizzazione del salvataggio col repository (push/pull) e backup su file.
- Numero di build e tasto di aggiornamento in basso a sinistra.

## Sviluppo
```bash
npm install
npm run dev      # sviluppo
npm test         # test del motore delle regole
npm run build    # build di produzione (PWA)
```

## Sincronizzazione
In *Impostazioni → Sincronizzazione GitHub* inserisci un token *fine-grained* limitato a questo repository
con **Contents: lettura e scrittura**. Il token resta solo sul dispositivo. Il salvataggio è il file `saves/fitb-save.json`.

## Materiale del gioco
Foto, testi e immagini originali del gioco **non vanno mai nel repository** (vedi `.gitignore`).
Qui ci sono solo dati strutturati (calendari, fasce, moduli) e le regole espresse come codice.
I punti da confermare sono in [`docs/PUNTI-APERTI.md`](docs/PUNTI-APERTI.md).
