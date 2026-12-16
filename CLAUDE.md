# Starblade: istruzioni per chi sviluppa (persone e agenti)

Gioco 3D in prima persona: si usa una spada laser muovendo la mano davanti alla webcam
(MediaPipe) oppure con mouse/touch. Modalità: Addestramento, Ondate, Duello.
Online su https://frankmaso.github.io/starblade/ (GitHub Pages da questo repo).

**Lingua:** italiano per testi del gioco, commenti, issue, pull request e messaggi delle modifiche.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm ci` | Installa le dipendenze (Three.js, MediaPipe e Playwright a versioni bloccate) |
| `npm run vendor` | Rigenera `web/vendor/` (librerie, modello della mano, font) dopo un cambio di versione in `package.json` |
| `npm run serve` | Gioco su http://localhost:8123/starblade/ |
| `npm run lint` | Controllo del codice (errori veri, non lo stile) |
| `npm run verifica` | Versione allineata tra `package.json`, gioco e `CHANGELOG.md`; `web/vendor/` allineato |
| `npm run test:rapido` | Test end-to-end senza quelli lunghi (circa 2-3 minuti) |
| `npm test` | Tutti i test, compresi `@lento` (webcam vera, duello vinto dal bot) |
| `npm run check` | Tutto quello che fa la CI |

## Struttura

Il gioco è in `web/`: `index.html` (solo HTML), `style.css` e i moduli JavaScript in `web/js/`
(moduli nativi del browser, niente bundler). Il punto d'ingresso è `js/ciclo.js`.

| Modulo | Contenuto |
|---|---|
| `ciclo.js` | ciclo di gioco (`frame`) e `window.__LS` per i test |
| `flusso.js` | `goMenu`, `chooseStart`, `startMode`, `endMode`, `setEnv`, pulsanti di fine partita |
| `modalita.js` | `MODES` (elenco delle modalità) |
| `addestramento.js`, `ondate.js`, `duello.js` | le tre modalità: `Training`, `Waves`, `Duel` ; livelli del Cavaliere in `diff()` / `livello()` (`duelLv` salvato) |
| `menu.js` | pannelli 3D del menu, ritratti dei nemici |
| `mano.js` | webcam, MediaPipe, gesti (`H`, `F`), `Calib`, pausa e ripresa col pugno, orientamento (`VERTICALE`), recupero webcam |
| `gesti.js` | misure della mano libera (punte↔palmo `pc`, pollice↔dita `tg`, con profondità corretta) e `statoLibera`; nessuna dipendenza. Vale per entrambe le mani: spada solo con pugno vero. Test: `tests/gesti.spec.js` con mani 3D sintetiche (`tests/mano3d.cjs`) e mani vere (`tests/dati/mani-vere.json`) |
| `input-mouse.js` | mouse, touch, tastiera |
| `spada.js` | `saber`, scia, posa della lama (`tgtP/tgtD`, `curP/curD`) |
| `poteri.js` | spinta della Forza, presa (`Grip`), doppia lama (`Dual`) |
| `colpi.js` | colpi blaster (`bolts`, `fireBolt`) |
| `hud.js` | barre, punteggio, messaggi (`hint`, `banner`) |
| `nemici.js` | modelli e materiali dei nemici (`make*`) |
| `effetti.js` | scintille, lampi, detriti, onde d'urto |
| `arene.js` | cielo, luci, tre arene, atmosfera |
| `motore.js` | stato `G`, renderer, scena, camera, bloom |
| `salvataggi.js` | `store` (localStorage), checkpoint `CP`, `PROVA` |
| `statistiche.js` | `track`, `trackVer` (GoatCounter) |
| `audio.js` | `sfx`, suoni generati con Web Audio |
| `util.js` | `$`, matematica, vettori temporanei `_a.._g`, segmenti, `ik2`, canvas e texture |
| `versione.js` | `VERSIONE` |

I moduli si importano a vicenda (per esempio le modalità chiamano `endMode` e il flusso avvia le
modalità). Funziona perché a caricamento nessun modulo usa subito un altro modulo del ciclo: il
codice che gira all'avvio crea solo oggetti, e le chiamate tra moduli avvengono dopo, durante il
gioco. Se aggiungi codice che all'avvio usa un altro modulo e il gioco non parte con "Cannot access
... before initialization", è questo: rendi l'accesso ritardato (vedi `modalita.js`).
Una variabile `let` si riassegna solo nel modulo che la dichiara (il lint lo controlla).

Altri file: `web/assets/` (ritratti dei nemici per il menu), icone, `og.jpg` (anteprima nei link),
`manifest.webmanifest`. `web/vendor/` contiene tutto ciò che prima arrivava da fuori: Three.js
(con i soli addon usati), MediaPipe (bundle e wasm), il modello della mano, il font Oxanium. Si
genera con `npm run vendor` dalle versioni bloccate e sta nel repository; `ELENCO.txt` elenca i file
con le impronte. Non si modifica a mano.

**Nessun servizio esterno** a parte GoatCounter: i test falliscono se il gioco fa una richiesta
verso l'esterno. Le statistiche d'uso che MediaPipe invierebbe a Google sono bloccate nel gioco.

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

## Come si lavora (leggero, come gp-westcoast)

1. Lavora e prova **in locale**: `npm run check` (lint, versione, test rapidi, ~3 min).
   Prima di una versione nuova anche `npm test` (completo, con webcam vera e duello intero).
2. **Prima sulla copia di prova:** push sul ramo `prova`, che va su
   https://frankmaso.github.io/starblade/prova/ (salvataggi separati, eventi delle statistiche
   marcati `prova-`, scritta PROVA nel menu). Il proprietario prova, anche dal telefono.
3. **Solo dopo l'OK esplicito del proprietario** si porta su `main` (`git merge --ff-only prova`
   da `main`, poi push): diventa la versione pubblica. Correzioni minime e documenti possono
   andare direttamente su `main`. Niente pull request obbligatorie.
4. GitHub fa solo il minimo (~1 min): lint, versione e `web/vendor/` allineati, poi pubblica il sito.
   Un commit di soli documenti (`.md`) non fa partire niente. Test nel browser su GitHub solo a mano
   (Actions → Controlli → Run workflow).
5. **Fatto** vuol dire: `npm run check` verde in locale, test aggiornati se cambia un comportamento,
   screenshot (computer e telefono in orizzontale) per i cambiamenti visivi, una riga in `CHANGELOG.md`
   sotto `## Prossima versione`.
