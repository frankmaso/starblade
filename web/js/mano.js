// Controllo con la mano: webcam, MediaPipe, gesti, calibrazione, recupero della webcam.
import {sfx} from './audio.js';
import {goMenu} from './flusso.js';
import {banner,hint} from './hud.js';
import {G} from './motore.js';
import {Dual,Grip,forcePush} from './poteri.js';
import {misure,statoLibera} from './gesti.js';
import {PROVA,store} from './salvataggi.js';
import {$,V,clamp,lerp} from './util.js';

// Librerie e modello dentro il sito (web/vendor/, preparati da scripts/vendor.mjs)
export const MP=new URL('vendor/mediapipe',location.href).href;
export const MODEL=MP+'/hand_landmarker.task';
// MediaPipe invierebbe a Google statistiche d'uso (odml.pa.googleapis.com) e non ha un'opzione per
// spegnerle: le fermiamo qui, rispondendo "ok" senza contattare nessuno. Il gioco non parla con altri
// servizi a parte GoatCounter (anonimo).
{const f=window.fetch.bind(window);window.fetch=(u,o)=>{try{if(new URL(u instanceof Request?u.url:String(u),location.href).hostname==='odml.pa.googleapis.com')return Promise.resolve(new Response(null,{status:204}))}catch(e){/* indirizzo non valido: lo gestisce fetch */}return f(u,o)}}
/* ================= INPUT: HAND (MediaPipe) ================= */
export const video=$('#vid'),camc=$('#camc'),camg=camc.getContext('2d');
export let landmarker=null,lastVT=-1;
export const HC=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
export const H={ref:0,refN:[],last:-9,sc:null,stable:'none',pend:'none',pc:0,offCnt:0,tp:V(0,1.15,-.78),td:V(0,.9,-.42).normalize(),fistSeen:false,status:'—'};
export function analyze(lm,wl,asp){
  const P=i=>[(1-lm[i].x)*asp,lm[i].y],dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const w=P(0);let ext=0;for(const [t,p] of [[8,6],[12,10],[16,14],[20,18]])if(dd(P(t),w)>dd(P(p),w)*1.1)ext++;
  const size=(dd(w,P(9))+dd(P(5),P(17)))/2;
  let ux,uy,fz=0;
  if(G.axis==='grip'){const a=P(5),b=P(17);ux=a[0]-b[0];uy=a[1]-b[1];if(wl){const dx=wl[5].x-wl[17].x,dy=wl[5].y-wl[17].y,dz=wl[5].z-wl[17].z;fz=dz/(Math.hypot(dx,dy,dz)||1)}}
  else{const k=[5,9,13,17].map(P);ux=(k[0][0]+k[1][0]+k[2][0]+k[3][0])/4-w[0];uy=(k[0][1]+k[1][1]+k[2][1]+k[3][1])/4-w[1];
    if(wl){const dx=(wl[5].x+wl[9].x+wl[13].x+wl[17].x)/4-wl[0].x,dy=(wl[5].y+wl[9].y+wl[13].y+wl[17].y)/4-wl[0].y,dz=(wl[5].z+wl[9].z+wl[13].z+wl[17].z)/4-wl[0].z;fz=dz/(Math.hypot(dx,dy,dz)||1)}}
  const ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;
  let cx=0,cy=0;for(const i of [0,5,9,13,17]){cx+=1-lm[i].x;cy+=lm[i].y}cx/=5;cy/=5;
  const Q=wl?(i=>[wl[i].x,wl[i].y,wl[i].z]):(i=>[P(i)[0],P(i)[1],0]),d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),W=Q(0);
  let cr=0;for(const [t,m] of [[8,5],[12,9],[16,13],[20,17]])cr+=d3(Q(t),W)/(d3(Q(m),W)||1);cr/=4;
  const gap=d3(Q(4),Q(8))/(d3(W,Q(9))||1),{pc,tg}=misure([...Array(21)].map((_,i)=>Q(i)));
  return{ext,state:ext<=1?'fist':ext>=4?'open':'mid',ux,uy,fz,size,cx,cy,cr,gap,pc,tg}}
