// Colpi blaster: sparo, deviazione con la lama, collisioni.
import * as THREE from 'three';
import {sfx} from './audio.js';
import {flashLight,sparks} from './effetti.js';
import {addScore,hurt} from './hud.js';
import {G,scene} from './motore.js';
import {Dual,blades} from './poteri.js';
import {saber} from './spada.js';
import {C1,C2,V,ZAX,_a,_e,_f,rand,segSeg,tipGeo} from './util.js';

/* ================= BOLTS ================= */
export const boltGeo=new THREE.CylinderGeometry(1,1,1,8);boltGeo.rotateX(Math.PI/2);
export const boltCoreMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(2.6)});
export const bolts=[];
export function fireBolt(from,to,speed,src,opts={}){
  const g=new THREE.Group(),gm=new THREE.MeshBasicMaterial({color:new THREE.Color(opts.color||0xff2a1a).multiplyScalar(3),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false});
  const core=new THREE.Mesh(opts.orb?tipGeo:boltGeo,boltCoreMat),glow=new THREE.Mesh(opts.orb?tipGeo:boltGeo,gm);
  if(opts.orb){core.scale.setScalar(.05);glow.scale.setScalar(.12)}else{core.scale.set(.011,.011,.42);glow.scale.set(.034,.034,.52)}
  g.add(core,glow);scene.add(g);
  const b={g,gm,pos:from.clone(),prev:from.clone(),vel:to.clone().sub(from).normalize().multiplyScalar(speed),owner:'enemy',src,life:6,alive:true,dmg:opts.dmg||10,orb:!!opts.orb,speed};
  if(opts.fulmine){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(19*3),3));
    b.arco=new THREE.Line(geo,new THREE.LineBasicMaterial({color:new THREE.Color(2,.55,4),
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    b.arco.frustumCulled=false;g.add(b.arco);sfx.noise(.26,'highpass',6400,700,.8,.25)
  }
  g.position.copy(b.pos);g.quaternion.setFromUnitVectors(ZAX,_a.copy(b.vel).normalize());bolts.push(b);sfx.blaster();return b}
export function killBolt(b){b.alive=false;scene.remove(b.g);b.gm.dispose();b.arco?.geometry.dispose();b.arco?.material.dispose()}
export function clearBolts(){for(const b of bolts)if(b.alive)killBolt(b);bolts.length=0}
export function deflect(b,at,sb=saber){
  b.owner='player';if(b.arco)b.arco.material.color.copy(sb.color).multiplyScalar(4);b.gm.color.copy(sb.color).multiplyScalar(3);Dual.add(6);
  let aim=null;const t=b.src;
  if(t&&t.alive&&!t.noReturn&&(b.arco||sb.tipSpeed>1.8||Math.random()<.4))aim=t.aimPoint().clone().add(V(rand(-.08,.08),rand(-.08,.08),0));
  if(!aim)aim=V(at.x+rand(-7,7),at.y+rand(1,6),at.z-20);
  b.vel.copy(aim.sub(at).normalize().multiplyScalar(b.speed*1.4));b.pos.copy(at).addScaledVector(b.vel,.03);b.prev.copy(b.pos);
  sparks.emit(at,26,sb.color,3.2,.45);sparks.emit(at,10,0xffffff,2,.3);flashLight(at,sb.color,14);sfx.deflect();
  G.combo++;addScore(25,null);G.stats.parati=(G.stats.parati||0)+1}
export function updBolts(dt){
  const targets=G.mode&&G.mode.targets?G.mode.targets():[];
  for(const b of bolts){if(!b.alive)continue;
    b.prev.copy(b.pos);b.pos.addScaledVector(b.vel,dt);b.life-=dt;b.g.position.copy(b.pos);b.g.quaternion.setFromUnitVectors(ZAX,_a.copy(b.vel).normalize());
    if(b.orb)b.g.scale.setScalar(1+Math.sin(G.time*30)*.15);
    if(b.arco&&dt>0){
      const p=b.arco.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const f=j/(p.count-1),r=.088*Math.sin(Math.PI*f);
        p.setXYZ(j,rand(-r,r),rand(-r,r),-f*Math.min(1.7,(6-b.life)*b.speed))
      }
      p.needsUpdate=true
    }
    if(b.owner==='enemy'){
      let dh=null,dsb=null;
      for(const sb of blades()){if(sb.ign<=.6)continue;const r=b.orb?.17:.14;
        const d1=segSeg(b.prev,b.pos,sb.base,sb.tip,C1,C2);
        let hit=d1<r?C2.clone():null;
        if(!hit){_e.copy(sb.base).lerp(sb.pBase,.5);_f.copy(sb.tip).lerp(sb.pTip,.5);if(segSeg(b.prev,b.pos,_e,_f,C1,C2)<r)hit=C2.clone()}
        if(!hit&&segSeg(b.prev,b.pos,sb.pBase,sb.pTip,C1,C2)<r)hit=C2.clone();
        if(hit){dh=hit;dsb=sb;break}}
      if(dh){deflect(b,dh,dsb);continue}
      if(b.prev.z<-.2&&b.pos.z>=-.2){if(Math.abs(b.pos.x)<.45&&b.pos.y>.8&&b.pos.y<1.95){hurt(b.dmg);killBolt(b);continue}}
    }else{for(const t of targets){if(t.alive&&t.boltHit&&t.boltHit(b)){t.onBolt(b);killBolt(b);break}}}
    if(b.alive&&(b.life<=0||b.pos.z>4||b.pos.y<-1||b.pos.lengthSq()>3600))killBolt(b)}
  for(let i=bolts.length-1;i>=0;i--)if(!bolts[i].alive)bolts.splice(i,1)}

