// Arene riservate ai duelli. Le altre modalità conservano l'arena del menu.
import * as T from 'three';
import {envObj,envKey,hemi,sun} from './arene.js';
import {scene,isTouch,camera} from './motore.js';
import {V,rand,dotTex} from './util.js';
import {sfx} from './audio.js';
import {sparks} from './effetti.js';
import {trama} from './vesti.js';

const fondali=new Map();
export function teatro(d){
  const gelo=!!d.vhaar, nome=gelo?'Osservatorio del Tuono':'Fucina dei Re';
  const riduci=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colore=gelo?0xb87aff:0xff6935, luce=new T.Color(colore);
  const W=new T.Group();
  scene.add(W);
  const arena=envObj[envKey].W;
  arena.visible=false;
  const lucePrima=[hemi.intensity,sun.intensity,sun.color.clone(),sun.position.clone()];
  hemi.intensity=1.38;
  sun.color.set(gelo?0xcbdfff:0xffc28f);sun.intensity=2.1;sun.position.set(-4,7,-4);
  function mesh(geo,mat,parent=W){
    const o=new T.Mesh(geo,mat);parent.add(o);return o
  }
  if(!fondali.has(nome)){
    const tex=new T.TextureLoader().load(gelo?'assets/osservatorio.webp':'assets/fucina.webp');
    tex.colorSpace=T.SRGBColorSpace;fondali.set(nome,tex)
  }
  const cielo=fondali.get(nome);
  const fondo=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:cielo,fog:false}));
  fondo.position.set(0,1.6,-40);
  // Raggio riflesso sul piano bagnato: campiona il panorama e i segmenti delle lame.
  const unif={cielo:{value:cielo},pietra:{value:trama('acciaio')},t:{value:0},
    tinta:{value:luce},scala:{value:new T.Vector2()},inizio:{value:d.sab.base},fine:{value:d.sab.tip},
    base2:{value:d.seconda?.base||d.sab.base},punta2:{value:d.seconda?.tip||d.sab.tip},
    acceso:{value:0},pioggia:{value:gelo?1:0}};
  const suolo=mesh(new T.CircleGeometry(14,96),new T.ShaderMaterial({
    uniforms:unif,
    vertexShader:`
      varying vec3 mondo;
      void main(){
        mondo=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(mondo,1.);
      }`,
    fragmentShader:`
      varying vec3 mondo;
      uniform sampler2D cielo,pietra;
      uniform float t,acceso,pioggia;
      uniform vec3 tinta,inizio,fine;
      uniform vec2 scala;
      uniform vec3 base2,punta2;
      float lama(vec3 inizio,vec3 fine,vec3 v,float acqua){
        vec3 a=inizio-mondo,b=fine-inizio;
        vec3 h=cross(v,b);
        float dist=abs(dot(a,h))/max(length(h),.0001);
        float tratto=dot(cross(a,v),h)/max(dot(h,h),.0001);
        return exp(-abs(dist+acqua*.4)*11.)*smoothstep(-.2,.1,tratto)*(1.-smoothstep(.85,1.2,tratto));
      }
      void main(){
        vec2 p=mondo.xz;
        float r=length(p);
        vec3 s=texture2D(pietra,p*.34).rgb;
        float acqua=texture2D(pietra,p*vec2(.72,2.4)+vec2(0.,t*.11)).r-.12;
        vec3 v=reflect(normalize(mondo-cameraPosition),vec3(0.,1.,0.));
        vec3 q=mondo+v*((-40.-mondo.z)/min(v.z,-.01));
        vec2 uv=vec2(q.x,q.y-1.6)/scala+.5;
        uv+=vec2(s.r-.13,acqua)*.21;
        vec3 col=texture2D(cielo,uv).rgb*(.35+.42*pioggia)*(.62+s.r*2.);
        float riflesso=lama(inizio,fine,v,acqua)+lama(base2,punta2,v,acqua)*pioggia;
        float anello=abs(mod(r+.8,1.6)-.8);
        float giunto=abs(fract(atan(p.y,p.x)*3.8197)-.5)*r;
        col+=s*.105+tinta*(.18*exp(-anello*55.)+riflesso*acceso*1.6);
        col*=.52+.48*smoothstep(0.,.019,min(giunto,anello));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  suolo.rotation.x=-Math.PI/2;
  const pietra=new T.MeshStandardMaterial({color:gelo?0xa9b8de:0xd19c7e,map:trama('acciaio'),emissive:gelo?0x171831:0x281619,metalness:.12,roughness:.46});
  const oro=new T.MeshStandardMaterial({color:0xe8b877,emissive:0x382215,roughness:.32,metalness:.3});
  const energia=new T.MeshBasicMaterial({color:luce.clone().multiplyScalar(1.45)});
  const colonne=[],pezzi=[];
  for(const lato of [-1,1])for(let i=0;i<3;i++){
    const c=new T.Group();W.add(c);colonne.push(c);
    c.position.set(lato*(4.92+i*.44),0,-5-i*3.1);
    const h=3.45+i*1.37;
    for(let n=0;n<6;n++){
      const parte=mesh(new T.CylinderGeometry(.31,.33,h/6-.018,gelo?10:6),pietra,c);
      parte.position.y=(n+.5)*h/6;
      const bordo=mesh(new T.CylinderGeometry(.345,.345,.051,12),oro,parte);
      bordo.position.y=h/12;
      if(n===0||n===5){
        const capitello=mesh(new T.CylinderGeometry(.43,.34,.23,12),oro,parte);
        capitello.position.y=(n?1:-1)*(h/12-.115);if(!n)capitello.rotation.z=Math.PI
      }
      if(n===4){
        const runa=mesh(new T.CylinderGeometry(.329,.329,.017,12),energia,parte);
        runa.position.y=h/12-.09
      }
    }
    const cuspide=mesh(new T.OctahedronGeometry(.19),new T.MeshStandardMaterial({color:colore,emissive:colore,emissiveIntensity:.42,flatShading:true}),c);
    cuspide.scale.y=2;cuspide.position.y=h+.51
  }
  function crollo(lato,passato=false){
    const c=colonne[lato>0?3:0];
    for(const m of c.children.slice(1)){
      if(passato){m.visible=false;continue}
      W.attach(m);pezzi.push({m,v:V(lato*rand(.6,2.8),rand(.2,2.7),rand(-1.6,1.2)),rot:rand(-4,4)});
      sparks.emit(m.position,18,colore,3,.8)
    }
    if(!passato)sfx.boom()
  }
  // Pioggia inclinata e braci ascendenti in un'unica chiamata di disegno.
  const n=isTouch?290:680;
  const pos=new T.BufferAttribute(new Float32Array(n*6),3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',pos);
  const meteo=new T.LineSegments(geo,new T.LineBasicMaterial({color:gelo?0xb9caff:0xff8832,
    transparent:true,opacity:gelo?.32:.83,blending:T.AdditiveBlending,depthWrite:false}));
  meteo.frustumCulled=false;W.add(meteo);
  for(let i=0;i<n;i++)pos.setXYZ(i*2,rand(-10,10),rand(0,8),rand(-13,-1.6));
  const polvere=new T.Points(geo,new T.PointsMaterial({color:colore,size:.054,map:dotTex,
    transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending}));
  if(!gelo)W.add(polvere);
  let t=0,fase=d.phase(),lampo=0,prossimo=2.2;
  if(fase>=2)crollo(-1,true);
  if(fase>=3)crollo(1,true);
  return {nome,update(dt){
    t+=dt;
    const h=64*Math.max(1,camera.aspect/(16/9));
    fondo.scale.set(h*16/9,h,1);unif.scala.value.set(fondo.scale.x,h);
    unif.t.value=t;unif.acceso.value=d.sab.group.visible?d.sab.ign:0;
    while(fase<d.phase()){fase++;crollo(fase===2?-1:1)}
    for(const {m,v,rot} of pezzi){
      if(m.position.y< -4)continue;
      v.y-=9.81*dt;m.position.addScaledVector(v,dt);m.rotation.z+=rot*dt;
      if(m.position.y<.34&&v.y<0&&Math.abs(m.position.x)<10){
        m.position.y=.34;v.y*=-.29;v.x*=.8
      }
    }
    if(gelo&&!riduci&&t>prossimo){
      lampo=1;prossimo=t+rand(6,11);sfx.noise(1.6,'lowpass',420,60,.85,.25,.23)
    }
    lampo*=Math.exp(-dt*5);
    fondo.material.color.setScalar(1+1.6*lampo);sun.intensity=2.1+3*lampo;
    for(let j=0;j<n*2;j+=2){
      const x=pos.getX(j)+dt*(gelo?-.9:.36*Math.sin(j+t));
      let y=pos.getY(j)+dt*(gelo?-8-j%5:.65+j%7*.17);
      const z=pos.getZ(j);
      if(y<0||y>8||Math.abs(x)>11){
        pos.setXYZ(j,rand(-10,10),gelo?8:0,z)
      }else pos.setXYZ(j,x,y,z);
      pos.setXYZ(j+1,pos.getX(j)+(gelo?.019:.005),pos.getY(j)+(gelo?.19:.034),z)
    }
    pos.needsUpdate=true
  },dispose(){
    scene.remove(W);arena.visible=true;
    hemi.intensity=lucePrima[0];sun.intensity=lucePrima[1];sun.color.copy(lucePrima[2]);sun.position.copy(lucePrima[3]);
    const risorse=new Set();
    W.traverse(o=>{if(o.geometry){risorse.add(o.geometry);risorse.add(o.material)}});
    for(const r of risorse)r.dispose()
  }}
}
