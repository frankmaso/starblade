// Modalità Addestramento (drone).
import {sfx} from './audio.js';
import {fireBolt} from './colpi.js';
import {flashLight,sparks} from './effetti.js';
import {endMode} from './flusso.js';
import {addScore,banner} from './hud.js';
import {G,camera,scene} from './motore.js';
import {makeDrone} from './nemici.js';
import {Dual} from './poteri.js';
import {CP} from './salvataggi.js';
import {$,V,lerp,pointSeg,rand} from './util.js';

/* ================= MODE: TRAINING ================= */
export const Training={name:'Addestramento',key:'training',
  start(from=1){this.d=makeDrone();scene.add(this.d.g);this.t=(from-1)*15;this.d.g.position.set(0,3.5,-8);this.fire=5.5;this.lvl=from;this.mt=0;this.burst=0;this.tele=false;this.dur=90;this.stun=0;this.kv=V();
    const d=this.d;this.target={alive:true,noReturn:false,aimPoint:()=>d.g.position,boltHit:b=>pointSeg(d.g.position,b.prev,b.pos)<.3,onBolt:b=>this.onBolt(b)};
    const tips=G.input==='hand'?[[.2,'Chiudi il pugno','La lama si accende'],[3,'Para i colpi rossi','Metti la lama sulla loro traiettoria'],[6.5,'Mano aperta','Spinta di Forza: respinge i colpi']]
      :[[.2,'Muovi il mouse','La lama segue il puntatore. In alto diventa orizzontale'],[3,'Para i colpi rossi','Metti la lama sulla loro traiettoria'],[6.5,'Tasto destro o Spazio','Spinta di Forza: respinge i colpi']];
    for(const [t,a,b] of tips)G.timers.push({t,fn:()=>banner(a,b,2.8)})},
  targets(){return[this.target]},
  onBolt(b){const p=this.d.g.position;Dual.add(12);sparks.emit(p,40,0xffb070,4,.6);flashLight(p,0xffa060,20);sfx.clash();this.stun=1.2;this.kv.set(rand(-2,2),2,-3);addScore(150,'Centro!','#ffd27a');G.stats.centri=(G.stats.centri||0)+1;this.fire=Math.max(this.fire,1.6)},
  onForce(){this.stun=Math.max(this.stun,.8);this.kv.set(0,1,-4)},
  gripTargets(){if(!this.d)return[];const T=this;return[this.gt||(this.gt={alive:true,r:.7,pos:()=>T.d.g.position,
    grab(){T.held=true;T.tele=false;T.d.glow.material.opacity=0;T.d.eyeM.emissiveIntensity=1.5;return true},
    hold(a,dt){const p=T.d.g.position;p.lerp(a,1-Math.exp(-dt*5));T.d.g.rotation.z=Math.sin(G.time*9)*.3},
    release(thr){T.held=false;T.stun=thr?1.4:.8;T.kv.set(thr?rand(-2,2):0,thr?3:0,thr?-8:-1);T.fire=Math.max(T.fire,1.2);if(thr){addScore(80,'Scagliato!','#d6c2ff');Dual.add(8)}}})]},
  update(dt){this.t+=dt;const d=this.d,t=this.t,p=d.g.position;
    const L=Math.min(6,1+Math.floor(t/15));if(L>this.lvl){this.lvl=L;CP.set('training',L);banner('Livello '+L,L>=4?'Il drone spara raffiche doppie':'Il drone accelera',1.8,'#ffd27a');sfx.beep(1800)}
    const sp=[1,1.3,1.65,2,2.4,2.8][L-1],rt=2*Math.sqrt(sp);this.mt+=dt*sp;const mt=this.mt;
    const tx=Math.sin(mt*.37)*(1.6+L*.14)+Math.sin(mt*1.3)*(.4+L*.05),ty=1.75+Math.sin(mt*.53)*.42,tz=-3.9+Math.sin(mt*.29)*.7;
    if(this.held){}
    else if(this.stun>0){this.stun-=dt;p.addScaledVector(this.kv,dt);this.kv.multiplyScalar(1-dt*3);d.g.rotation.z+=dt*12}
    else{p.x=lerp(p.x,tx,1-Math.exp(-dt*rt));p.y=lerp(p.y,ty,1-Math.exp(-dt*rt));p.z=lerp(p.z,tz,1-Math.exp(-dt*rt));d.g.rotation.z*=.9;d.g.lookAt(camera.position)}
    if(t<.1)p.set(0,3.5,-8);
    const TW=Math.max(.36,.6-.045*L),bs=Math.min(11.5,6.3+L*.8);
    if(this.burst>0){this.burst-=dt;if(this.burst<=0&&this.stun<=0&&!this.held){const from=d.g.localToWorld(V(0,0,.2));fireBolt(from,V(rand(-.35,.35),rand(1.05,1.75),0),bs,this.target);sfx.beep(1700)}}
    if(this.stun<=0&&!this.held){this.fire-=dt;
      if(this.fire<TW&&!this.tele){this.tele=true;sfx.beep(1500)}
      if(this.tele){const k=1-Math.max(0,this.fire)/TW;d.eyeM.emissiveIntensity=2+k*14*(.6+.4*Math.sin(G.time*40));d.glow.material.opacity=k*.9}
      if(this.fire<=0){this.tele=false;d.eyeM.emissiveIntensity=1.5;d.glow.material.opacity=0;
        const from=d.g.localToWorld(V(0,0,.2)),miss=Math.random()<.12;
        const to=V(miss?rand(.7,1.2)*(Math.random()<.5?-1:1):rand(-.3,.3),rand(1.05,1.75),0);
        fireBolt(from,to,bs,this.target);this.fire=[2.3,1.9,1.55,1.25,1.02,.85][L-1]+rand(0,.45);if(L>=4&&Math.random()<.35+.12*(L-4))this.burst=.3}}
    $('#mstat').textContent=`Livello ${L} · ${Math.max(0,Math.ceil(this.dur-t))}s · parati ${G.stats.parati||0}`;
    if(t>=this.dur)endMode(true)},
  cleanup(){if(this.d)scene.remove(this.d.g);this.d=null;this.gt=null;this.held=false},
  result(win){return{title:win?'Addestramento completato':'Il drone ha vinto',stats:[['Livello',this.lvl||1],['Parati',G.stats.parati||0],['Centri sul drone',G.stats.centri||0],['Colpi subiti',G.stats.subiti||0]]}}};

