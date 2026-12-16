// Controllo con mouse e touch.
import {setPause} from './mano.js';
import {clickPanels} from './menu.js';
import {G,canvas} from './motore.js';
import {Dual,forcePush,keyGrip} from './poteri.js';
import {saber} from './spada.js';
import {$,V,clamp,lerp,smooth} from './util.js';

/* ================= INPUT: MOUSE / TOUCH ================= */
export const ptr={x:0,y:-.1,vx:0,px:0,has:false};
canvas.addEventListener('pointermove',e=>{ptr.x=e.clientX/innerWidth*2-1;ptr.y=-(e.clientY/innerHeight*2-1);ptr.has=true});
canvas.addEventListener('pointerdown',e=>{ptr.x=e.clientX/innerWidth*2-1;ptr.y=-(e.clientY/innerHeight*2-1);ptr.has=true;
  if(e.button===2){e.preventDefault();forcePush(saber.pos.clone().add(V(0,.2,-.2)));return}
  clickPanels(ptr.x,ptr.y)});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)forcePush(saber.pos.clone().add(V(0,.2,-.2)))}if((e.code==='Escape'||e.code==='KeyP')&&G.state==='play'&&!e.repeat)setPause(!G.paused);
  if(e.code==='KeyG'&&!e.repeat)keyGrip(true);if(e.code==='KeyE'&&!e.repeat&&!G.paused)Dual.activate()});
addEventListener('keyup',e=>{if(e.code==='KeyG')keyGrip(false)});
$('#gripBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();keyGrip(true)});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('#gripBtn').addEventListener(ev,e=>{e.preventDefault();keyGrip(false)});
$('#dualBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();Dual.activate()});
$('#forceBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();forcePush(saber.pos.clone().add(V(0,.2,-.2)))});
export function mouseTarget(dt,outP,outD){
  const mx=clamp(ptr.x,-1,1),my=clamp(ptr.y,-1,1);ptr.vx=lerp(ptr.vx,(mx-ptr.px)/Math.max(dt,1e-3),.3);ptr.px=mx;
  outP.set(mx*.78+.16,1.0+my*(my>0?.6:.45),-.62);
  let a=mx*.85;const hi=smooth(clamp((my-.3)/.45,0,1));a=lerp(a,(outP.x>0?-1:1)*1.4,hi);a=clamp(a-ptr.vx*.05,-1.6,1.6);
  const p=.6;outD.set(Math.sin(a)*Math.cos(p),Math.cos(a)*Math.cos(p),-Math.sin(p)).normalize()}