export const CAL0={cf:.95,cg:1.45,co:1.95,gf:.35,gg:.75};
export let CAL=store.get('calib',null),TH;
// pc: punte delle dita↔palmo del pugno; con la calibrazione la soglia si avvicina al pugno misurato
export function setTH(){const c=CAL||CAL0,pf=c.pf??.3,pg=c.pg??.8;
  TH={t1:(c.cf+c.cg)/2,t2:(c.cg+c.co)/2,g:(c.gf+c.gg)/2,pc:clamp(Math.min(pf+.1,(pf+pg)/2),.34,.5),tg:.35}}setTH();
// Mano libera: pugno SOLO con le punte delle dita contro il palmo e il pollice appoggiato sulle dita
// (misure in gesti.js, corrette per la profondità). Mano ben aperta = spinta. Tutto il resto = presa.
export function freeState(h,prev){return statoLibera(h,prev,TH)}
/* calibration */
export const Calib={active:false,step:0,n:0,S:[[],[],[]],done:null,
  steps:[['fist','Chiudi il pugno','Tienilo fermo davanti alla webcam'],['open','Apri la mano','Dita ben distese, palmo verso la webcam'],['grip','Fai la pinza','Mano a C, come un omino Lego: dita piegate insieme, pollice staccato']],
  start(done){this.active=true;this.step=0;this.n=0;this.S=[[],[],[]];this.done=done;$('#calib').classList.add('on');this.show()},
  show(){const st=this.steps[this.step];$('#calTxt').textContent=st[1];$('#calSub').textContent=st[2];$('#calBar').style.width='0%';
    [...$('#calSteps').children].forEach((e,i)=>{e.className=i<this.step?'ok':i===this.step?'on':''})},
  feed(hs){if(!this.active||!hs.length)return;const k=this.steps[this.step][0];
    let h=hs.reduce((a,b)=>b.size>a.size?b:a);
    if(k==='fist'){h=hs.find(x=>x.state==='fist');if(!h)return}else if(k==='open'){h=hs.find(x=>x.state==='open');if(!h)return}
    this.S[this.step].push({cr:h.cr,gap:h.gap,pc:h.pc,size:h.size});this.n++;$('#calBar').style.width=Math.min(100,this.n/24*100)+'%';
    if(this.n>=24){sfx.beep(1200+this.step*300);this.step++;this.n=0;if(this.step>=3)this.finish();else this.show()}},
  finish(){const med=(a,f)=>{const v=a.map(f).sort((x,y)=>x-y);return v[v.length>>1]};
    const c={cf:med(this.S[0],x=>x.cr),co:med(this.S[1],x=>x.cr),cg:med(this.S[2],x=>x.cr),gf:med(this.S[0],x=>x.gap),gg:med(this.S[2],x=>x.gap),pf:med(this.S[0],x=>x.pc),pg:med(this.S[2],x=>x.pc)};
    const ok=c.cf<c.co-.15&&c.pf<c.pg-.15;
    if(ok){CAL=c;store.set('calib',c);H.refN=this.S[0].map(x=>x.size);const so=[...H.refN].sort((a,b)=>a-b);H.ref=so[so.length>>1]}
    setTH();this.end(ok?'Calibrazione completata':'Gesti poco distinti: uso i valori standard')},
  end(msg){this.active=false;$('#calib').classList.remove('on');const d=this.done;this.done=null;if(d)d(msg)}};
