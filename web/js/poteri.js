// Poteri: spinta della Forza, presa della Forza, doppia lama.
import * as THREE from 'three';
import {sfx} from './audio.js';
import {bolts} from './colpi.js';
import {flashLight,shockwave,sparks} from './effetti.js';
import {banner,pop} from './hud.js';
import {ptr} from './input-mouse.js';
import {F} from './mano.js';
import {G,camera,isTouch,scene} from './motore.js';
import {store} from './salvataggi.js';
import {Saber,curD,curP,saber} from './spada.js';
import {$,V,_a,_b,clamp,lerp,rand} from './util.js';

/* ================= FORCE ================= */
export const FORCE_COST=55;
export function forcePush(origin){if(G.paused||G.resumeT>0)return;
  if(G.state!=='play')return;
  if(G.force<FORCE_COST){pop('Forza insufficiente','#9db0d6');return}
  G.force-=FORCE_COST;sfx.force();G.shake=Math.max(G.shake,.45);
  const o=origin||V(0,1.3,-.6);shockwave(o,0x9fd0ff);sparks.emit(o,50,0xbfe0ff,6,.6,V(0,0,-1),.7);flashLight(o,0x9fd0ff,25);
  for(const b of bolts){if(b.alive&&b.owner==='enemy'&&b.pos.z>-9){b.owner='player';b.gm.color.set(0x9fd0ff).multiplyScalar(3);b.vel.set(rand(-.3,.3),rand(.05,.4),-1).normalize().multiplyScalar(b.speed*1.3);if(b.src&&b.src.alive&&!b.src.noReturn)b.vel.copy(b.src.aimPoint().clone().sub(b.pos).normalize().multiplyScalar(b.speed*1.3))}}
  if(G.mode&&G.mode.onForce)G.mode.onForce(o);
  G.stats.forza=(G.stats.forza||0)+1}

