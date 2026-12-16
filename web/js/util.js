// Utilità comuni: DOM, matematica, vettori temporanei, geometria dei segmenti, canvas e texture.
import * as THREE from 'three';
export const $=s=>document.querySelector(s);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
export const smooth=t=>t*t*(3-2*t);
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const UP=V(0,1,0), ZAX=V(0,0,1);
export const _a=V(),_b=V(),_c=V(),_d=V(),_e=V(),_f=V(),_g=V(),C1=V(),C2=V();

/* closest distance between segments p1q1 and p2q2 (o1,o2 get the closest points) */
export function lerpAng(a,b,t){const d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*t}
export function segSeg(p1,q1,p2,q2,o1=C1,o2=C2){
  const d1=_a.subVectors(q1,p1),d2=_b.subVectors(q2,p2),r=_c.subVectors(p1,p2);
  const a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r);let s,t;
  if(a<=1e-9&&e<=1e-9){s=t=0}
  else if(a<=1e-9){s=0;t=clamp(f/e,0,1)}
  else{const c=d1.dot(r);if(e<=1e-9){t=0;s=clamp(-c/a,0,1)}else{const b=d1.dot(d2),den=a*e-b*b;s=den!==0?clamp((b*f-c*e)/den,0,1):0;t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}}}
  o1.copy(p1).addScaledVector(d1,s);o2.copy(p2).addScaledVector(d2,t);return o1.distanceTo(o2);
}
export function pointSeg(p,a,b){const ab=_d.subVectors(b,a);const t=clamp(_e.subVectors(p,a).dot(ab)/Math.max(ab.lengthSq(),1e-9),0,1);return _f.copy(a).addScaledVector(ab,t).distanceTo(p)}
export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function tex(c,rep){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}return t}

export const dotTex=(()=>{const c=mkCanvas(64,64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.3,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
export const tipGeo=new THREE.SphereGeometry(1,12,8);
export function ik2(a,t,l1,l2,pole,outMid,outEnd){const d=_a.subVectors(t,a);let L=d.length();L=clamp(L,.02,l1+l2-.002);const dir=d.normalize().clone();
  const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));const pv=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
  outMid.copy(a).addScaledVector(dir,x).addScaledVector(pv,h);outEnd.copy(a).addScaledVector(dir,L)}