$('#calSkip').onclick=()=>{sfx.ui&&sfx.ui();Calib.end('Calibrazione saltata')};
$('#recal').onclick=()=>{CAL=null;store.set('calib',null);setTH();$('#recal').textContent='Calibrazione azzerata: si rifà al prossimo avvio con la mano'};
export function mapPos(h,out=V()){const s=G.sens,ratio=H.ref?h.size/H.ref:1;
  return out.set(clamp((h.cx-.5)*2.1*s,-1.15,1.15),clamp(1.2-(h.cy-.52)*1.9*s,.5,2.25),-.78-clamp((ratio-1)*.9,-.28,.55))}
export function mapDir(h,out=V()){
  // fz: <0 means the blade end is closer to the camera, i.e. pointing towards the screen
  const f=clamp(-h.fz,-.25,.85),c=Math.sqrt(1-f*f);
  out.set(h.ux*c,-h.uy*c,-f-.32);if(out.y<-.2&&Math.abs(out.x)<.3)out.y=-.2;return out.normalize()}
export function processHands(res){
  const lms=res.landmarks||[],wls=res.worldLandmarks||[],now=performance.now()/1000;
  if(!lms.length){if(now-H.last>.35){H.stable='none';H.status='mano non vista'}return}
  const asp=(video.videoWidth||640)/(video.videoHeight||480);
  const hs=lms.map((lm,i)=>analyze(lm,wls[i],asp));
  if(Calib.active){Calib.feed(hs);H.status='calibrazione';return}
  let si=-1;
  if(H.sc&&now-H.last<.5){let best=1e9;hs.forEach((h,i)=>{const d=Math.hypot(h.cx-H.sc.x,h.cy-H.sc.y);if(d<best){best=d;si=i}});if(best>.28)si=-1}
  // Spada = solo un pugno vero (stessa regola della mano libera): pinza o pollice aperto non accendono la lama
  const vero=(h,prev)=>h.state==='fist'&&statoLibera(h,prev,TH)==='fist';
  if(si<0){si=hs.findIndex(h=>vero(h,'none'));if(si<0)si=0}
  const s=hs[si],sst=s.state==='fist'&&!vero(s,H.stable==='fist'?'fist':'none')?'mid':s.state;H.last=now;H.sc={x:s.cx,y:s.cy};
  if(sst===H.pend)H.pc++;else{H.pend=sst;H.pc=1}
  const prev=H.stable;if(H.pc>=2&&sst!=='mid')H.stable=sst;if(H.pc>=2&&sst==='mid'&&H.stable==='fist')H.stable='mid';if(H.stable==='none'&&sst==='mid')H.stable='mid';
  if(H.stable==='open'&&prev!=='open'&&prev!=='none')forcePush(mapPos(s).add(V(0,0,-.1)));
  if(H.stable==='fist'){H.fistSeen=true;if(H.refN.length<30){H.refN.push(s.size);const so=[...H.refN].sort((a,b)=>a-b);H.ref=so[so.length>>1]}else H.ref=lerp(H.ref,s.size,.002);
    mapPos(s,H.tp);mapDir(s,H.td)}
  let off=null;hs.forEach((h,i)=>{if(i!==si&&(!off||h.size>off.size))off=h});
  // una mano sola, né pugno né aperta (pinza, pollice aperto): fa la presa della Forza
  const sola=!off&&sst==='mid'&&H.stable!=='fist';if(sola)off=s;
  updFree(off,now);chips(sola?null:s,off);
  H.status=(H.stable==='fist'?'pugno: lama accesa':H.stable==='open'?'mano aperta: Forza':'chiudi il pugno')+(off?' · mano libera: '+({open:'aperta',grip:'pinza',fist:'pugno',mid:'—'}[F.st]||'—'):'')+
    (PROVA&&off?` [palmo ${off.pc.toFixed(2)}/${TH.pc.toFixed(2)} · pollice ${off.tg.toFixed(2)}/${TH.tg.toFixed(2)}]`:'')}
