// Effetti: scintille, lampi di luce, detriti (oggetti che si frantumano), onde d'urto.
import * as THREE from 'three';
import {rand,V,dotTex} from './util.js';
import {scene} from './motore.js';
import {sfx} from './audio.js';

/* ================= FX ================= */
export class Sparks{
  constructor(n=900){this.n=n;this.i=0;this.p=new Float32Array(n*3).fill(-999);this.c=new Float32Array(n*3);this.v=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n).fill(1);this.bc=new Float32Array(n*3);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('color',new THREE.BufferAttribute(this.c,3));
    this.pts=new THREE.Points(g,new THREE.PointsMaterial({size:.05,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.pts.frustumCulled=false;scene.add(this.pts);this.g=g}
  emit(pos,count,color,speed=3,life=.6,dir=null,spread=1){const col=new THREE.Color(color);
    for(let k=0;k<count;k++){const i=this.i;this.i=(this.i+1)%this.n;
      let x=rand(-1,1),y=rand(-1,1),z=rand(-1,1);const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
      if(dir){x=dir.x+x*spread;y=dir.y+y*spread;z=dir.z+z*spread}
      const s=speed*rand(.25,1);this.v[i*3]=x*s;this.v[i*3+1]=y*s+speed*.15;this.v[i*3+2]=z*s;
      this.p[i*3]=pos.x;this.p[i*3+1]=pos.y;this.p[i*3+2]=pos.z;this.life[i]=this.max[i]=life*rand(.5,1.2);
      const b=rand(1.5,3.2);this.bc[i*3]=col.r*b;this.bc[i*3+1]=col.g*b;this.bc[i*3+2]=col.b*b}}
  update(dt){for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;this.life[i]-=dt;const k=i*3;
      if(this.life[i]<=0){this.p[k+1]=-999;continue}
      this.v[k+1]-=5*dt;this.v[k]*=.985;this.v[k+2]*=.985;this.p[k]+=this.v[k]*dt;this.p[k+1]+=this.v[k+1]*dt;this.p[k+2]+=this.v[k+2]*dt;
      if(this.p[k+1]<.01){this.p[k+1]=.01;this.v[k+1]*=-.4}
      const f=this.life[i]/this.max[i];this.c[k]=this.bc[k]*f;this.c[k+1]=this.bc[k+1]*f;this.c[k+2]=this.bc[k+2]*f}
    this.g.attributes.position.needsUpdate=true;this.g.attributes.color.needsUpdate=true}
}
export const sparks=new Sparks();
export const flashes=[0,1].map(()=>{const l=new THREE.PointLight(0xffffff,0,12,1.6);scene.add(l);return l});let flashI=0;
export function flashLight(pos,color,int=30){const l=flashes[flashI++%flashes.length];l.position.copy(pos);l.color.set(color);l.intensity=int}
export const debris=[];
export function shatter(group,pos,col){group.updateMatrixWorld(true);const ms=[];group.traverse(o=>{if(o.isMesh)ms.push(o)});
  for(const m of ms){scene.attach(m);const v=V(rand(-3,3),rand(2,6),rand(-3,1.5));debris.push({m,v,av:V(rand(-8,8),rand(-8,8),rand(-8,8)),life:rand(2.2,3.5)})}
  scene.remove(group);sparks.emit(pos,70,col,5,.9);sparks.emit(pos,40,0xffffff,3,.5);flashLight(pos,col,40);sfx.boom()}
export function updDebris(dt){for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.life-=dt;d.v.y-=9.8*dt;d.m.position.addScaledVector(d.v,dt);
  d.m.rotation.x+=d.av.x*dt;d.m.rotation.y+=d.av.y*dt;d.m.rotation.z+=d.av.z*dt;
  if(d.m.position.y<.06){d.m.position.y=.06;d.v.y*=-.35;d.v.x*=.7;d.v.z*=.7;d.av.multiplyScalar(.7)}
  if(d.life<.6)d.m.scale.multiplyScalar(1-dt*4);
  if(d.life<=0){scene.remove(d.m);debris.splice(i,1)}}}
export const waves=[];const waveGeo=new THREE.RingGeometry(.85,1,64);
export function shockwave(pos,color){const m=new THREE.Mesh(waveGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(2),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  m.position.copy(pos);scene.add(m);waves.push({m,t:0})}
export function updWaves(dt){for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;const s=.2+w.t*14;w.m.scale.setScalar(s);w.m.position.z-=dt*6;w.m.material.opacity=Math.max(0,.9-w.t*1.6);if(w.t>.6){scene.remove(w.m);w.m.material.dispose();waves.splice(i,1)}}}