6. Nei test il tempo di gioco scorre più lento del reale (grafica software): aspetta condizioni
   con `expect.poll`, non tempi fissi. Al massimo 2 tentativi su GitHub, poi ci si ferma e si chiede.
7. Per tornare a una versione precedente: Actions → Pubblica → Run workflow → codice del commit
   scritto accanto alla versione in `CHANGELOG.md`.

## Rilasciare una versione

1. Scegli il numero (1.2.3: terzo numero per correzioni, secondo per novità, primo per
   cambiamenti grossi).
2. Aggiorna `version` in `package.json` e `VERSIONE` in `web/js/versione.js`.
3. In `CHANGELOG.md` rinomina `## Prossima versione` in `## <numero> (data)`.
4. `npm test` completo in locale, push su `main`: il sito si aggiorna.
5. Subito dopo, in `CHANGELOG.md` aggiungi al titolo della versione il codice breve del commit
   pubblicato (`## 1.2.0 (data) · commit abc1234`) e fai push: è il segnalibro per tornare indietro.
   Niente tag Git: da questo ambiente non si possono creare.
   Le versioni nuove si fanno solo con l'OK del proprietario.

## Piano di evoluzione

- Fase 0 (fatta): repo dedicato, test in locale, controlli leggeri su GitHub, versione visibile.
- Fase 1 (fatta): librerie, modello della mano e font dentro il sito, copia di prova. Senza
  bundler: non serve finché il gioco è un file solo.
- Fase 2 (fatta): il gioco diviso in moduli in `web/js/`.
- Fase 3: logica separata dalla grafica, ondate e difficoltà in tabelle, test unitari,
  bot di bilanciamento, errori dal campo.
- Fase 4: modelli di issue, gesti registrati veri, confronto immagini, registro automatico.