export const F={st:'none',cnt:0,last:-9,f0:-1},_fp=V();
export function updFree(h,now){
  // il pugno vale solo se resta tale per 0,25 s (girando la mano non scatta la seconda lama); intanto stato neutro
  let fs=freeState(h,F.st);if(fs==='fist'&&F.st!=='fist'){if(F.f0<0)F.f0=now;if(now-F.f0<.25)fs='mid'}else if(fs!=='fist')F.f0=-1;
  if(fs===F.st)F.cnt++;else{F.st=fs;F.cnt=1}
  if(!h||G.paused){Grip.aim=null;if(h)F.last=now;return}
  F.last=now;const nx=h.cx*2-1,ny=-(h.cy*2-1);
  if(Dual.on){Grip.aim=null;if(fs==='fist'){mapPos(h,Dual.tp);mapDir(h,Dual.td);Dual.seen=now}return}
  if(Dual.ready&&fs==='fist'&&F.cnt>=4&&H.stable==='fist'){Dual.activate();mapPos(h,Dual.tp);mapDir(h,Dual.td);Dual.seen=now;return}
  if(Grip.held){Grip.setAnchor(mapPos(h,_fp));Grip.aim=null;if(fs==='open'&&F.cnt>=2)Grip.release(true);return}
  if(fs==='grip'){const t=Grip.pick(nx,ny);Grip.aim=t;if(t&&F.cnt>=3){Grip.src='hand';Grip.start(nx,ny,mapPos(h,_fp))}}else Grip.aim=null;
  if(fs==='open'&&F.cnt===2&&now>Grip.noPushUntil)forcePush(mapPos(h).add(V(0,0,-.1)))}
export const hcEl=[$('#hc0'),$('#hc1')];
export function chip(el,h,txt,cls){if(!h||!(G.state==='play'||G.state==='menu')){el.style.display='none';return}
  el.style.display='block';el.textContent=txt;el.className='hc '+cls;el.style.left=(h.cx*innerWidth)+'px';el.style.top=(h.cy*innerHeight)+'px'}
export function chips(s,off){
  chip(hcEl[0],s,H.stable==='fist'?'Spada':H.stable==='open'?'Forza':'Pugno?',H.stable==='fist'?'sw':H.stable==='open'?'fo':'');
  let t='—',c='';
  if(Dual.on){t=F.st==='fist'?'Seconda lama':'Pugno per la 2ª lama';c=F.st==='fist'?'du':'du no'}
  else if(Grip.held){t='Presa: apri per scagliare';c='gr'}
  else if(F.st==='grip'){t=Grip.aim?'Presa':'Presa: nessun bersaglio';c=Grip.aim?'gr':'gr no'}
  else if(F.st==='open'){t='Forza';c='fo'}
  else if(F.st==='fist'){t=Dual.ready?'Doppia lama!':'Pugno';c=Dual.ready?'du':''}
  chip(hcEl[1],off,t,c)}
export function drawPreview(res){
  const w=camc.width,h=camc.height;camg.save();camg.translate(w,0);camg.scale(-1,1);camg.drawImage(video,0,0,w,h);camg.restore();
  camg.fillStyle='rgba(0,10,30,.35)';camg.fillRect(0,0,w,h);
  (res&&res.landmarks||[]).forEach(lm=>{camg.strokeStyle='rgba(120,200,255,.9)';camg.lineWidth=2;camg.beginPath();
    for(const [a,b] of HC){camg.moveTo((1-lm[a].x)*w,lm[a].y*h);camg.lineTo((1-lm[b].x)*w,lm[b].y*h)}camg.stroke();
    camg.fillStyle='#fff';for(const p of lm){camg.fillRect((1-p.x)*w-1.5,p.y*h-1.5,3,3)}});
  $('#camstat').textContent='Mano: '+H.status}
