// Modalità Ondate (droidi, monoruote, sfere).
import {sfx} from './audio.js';
import {fireBolt} from './colpi.js';
import {shatter,sparks} from './effetti.js';
import {endMode} from './flusso.js';
import {addScore,banner,hurt} from './hud.js';
import {G,scene} from './motore.js';
import {makeDroid,makeRoller,makeWheel} from './nemici.js';
import {Dual,_h,blades} from './poteri.js';
import {CP} from './salvataggi.js';

import {$,C1,C2,V,_a,_b,_g,clamp,lerp,lerpAng,pointSeg,rand,segSeg} from './util.js';

/* ================= MODE: WAVES ================= */
export const Waves={name:'Ondate',key:'waves',
  start(from=1){this.wave=from-1;this.en=[];this.q=[];this.gap=0;this.next=1;this.clear=false},
  newWave(){this.wave++;if(this.wave>6){endMode(true);return}CP.set('waves',this.wave);
    banner(`Ondata ${this.wave} di 6`,this.wave===1?'Respingi i colpi verso i droidi, taglia le sfere che si avvicinano':this.wave===2?'Arrivano i droidi su monoruota':this.wave===6?'Ultima ondata':'',2.4,'');
    const n=1+this.wave,r=this.wave>=2?Math.floor(this.wave/2)+(this.wave>=4?1:0):0,nw=this.wave>=2?Math.min(n-1,Math.ceil(this.wave/2)):0;let t=1.2;
    const types=[];for(let i=0;i<n;i++)types.push(i<nw?'wheel':'droid');types.sort(()=>Math.random()-.5);
    for(const ty of types){this.q.push({type:ty,t});t+=rand(.8,2.2)}
    for(let i=0;i<r;i++)this.q.push({type:'roller',t:rand(3,t+2)});this.q.sort((a,b)=>a.t-b.t);this.wt=0},
  spawn(type){const x=rand(-6,6),z=rand(-27,-22);
    if(type==='droid'){const d=makeDroid();d.g.position.set(x,0,z);scene.add(d.g);
      const e={type,m:d,alive:true,state:'walk',tgt:V(rand(-3.6,3.6),0,rand(-7.5,-4.2)),fire:rand(1.5,3),tele:false,st:0,ph:rand(0,6),kv:V(),fall:0};
      e.aimPoint=()=>d.g.localToWorld(V(0,1.3,0));e.boltHit=b=>pointSeg(_g.copy(d.g.position).setY(1.25),b.prev,b.pos)<.36||pointSeg(e.aimPoint(),b.prev,b.pos)<.25;
      e.onBolt=()=>this.kill(e,'Abbattuto!');this.en.push(e)}
    else if(type==='wheel'){const w=makeWheel();w.g.position.set(x,0,z-4);scene.add(w.g);
      const e={type,m:w,alive:true,state:'roll',tgt:this.wheelSpot(),fire:0,tele:false,st:0,kv:V(),shots:0,v:0,tilt:0};
      e.aimPoint=()=>w.g.localToWorld(V(0,w.R+.35,0));e.boltHit=b=>pointSeg(_g.copy(w.g.position).setY(w.R+.1),b.prev,b.pos)<.5||pointSeg(e.aimPoint(),b.prev,b.pos)<.25;
      e.onBolt=()=>this.kill(e,'Monoruota abbattuto!');this.en.push(e);sfx.tone('sawtooth',70,140,.5,.06)}
    else{const r=makeRoller();r.g.position.set(x*.6,.36,z);scene.add(r.g);
      const e={type,m:r,alive:true,state:'roll',st:0,noReturn:true,kv:V()};e.aimPoint=()=>r.g.position;e.boltHit=b=>pointSeg(r.g.position,b.prev,b.pos)<.4;e.onBolt=()=>this.kill(e,'Distrutta!');this.en.push(e)}},
  wheelSpot(){return V(rand(-3.4,3.4),0,rand(-7,-4.6))},
  gripTargets(){return this.en.filter(e=>e.alive&&e.state!=='thrown').map(e=>e.gt||(e.gt=this.mkGrip(e)))},
  mkGrip(e){const yo=e.type==='droid'?1.0:e.type==='wheel'?.65:0;return{get alive(){return e.alive&&e.state!=='thrown'},r:e.type==='roller'?.7:1.15,
    pos:()=>_h.copy(e.m.g.position).setY(e.m.g.position.y+yo),
    grab(){e.state='held';e.tele=false;if(e.m.mg)e.m.mg.material.opacity=0;return true},
    hold(a,dt){const p=e.m.g.position,k=1-Math.exp(-dt*5);p.x=lerp(p.x,a.x,k);p.y=lerp(p.y,a.y-yo,k);p.z=lerp(p.z,a.z,k);e.m.g.rotation.z=Math.sin(G.time*9)*.12;e.m.g.rotation.x=Math.sin(G.time*7)*.1;if(e.type==='roller')e.m.inner.rotation.y+=dt*6},
    release(thr){if(!e.alive)return;e.m.g.rotation.x=0;e.m.g.rotation.z=0;if(thr){e.state='thrown';e.tt=0;e.tv=V(rand(-3,3),5,-9)}else{e.state='drop';e.vy=0}}}},
  kill(e,txt){if(!e.alive)return;e.alive=false;Dual.add(10);const p=e.m.g.position.clone().setY(e.type==='droid'?1.1:e.type==='wheel'?.8:.36);shatter(e.m.g,p,e.type==='droid'?0xffa050:0xff4030);
    addScore(e.type==='droid'?100:e.type==='wheel'?140:120,txt,'#ffd27a');G.stats.abbattuti=(G.stats.abbattuti||0)+1},
  targets(){return this.en},
  onForce(o){for(const e of this.en){if(!e.alive)continue;const p=e.m.g.position,d=Math.hypot(p.x,p.z);
    if(d<(e.type==='roller'?6.5:4.5)){this.kill(e,'Spinta!');continue}
    if(d<12){e.kv.set(p.x/d,0,p.z/d).multiplyScalar((12-d)*1.4);if(e.type==='droid'||e.type==='wheel'){e.state='stun';e.st=e.type==='wheel'?1.6:2.2;e.tele=false;e.m.mg.material.opacity=0}}}},
  update(dt){
    this.wt+=dt;this.gap-=dt;
    while(this.q.length&&this.q[0].t<=this.wt)this.spawn(this.q.shift().type);
    const f=1-.07*(this.wave-1);
    for(const e of this.en){if(!e.alive)continue;const g=e.m.g,p=g.position;
      p.addScaledVector(e.kv,dt);e.kv.multiplyScalar(Math.max(0,1-dt*4));
      if(e.state==='held'){}
      else if(e.state==='thrown'){e.tt+=dt;e.tv.y-=9.8*dt;p.addScaledVector(e.tv,dt);g.rotation.x+=dt*9;g.rotation.z+=dt*5;if(e.tt>.6||p.y<-.3)this.kill(e,'Scagliato!');continue}
      else if(e.state==='drop'){const gy=e.type==='roller'?.36:0;e.vy-=9.8*dt;p.y+=e.vy*dt;if(p.y<=gy){p.y=gy;sparks.emit(p.clone().setY(gy+.1),20,0xffb070,2.5,.4);sfx.clash();
          if(e.type==='roller')e.state='roll';else{e.state='stun';e.st=1.4;if(e.type==='wheel')e.tgt=this.wheelSpot()}}}
      else if(e.type==='droid'){const m=e.m;
        if(e.state==='walk'){_a.subVectors(e.tgt,p).setY(0);const l=_a.length();e.ph+=dt*7;
          if(l<.2){e.state='aim';e.fire=rand(.6,2)}else p.addScaledVector(_a.normalize(),Math.min(l,1.7*dt));
          const s=Math.sin(e.ph);m.hips[0].rotation.x=s*.5;m.hips[1].rotation.x=-s*.5;m.knees[0].rotation.x=Math.max(0,-s)*.8;m.knees[1].rotation.x=Math.max(0,s)*.8;m.body.position.y=Math.abs(Math.cos(e.ph))*.03}
        else{m.hips[0].rotation.x*=.9;m.hips[1].rotation.x*=.9;m.knees[0].rotation.x*=.9;m.knees[1].rotation.x*=.9}
        if(e.state==='aim'){e.fire-=dt;
          if(e.fire<.6&&!e.tele){e.tele=true;sfx.beep(1100)}
          if(e.tele){const k=1-clamp(e.fire/.6,0,1);m.mg.material.opacity=k;m.visor.emissiveIntensity=2.2+k*6}
          if(e.fire<=0&&this.gap<=0){e.tele=false;m.mg.material.opacity=0;m.visor.emissiveIntensity=2.2;this.gap=Math.max(.4,.9-.08*this.wave);
            const from=m.muzzle.getWorldPosition(V()),miss=Math.random()<.15;fireBolt(from,V(miss?rand(.7,1.3)*(Math.random()<.5?-1:1):rand(-.3,.3),rand(1,1.75),0),5.8+this.wave*.4,e,{dmg:8});e.fire=rand(3.2,5)*f}
          else if(e.fire<=0)e.fire=rand(.2,.6)}
        if(e.state==='stun'){e.st-=dt;m.body.rotation.x=lerp(m.body.rotation.x,e.st>.5?-1.35:0,1-Math.exp(-dt*8));m.body.position.y=lerp(m.body.position.y,e.st>.5?.12:0,1-Math.exp(-dt*8));if(e.st<=0){e.state='aim';e.fire=rand(1,2)}}
        g.lookAt(0,0,0);
        if(p.z>-1.2&&e.alive)p.z=-1.2}
      else if(e.type==='wheel'){const m=e.m;
        if(e.state==='roll'){_a.subVectors(e.tgt,p).setY(0);const l=_a.length();e.v=lerp(e.v,l>1.2?4.6:Math.max(.6,l*3),1-Math.exp(-dt*3));
          p.addScaledVector(_a.normalize(),Math.min(l,e.v*dt));e.tilt=lerp(e.tilt,-.12,1-Math.exp(-dt*4));
          if(l<.08){e.state='aim';e.fire=rand(.5,1.2);e.shots=1+(Math.random()<.5?1:0);e.v=0;e.tilt=.22;sfx.tone('square',300,120,.12,.05)}}
        else{e.v=0;e.tilt=lerp(e.tilt,0,1-Math.exp(-dt*5))}
        m.spin.rotation.x+=e.v*dt/m.R;m.body.rotation.x=e.tilt;m.glowM.emissiveIntensity=2+Math.min(1,e.v/4)*4;
        if(e.state==='aim'){e.fire-=dt;
          if(e.fire<.55&&!e.tele){e.tele=true;sfx.beep(1250)}
          if(e.tele){const k=1-clamp(e.fire/.55,0,1);m.mg.material.opacity=k;m.visor.emissiveIntensity=2.4+k*6}
          if(e.fire<=0&&this.gap<=0){e.tele=false;m.mg.material.opacity=0;m.visor.emissiveIntensity=2.4;this.gap=Math.max(.4,.9-.08*this.wave);
            const from=m.muzzle.getWorldPosition(V()),miss=Math.random()<.15;fireBolt(from,V(miss?rand(.7,1.3)*(Math.random()<.5?-1:1):rand(-.3,.3),rand(1,1.75),0),6.2+this.wave*.4,e,{dmg:8});
            e.shots--;if(e.shots<=0){e.state='roll';e.tgt=this.wheelSpot()}else e.fire=rand(1.4,2.4)*f}
          else if(e.fire<=0)e.fire=rand(.2,.6)}
        if(e.state==='stun'){e.st-=dt;e.tilt=e.st>.4?.5:0;m.spin.rotation.x-=dt*6;if(e.st<=0){e.state='roll';e.tgt=this.wheelSpot()}}
        {const rl=e.state==='roll'&&Math.hypot(e.tgt.x-p.x,e.tgt.z-p.z)>.3,yw=rl?Math.atan2(e.tgt.x-p.x,e.tgt.z-p.z):Math.atan2(-p.x,-p.z);e.yaw=e.yaw==null?yw:lerpAng(e.yaw,yw,1-Math.exp(-dt*(rl?8:4)));g.rotation.set(0,e.yaw,0);
          m.rider.rotation.x=lerp(m.rider.rotation.x,rl?.12:-.08,1-Math.exp(-dt*5));m.rider.position.y=m.R}
        if(p.z>-1.6&&e.alive)p.z=-1.6}
      else{const m=e.m;
        if(e.state==='roll'){_a.set(p.x*.3,0,-1.45).sub(p).setY(0);const l=_a.length();const sp=3.2;p.addScaledVector(_a.normalize(),Math.min(l,sp*dt));m.inner.rotation.x+=sp*dt/.3;g.lookAt(0,.36,0);
          if(l<.1){e.state='arm';e.st=1.1;sfx.beep(900)}}
        else if(e.state==='arm'){e.st-=dt;const k=1-e.st/1.1;m.seam.emissiveIntensity=2+k*10*(.5+.5*Math.sin(G.time*(20+k*40)));m.inner.rotation.y+=dt*(4+k*20);
          if(Math.random()<dt*6)sfx.beep(900+k*900);
          if(e.st<=0){hurt(12);this.kill(e,'');G.score=Math.max(0,G.score-120)}}}
      // saber cuts anything close
      if(e.alive&&p.z>-3.2){
        for(const sb of blades()){if(sb.ign<=.6||sb.tipSpeed<=1.2)continue;const ok=e.type==='droid'?segSeg(sb.base,sb.tip,_g.set(p.x,p.y+.7,p.z),_b.set(p.x,p.y+1.75,p.z).clone(),C1,C2)<.34:e.type==='wheel'?segSeg(sb.base,sb.tip,_g.set(p.x,p.y+.2,p.z),_b.set(p.x,p.y+1.4,p.z).clone(),C1,C2)<.5:pointSeg(p,sb.base,sb.tip)<.42;
        if(ok){sfx.cut();this.kill(e,e.state==='held'?'Preso e tagliato!':'Tagliato!');break}}}}
    this.en=this.en.filter(e=>e.alive);
    if(!this.q.length&&!this.en.length&&G.state==='play'){this.next-=dt;if(this.next<=0){this.next=2;this.newWave()}}
    $('#mstat').textContent=`Ondata ${Math.min(this.wave,6)}/6 · nemici ${this.en.length+this.q.length}`},
  cleanup(){for(const e of this.en)scene.remove(e.m.g);this.en=[];this.q=[]},
  result(win){return{title:win?'Hai respinto tutte le ondate':'Sopraffatto dai droidi',stats:[['Ondata',Math.min(this.wave,6)],['Abbattuti',G.stats.abbattuti||0],['Parati',G.stats.parati||0]]}}};

