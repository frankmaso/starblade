// Menu 3D: pannelli da tagliare con la lama, ritratti dei nemici.
import * as THREE from 'three';
import {sfx} from './audio.js';
import {flashLight,sparks} from './effetti.js';
import {G,camera,renderer,scene} from './motore.js';
import {saber} from './spada.js';
import {V,_a,lerp,mkCanvas,tex} from './util.js';

/* ================= PANELS (3D menu you slash) ================= */
export const panels=[];export let panelLock=false;
// ---- ritratti dei nemici per il menu (da arte/nemici.png, rifilati sull'alfa) ----
export const PORTRAIT={src:'assets/ritratti.webp',img:null,ok:false,
  R:{cavaliere:[0,0,313,300],drone:[321,0,318,300],droide:[647,0,154,300],ruota:[809,0,327,300]},
  load(){const im=new Image();im.onload=()=>{this.ok=true;for(const p of panels)if(p.por&&!p.cut){const old=p.m.material.map;p.m.material.map=panelTex(p.title,p.sub,p.col,p.por);p.m.material.needsUpdate=true;old.dispose()}};im.onerror=()=>{if(!this.fb){this.fb=1;im.src='assets/ritratti.png';return}console.warn('Ritratti non caricati: menu senza immagini')};im.src=this.src;this.img=im}};
PORTRAIT.load();
const ritrattoVhaar=new Image();
ritrattoVhaar.onload=()=>{
  for(const p of panels)if(p.por?.[0]==='vhaar'){
    const old=p.m.material.map;
    p.m.material.map=panelTex(p.title,p.sub,p.col,p.por);old.dispose()
  }
};
ritrattoVhaar.src='assets/vhaar.webp';
export const PH=230; // altezza in px della fascia ritratto nella texture del pannello
export function drawPortrait(g,keys,col){const x0=14,y0=14,w=532,h=PH;g.save();g.beginPath();g.roundRect?g.roundRect(x0,y0,w,h,[18,18,0,0]):g.rect(x0,y0,w,h);g.clip();
  const bg=g.createRadialGradient(280,y0+h*.55,10,280,y0+h*.55,300);bg.addColorStop(0,col+'55');bg.addColorStop(.6,'rgba(10,14,30,.35)');bg.addColorStop(1,'rgba(4,8,20,.1)');g.fillStyle=bg;g.fillRect(x0,y0,w,h);
  if(keys[0]==='vhaar'){if(ritrattoVhaar.naturalWidth)g.drawImage(ritrattoVhaar,x0,y0,w,h)}
  else if(PORTRAIT.ok){const ws=keys.map(k=>PORTRAIT.R[k][2]*(h-12)/300),tot=ws.reduce((a,b)=>a+b,0)+(keys.length-1)*-30;let x=280-tot/2;
    keys.forEach((k,i)=>{const[sx,sy,sw,sh]=PORTRAIT.R[k],dh=h-12,dw=ws[i];g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=14;g.drawImage(PORTRAIT.img,sx,sy,sw,sh,x,y0+10,dw,dh);x+=dw-30})}
  g.shadowBlur=0;const fd=g.createLinearGradient(0,y0+h-60,0,y0+h);fd.addColorStop(0,'rgba(8,22,50,0)');fd.addColorStop(1,'rgba(8,22,50,.95)');g.fillStyle=fd;g.fillRect(x0,y0+h-60,w,60);g.restore()}