/* ---- Pausa ---- */
// Telefono in verticale: si gioca solo in orizzontale (schermata "Ruota il telefono" + pausa)
export const VERTICALE=matchMedia('(orientation:portrait) and (pointer:coarse) and (max-width:820px)');
export function chkOrient(){if(VERTICALE.matches&&G.state==='play')setPause(true)}
VERTICALE.addEventListener?VERTICALE.addEventListener('change',chkOrient):VERTICALE.addListener(chkOrient);
{const fb=$('#fsBtn'),can=!!(document.documentElement.requestFullscreen&&screen.orientation&&screen.orientation.lock);fb.hidden=!can;
 fb.onclick=async()=>{try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch(e){/* il browser non permette il blocco: resta la richiesta di ruotare */fb.hidden=true}}}
export function setPause(on){on=!!on&&G.state==='play';if(!on&&VERTICALE.matches&&G.state==='play')return;if(on===!!G.paused)return;G.paused=on;$('#pause').classList.toggle('on',on);
  if(on){G.pArm=false;G.pFist=0;$('#ptxt').textContent=G.input==='hand'?'Il gioco è fermo. Per riprendere chiudi il pugno per un secondo, oppure tocca Riprendi.':'Il gioco è fermo. Riprendi quando sei pronto (Esc o P).'}
  else if(G.state==='play'){G.resumeT=1.1;banner('Pronti…','',1)}}
export function pauseTick(dt){if(G.input!=='hand'||VERTICALE.matches)return;const seen=performance.now()/1000-H.last<.4,fist=seen&&H.stable==='fist';
  if(!fist)G.pArm=true;G.pFist=fist&&G.pArm?G.pFist+dt:0;$('#pcam').textContent=camRestarting?'Riavvio la webcam…':seen?(fist&&G.pArm?'Riprendo…':'Mano vista'):'Mano non vista';
  if(G.pFist>1)setPause(false)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='play')setPause(true)}else{camOK=performance.now();if(video.srcObject&&video.paused)video.play().catch(()=>{})}});
/* ---- Webcam: si accorge se il video si blocca e lo riavvia ---- */
export let camOK=0,camRestarting=false,camErr=0,landMake=null,landRebuilding=false,camFrames=0,camSeen=0;
// conta i fotogrammi veri consegnati dalla fotocamera (più affidabile di currentTime, che avanza anche se il flusso è congelato)
export const RVFC='requestVideoFrameCallback' in HTMLVideoElement.prototype;
if(RVFC){const onF=()=>{camFrames++;camOK=performance.now();video.requestVideoFrameCallback(onF)};video.requestVideoFrameCallback(onF)}
export let camTick=0,camMiss=0,camLastF=0,lmTs=0;
export function camWatch(){if(G.input!=='hand'||!video.srcObject||document.hidden||camRestarting)return;const t=performance.now();
  // se il gioco stesso si è bloccato (caricamenti, cambio scheda) non è colpa della webcam: concedi tempo
  if(t-camTick>400){camOK=Math.max(camOK,t-300);camMiss=0}camTick=t;
  if(camFrames!==camLastF||!RVFC&&video.currentTime!==lastVT){camLastF=camFrames;camMiss=0}else camMiss++;
  const stale=t-camOK;
  if(stale>700&&video.paused)video.play().catch(()=>{});
  const tr=video.srcObject.getVideoTracks()[0];if((stale>2500&&camMiss>40)||!tr||tr.readyState==='ended')restartCam()}
export function camAge(){return performance.now()-camOK}
export async function restartCam(){if(camRestarting)return;camRestarting=true;if(G.state==='play')hint('Riavvio la webcam…');
  try{const old=video.srcObject;if(old)old.getTracks().forEach(t=>t.stop());
    const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
    st.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>restartCam()));video.srcObject=st;await video.play();lastVT=-1;G.camRestarts=(G.camRestarts||0)+1;if(G.state==='play')hint('')}
  catch(e){console.warn('Webcam non riavviata',e);if(G.state==='play')hint('Webcam non disponibile: controlla i permessi o tocca Pausa → Menu')}
  camOK=performance.now();camRestarting=false}
