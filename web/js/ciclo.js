// Ciclo di gioco: a ogni fotogramma legge l'input, muove la lama, aggiorna modalità, effetti e camera.
// È il punto d'ingresso: importandolo si carica tutto il gioco. window.__LS serve ai test.
import * as THREE from 'three';
import {Training} from './addestramento.js';
import {updAtmos,updEnv} from './arene.js';
import {sfx} from './audio.js';
import {bolts,updBolts} from './colpi.js';
import {Duel,Vhaar,diff,livello} from './duello.js';
import {flashes,sparks,updDebris,updWaves} from './effetti.js';
import {chooseStart,goMenu,setEnv,startMode} from './flusso.js';
import {hint,updHud} from './hud.js';
import {mouseTarget,ptr} from './input-mouse.js';
import {Calib,F,H,TH,VERTICALE,analyze,freeState,updFree,camAge,camWatch,detect,landmarker,pauseTick,processHands,restartCam,setPause,video} from './mano.js';
import {updPanels} from './menu.js';
import {G,camera,composer,scene,regia} from './motore.js';
import {makeDroid,makeDrone,makeKnight,makeRoller,makeWheel} from './nemici.js';
import {Waves} from './ondate.js';
import {Dual,Grip} from './poteri.js';
import {CP} from './salvataggi.js';
import {curD,curP,saber,tgtD,tgtP,trail} from './spada.js';
import {_a,clamp,rand} from './util.js';
/* ================= LOOP ================= */
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;G.time+=dt;
  // pausa: il mondo di gioco si ferma (gd=0), lama e webcam continuano a rispondere
  let gd=dt;if(G.paused){gd=0;pauseTick(dt)}else if(G.resumeT>0){G.resumeT-=dt;gd=0}
  detect();camWatch();
  // input → saber target
  if(G.input==='hand'){tgtP.copy(H.tp);tgtD.copy(H.td);saber.on=(G.state==='menu'||G.state==='play'||G.state==='result')&&H.stable==='fist'&&performance.now()/1000-H.last<.4}
  else{mouseTarget(dt,tgtP,tgtD);saber.on=G.state==='menu'||G.state==='play'||G.state==='result'}
  if(G.state==='dying')saber.on=false;
  if(G.input==='hand'&&G.state==='play'&&!G.paused){const lost=performance.now()/1000-H.last>.6;if(lost!==G.lostShown){G.lostShown=lost;hint(lost?'Mano non vista: rientra nell\'inquadratura della webcam':'')}}
  const k=1-Math.exp(-dt*(G.input==='hand'?20:26));curP.lerp(tgtP,k);curD.lerp(tgtD,k).normalize();
  saber.pose(curP,curD);const was=saber.ign;saber.update(dt);
  if(saber.on&&was===0)sfx.ignite();if(!saber.on&&was>.99)sfx.retract();
  sfx.setHum(sfx.hum,saber.ign,saber.tipSpeed);
  const jump=saber.tip.distanceTo(saber.pTip)>.45;const ts=jump?0:clamp((saber.tipSpeed-.8)/4,0,1)*saber.ign;trail.push(_a.copy(saber.base).lerp(saber.tip,.35),saber.tip,ts);
  if(saber.tipSpeed>5.5&&saber.ign>.9&&G.time-(G.lastSw||0)>.35){G.lastSw=G.time;sfx.swing()}
  // game
  G.swingCd-=gd;
  G.hitStop=Math.max(0,(G.hitStop||0)-gd);G.slowT=Math.max(0,(G.slowT||0)-gd);const gdt=G.hitStop>0?0:gd*(G.slowT>0?.35:1);
  for(let i=G.timers.length-1;i>=0;i--){const t=G.timers[i];t.t-=gd;if(t.t<=0){G.timers.splice(i,1);t.fn()}}
  if(G.state==='play'){G.force=Math.min(100,G.force+gd*14);if(G.mode&&gd>0)G.mode.update(gdt)}
  else if((G.state==='dying'||G.state==='result')&&G.mode&&G.mode.boss&&G.mode.k){G.mode.update(gdt)}
  if(gd>0){Grip.update(gd);Dual.update(gd)}
  if(gd>0)updBolts(gdt);sparks.update(gdt);updDebris(gd);updWaves(gd);updPanels(dt);updAtmos(dt);
  for(const l of flashes)l.intensity*=Math.exp(-dt*9);
  // world anim
  updEnv(dt);
  // camera
  if(G.state==='dying'){G.dead+=dt}
  const dk=clamp(G.dead/1.6,0,1);
  G.shake=Math.max(0,G.shake-dt*1.6);const sh=G.shake*G.shake*.06;
  camera.position.set(rand(-1,1)*sh,1.6-dk*1.1+rand(-1,1)*sh,dk*.3);
  camera.rotation.set(-dk*.35+Math.sin(G.time*.4)*.004,Math.sin(G.time*.3)*.006,dk*.5);
  regia(G.mode?.boss && G.mode.k?G.mode:null,G.env,gdt);
  // Durante la carrellata la camera passa accanto all'elsa del giocatore.
  const primoPiano=G.mode?.state==='intro'&&camera.zoom>1.12;
  saber.group.visible=trail.mesh.visible=!primoPiano;
  document.getElementById('hud').style.opacity=primoPiano?'0':'';
  G.mode?.musica?.update(gd);
  updHud(dt);
  composer.render();
  requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.__LS={livelloDuello:key=>livello(key),diffDuello:diff,analyze,freeState,updFree,VERTICALE,camAge,lmRef:()=>landmarker,CP,setPause,restartCam,video,chooseStart,THREE,makeDrone,makeDroid,makeWheel,makeRoller,makeKnight,scene,camera,Grip,Dual,Calib,F,TH:()=>TH,setEnv,G,H,saber,processHands,ptr,startMode,goMenu,Duel,Vhaar,Waves,Training,bolts};
