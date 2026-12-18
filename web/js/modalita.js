// Elenco delle modalità. Le proprietà sono funzioni di accesso: le modalità si importano a vicenda
// attraverso il flusso di gioco, e così l'elenco non le legge prima che siano caricate.
import {Training} from './addestramento.js';
import {Waves} from './ondate.js';
import {Duel,Vhaar} from './duello.js';

export const MODES={get training(){return Training},get waves(){return Waves},get duel(){return Duel},get vhaar(){return Vhaar}};