export async function rebuildLandmarker(){if(!landMake||landRebuilding)return;landRebuilding=true;try{const l=await landMake();if(l){try{landmarker&&landmarker.close&&landmarker.close()}catch(e){}landmarker=l;lmTs=0}}catch(e){console.warn(e)}camErr=0;landRebuilding=false}
export function detect(){
  if(!landmarker||video.readyState<2)return;if(RVFC){if(camFrames===camSeen)return;camSeen=camFrames}else{if(video.currentTime===lastVT)return;lastVT=video.currentTime;camOK=performance.now()}
  let res=null;const ts=lmTs=Math.max(lmTs+1,performance.now());try{res=landmarker.detectForVideo(video,ts);camErr=0}catch(e){if(++camErr>30)rebuildLandmarker();return}
  processHands(res);drawPreview(res)}
export async function startHand(){
  sfx.init();$('#err').textContent='';
  const L=$('#loading'),lt=$('#ltxt'),lb=$('#lbar'),ls=$('#lsub');L.classList.add('on');lt.textContent='Avvio la webcam…';lb.style.width='5%';ls.textContent='';
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Object.assign(new Error('nomedia'),{name:'NoMedia'});
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
    stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>restartCam()));video.srcObject=stream;await video.play();camOK=performance.now();
    lt.textContent='Carico il riconoscimento della mano…';lb.style.width='15%';
    const vision=await import(MP+'/vision_bundle.mjs');
    const files=await vision.FilesetResolver.forVisionTasks(MP+'/wasm');lb.style.width='30%';
    lt.textContent='Scarico il modello della mano…';
    const r=await fetch(MODEL);const total=+r.headers.get('content-length')||7800000;const rd=r.body.getReader();const chunks=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;chunks.push(value);got+=value.length;lb.style.width=(30+60*Math.min(1,got/total))+'%';ls.textContent=`${(got/1048576).toFixed(1)} di ${(total/1048576).toFixed(1)} MB`}
    const buf=new Uint8Array(got);let o=0;for(const c of chunks){buf.set(c,o);o+=c.length}
    lt.textContent='Preparo il tracciamento…';lb.style.width='95%';
    const opts=d=>({baseOptions:{modelAssetBuffer:buf,delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minHandPresenceConfidence:.5,minTrackingConfidence:.5});
    landMake=async()=>{try{return await vision.HandLandmarker.createFromOptions(files,opts('GPU'))}catch(e){return await vision.HandLandmarker.createFromOptions(files,opts('CPU'))}};
    landmarker=await landMake();
    lb.style.width='100%';L.classList.remove('on');$('#start').classList.remove('on');$('#cam').classList.add('on');
    G.input='hand';camOK=performance.now();
    if(!CAL){Calib.start(msg=>{goMenu();banner(msg,'Chiudi il pugno per accendere la lama',3)})}
    else{goMenu();banner('Mostra la mano','Chiudi il pugno per accendere la lama',3.5)}
  }catch(e){
    L.classList.remove('on');console.warn(e);
    const blocked=e&&(e.name==='NotAllowedError'||e.name==='SecurityError'||e.name==='NoMedia');
    $('#err').textContent=blocked?(location.protocol==='https:'||location.hostname==='localhost'?'La webcam è bloccata in questa pagina. Se stai guardando l\'anteprima dentro Claude, apri il gioco dal suo indirizzo web e consenti la fotocamera. Intanto puoi giocare con mouse o touch.':'La fotocamera funziona solo da un indirizzo https: aprendo il file scaricato (soprattutto sul telefono) il browser la blocca. Apri il gioco dal suo indirizzo web. Intanto puoi giocare con mouse o touch.')
      :e&&e.name==='NotFoundError'?'Nessuna webcam trovata. Puoi giocare con mouse o touch.'
      :'Non sono riuscito ad avviare il riconoscimento della mano ('+(e&&e.message||e)+'). Controlla la connessione e riprova, oppure gioca con mouse o touch.'}
}