export function panelTex(title,sub,col,por){const top=por?PH:0,c=mkCanvas(1120,(330+top)*2),g=c.getContext('2d');g.scale(2,2);
  g.fillStyle='rgba(8,20,46,.86)';g.strokeStyle=col;g.lineWidth=5;g.shadowColor=col;g.shadowBlur=22;
  g.beginPath();g.roundRect?g.roundRect(10,10,540,310+top,22):g.rect(10,10,540,310+top);g.fill();g.stroke();g.shadowBlur=0;
  if(por)drawPortrait(g,por,col);g.translate(0,top);
  g.fillStyle=col;for(const [x,y] of (por?[[30,300],[530,300]]:[[30,30],[530,30],[30,300],[530,300]])){g.beginPath();g.arc(x,y,5,0,7);g.fill()}
  g.textAlign='center';g.lineJoin='round';{let fs=78;do g.font=`800 ${fs}px Oxanium, sans-serif`;while(g.measureText(title).width>500&&(fs-=2)>40)}g.shadowColor=col;g.shadowBlur=8;g.strokeStyle='#06142e';g.lineWidth=11;g.strokeText(title,280,132);g.shadowBlur=0;
  g.strokeStyle='#7fd4ff';g.lineWidth=4.5;g.strokeText(title,280,132);g.fillStyle='#e2ecf8';g.fillText(title,280,132);
  // Sottotitolo il più grande possibile: al massimo 3 righe dentro il pannello
  g.fillStyle='#f0f5fc';g.strokeStyle='#06142e';g.lineWidth=7;const ft=g.fillText.bind(g);g.fillText=(t,x,y)=>{g.strokeText(t,x,y);ft(t,x,y)};const paras=sub.split('\n').map(t=>t.trim()).filter(Boolean);
  let fs=48,lines;for(;;fs-=2){g.font=`600 ${fs}px Oxanium, sans-serif`;lines=[];for(const pa of paras){let line='';for(const w of pa.split(/\s+/)){const t=line?line+' '+w:w;if(g.measureText(t).width>510&&line){lines.push(line);line=w}else line=t}lines.push(line)}if(lines.length*fs*1.12<=136||fs<=28)break}
  const lh=fs*1.12;let y=176+(136-lines.length*lh)/2+fs*.86;for(const l of lines){g.fillText(l,280,y);y+=lh}
  {const t=tex(c);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}}
export function addPanel(title,sub,col,x,y,action,por,sc=1){const hh=por?.33*(330+PH)/330:.33;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.56,hh),new THREE.MeshBasicMaterial({map:panelTex(title,sub,col,por),transparent:true,depthWrite:false,side:THREE.DoubleSide,color:new THREE.Color(.92,.92,.92)}));
  m.position.set(x,y,-1.6);m.lookAt(0,1.6,0);m.scale.setScalar(sc);m.renderOrder=20;scene.add(m);panels.push({m,action,born:G.time,bx:x,by:y,cut:0,title,sub,col,por,hh,s:sc})}
export function clearPanels(){for(const p of panels){scene.remove(p.m);p.m.material.map.dispose();p.m.material.dispose()}panels.length=0;panelLock=false}
export const ndcP=V(),ndcPrev=V();export let tipNdcSpeed=0;
export function panelRect(p){let x0=9,x1=-9,y0=9,y1=-9;const hy=(p.hh||.33)/2;for(const [x,y] of [[-.28,-hy],[.28,-hy],[-.28,hy],[.28,hy]]){const v=p.m.localToWorld(V(x,y,0)).project(camera);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)}return[x0,x1,y0,y1]}
export function selectPanel(p){if(panelLock)return;panelLock=true;sfx.init();sfx.cut();sparks.emit(p.m.position,50,saber.color,3,.6);sparks.emit(p.m.position,20,0xffffff,2,.4);flashLight(p.m.position,saber.color,20);
  p.cut=.001;G.timers.push({t:.5,fn:p.action})}
export function clickPanels(x,y){if(!panels.length||panelLock)return;const rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2(x,y),camera);
  const hit=rc.intersectObjects(panels.map(p=>p.m));if(hit.length){const p=panels.find(p=>p.m===hit[0].object);if(p&&G.time-p.born>.3)selectPanel(p)}}
export function updPanels(dt){
  ndcP.copy(saber.tip).project(camera);tipNdcSpeed=lerp(tipNdcSpeed,ndcP.distanceTo(ndcPrev)/Math.max(dt,1e-3),.5);ndcPrev.copy(ndcP);
  for(const p of panels){
    if(p.cut>0){p.cut+=dt;p.m.scale.set((1+p.cut*2)*(p.s||1),Math.max(.01,1-p.cut*3)*(p.s||1),1);p.m.material.opacity=Math.max(0,1-p.cut*2.4);continue}
    if(panelLock){p.m.material.opacity=Math.max(0,p.m.material.opacity-dt*3);continue}
    p.m.position.y=p.by+Math.sin(G.time*1.5+p.bx*3)*.015;
    if(G.time-p.born>.9&&G.input==="hand"&&saber.ign>.6&&tipNdcSpeed>1.4){const [x0,x1,y0,y1]=panelRect(p);
      for(const f of [.4,.55,.7,.85,1]){const v=_a.copy(saber.base).lerp(saber.tip,f).project(camera);if(v.x>x0&&v.x<x1&&v.y>y0&&v.y<y1){selectPanel(p);break}}}}}

