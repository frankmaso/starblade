// Spada laser: modello, accensione, scia, posa e velocità della punta.
import * as THREE from 'three';
import {G,scene} from './motore.js';
import {UP,V,clamp,lerp,tipGeo} from './util.js';

/* ================= SABER ================= */
export const metalMat=new THREE.MeshStandardMaterial({color:0xc4c8d0,metalness:.9,roughness:.3});
export const gripMat=new THREE.MeshStandardMaterial({color:0x17181d,metalness:.4,roughness:.6});
export const bladeGeo=new THREE.CylinderGeometry(1,1,1,14,1,true);bladeGeo.translate(0,.5,0);
export class Saber{
  constructor(color,light=true,len=1.18){
    this.group=new THREE.Group();this.len=len;this.ign=0;this.on=false;this.color=new THREE.Color(color);
    const h=new THREE.Group();
    const add=(geo,mat,y,rx)=>{const m=new THREE.Mesh(geo,mat);m.position.y=y;if(rx)m.rotation.x=rx;h.add(m);return m};
    add(new THREE.CylinderGeometry(.019,.021,.26,16),metalMat,-.14);
    add(new THREE.CylinderGeometry(.0225,.0225,.13,16),gripMat,-.17);
    add(new THREE.CylinderGeometry(.027,.02,.05,16),metalMat,-.015);
    add(new THREE.TorusGeometry(.023,.004,6,16),gripMat,-.06,Math.PI/2);
    add(new THREE.CylinderGeometry(.024,.019,.03,16),metalMat,-.275);
    const b=add(new THREE.BoxGeometry(.008,.02,.012),new THREE.MeshBasicMaterial({color:0xff3322}),-.09);b.position.z=.021;
    this.group.add(h);
    this.core=new THREE.Mesh(bladeGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(1.3)}));
    this.gm=new THREE.MeshBasicMaterial({transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false});
    this.gm2=new THREE.MeshBasicMaterial({transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false});
    this.glow=new THREE.Mesh(bladeGeo,this.gm);this.glow2=new THREE.Mesh(bladeGeo,this.gm2);
    this.t0=new THREE.Mesh(tipGeo,this.core.material);this.t1=new THREE.Mesh(tipGeo,this.gm);this.t2=new THREE.Mesh(tipGeo,this.gm2);
    this.blade=new THREE.Group();this.blade.add(this.core,this.glow,this.glow2,this.t0,this.t1,this.t2);this.group.add(this.blade);
    this.core.scale.set(.0085,1,.0085);this.glow.scale.set(.024,1,.024);this.glow2.scale.set(.05,1,.05);
    this.t0.scale.setScalar(.0085);this.t1.scale.setScalar(.024);this.t2.scale.setScalar(.05);
    if(light){this.light=new THREE.PointLight(0xffffff,0,7,1.5);this.light.position.y=.55;this.group.add(this.light)}
    this.base=V();this.tip=V(0,1,0);this.pBase=V();this.pTip=V(0,1,0);this.pos=V();this.dir=V(0,1,0);this.tipSpeed=0;this.first=true;
    this.setColor(color);
  }
  setColor(c){this.color.set(c);this.gm.color.copy(this.color).multiplyScalar(1.9);this.gm2.color.copy(this.color).multiplyScalar(1.2);if(this.light)this.light.color.copy(this.color)}
  pose(p,d){this.pos.copy(p);this.dir.copy(d).normalize();this.group.position.copy(p);this.group.quaternion.setFromUnitVectors(UP,this.dir)}
  update(dt){
    const was=this.ign;this.ign=clamp(this.ign+(this.on?dt/.2:-dt/.28),0,1);
    const L=this.len*(1-Math.pow(1-this.ign,3)),vis=L>.004;
    this.blade.visible=vis;
    if(vis){for(const m of [this.core,this.glow,this.glow2])m.scale.y=L;for(const m of [this.t0,this.t1,this.t2])m.position.y=L;
      const fl=1+Math.sin(G.time*63)*.04+Math.random()*.04;this.gm.opacity=.62*fl;this.gm2.opacity=.15*fl}
    if(this.light)this.light.intensity=this.ign*(2.4+Math.random()*.4);
    this.pBase.copy(this.base);this.pTip.copy(this.tip);
    this.base.copy(this.pos).addScaledVector(this.dir,.02);this.tip.copy(this.pos).addScaledVector(this.dir,Math.max(L,.02));
    if(this.first){this.pBase.copy(this.base);this.pTip.copy(this.tip);this.first=false}
    const sp=this.tip.distanceTo(this.pTip)/Math.max(dt,1e-3);this.tipSpeed=lerp(this.tipSpeed,sp,.5);
    return was;
  }
}
export class Trail{
  constructor(color,N=22){this.N=N;this.pos=new Float32Array(N*6);this.al=new Float32Array(N*2);this.h=[];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('alpha',new THREE.BufferAttribute(this.al,1));
    const idx=[];for(let i=0;i<N-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(idx);
    this.mat=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(color).multiplyScalar(1.4)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
      vertexShader:`attribute float alpha;varying float vA;void main(){vA=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC*vA,vA);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.geo=g;scene.add(this.mesh)}
  push(a,b,s){this.h.unshift([a.clone(),b.clone(),s]);if(this.h.length>this.N)this.h.pop();
    for(let i=0;i<this.N;i++){const e=this.h[Math.min(i,this.h.length-1)];if(!e)continue;const k=i*6;
      this.pos[k]=e[0].x;this.pos[k+1]=e[0].y;this.pos[k+2]=e[0].z;this.pos[k+3]=e[1].x;this.pos[k+4]=e[1].y;this.pos[k+5]=e[1].z;
      const f=Math.pow(1-i/(this.N-1),1.6)*e[2]*(i<this.h.length?1:0);this.al[i*2]=f*.08;this.al[i*2+1]=f*.55}
    this.geo.attributes.position.needsUpdate=true;this.geo.attributes.alpha.needsUpdate=true}
}
export const saber=new Saber(G.color);scene.add(saber.group);
export const trail=new Trail(G.color);

export const tgtP=V(0,1.1,-.75),tgtD=V(0,.9,-.4).normalize(),curP=V(0,1.1,-.75),curD=V(0,.9,-.4).normalize();
