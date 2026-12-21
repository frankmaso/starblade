import {PRESA} from './guanto.js';
// Modalità Duello (Cavaliere Cremisi).
import * as THREE from 'three';
import {teatro} from './teatro.js';
import {abisso} from './abisso.js';
import {partitura} from './partitura.js';
import {sfx} from './audio.js';
import {fireBolt} from './colpi.js';
import {flashLight,sparks} from './effetti.js';
import {endMode} from './flusso.js';
import {addScore,banner,bossBar,hurt,pop,showInd} from './hud.js';
import {G,scene} from './motore.js';
import {quotaVhaar} from './vhaar.js';
import {makeKnight} from './nemici.js';
import {Dual,Grip,_h,blades,updDualNote} from './poteri.js';
import {CP,store} from './salvataggi.js';
import {Saber,saber} from './spada.js';
import {$,C1,C2,V,_a,_b,_c,_d,_e,_f,_g,clamp,lerp,mkCanvas,pick,rand,segSeg,smooth,tex} from './util.js';

/* ================= MODE: DUEL ================= */
export const KN_Z=-1.5;
export const ATK={
  destra:{w:[.45,1.5,.05,.85,.35,-.4],m:[.1,1.42,.2,.05,.05,1],e:[-.4,1.35,.1,-.9,0,-.2],hit:.42,ind:'r'},
  sinistra:{w:[-.45,1.5,.05,-.85,.35,-.4],m:[-.1,1.42,.2,-.05,.05,1],e:[.4,1.35,.1,.9,0,-.2],hit:.42,ind:'l'},
  alto:{w:[.12,1.95,-.05,.1,.75,-.65],m:[.08,1.72,.15,0,-.08,1],e:[.05,1.1,.25,0,-.8,.6],hit:.55,win:.1,ind:'t',needH:true},
  affondo:{w:[.18,1.32,-.38,0,.08,1],m:[.12,1.38,.05,0,.04,1],e:[.08,1.42,.38,0,.02,1],hit:.6,win:.1,ind:'c'},
  basso:{w:[-.45,.92,.05,-.8,-.3,-.4],m:[-.05,1.05,.2,0,.15,1],e:[.42,1.42,.08,.8,.55,-.2],hit:.42,ind:'b'},
  // dal livello 2: fendenti in diagonale, dall'alto di lato verso il basso dall'altra parte
  'diag-destra':{w:[.42,1.88,0,.7,.6,-.4],m:[.1,1.5,.2,.02,-.05,1],e:[-.38,1.0,.15,-.7,-.6,-.2],hit:.45,ind:'r'},
  'diag-sinistra':{w:[-.42,1.88,0,-.7,.6,-.4],m:[-.1,1.5,.2,-.02,-.05,1],e:[.38,1.0,.15,.7,-.6,-.2],hit:.45,ind:'l'}};
// Livelli del Cavaliere: ogni vittoria lo fa tornare più forte (salvato nel browser). Il livello 1 è il duello di base.
export const LIV_MAX=8;
export function livello(key='duel'){return Math.max(1,store.get(key+'Lv',1)|0)}
export function diff(L){const d=Math.min(Math.max(1,L),LIV_MAX)-1;return{
  tempo:1-.065*d,        // caricamento dei colpi e pause tra un attacco e l'altro
  colpo:1-.045*d,        // durata del fendente
  apertura:1-.05*d,      // quanto resta scoperto dopo una parata
  hp:8+Math.min(d,4),danno:1+.08*d,catena:(d>=2)+(d>=5),rischio:.04*d,
  passo:Math.min(1,d/3)*.28,sfere:Math.floor(d/2),veloc:1+.05*d,
  diagonali:L>=2,ritardati:L>=3,doppieFinte:L>=4,segnaleTardi:L>=5}}
