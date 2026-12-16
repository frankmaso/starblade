# Starblade: istruzioni per chi sviluppa (persone e agenti)

Gioco 3D in prima persona: si usa una spada laser muovendo la mano davanti alla webcam
(MediaPipe) oppure con mouse/touch. Modalità: Addestramento, Ondate, Duello.
Online su https://frankmaso.github.io/starblade/ (GitHub Pages da questo repo).

**Lingua:** italiano per testi del gioco, commenti, issue, pull request e messaggi delle modifiche.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm ci` | Installa le dipendenze (Three.js, MediaPipe e Playwright a versioni bloccate) |
| `node scripts/scarica-modello.mjs` | Scarica una volta il modello della mano in `.cache/` (serve ai test della webcam) |
| `npm run serve` | Gioco su http://localhost:8123/starblade/ |
| `npm run lint` | Controllo del codice (errori veri, non lo stile) |
| `npm run verifica` | Versione allineata tra `package.json`, gioco e `CHANGELOG.md` |
| `npm run test:rapido` | Test end-to-end senza quelli lunghi (circa 2-3 minuti) |
| `npm test` | Tutti i test, compresi `@lento` (webcam vera, duello vinto dal bot) |
| `npm run check` | Tutto quello che fa la CI |

## Struttura (fase 0: ancora un file unico)

Il gioco è `web/index.html` (HTML + CSS + un modulo JavaScript). Le sezioni del modulo sono
segnate da commenti `/* ===== NOME ===== */`:

STATE (stato `G`, salvataggi `store`, checkpoint `CP`) · AUDIO · RENDERER · WORLD (arene
`buildSpace/buildDesert/buildVolcano`, `ENVS`) · SABER · FX · BOLTS · HUD · FORCE · FORCE GRIP
(`Grip`) · DUAL BLADE (`Dual`) · INPUT mouse/touch · INPUT HAND (MediaPipe, `H`, `Calib`, controllo
webcam) · MATERIALS · MODE TRAINING/WAVES/DUEL (`Training`, `Waves`, `Duel`, nemici `make*`) ·
PANELS (menu 3D) · FLOW (`goMenu`, `chooseStart`, `startMode`, pausa, orientamento) · LOOP.

Altri file: `web/assets/` (ritratti dei nemici per il menu), icone, `og.jpg` (anteprima nei link),
`manifest.webmanifest`. Le dipendenze arrivano da CDN in produzione; nei test vengono servite da
`node_modules` (vedi `tests/fixtures.js`), con le stesse versioni.

`window.__LS` è l'aggancio di debug usato dai test: non rimuoverlo, e quando aggiungi stato
importante esponilo lì perché sia verificabile.

## Regole di progetto

- Non rompere: percorsi GitHub Pages (`/starblade/`), controlli webcam e mouse, salvataggi in
  `localStorage` con prefisso `lamaStellare.` (sono i progressi dei giocatori: cambiarli li azzera).
- Su telefono si gioca solo in orizzontale.
- Direzione artistica: nemici e combattenti in 3D (Three.js), niente figure 2D in scena
  ("comparse" scartate). Arene: Santuario Orbitale (perla e ciano), Dune di Kessara,
  Caldera di Vorhal (basalto e rame). I bersagli devono restare leggibili.
- Statistiche: GoatCounter, anonime e senza cookie. Non aggiungere dati personali agli eventi.
  Modifiche alle statistiche solo con l'OK del proprietario.
- Prestazioni: deve restare fluido su telefono; in gioco la risoluzione è limitata apposta.

## Come si lavora

1. Una issue = un ramo = una pull request piccola (idealmente meno di 400 righe cambiate).
   Rami degli agenti: `claude/<argomento>`.
2. **Mai push diretti su `main`**: si passa sempre da pull request con la CI verde.
3. **Fatto** vuol dire:
   - `npm run check` verde;
   - test nuovi o aggiornati per il comportamento cambiato;
   - per cambiamenti visivi, screenshot (computer e telefono in orizzontale) nella pull request;
   - una riga in `CHANGELOG.md` sotto `## Prossima versione`.
4. Nei test il tempo di gioco scorre più lento del reale (grafica software): aspetta condizioni
   con `expect.poll`, non tempi fissi.
5. Ogni push su `main` pubblica il sito (workflow `Pubblica`). Per tornare a una versione
   precedente: Actions → Pubblica → Run workflow → indica il tag o il commit.

## Rilasciare una versione

1. Scegli il numero (1.2.3: terzo numero per correzioni, secondo per novità, primo per
   cambiamenti grossi).
2. Aggiorna `version` in `package.json` e `const VERSIONE` in `web/index.html`.
3. In `CHANGELOG.md` rinomina `## Prossima versione` in `## <numero> (data)`.
4. Pull request, CI verde, unione: il sito si aggiorna. Poi crea il tag `v<numero>`.
   I tag e la versione stabile si fanno solo con l'OK del proprietario.

## Piano di evoluzione

- Fase 0 (questa): repo dedicato, test e CI, versione visibile, regole.
- Fase 1: Vite, dipendenze e modello della mano dentro il sito, canali beta e stabile.
- Fase 2: divisione del file in moduli, uno per pull request.
- Fase 3: logica separata dalla grafica, ondate e difficoltà in tabelle, test unitari,
  bot di bilanciamento, errori dal campo.
- Fase 4: modelli di issue, gesti registrati veri, confronto immagini, registro automatico.
