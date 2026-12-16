// Statistiche anonime (GoatCounter, senza cookie). Nella copia di prova gli eventi sono marcati "prova-".
import { PROVA } from './salvataggi.js';
import { VERSIONE } from './versione.js';
export function track(path,title){if(PROVA){path='prova-'+path;title='[prova] '+(title||path)}try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path,title:title||path,event:true})}catch(e){}}
let verTracked=false;export const trackVer=()=>{if(!verTracked){verTracked=true;track('versione-'+VERSIONE,'Versione '+VERSIONE)}};
