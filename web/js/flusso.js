// Flusso di gioco: menu, scelta del checkpoint, avvio e fine partita, pausa, orientamento.
import {livello} from './duello.js';
import {ENVS,envKey,setAtmos,useEnv} from './arene.js';
import {sfx} from './audio.js';
import {clearBolts} from './colpi.js';
import {MODES} from './modalita.js';
import {debris} from './effetti.js';
import {banner,bossBar,hint,pop,showInd} from './hud.js';
import {chkOrient,setPause,startHand} from './mano.js';
import {addPanel,clearPanels,panelLock,panels} from './menu.js';
import {COLORS,G,camera,composer,isTouch,renderer,resize,scene} from './motore.js';
import {Waves} from './ondate.js';
import {Dual,Grip,saber2} from './poteri.js';
import {CP,PROVA,store} from './salvataggi.js';
import {saber,trail} from './spada.js';
import {track,trackVer} from './statistiche.js';
import {$} from './util.js';
import {VERSIONE} from './versione.js';

/* ================= FLOW ================= */
export function syncEnvBtns(){$('#envsel').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===envKey)))}
export function setEnv(k){G.env=k;store.set('env',k);useEnv(k);syncEnvBtns()}
export function cleanupAll(){Grip.reset();Dual.reset();if(G.mode&&G.mode.cleanup)G.mode.cleanup();G.mode=null;clearBolts();for(const d of debris)scene.remove(d.m);debris.length=0;G.timers=[];showInd(null);bossBar(null)}
// Disposizione del menu in base allo schermo: in verticale griglia 2×2, su telefono orizzontale pannelli più grandi
export function menuLayout(){const asp=innerWidth/innerHeight,hv=Math.tan(camera.fov*Math.PI/360)*1.6,hw=hv*asp;
  if(asp<1){const s=Math.round(Math.min(1.15,(hw*.96-.02)/.56)*20)/20,dx=.29*s+.01;
    return{s,tr:[-dx,1.6+.3*s+.02],wv:[dx,1.6+.3*s+.02],du:[-dx,1.6-.3*s-.02],ar:[dx,1.6-.14*s-.02]}}
  if(innerHeight<560){const s=Math.round(Math.min(1.25,hw*.96/.92)*20)/20,x=.62*s,y=1.72;
    return{s,tr:[-x,y],wv:[0,y],du:[x,y],ar:[0,y-.445*s-.04]}}
  {const s=Math.round(Math.min(1.2,hw*.96/.92)*20)/20,x=.62*s,y=1.68;return{s,tr:[-x,y],wv:[0,y],du:[x,y],ar:[0,y-.445*s-.04]}}}
export let menuRT=0,menuKey='';addEventListener('resize',()=>{clearTimeout(menuRT);menuRT=setTimeout(()=>{if(G.state==='menu'&&panels.length&&!panelLock&&JSON.stringify(menuLayout())!==menuKey)goMenu()},250)});
// Nel menu si rende a risoluzione piena (scritte nitide su telefono); in gioco torna il limite per le prestazioni
export function setMenuRes(on){const pr=Math.min(devicePixelRatio||1,on?2.5:(isTouch?1.25:1.75));if(renderer.getPixelRatio()!==pr){renderer.setPixelRatio(pr);composer.setPixelRatio(pr);resize()}}
export function goMenu(){setMenuRes(true);$('#ver').style.display='block';setPause(false);G.resumeT=0;cleanupAll();clearPanels();G.state='menu';G.dead=0;$('#over').classList.remove('on');$('#hud').classList.remove('on');$('#btnbar').classList.remove('on');$('#forceBtn').style.display='none';$('#gripBtn').style.display='none';
  setAtmos('training');
  const b=G.best,bs=k=>{const n=CP.get(k),t=b[k]?`Record ${b[k]}`+(n>1?' · '+cap(CP.label(k,n)):''):(n>1?CP.sei(k,n):'');return t?'\n'+t:''};
  const L=menuLayout();menuKey=JSON.stringify(L);
  addPanel('Addestramento','Para i colpi del drone.'+bs('training'),'#45a8ff',...L.tr,()=>chooseStart('training'),['drone'],L.s);
  addPanel('Ondate','Respingi droidi e sfere.'+bs('waves'),'#ffa040',...L.wv,()=>chooseStart('waves'),['droide','ruota'],L.s);
  addPanel('Duello','Cavaliere Cremisi o Vhaar?','#c583ff',...L.du,()=>{
    clearPanels();
    const verticale=innerWidth<innerHeight,s=L.s*(verticale?.83:1);
    const scelta=(k,nome,col,x,ritratto)=>{
      const sub='Livello '+livello(k)+bs(k);
      addPanel(nome,sub,col,verticale?0:x*.32*s,verticale?1.69-x*.31*s:1.75,()=>chooseStart(k),[ritratto],s)
    };
    scelta('duel','Cavaliere Cremisi','#ff6854',-1,'cavaliere');
    scelta('vhaar','Vhaar','#c583ff',1,'vhaar');
    addPanel('Indietro','Torna al menu','#9db0d6',0,verticale?1.69-.81*s:1.75-.48*s,goMenu,null,.7*s);
    hint('Scegli il tuo avversario')
  },['cavaliere'],L.s);
  const ek=Object.keys(ENVS),nx=ek[(ek.indexOf(envKey)+1)%ek.length];
  addPanel('Arena',ENVS[envKey].name+'\nColpisci per cambiare','#c9a0ff',...L.ar,()=>{setEnv(nx);goMenu()},null,L.s);
  hint(G.input==='hand'?'Accendi la lama (pugno) e colpisci un pannello per scegliere':'Clicca un pannello, oppure taglialo con la lama')}