/* ================= FORCE GRIP ================= */
export const GRIP_START=15,GRIP_DRAIN=16,_h=V();
export const gripRing=new THREE.Mesh(new THREE.TorusGeometry(.5,.016,8,48),new THREE.MeshBasicMaterial({color:new THREE.Color(.75,.55,1).multiplyScalar(2.2),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));gripRing.renderOrder=3;scene.add(gripRing);
export const Grip={held:null,aim:null,src:'hand',anchor:V(0,1.3,-2.45),noPushUntil:0,
  list(){const m=G.mode;return G.state==='play'&&m&&m.gripTargets?m.gripTargets().filter(t=>t.alive):[]},
  pick(nx,ny){let best=null,bd=9;for(const t of this.list()){const v=_a.copy(t.pos()).project(camera);if(v.z>1)continue;const d=Math.hypot(v.x-nx,v.y-ny);if(d<bd){bd=d;best=t}}return best},
  setAnchor(hp){this.anchor.set(clamp(hp.x*1.7,-1.8,1.8),clamp(1.25+(hp.y-1.2)*1.3,.7,2.2),-2.45)},
  start(nx,ny,hp){if(this.held||G.state!=='play')return false;const t=this.pick(nx,ny);if(!t)return false;
    if(G.force<GRIP_START){pop('Forza insufficiente','#9db0d6');return false}
    G.force-=GRIP_START;if(hp)this.setAnchor(hp);sfx.tone('sine',140,70,.6,.09);sfx.tone('triangle',420,300,.3,.04);
    G.stats.prese=(G.stats.prese||0)+1;const keep=t.grab(this.anchor);if(keep){this.held=t;pop('Presa!','#d6c2ff')}this.aim=null;return true},
  release(thr){const t=this.held;if(!t)return;this.held=null;t.release(thr);this.noPushUntil=performance.now()/1000+.8;if(thr){sfx.force();G.shake=Math.max(G.shake,.25)}},
  reset(){if(this.held){try{this.held.release(false)}catch(e){}}this.held=null;this.aim=null},
  update(dt){const t=this.held;
    if(t){if(!t.alive||G.state!=='play'){this.held=null;this.noPushUntil=performance.now()/1000+.8}
      else if(this.src==='hand'&&performance.now()/1000-F.last>.5)this.release(false);
      else{G.force-=GRIP_DRAIN*dt;if(G.force<=0){G.force=0;pop('Forza esaurita','#9db0d6');this.release(false)}else{if(this.src==='key')this.anchor.set(clamp(ptr.x*1.5,-1.6,1.6),1.4,-2.45);t.hold(this.anchor,dt)}}}
    const sh=this.held||this.aim,m=gripRing.material;
    if(sh&&sh.alive){gripRing.position.copy(sh.pos());gripRing.quaternion.copy(camera.quaternion);m.opacity=lerp(m.opacity,this.held?.85:.4,.3);gripRing.scale.setScalar((sh.r||1)*((this.held?1:1.2)+Math.sin(G.time*10)*.05))}
    else m.opacity=lerp(m.opacity,0,.3);gripRing.visible=m.opacity>.02}};
export function keyGrip(down){if(G.paused)return;if(G.input!=='mouse'&&G.input!=='hand')return;
  if(down){Grip.src='key';const v=_b.copy(saber.tip).project(camera);if(!Grip.start(v.x,v.y,null)&&G.state==='play'&&!Grip.list().length)pop('Nessun bersaglio','#9db0d6')}else if(Grip.src==='key')Grip.release(true)}
/* ================= DUAL BLADE ================= */
export const saber2=new Saber(G.color,false);scene.add(saber2.group);
export const c2P=V(0,1.1,-.75),c2D=V(0,1,0);
export const Dual={unlocked:!!store.get('dual',false),meter:0,ready:false,on:false,t:0,tp:V(-.3,1.1,-.75),td:V(0,1,0),seen:-9,
  add(n){if(!this.unlocked||this.on||G.state!=='play')return;this.meter=Math.min(100,this.meter+n);
    if(this.meter>=100&&!this.ready){this.ready=true;sfx.tone('sine',600,1200,.4,.08);banner('Doppia lama pronta',G.input==='hand'?'Chiudi a pugno anche la mano libera':'Premi E'+(isTouch?' o il pulsante':''),2.4,'#ffd23a');if(isTouch&&G.input==='mouse')$('#dualBtn').style.display='block'}},
  activate(){if(!this.ready||this.on||G.state!=='play')return;this.ready=false;this.on=true;this.t=15;saber2.on=true;saber2.first=true;sfx.ignite();banner('Doppia lama','15 secondi',1.2,'#ffd23a');$('#dualBtn').style.display='none';G.stats.doppia=(G.stats.doppia||0)+1;Grip.reset()},
  reset(){this.meter=0;this.ready=false;this.on=false;this.t=0;saber2.on=false;$('#dualBtn').style.display='none'},
  update(dt){if(this.on){this.t-=dt;this.meter=Math.max(0,this.t/15*100);if(this.t<=0||G.state!=='play'){this.on=false;saber2.on=false;if(G.state==='play'){sfx.retract();pop('Doppia lama esaurita','#ffd23a')}}}
    if(G.input==='mouse'){this.tp.set(-curP.x,curP.y,curP.z);this.td.set(-curD.x,curD.y,curD.z)}
    else if(this.on)saber2.on=performance.now()/1000-this.seen<.35;
    const k=1-Math.exp(-dt*(G.input==='hand'?20:26));c2P.lerp(this.tp,k);c2D.lerp(this.td,k).normalize();saber2.pose(c2P,c2D);saber2.update(dt)}};
export function blades(){return saber2.ign>.6?[saber,saber2]:[saber]}
export function updDualNote(){$('#dualNote').textContent=Dual.unlocked?'Doppia lama sbloccata: riempi la barra Concentrazione con parate e abbattimenti, poi chiudi a pugno anche la mano libera (E con il mouse).':'Doppia lama: si sblocca sconfiggendo il Cavaliere Cremisi.'}
updDualNote();

