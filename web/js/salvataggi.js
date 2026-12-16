// Salvataggi nel browser (localStorage) e checkpoint per modalità.
// Copia di prova (/starblade/prova/, ramo prova): salvataggi separati, per non toccare i progressi veri.
export const PROVA=/\/prova\//.test(location.pathname),PREF=PROVA?'lamaStellare.prova.':'lamaStellare.';
// checkpoint per modalità: livello / ondata / fase raggiunti (si azzerano completando la sfida)
export const CP={get(k){return(store.get('cp',{})||{})[k]||1},set(k,v){const c=store.get('cp',{})||{};if(v>(c[k]||1)||v===1){c[k]=v;store.set('cp',c)}},label(k,n){return k==='training'?'livello '+n:k==='waves'?'ondata '+n:n>=3?'fase finale':'fase '+n},
  dal(k,n){return(k==='training'?'dal ':k==='waves'?'dall\'':'dalla ')+this.label(k,n)},sei(k,n){return 'Sei '+(k==='training'?'al ':k==='waves'?'all\'':'alla ')+this.label(k,n)}};
export const store={get(k,d){try{const v=localStorage.getItem(PREF+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(PREF+k,JSON.stringify(v))}catch(e){}}};
