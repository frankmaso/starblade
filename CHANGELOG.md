# Registro delle modifiche

Accanto a ogni versione c'è il codice del commit pubblicato: serve per tornare a quella versione
(Actions → Pubblica → Run workflow → codice del commit).

## 1.5.0 (2026-12-21) · commit 986d1cf

- Guanti con dita articolate, polsi orientati sull’elsa e presa a due mani progressiva per il Cavaliere. Dopo la parata il rinculo segue il contatto delle lame.
- Guanti con dita articolate, polsi orientati sull’elsa e presa a due mani progressiva per il Cavaliere. Dopo la parata il rinculo segue il contatto delle lame.
- Vhaar alterna salti con capriola e teletrasporto a un attacco a lame incrociate. Para al centro. Dalla seconda fase due illusioni affiancano il vero Vhaar, riconoscibile dagli occhi ambra. Respingi i fulmini per colpirlo.
- L’Osservatorio del Tuono e la Fucina dei Re hanno fondali originali, nebbia volumetrica, riflessi delle lame e colonne che cedono ai cambi di fase. Pioggia e lampi accompagnano Vhaar, braci e lava il Cavaliere Cremisi.
- Ogni duello si apre con una ripresa dedicata, una battuta in italiano con voce sintetica locale e un tema musicale che cambia con le fasi. Vhaar lascia cadere il bastone e richiama le lame, il Cavaliere saluta con la spada.

## 1.4.0 (2026-12-18) · commit bf2338e

- Nel Duello puoi scegliere Vhaar, il Maestro dell'Abisso. Combatte con due
  lame viola e attacca in salto. Livelli, record e checkpoint sono separati
  da quelli del Cavaliere Cremisi.

## 1.3.0 (2026-12-18) · commit 1009aeb

- Cavaliere Cremisi con cappuccio, maschera metallica, tunica incrociata,
  mantello a pieghe e visiera che si illumina durante la preparazione degli attacchi.
- Costume del Custode con spilla a stella, fascia annodata e falde mobili.
  La guardia bassa fra gli attacchi riprende la posa dell'Eclisse. Le nuove
  texture di lino, tessuto cremisi, cuoio e acciaio sono incluse nel gioco.
- Duello con ingresso in primo piano, sfondo sfocato in base alla distanza
  e luce di contorno. L'ingresso rispetta la preferenza di movimento ridotto.
- Nuove piastre per i droidi, ottiche per drone e biruota e calotte per le sfere.
- Git conserva i file di terze parti byte per byte anche su Windows.

## 1.2.0 (2026-12-16) · commit 076890e

- Fase 2, primo passo: CSS in `style.css`; versione, salvataggi, utilità, audio e statistiche in
  moduli separati (`web/js/`). Nessun cambiamento nel gioco.
- Fase 2, passo 2: motore (stato, renderer, scena, camera) e arene in moduli separati.
- Fase 2, passo 3: effetti e modelli dei nemici in moduli separati; tolto codice mai usato.
- Fase 2, passo 4: tutto il resto in moduli (spada, colpi, HUD, poteri, controlli, modalità, menu,
  flusso, ciclo di gioco); `index.html` è solo HTML. Nuovi test per i poteri e la fine partita.
- Mano libera: il pugno vale solo con dita chiuse e pollice accostato all'indice; mano semi-aperta,
  chiusa male o girata di lato = presa della Forza (prima, girando la pinza, diventava pugno).
- Mano libera, riconoscimento rifatto: il pugno si riconosce dalle punte delle dita contro il palmo, con
  la profondità corretta usando la lunghezza delle dita (con le dita verso lo schermo MediaPipe la sbaglia).
  Il pugno deve restare fermo 0,25 s prima di valere. Test con mani 3D sintetiche girate in ogni direzione.
  Nella copia di prova il testo della webcam mostra le misure.
- Mano della spada: anche lei accende la lama solo con un pugno vero (prima bastavano le dita piegate,
  anche con il pollice aperto o a pinza). Con una mano sola, la pinza fa la presa della Forza.
  Test con mani vere (foto di prova di MediaPipe, ruotate) in `tests/dati/`.
- Duello a livelli: ogni vittoria il Cavaliere torna più forte (livello nel menu e all'inizio del duello,
  fino al livello 8). Carica e colpisce più in fretta, resta scoperto meno, ha più vita (da 8 a 12) e
  fa più danno; raffiche più lunghe, più finte, si sposta di lato prima di colpire. Novità per livello:
  2 fendenti in diagonale, 3 colpi ritardati e poi velocissimi, 4 doppie finte, 5 freccia che appare
  all'ultimo. Il livello 1 resta com'era. Parametri in `diff()` in `duello.js`; test `duello.spec.js`.

## 1.1.0 (2026-12-16) · commit 58dcaa2

- Il gioco non dipende più da servizi esterni: Three.js, MediaPipe, il modello della mano e il
  font Oxanium sono dentro il sito. Funziona anche se jsdelivr o Google Fonts hanno problemi.
- Bloccate le statistiche d'uso che MediaPipe inviava a Google.
- Copia di prova su /starblade/prova/, con salvataggi separati.

## 1.0.0 (2026-12-16) · commit 974197b

Prima versione con numero, nel nuovo repo dedicato.

- Tre modalità: Addestramento, Ondate, Duello contro il Cavaliere Cremisi; tre arene.
- Controllo con la mano (webcam) o con mouse/touch; presa della Forza e doppia lama.
- Checkpoint salvati nel browser: "Riprendi" riparte da dove eri arrivato.
- Pausa, ripresa con il pugno, recupero automatico della webcam.
- Su telefono si gioca solo in orizzontale.
- Menu con ritratti dei nemici e scritte grandi.
- Versione visibile in basso a sinistra nel menu.