export const NOVITA={2:'Nuovo: fendenti in diagonale',3:'Nuovo: colpi ritardati, poi velocissimi',4:'Nuovo: doppie finte',5:'Nuovo: la freccia appare all\'ultimo'};
// Le due traiettorie speculari si incontrano davanti al giocatore.
const INCROCIO={w:[.38,1.58,.08,.51,.75,.22],m:[.11,1.43,.22,-.19,.02,.99],
  e:[-.14,1.23,.23,-.83,-.44,.2],hit:.5,win:.08,ind:'c'};
export const GUARD=[.24,1.12,.16,-.18,.95,.25],OPEN=[.5,.95,-.12,.65,-.45,-.45];
const GUARDIA_BASSA=[.39,1.11,.36,.78,-.46,.36];
export function poseAt(a,u,oh,od){let A,B,s;if(u<.5){A=a.w;B=a.m;s=smooth(u/.5)}else{A=a.m;B=a.e;s=smooth((u-.5)/.5)}
  oh.set(lerp(A[0],B[0],s),lerp(A[1],B[1],s),lerp(A[2],B[2],s));od.set(lerp(A[3],B[3],s),lerp(A[4],B[4],s),lerp(A[5],B[5],s)).normalize()}
/* articulated knight: skeleton of groups + IK limbs, all in the knight's local space (faces +z) */