// Scelta tra riprendere dal checkpoint o ricominciare (solo se c'è un progresso salvato)
export const cap=t=>t[0].toUpperCase()+t.slice(1);
export function chooseStart(k){const n=CP.get(k);if(n<=1)return startMode(k);
  clearPanels();const s=menuLayout().s*(innerWidth<innerHeight?1:1.25),col={training:'#45a8ff',waves:'#ffa040',duel:'#ff4a3a',vhaar:'#c583ff'}[k],dx=.34*s;
  const v=innerWidth<innerHeight,P=v?[[0,1.6+.42*s],[0,1.6],[0,1.6-.38*s]]:[[-dx,1.72],[dx,1.72],[0,1.12]];
  addPanel('Riprendi',cap(CP.dal(k,n))+'\ndove eri arrivato',col,...P[0],()=>startMode(k,n),null,s);
  addPanel('Da capo',MODES[k].name+' dall\'inizio',"#9db0d6",...P[1],()=>startMode(k,1),null,s);
  addPanel('Indietro','Torna al menu','#c9a0ff',...P[2],()=>goMenu(),null,s*(v?.8:.7));
  hint(G.input==='hand'?'Colpisci un pannello con la lama':'Clicca un pannello, oppure taglialo con la lama')}
export function startMode(k,from=1){setMenuRes(false);$('#ver').style.display='none';setPause(false);track('partita-'+k,'Partita: '+(MODES[k]?MODES[k].name:k)+(from>1?' (ripresa)':''));cleanupAll();clearPanels();$('#over').classList.remove('on');
  G.hp=100;G.force=100;G.score=0;G.combo=0;G.stats={};G.dead=0;G.state='play';G.lastMode=k;G.mode=MODES[k];
  $('#mname').textContent=G.mode.name;$('#hud').classList.add('on');$('#btnbar').classList.add('on');if(isTouch&&G.input==='mouse'){$('#forceBtn').style.display='block';$('#gripBtn').style.display='block'}
  $('#cbar').hidden=!Dual.unlocked;
  hint('');setAtmos(k);G.mode.start(from);if(k==='waves')Waves.newWave();if(from>1)G.timers.push({t:.2,fn:()=>pop('Ripresa '+CP.dal(k,from),'#9fe6ff')});chkOrient()}
// Eventi anonimi per GoatCounter; se lo script è bloccato (es. adblock) non succede nulla
export function endMode(win){if(G.state!=='play')return;G.state=win?'result':'dying';G.dead=0;const m=G.mode,k=m.key;track(`fine-${k}-${win?'vinta':'persa'}`,`${m.name}: ${win?'vinta':'persa'}`);if(win)CP.set(k,1);
  const best=G.best[k]||0,isBest=G.score>best;if(isBest){G.best[k]=G.score;store.set('best',G.best)}
  showInd(null);$('#forceBtn').style.display='none';$('#gripBtn').style.display='none';$('#dualBtn').style.display='none';Grip.reset();
  const show=()=>{G.state='result';const r=m.result(win);$('#otitle').textContent=r.title;$('#otitle').style.color=win?'#bfe0ff':'#ffb0a6';
    const st=$('#ostats');st.innerHTML='';for(const [a,v] of [['Punteggio',G.score],...r.stats]){const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=v;s.textContent=a;d.append(b,s);st.append(d)}
    $('#obest').textContent=isBest?'Nuovo record!':`Record: ${best}`;$('#over').classList.add('on');
    addPanel('Riprova',CP.get(k)>1?cap(CP.dal(k,CP.get(k))):'Stessa sfida','#45a8ff',-.34,1.12,()=>startMode(k,CP.get(k)));addPanel('Menu','Scegli un\'altra sfida','#9db0d6',.34,1.12,()=>goMenu())};
  if(win)G.timers.push({t:1.2,fn:show});else{banner('Sei caduto','',2.2,'#ff8a7a');G.timers.push({t:2.2,fn:show})}}
$('#bRetry').onclick=()=>{sfx.ui();if(G.lastMode)startMode(G.lastMode)};
$('#bMenu').onclick=()=>{sfx.ui();goMenu()};
$('#menuBtn').onclick=()=>{sfx.ui();goMenu()};
$('#pauseBtn').onclick=()=>{sfx.ui();setPause(true)};$('#resumeBtn').onclick=()=>{sfx.ui();setPause(false)};$('#pmenuBtn').onclick=()=>{sfx.ui();setPause(false);goMenu()};
$('#ver').textContent='v'+VERSIONE+(PROVA?' · PROVA':'');
$('#bHand').onclick=()=>{trackVer();track('controllo-mano','Gioca con la mano');startHand()};
$('#bMouse').onclick=()=>{trackVer();track('controllo-mouse','Gioca con mouse o touch');sfx.init();G.input='mouse';$('#start').classList.remove('on');$('#err').textContent='';goMenu()};
// options
{const w=$('#colors');for(const [n,c] of COLORS){const b=document.createElement('button');b.type='button';b.title=n;b.setAttribute('aria-label','Lama '+n);b.style.background=c;b.style.color=c;b.setAttribute('aria-pressed',String(c===G.color));
  b.onclick=()=>{G.color=c;store.set('color',c);saber.setColor(c);saber2.setColor(c);trail.mat.uniforms.uC.value.set(c).multiplyScalar(1.4);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};w.append(b)}
  const s=$('#sens');s.value=G.sens;s.oninput=()=>{G.sens=+s.value;store.set('sens',G.sens)};
  $('#envsel').querySelectorAll('button').forEach(b=>{b.onclick=()=>setEnv(b.dataset.v)});syncEnvBtns();
  $('#axis').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.v===G.axis));b.onclick=()=>{G.axis=b.dataset.v;store.set('axis',G.axis);$('#axis').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}})}