export const Duel={name:'Duello',key:'duel',boss:'Cavaliere Cremisi',
  start(from=1){this.quota=0;this.lato=1;this.pz=null;
    const k=makeKnight(this.vhaar);this.k=k;scene.add(k.g);this.root=V(0,0,-11);k.g.position.copy(this.root);
    {const c=mkCanvas(64,64),x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
     const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.renderOrder=1;scene.add(sh);this.shadow=sh;
     const gl=new THREE.Mesh(new THREE.RingGeometry(.15,.5,32),new THREE.MeshBasicMaterial({color:0xff3020,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));gl.rotation.x=-Math.PI/2;scene.add(gl);this.lev=gl}
    if(this.vhaar){
      this.seconda=new Saber('#ab36ff',false,.94);scene.add(this.seconda.group);
      this.seconda.on=false
    }
    this.sab=new Saber(this.vhaar?'#bb43ff':'#ff2418',true,this.vhaar?.94:1.15);scene.add(this.sab.group);this.sab.on=false;
    this.musica=partitura(this);
    if(this.vhaar)this.k.orb.material.color.setRGB(1,.21,3);
    this.magia=this.vhaar?abisso(this):null;
    this.rinculo=0;this.serie=0;this.incrocio=false;this.tempo=0;
    this.hand=V(...GUARD.slice(0,3));this.dir=V(...GUARD.slice(3)).normalize();this.lh=V(-.3,1.0,.1);
    this.L=livello(this.key);this.D=diff(this.L);this.max=this.D.hp;this.hp=this.max;this.t2=Math.ceil(this.max*.62);this.t3=Math.ceil(this.max*.25);this.sx=0;this.state='intro';this.st=0;this.u=0;this.atk=null;this.p2=false;this.p3=false;this.rhits=0;this.combo=0;
    this.plan=[];this.chainN=0;this.chainBlocked=0;this.bonusHits=0;this.gh=0;this.ghT=0;this.openT=0;this.sp='slow';this.feintK=null;
    this.alive=true;this.noReturn=false;
    if(from>=2){this.p2=true;this.hp=this.t2;if(from>=3){this.p3=true;this.hp=this.t3}this.k.wear(1-this.hp/this.max)}
    this.scena=teatro(this);
    bossBar(this.hp,this.max);
    if(!this.vhaar&&this.L===1){
    G.timers.push({t:3.4,fn:()=>banner('Attacco dall\'alto',G.input==='hand'?'Ruota il polso: lama orizzontale sopra la testa':'Porta il mouse in alto: la lama diventa orizzontale',2.6)});
    G.timers.push({t:6.6,fn:()=>banner('Parata decisa','Vai incontro al colpo con la lama: lo sbilanci e puoi colpirlo due volte',3,'#9fe6ff')});
    G.timers.push({t:10.4,fn:()=>banner('Frecce gialle','Colpi rapidi, finte e raffiche: tieniti pronto',2.6,'#ffd27a')})}
    banner(this.scena.nome,this.vhaar?'«Senti? Anche il buio ride di te.»':'«La tua lama finirà in cenere.»',3.3,this.vhaar?'#e1c0ff':'#ffb398');
    G.timers.push({t:3.38,fn:()=>{
      if(this.vhaar)banner('Vhaar · Livello '+this.L,'Lame incrociate? Para al centro.',2.4,'#e1c0ff');
      else if(this.L>1)banner('Cavaliere Cremisi · Livello '+this.L,NOVITA[this.L]||'Più veloce e più forte',2.4,'#ffb0a6')
    }});
    this.altezza=()=>this.vhaar?this.k.g.position.y+.77:1.4;
    this.aimPoint=()=>V(this.root.x,this.altezza(),this.root.z);
    this.boltHit=b=>segSeg(b.prev,b.pos,_g.set(this.root.x,this.vhaar?this.altezza()-.26:.9,this.root.z),_c.set(this.root.x,this.vhaar?this.altezza()+.2:1.75,this.root.z).clone(),C1,C2)<.4;
    this.onBolt=b=>{const p=C2.clone();if(['ranged','retreat','advance'].includes(this.state)&&this.rhits<2){this.rhits++;this.damage(p,'Colpito di rimbalzo!')}
      else{sparks.emit(p,20,0xff5030,3,.4);sfx.deflect()}}},
  phase(){return this.p3?3:this.p2?2:1},
  gripTargets(){const D=this;if(!this.k||!this.alive)return[];return[this.gt||(this.gt={get alive(){return D.alive&&!!D.k&&!['intro','scatto','dead','hit','advance'].includes(D.state)},r:1.25,pos:()=>_h.set(D.root.x,1.3+D.root.y,D.root.z),
    grab(){if(['ranged','retreat'].includes(D.state)){D.state='advance';D.yank=true;D.shots=0;D.k.orb.material.opacity=0;pop('Trascinato!','#d6c2ff');sfx.force();addScore(80,null)}
      else if(['windup','recoil'].includes(D.state)){D.plan=[];D.state='stagger';D.st=.3;showInd(null);pop('Strattonato!','#d6c2ff');addScore(60,null)}
      else{D.root.z-=.25;pop('Resiste alla presa','#ffb0a6')}return false},hold(){},release(){}})]},
  targets(){return[this]},
  damage(p,txt){Dual.add(12);const ctr=this.state==='stagger'||this.openT<.45;if(ctr&&this.hp>1){txt='Contrattacco!';addScore(150,null);G.slowT=Math.max(G.slowT||0,.22)}G.hitStop=.06;this.hp--;bossBar(this.hp,this.max);this.k.wear(1-this.hp/this.max);sparks.emit(p,60,0xff7a30,4.5,.8);sparks.emit(p,20,0xffffff,3,.4);flashLight(p,0xff6020,30);sfx.hit();G.shake=Math.max(G.shake,.35);
    addScore(250,txt,'#ffd27a');G.stats.colpi=(G.stats.colpi||0)+1;
    if(this.hp<=0){this.state='dead';this.alive=false;this.st=0;this.sab.on=false;sfx.retract();showInd(null);Grip.reset();
      if(this.L>=livello(this.key))store.set(this.key+'Lv',this.L+1);
      if(!Dual.unlocked){Dual.unlocked=true;store.set('dual',true);updDualNote();G.timers.push({t:1,fn:()=>banner('Doppia lama sbloccata','Riempi la Concentrazione in partita per usarla',3,'#ffd23a')})}G.timers.push({t:2.2,fn:()=>endMode(true)});banner('Vittoria',this.vhaar?'Vhaar è caduto':'Il Cavaliere Cremisi è caduto',3,'#bfe0ff');return}
    this.state='hit';this.st=this.bonusHits>0?.25:.5;this.root.z-=.35},
  onForce(){if(['windup','recoil'].includes(this.state)){this.plan=[];this.state='stagger';this.st=.35;this.openBonus=.4;this.root.z-=.5;showInd(null);pop('Interrotto!','#bfe0ff');addScore(60,null)}
    else if(['idle','recover','strike'].includes(this.state)){this.root.z-=.3;pop('Resiste alla Forza','#ffb0a6')}},
  update(dt){const S=this,ph=this.phase(),R=this.root;this.tempo+=dt;this.st-=dt;this.openT+=dt;
    const scatto=this.rinculo*(1-Math.exp(-dt*19));
    R.z-=scatto;this.rinculo-=scatto;
    let contatto=false;
    const toward=(arr,rate)=>{const k=1-Math.exp(-dt*rate);S.hand.lerp(_a.set(arr[0],arr[1],arr[2]),k);S.dir.lerp(_b.set(arr[3],arr[4],arr[5]).normalize(),k).normalize()};
    const Dd=this.D,openD=[1.35,1.15,.95][ph-1]*Dd.apertura,fastS=this.sp!=='slow';
    switch(this.state){
      case'intro':{R.z=Math.min(KN_Z,R.z+dt*2.2);R.x=Math.sin(this.tempo*2)*.05;
        // Il Cavaliere solleva la lama davanti al viso prima di mettersi in guardia.
        if(!this.vhaar&&R.z< -3.2)toward(R.z< -5.2?GUARDIA_BASSA:[.06,1.34,.33,.06,1,.02],6);
        else toward(GUARD,4);
        if(R.z>(this.vhaar?-6.65:-5.2)&&!this.sab.on){this.sab.on=true;sfx.ignite()}if(R.z>=KN_Z){this.state='idle';this.st=1}break}
      case'idle':{toward(GUARDIA_BASSA,8);R.z=lerp(R.z,KN_Z,1-Math.exp(-dt*3));R.x=lerp(R.x,Math.sin(G.time*.8)*.22,1-Math.exp(-dt*4));
        if(this.st<=0){this.makePlan();if(this.vhaar&&this.serie%2===1)this.magia.scatto();else this.nextAtk()}break}
      case'scatto':this.magia.muovi(dt);break;
      case'windup':{let a=this.atk;const fk=this.feintK;
        // finte: si mostra un attacco finto (o due, dal livello 4) e poi quello vero
        if(fk){const seg=Math.min(fk.length,Math.floor((1-this.st/this.wTot)*(fk.length+1)));a=seg<fk.length?fk[seg]:this.atk;
          if(seg!==this.fSeg){this.fSeg=seg;if(seg>0){sfx.tone('square',640,240,.1,.07);pop('Finta!','#ffd27a')}}}
        // dal livello 5 a volte la freccia compare solo nell'ultima parte del caricamento
        const ind=!this.late||this.st<=this.wTot*.5?a.ind:null;if(ind!==this.shown){this.shown=ind;showInd(ind,!!fk||this.sp!=='slow'&&this.sp!=='ritardato')}
        R.x=lerp(R.x,this.sx,1-Math.exp(-dt*5));
        toward(a.w,fastS?15:9);if(fastS)R.z=lerp(R.z,KN_Z+.12,1-Math.exp(-dt*6));
        if(this.st<=0){this.state='strike';this.u=0;this.blocked=false;this.done=false;this.feintK=null;sfx.swing()}break}
      case'strike':{const a=this.atk,pu=this.u,sdur=(fastS?[.22,.2,.18]:[.32,.28,.25])[ph-1]*Dd.colpo*(this.sp==='ritardato'?.6:1);this.u=Math.min(1,this.u+dt/sdur);
        for(let k=1;k<=4&&!this.blocked&&!this.done;k++){const uu=lerp(pu,this.u,k/4);if(uu>a.hit+(a.win||.05))break;
          poseAt(a,uu,_d,_e);const hb=_d.clone().add(R),tp=hb.clone().addScaledVector(_e,this.sab.len);
          for(const sb of blades()){const pb=_f.copy(sb.pBase).lerp(sb.base,k/4).clone(),pt=_g.copy(sb.pTip).lerp(sb.tip,k/4).clone();
            const okDir=!a.needH||Math.abs(sb.dir.y)<.78;
            if(sb.ign>.6&&okDir&&(segSeg(hb,tp,pb,pt,C1,C2)<.15||
              (this.incrocio&&segSeg(V(2*R.x-hb.x,hb.y,hb.z),V(2*R.x-tp.x,tp.y,tp.z),pb,pt,C1,C2)<.15))){contatto=true;poseAt(a,uu,this.hand,this.dir);this.blocked=true;this.onBlock(C1.clone().lerp(C2,.5),sb);break}}}
        if(!this.blocked){if(!this.done&&this.u>=a.hit){this.done=true;hurt(Math.round({slow:[16,18,20],fast:[12,14,16],chain:[10,12,13],feint:[14,16,18],ritardato:[14,16,18]}[this.sp][ph-1]*Dd.danno));pop('Colpito','#ff8a7a')}
          poseAt(a,this.u,this.hand,this.dir);if(this.u>=1){if(this.plan.length)this.nextAtk();else{this.state='recover';this.st=.5;showInd(null)}}}
        break}
      case'recoil':{toward(OPEN,16);R.z=lerp(R.z,KN_Z-.1,1-Math.exp(-dt*8));if(this.st<=0)this.nextAtk();break}
      case'stagger':{toward(OPEN,14);if(this.st<=0){this.state='open';this.openT=0;this.st=openD+(this.openBonus||0);this.openBonus=0;pop(this.bonusHits?'Sbilanciato! Colpisci':'Ora! Colpisci','#bfe0ff')}break}
      case'open':{toward(OPEN,10);R.z=lerp(R.z,KN_Z+.14,1-Math.exp(-dt*4));this.k.visor.emissiveIntensity=.6;if(this.st<=0){this.bonusHits=0;this.state='recover';this.st=.45}break}
      case'hit':{toward(OPEN,10);if(this.st<=0){
          if(!this.p2&&this.hp<=this.t2){this.p2=true;CP.set(this.key,2);this.bonusHits=0;this.toRanged(5+Dd.sfere)}else if(!this.p3&&this.hp<=this.t3){this.p3=true;CP.set(this.key,3);this.bonusHits=0;this.toRanged(7+Dd.sfere)}
          else if(this.bonusHits>0){this.bonusHits--;this.state='open';this.openT=1;this.st=.8;pop('Ancora!','#9fe6ff')}
          else{this.state='recover';this.st=.5}}break}
      case'recover':{toward(GUARD,7);R.z=lerp(R.z,KN_Z,1-Math.exp(-dt*3));this.k.visor.emissiveIntensity=3;
        if(this.st<=0){this.state='idle';this.st=rand([.8,.55,.4][ph-1],[1.4,1.0,.75][ph-1])*Dd.tempo}break}
      case'retreat':{toward(GUARD,6);R.z=Math.max(-7,R.z-dt*6);R.y=Math.sin(clamp((R.z+1.5)/-5.5,0,1)*Math.PI)*.8;if(R.z<=-7){R.y=0;this.state='ranged';this.st=.8}break}
      case'ranged':{toward(GUARD,6);const o=this.k.orb;
        if(this.st<.65&&this.st>0){o.material.opacity=1-this.st/.65;o.scale.setScalar(.04+.1*(1-this.st/.65))}
        if(this.st<=0){o.material.opacity=0;fireBolt(o.getWorldPosition(V()),V(rand(-.3,.3),rand(1.1,1.7),0),(ph>=3?9:7.5)*Dd.veloc,this,{orb:true,fulmine:this.vhaar,color:this.vhaar?0xb035ff:0xff3a1a,dmg:12});
          this.shots--;this.st=(ph>=3?.85:1.05)*Dd.tempo;if(this.shots<=0){this.state='advance';this.k.orb.material.opacity=0}}break}
      case'advance':{toward(GUARD,6);R.z=Math.min(KN_Z,R.z+dt*(this.yank?13:4));if(this.yank)R.y=lerp(R.y,0,1-Math.exp(-dt*8));if(R.z>=KN_Z){R.y=0;if(this.yank){this.yank=false;this.state='stagger';this.st=.25;this.openBonus=.3;pop('Scoperto!','#bfe0ff')}else{this.state='idle';this.st=.6}}break}
      case'dead':{this.k.g.rotation.x=lerp(this.k.g.rotation.x,-1.45,1-Math.exp(-dt*3));R.y=lerp(R.y,.1,1-Math.exp(-dt*3));toward(OPEN,4);break}}
    this.k.g.position.copy(R);this.k.g.position.y+=this.vhaar?quotaVhaar(this,dt):this.k.hov*(.32+Math.sin(G.time*2.6)*.04);{const hv=this.k.hov;this.shadow.position.set(R.x,R.y+.02,R.z+.05);this.shadow.scale.setScalar(1-hv*.25);this.shadow.material.opacity=this.state==='dead'?0:1-hv*.35;this.lev.position.set(R.x,R.y+.04,R.z);this.lev.material.opacity=hv*(.25+Math.sin(G.time*7)*.08);this.lev.scale.setScalar(1+Math.sin(G.time*3)*.1)}if(this.state!=='dead')this.k.g.rotation.x=lerp(this.k.g.rotation.x,0,1-Math.exp(-dt*8));
    const mv=Math.min(1,Math.abs(R.z-(this.pz??R.z))/Math.max(dt,1e-3)/3);this.pz=R.z;
    this.magia?.posa();
    this.k.update(dt,{contatto,incrocio:this.incrocio,tempo:this.tempo,hand:this.hand,dir:this.dir,lhT:this.state==='ranged'?V(-.22,1.5,.45):null,state:this.state,root:R,moving:mv,quota:this.quota,lato:this.lato});
    const wp=this.k.g.localToWorld(this.k.rWrist.clone()),wd=(this.k.dirAttiva||this.dir).clone();wd.applyQuaternion(this.k.g.quaternion);
    wp.addScaledVector(wd,PRESA);
    if(this.vhaar&&this.state==='intro'){
      const u=smooth(clamp((R.z+8.1)/1.44,0,1));
      wp.lerp(V(R.x+.12,.54,R.z+.1),1-u)
    }
    this.sab.pose(wp,wd);this.sab.update(dt);sfx.setHum(sfx.hum2,this.sab.ign,this.sab.tipSpeed,.7);
    if(this.vhaar){
      this.seconda.on=this.sab.on;
      const asse=this.k.altraDir.clone().applyQuaternion(this.k.g.quaternion);
      const altra=this.k.g.localToWorld(this.k.altroPolso.clone()).addScaledVector(asse,PRESA);
      if(this.state==='intro')altra.lerp(V(R.x-.12,.54,R.z+.1),1-smooth(clamp((R.z+8.1)/1.44,0,1)));
      this.seconda.pose(altra,asse);
      this.seconda.update(dt)
    }
    this.magia?.update(dt);
    this.scena.update(dt);
    // player hits
    for(const sb of blades())if(sb.ign>.6&&G.swingCd<=0&&sb.tipSpeed>1.5&&!['intro','scatto','dead','retreat','ranged','advance'].includes(this.state)){
      const d=segSeg(sb.base,sb.tip,_g.set(R.x,this.vhaar?this.altezza()-.27:.85,R.z),_c.set(R.x,this.vhaar?this.altezza()+.19:1.75,R.z).clone(),C1,C2);
      if(d<.4){G.swingCd=.4;const p=C1.clone();
        if(this.state==='open'||this.state==='stagger')this.damage(p,'Colpito!');
        else{sparks.emit(p,30,0xffb0a0,3.5,.45);flashLight(p,0xff8060,15);sfx.clash();pop(this.vhaar?'Parato da Vhaar':'Parato dal Cavaliere','#ffb0a6');G.shake=Math.max(G.shake,.15);G.hitStop=.04;
          if(G.time-this.ghT>1.6)this.gh=0;this.gh++;this.ghT=G.time;
          if(this.gh>=2&&['idle','recover'].includes(this.state)){this.gh=0;this.plan=[{k:pick(['destra','sinistra','affondo']),sp:'fast'}];this.chainN=1;this.chainBlocked=0;banner(this.vhaar?'Contrattacco di Vhaar':'Contrattacco del Cavaliere','',1,'#ff8a7a');this.nextAtk(.75)}}}}
    // blades touching while idle: cosmetic sparks
    if(saber.ign>.6&&this.sab.ign>.6&&['idle','recover','windup'].includes(this.state)&&G.swingCd<=0){
      const contatto=lama=>segSeg(saber.base,saber.tip,lama.base,lama.tip,C1,C2)<.06;
      if(saber.tipSpeed>1&&(contatto(this.sab)||(this.seconda&&contatto(this.seconda)))){G.swingCd=.25;const p=C1.clone().lerp(C2,.5);sparks.emit(p,20,0xffffff,2.5,.35);sfx.clash()}}
    $('#mstat').textContent=['','Fase 1','Fase 2','Fase finale'][ph]},
  makePlan(){const ph=this.phase(),r=Math.random(),D=this.D,P0=[[.55,.3,.15],[.3,.25,.3],[.15,.25,.4]][ph-1],P=[Math.max(.05,P0[0]-1.5*D.rischio),P0[1],P0[2]+D.rischio];
    const pool=(ph===1?['destra','sinistra','alto']:['destra','sinistra','alto','affondo','basso']).concat(D.diagonali?['diag-destra','diag-sinistra']:[]);
    const nk=prev=>{let k,n=0;do k=pick(pool);while(prev&&(k===prev||ATK[k].ind===ATK[prev].ind)&&n++<20);return k};
    let pl=[];
    if(r<P[0])pl=[{k:nk(this.lastK),sp:D.ritardati&&Math.random()<.5?'ritardato':'slow'}];
    else if(r<P[0]+P[1])pl=[{k:nk(this.lastK),sp:'fast'}];
    else if(r<P[0]+P[1]+P[2]){const n=(ph===1?2:ph===2?2+(Math.random()<.5?1:0):3+(Math.random()<.5?1:0))+D.catena;let pk=this.lastK;for(let i=0;i<n;i++){pk=nk(pk);pl.push({k:pk,sp:i?'chain':'fast'})}}
    else{const f=[nk(this.lastK)];if(D.doppieFinte&&Math.random()<.5)f.push(nk(f[0]));pl=[{k:nk(f[f.length-1]),sp:'feint',fk:f}]}
    if(this.vhaar&&pl.length===1){
      pl.push({k:ATK[pl[0].k].ind==='l'?'destra':'sinistra',sp:'chain'})
    }
    if(this.vhaar){
      this.serie++;
      if(this.serie%2===0)pl=[{k:'destra',sp:'slow',incrocio:true}]
    }
    this.lastK=pl[pl.length-1].k;this.plan=pl;this.chainN=pl.length;this.chainBlocked=0},
  nextAtk(scale=1){const step=this.plan.shift();if(!step){this.state='recover';this.st=.4;showInd(null);return}
    const ph=this.phase(),D=this.D;this.sp=step.sp;this.incrocio=!!step.incrocio;this.atk=this.incrocio?INCROCIO:ATK[step.k];this.lato=this.incrocio?1:this.atk.ind==='l'?-1:this.atk.ind==='r'?1:-this.lato;this.feintK=step.fk?step.fk.map(k=>ATK[k]):null;this.fSeg=0;this.shown=undefined;
    const W={slow:[.85,.72,.6],fast:[.46,.4,.34],chain:[.44,.38,.32],feint:[.95,.82,.72],ritardato:[1.05,.95,.85]}[step.sp][ph-1]*scale*D.tempo*(this.feintK&&this.feintK.length>1?1.3:1);
    this.state='windup';this.st=W;this.wTot=W;this.late=D.segnaleTardi&&Math.random()<.5;this.sx=this.incrocio?0:D.passo?rand(-1,1)*D.passo:0;
    if(step.sp==='slow'||step.sp==='ritardato')sfx.tone('sawtooth',90,160,.3,.08);else sfx.tone('square',260,560,.1,.06)},
  onBlock(p,sb=saber){const perfect=sb.tipSpeed>2.4;Dual.add(perfect?22:10);
    sparks.emit(p,perfect?110:60,0xffffff,perfect?6:4.5,.6);sparks.emit(p,30,0xff5030,3,.5);sparks.emit(p,perfect?60:30,sb.color,3.5,.5);flashLight(p,0xffffff,perfect?70:40);sfx.clash();
    G.shake=Math.max(G.shake,perfect?.5:.3);G.hitStop=perfect?.09:.045;G.combo++;G.stats.parate=(G.stats.parate||0)+1;this.chainBlocked++;showInd(null);
    if(perfect){G.slowT=.5;addScore(120,'Parata perfetta!','#9fe6ff');this.plan=[];this.bonusHits=1;this.openBonus=.45;this.state='stagger';this.st=.32;this.rinculo=.3;return}
    addScore(60,'Parata!','#bfe0ff');
    if(this.plan.length){this.state='recoil';this.st=.1;this.rinculo=.05;return}
    if(this.chainN>1&&this.chainBlocked>=this.chainN){addScore(100,'Raffica parata!','#9fe6ff');this.openBonus=.35;if(this.chainN>=3)this.bonusHits=1}
    this.state='stagger';this.st=.3;this.rinculo=.15},
  toRanged(n){this.state='retreat';this.shots=n;this.rhits=0;banner(this.vhaar?(this.p3?'Furia dell’Abisso':'Vhaar si allontana'):this.p3?'Furia del Cavaliere':'Il Cavaliere si allontana',this.vhaar?'Rimanda i fulmini verso gli occhi ambra':'Respingi le sfere rosse contro di lui',2.4,'#ffb0a6')},
  cleanup(){this.scena?.dispose();this.musica?.dispose();this.magia?.dispose();
    this.scena=this.musica=this.magia=null;this.gt=null;this.yank=false;if(this.k){scene.remove(this.k.g);scene.remove(this.shadow);scene.remove(this.lev);scene.remove(this.sab.group);if(this.seconda){scene.remove(this.seconda.group);this.seconda=null}sfx.setHum(sfx.hum2,0,0)}this.k=null;bossBar(null);showInd(null)},
  result(win){return{title:this.vhaar?(win?'Hai sconfitto Vhaar':'Vhaar ha vinto'):win?'Hai sconfitto il Cavaliere'+(this.L>1?' (livello '+this.L+')':''):'Il Cavaliere ha vinto',stats:[...(win?[['Prossimo livello',this.L+1]]:[['Livello',this.L]]),['Parate',G.stats.parate||0],['Colpi a segno',G.stats.colpi||0],['Colpi subiti',G.stats.subiti||0]]}}};

// Stesse regole di parata, stato e progressi indipendenti.
export const Vhaar={...Duel,key:'vhaar',name:'Duello · Abisso',boss:'Vhaar',vhaar:true};

