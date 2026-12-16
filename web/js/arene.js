// Arene: cielo, luci, Santuario Orbitale, Dune di Kessara, Caldera di Vorhal, atmosfera per modalità.
import * as THREE from 'three';
import {clamp,rand,smooth,V,mkCanvas,tex,dotTex} from './util.js';
import {G,scene} from './motore.js';

/* ================= WORLD ================= */
export const C3=(r,g,b)=>new THREE.Color(r,g,b);
export const skyU={uTime:{value:0},uTop:{value:C3(.004,.005,.02)},uHor:{value:C3(.05,.025,.08)},uLow:{value:C3(.05,.025,.08)},uTint:{value:C3(.34,.1,.22)},
  uStar:{value:1},uNeb:{value:1},uAsh:{value:0},
  uS1d:{value:V(0,1,0)},uS1c:{value:C3(0,0,0)},uS1s:{value:.03},uS2d:{value:V(0,1,0)},uS2c:{value:C3(0,0,0)},uS2s:{value:.02}};
export const sky=new THREE.Mesh(new THREE.SphereGeometry(600,48,24),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime,uStar,uNeb,uAsh,uS1s,uS2s;uniform vec3 uTop,uHor,uLow,uTint,uS1d,uS1c,uS2d,uS2c;varying vec3 vD;
  float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
  vec3 sun(vec3 d,vec3 sd,vec3 c,float s){float k=dot(d,normalize(sd));return c*(smoothstep(cos(s),cos(s*.75),k)*1.15+pow(max(k,0.),160.)*.28+pow(max(k,0.),14.)*.07);}
  void main(){vec3 d=normalize(vD);float h=d.y;
    vec3 col=mix(uHor,uTop,smoothstep(-.02,.5,h));
    col=mix(col,uLow,smoothstep(0.,-.12,h));
    col+=uTint*pow(1.-abs(h),10.)*.35;
    float n=fbm(d*2.6+vec3(0.,0.,uTime*.004));
    col+=uNeb*smoothstep(.48,.9,n)*smoothstep(-.05,.35,h)*mix(vec3(.16,.04,.22),vec3(.03,.1,.24),fbm(d*5.3+3.))*.8;
    float ashM=0.;
    if(uAsh>0.){float a=fbm(vec3(d.x*2.4+uTime*.012,d.y*5.,d.z*2.4-uTime*.006));ashM=smoothstep(.32,.7,a)*smoothstep(-.06,.2,h)*uAsh;
      vec3 ac=mix(vec3(.018,.01,.008),vec3(.32,.07,.015),pow(1.-clamp(h*2.2,0.,1.),3.));col=mix(col,ac,ashM*.92);}
    vec3 sp=d*260.;vec3 cl=floor(sp);float r=h3(cl);
    if(r>.982){vec3 c=cl+.5+(vec3(h3(cl+1.),h3(cl+2.),h3(cl+3.))-.5)*.5;float dd=length(sp-c);float tw=.55+.45*sin(uTime*(1.+r*3.)+r*90.);
      col+=uStar*(1.-ashM)*vec3(1.,.93,.88)*smoothstep(.3,0.,dd)*tw*smoothstep(.02,.3,h)*(1.2+3.*step(.997,r));}
    col+=sun(d,uS1d,uS1c,uS1s)+sun(d,uS2d,uS2c,uS2s);
    gl_FragColor=vec4(col,1.);}`}));
scene.add(sky);
export const hemi=new THREE.HemisphereLight(0x7d8cff,0x241228,1.1);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xffc7a6,1.3);sun.position.set(-40,50,-60);scene.add(sun);
export function jitter(geo,a){const p=geo.attributes.position;for(let i=0;i<p.count;i++){p.setX(i,p.getX(i)*(1+rand(-a,a)));p.setZ(i,p.getZ(i)*(1+rand(-a,a)));p.setY(i,p.getY(i)+rand(-a,a)*2)}geo.computeVertexNormals();return geo}
export function terrain(size,seg,fn,flatR,mat){const g=new THREE.PlaneGeometry(size,size,seg,seg),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=-p.getY(i),r=Math.hypot(x,z);p.setZ(i,fn(x,z)*smooth(clamp((r-flatR)/28,0,1)))}
  g.rotateX(-Math.PI/2);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.position.y=-.01;return m}
export function particles(n,size,color,blend,init){const pos=new Float32Array(n*3);for(let i=0;i<n;i++)init(pos,i);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:dotTex,color,transparent:true,opacity:.8,depthWrite:false,blending:blend}));p.frustumCulled=false;return p}

/* --- Santuario Orbitale --- */
export function planetCanvas(){const S=1024,c=mkCanvas(S,S),g=c.getContext('2d'),cx=S/2,cy=S/2,R=S*.24;
  const ring=front=>{g.save();g.translate(cx,cy);g.rotate(-.33);g.scale(1,.27);
    for(let r=R*1.32;r<R*2.05;r+=2){const t=(r-R*1.32)/(R*.73),a=(.25+.4*Math.abs(Math.sin(t*23))+.2*Math.sin(t*7))*(1-t*.55);
      g.strokeStyle=`rgba(${235-t*50|0},${200-t*60|0},${200-t*20|0},${clamp(a*.6,0,1)})`;g.lineWidth=2.3;g.beginPath();front?g.arc(0,0,r,0,Math.PI):g.arc(0,0,r,Math.PI,Math.PI*2);g.stroke()}
    g.restore()};
  ring(false);
  g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();g.translate(cx,cy);g.rotate(-.33);
  for(let y=-R;y<R;y+=3){const t=y/R,v=Math.sin(t*11)+.5*Math.sin(t*27+1)+.3*Math.sin(t*53);g.fillStyle=`hsl(${16+v*14},${48+v*8}%,${58+v*8}%)`;g.fillRect(-R,y,2*R,3.6)}
  g.restore();
  g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();
  const sh=g.createRadialGradient(cx-R*.5,cy-R*.45,R*.1,cx-R*.15,cy-R*.05,R*1.3);sh.addColorStop(0,'rgba(255,240,225,.18)');sh.addColorStop(.5,'rgba(20,8,30,0)');sh.addColorStop(.8,'rgba(14,5,30,.78)');sh.addColorStop(1,'rgba(6,2,16,.97)');g.fillStyle=sh;g.fillRect(0,0,S,S);g.restore();
  ring(true);return c}
export function stoneCanvas(base,hue,light){const S=512,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,S,S);
  const n=4,ts=S/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const l=light+Math.random()*7;g.fillStyle=`hsl(${hue+Math.random()*20},${hue<100?35:10}%,${l}%)`;g.fillRect(i*ts+3,j*ts+3,ts-6,ts-6)}
  for(let k=0;k<5000;k++){g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},${Math.random()<.5?255:0},${Math.random()*.05})`;g.fillRect(Math.random()*S,Math.random()*S,2,2)}
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=5;for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*ts,0);g.lineTo(i*ts,S);g.stroke();g.beginPath();g.moveTo(0,i*ts);g.lineTo(S,i*ts);g.stroke()}
  return c}
export const ringMat=new THREE.MeshBasicMaterial({color:C3(.25,.6,1).multiplyScalar(1.3),transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false});
export function buildSpace(){const W=new THREE.Group();
  const planet=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshBasicMaterial({map:tex(planetCanvas()),transparent:true,depthWrite:false,fog:false}));
  planet.position.set(-125,118,-410);planet.lookAt(0,1.6,0);W.add(planet);
  {const c=mkCanvas(256,256),g=c.getContext('2d');const gr=g.createRadialGradient(100,100,6,128,128,110);gr.addColorStop(0,'#eef2ff');gr.addColorStop(.7,'#9aa6d8');gr.addColorStop(.98,'#38406a');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(128,128,110,0,7);g.fill();
    for(let i=0;i<14;i++){g.fillStyle=`rgba(60,70,120,${rand(.1,.3)})`;g.beginPath();g.arc(rand(60,190),rand(60,190),rand(5,18),0,7);g.fill()}
    const moon=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,fog:false}));moon.position.set(170,140,-380);moon.lookAt(0,1.6,0);W.add(moon)}
  const floor=new THREE.Mesh(new THREE.CircleGeometry(40,96),new THREE.MeshStandardMaterial({map:tex(stoneCanvas('#262833',235,13),36),roughness:.82,metalness:.15}));
  floor.rotation.x=-Math.PI/2;W.add(floor);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(40,38,5,96,1,true),new THREE.MeshStandardMaterial({color:0x14151c,roughness:.9}));rim.position.y=-2.5;W.add(rim);
  for(const r of [2.6,6,11.5,19,29]){const m=new THREE.Mesh(new THREE.RingGeometry(r-.035,r+.035,160),ringMat);m.rotation.x=-Math.PI/2;m.position.y=.008;W.add(m)}
  const c=mkCanvas(512,512),g=c.getContext('2d');g.fillStyle='#4a4458';g.fillRect(0,0,512,512);
  for(let k=0;k<260;k++){const x=Math.random()*512,y=Math.random()*512,r=rand(20,70),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(255,255,255,${rand(.05,.16)})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;
    for(const dx of [-512,0,512])for(const dy of [-512,0,512]){g.save();g.translate(dx,dy);g.fillRect(x-r,y-r,r*2,r*2);g.restore()}}
  const cloudTex=tex(c,10);
  const clouds=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),new THREE.MeshBasicMaterial({map:cloudTex,color:0x7a5aa8,transparent:true,opacity:.9,depthWrite:false}));clouds.rotation.x=-Math.PI/2;clouds.position.y=-16;W.add(clouds);
  const stoneMat=new THREE.MeshStandardMaterial({color:0x3a3c4a,roughness:.85,metalness:.1}),crystalMat=new THREE.MeshBasicMaterial({color:C3(.35,.7,1).multiplyScalar(2.2)}),crystals=[];
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2+.13,h=i%3===1?rand(3,5):rand(8,14),p=new THREE.Group();
    const col=new THREE.Mesh(new THREE.BoxGeometry(1.3,h,1.3),stoneMat);col.position.y=h/2;p.add(col);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.8,.5,1.8),stoneMat);cap.position.y=h;p.add(cap);
    const strip=new THREE.Mesh(new THREE.BoxGeometry(.08,h*.7,.08),crystalMat);strip.position.set(0,h*.45,.66);p.add(strip);
    if(h>6){const cr=new THREE.Mesh(new THREE.OctahedronGeometry(.45),crystalMat);cr.position.y=h+1.1;p.add(cr);crystals.push(cr)}
    p.position.set(Math.sin(a)*33,0,Math.cos(a)*33);p.lookAt(0,0,0);W.add(p)}
  const sm=new THREE.MeshStandardMaterial({color:0x07060c,roughness:1,flatShading:true});
  for(let i=0;i<34;i++){const a=rand(0,Math.PI*2),r=rand(120,260),h=rand(25,110),s=new THREE.Mesh(new THREE.ConeGeometry(rand(6,18),h,5+(Math.random()*3|0)),sm);s.position.set(Math.sin(a)*r,h/2-20,Math.cos(a)*r);s.rotation.y=rand(0,3);W.add(s)}
  const dust=particles(500,.06,0x9fb4ff,THREE.AdditiveBlending,(p,i)=>{p[i*3]=rand(-14,14);p[i*3+1]=rand(0,7);p[i*3+2]=rand(-26,4)});dust.material.opacity=.45;W.add(dust);
  return{W,update(dt){cloudTex.offset.x+=dt*.002;cloudTex.offset.y+=dt*.001;for(const c of crystals){c.rotation.y+=dt*.6}dust.rotation.y=Math.sin(G.time*.05)*.05}}}

/* --- Dune di Kessara (deserto al tramonto) --- */
export function sandCanvas(){const S=512,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle='#c98b55';g.fillRect(0,0,S,S);
  for(let y=0;y<S;y+=3){const a=.05+.05*Math.sin(y*.21);g.fillStyle=`rgba(120,60,25,${a})`;g.fillRect(0,y+Math.sin(y*.05)*3,S,1.5)}
  for(let k=0;k<9000;k++){const l=Math.random();g.fillStyle=l<.5?`rgba(255,220,170,${Math.random()*.12})`:`rgba(90,45,20,${Math.random()*.12})`;g.fillRect(Math.random()*S,Math.random()*S,2,2)}
  return c}
export function plazaCanvas(){const S=1024,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle='#8a6142';g.fillRect(0,0,S,S);
  const cx=S/2;for(let r=0;r<S/2;r+=48){const n=Math.max(6,Math.floor(r*.12));for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;
    g.beginPath();g.arc(cx,cx,r+44,a0+.01,a1-.01);g.arc(cx,cx,Math.max(r,1),a1-.01,a0+.01,true);g.closePath();g.fillStyle=`hsl(${24+Math.random()*10},${30+Math.random()*12}%,${38+Math.random()*12}%)`;g.fill()}}
  g.globalCompositeOperation='multiply';for(let k=0;k<70;k++){g.strokeStyle='rgba(70,40,20,.5)';g.lineWidth=1.5;g.beginPath();let x=Math.random()*S,y=Math.random()*S;g.moveTo(x,y);for(let s=0;s<6;s++){x+=rand(-30,30);y+=rand(-30,30);g.lineTo(x,y)}g.stroke()}
  g.globalCompositeOperation='source-over';
  const gr=g.createRadialGradient(cx,cx,S*.3,cx,cx,S*.5);gr.addColorStop(0,'rgba(201,139,85,0)');gr.addColorStop(1,'rgba(201,139,85,1)');g.fillStyle=gr;g.fillRect(0,0,S,S);
  return c}
export function buildDesert(){const W=new THREE.Group();
  const sandMat=new THREE.MeshStandardMaterial({map:tex(sandCanvas(),70),color:0xffffff,roughness:1});
  const dfn=(x,z)=>{const a=Math.sin(x*.045+Math.sin(z*.021)*2.2),b=Math.sin(z*.06+x*.013);return Math.max(0,a)**1.6*5+b*1.6+1.6+Math.sin(x*.11+z*.07)*.5};
  const hAt=(x,z)=>dfn(x,z)*smooth(clamp((Math.hypot(x,z)-30)/28,0,1))-.15;
  W.add(terrain(700,180,dfn,30,sandMat));
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(15,96),new THREE.MeshStandardMaterial({map:tex(plazaCanvas()),roughness:.95}));plaza.rotation.x=-Math.PI/2;plaza.position.y=.012;W.add(plaza);
  const rockMat=new THREE.MeshStandardMaterial({color:0xa4583a,roughness:1,flatShading:true}),stone=new THREE.MeshStandardMaterial({color:0xb58a5e,roughness:.95,flatShading:true});
  // muro diroccato attorno all'arena
  for(let i=0;i<26;i++){const a=i/26*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(a),-Math.cos(a)))<.5)continue;if(Math.random()<.25)continue;
    const h=rand(.5,1.9),b=new THREE.Mesh(jitter(new THREE.BoxGeometry(rand(1.6,2.6),h,.8,2,2,1),.05),stone);b.position.set(Math.sin(a)*15.6,h/2,Math.cos(a)*15.6);b.rotation.y=a+rand(-.1,.1);b.rotation.z=rand(-.06,.06);W.add(b)}
  // mesa e pinnacoli lontani
  for(let i=0;i<16;i++){const a=rand(-2.6,2.6)+Math.PI,r=rand(90,230),h=rand(25,75),w=rand(10,30);
    const m=new THREE.Mesh(jitter(new THREE.CylinderGeometry(w*rand(.6,.95),w,h,9,6),.1),rockMat);m.position.set(Math.sin(a)*r,h/2-3,Math.cos(a)*r);m.rotation.y=rand(0,3);W.add(m);
    if(Math.random()<.5){const cap=new THREE.Mesh(jitter(new THREE.CylinderGeometry(w*.7,w*.65,h*.12,8,1),.08),rockMat);cap.position.set(m.position.x,h-3+h*.04,m.position.z);W.add(cap)}}
  for(let i=0;i<10;i++){const a=rand(0,Math.PI*2),r=rand(60,140),h=rand(10,32),m=new THREE.Mesh(jitter(new THREE.ConeGeometry(rand(2,5),h,7,4),.12),rockMat);m.position.set(Math.sin(a)*r,h/2-1,Math.cos(a)*r);W.add(m)}
  // arco di roccia
  const arch=new THREE.Mesh(jitter(new THREE.TorusGeometry(14,3.4,8,18,Math.PI),.06),rockMat);arch.position.set(-55,-2,-85);arch.rotation.y=.5;W.add(arch);
  // villaggio di case a cupola
  const adobe=new THREE.MeshStandardMaterial({color:0xe2c49a,roughness:1}),darkDoor=new THREE.MeshBasicMaterial({color:0x1a0e08});
  const huts=[[34,-30,2.6],[40,-22,1.8],[29,-40,2],[44,-36,3.2],[-38,-34,2.4],[-46,-26,1.7]];
  for(const [x,z,s] of huts){const h=new THREE.Group();const d=new THREE.Mesh(new THREE.SphereGeometry(s,20,12,0,Math.PI*2,0,Math.PI/2),adobe);h.add(d);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(s,s*1.04,s*.35,20),adobe);base.position.y=s*.17-.05;h.add(base);
    const door=new THREE.Mesh(new THREE.BoxGeometry(s*.5,s*.75,.3),darkDoor);door.position.set(0,s*.37,s*.97);h.add(door);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(s*.32,s*.06,6,16),adobe);ring.position.set(0,s*.37,s*.98);h.add(ring);
    if(s>2.2){const sd=new THREE.Mesh(new THREE.SphereGeometry(s*.45,14,8,0,Math.PI*2,0,Math.PI/2),adobe);sd.position.set(s*.75,0,s*.4);h.add(sd)}
    h.position.set(x,hAt(x,z),z);h.lookAt(0,h.position.y,0);W.add(h)}
  // torri di condensazione
  const metal=new THREE.MeshStandardMaterial({color:0x8a8a90,metalness:.7,roughness:.45});
  for(const [x,z] of [[26,-26],[-30,-30],[48,-12]]){const t=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,6,10),metal);pole.position.y=3;t.add(pole);
    for(const y of [1.5,3.6,5.6]){const d=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.12,14),metal);d.position.y=y;t.add(d)}
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.3,.8,10),metal);tip.position.y=6.4;t.add(tip);t.position.set(x,hAt(x,z),z);W.add(t)}
  // scheletro di una creatura gigante mezzo sepolto
  const bone=new THREE.MeshStandardMaterial({color:0xe9dcc3,roughness:.8});
  for(let i=0;i<7;i++){const rib=new THREE.Mesh(new THREE.TorusGeometry(7-Math.abs(i-3)*.9,.35,8,20,Math.PI*.82),bone);rib.position.set(60+i*3.2,-1.5,-55-i*1.2);rib.rotation.set(0,1.2,.25);W.add(rib)}
  const spineB=new THREE.Mesh(new THREE.CylinderGeometry(.5,.35,26,8),bone);spineB.position.set(70,4.6,-59);spineB.rotation.z=Math.PI/2;spineB.rotation.y=-.37;W.add(spineB);
  const skull=new THREE.Mesh(jitter(new THREE.SphereGeometry(3.2,10,8),.08),bone);skull.scale.set(1.5,.8,1);skull.position.set(54,.6,-52);W.add(skull);
  // due lune pallide
  for(const [x,y,z,s] of [[120,150,-380,20],[165,128,-370,9]]){const m=new THREE.Mesh(new THREE.CircleGeometry(s,32),new THREE.MeshBasicMaterial({color:C3(1,.85,.8),transparent:true,opacity:.35,fog:false,depthWrite:false}));m.position.set(x,y,z);m.lookAt(0,1.6,0);W.add(m)}
  // sabbia nel vento
  const sand=particles(420,.05,0xffd2a0,THREE.NormalBlending,(p,i)=>{p[i*3]=rand(-25,25);p[i*3+1]=rand(0,3);p[i*3+2]=rand(-30,5)});sand.material.opacity=.55;W.add(sand);
  const sp=sand.geometry.attributes.position;
  return{W,update(dt){for(let i=0;i<sp.count;i++){let x=sp.getX(i)+dt*(3+(i%7));if(x>25)x=-25;sp.setX(i,x);sp.setY(i,Math.abs(sp.getY(i)+Math.sin(G.time*2+i)*dt*.6)%3)}sp.needsUpdate=true}}}

/* --- Caldera di Vorhal (vulcano, buio) --- */
export function basaltCanvas(){const S=512,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle='#211d1d';g.fillRect(0,0,S,S);
  for(let k=0;k<7000;k++){g.fillStyle=`rgba(${Math.random()<.6?140:10},${Math.random()<.6?130:8},${Math.random()<.6?125:8},${Math.random()*.1})`;g.fillRect(Math.random()*S,Math.random()*S,2+Math.random()*3,2)}
  return c}
export function crackCanvas(dense){const S=512,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);g.lineCap='round';
  for(let k=0;k<dense;k++){let x=Math.random()*S,y=Math.random()*S;const w=rand(1,3.5);g.strokeStyle=`rgba(255,${120+Math.random()*80|0},40,${rand(.5,1)})`;g.lineWidth=w;g.shadowColor='#ff6a20';g.shadowBlur=8;g.beginPath();g.moveTo(x,y);
    for(let s=0;s<rand(4,9);s++){x+=rand(-26,26);y+=rand(-26,26);g.lineTo(x,y)}g.stroke()}
  return c}
export function hexCanvas(){const S=1024,c=mkCanvas(S,S),g=c.getContext('2d');g.fillStyle='#ff5a18';g.fillRect(0,0,S,S);const r=44,h=r*Math.sqrt(3);
  for(let row=-1;row<S/h+1;row++)for(let col=-1;col<S/(r*1.5)+1;col++){const x=col*r*1.5,y=row*h+(col%2?h/2:0);g.beginPath();for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.lineTo(x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3))}g.closePath();g.fillStyle=`hsl(10,${6+Math.random()*6}%,${9+Math.random()*7}%)`;g.fill()}
  return c}
export const lavaU={uTime:{value:0}};
export const lavaMat=new THREE.ShaderMaterial({uniforms:lavaU,
  vertexShader:`varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uTime;varying vec2 vW;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p*=2.1;a*=.5;}return s;}
  void main(){float n=fbm(vW*.32+vec2(uTime*.12,uTime*.05));float m=fbm(vW*.8-vec2(uTime*.08,-uTime*.03)+n*2.4);
    float v=smoothstep(.32,.78,m*.65+n*.45);vec3 c=mix(vec3(.09,.015,.004),vec3(2.6,.62,.09),v);c+=vec3(2.2,1.3,.4)*pow(v,7.)*1.6;gl_FragColor=vec4(c,1.);}`});
export function buildVolcano(){const W=new THREE.Group();
  const crackT=tex(crackCanvas(26),18);
  const groundMat=new THREE.MeshStandardMaterial({map:tex(basaltCanvas(),40),color:0x9a8c88,roughness:.95,emissive:0xff4a12,emissiveMap:crackT,emissiveIntensity:.9});
  W.add(terrain(700,140,(x,z)=>{const a=Math.sin(x*.07+Math.sin(z*.05)*1.6)*Math.sin(z*.06);return Math.abs(a)*9+Math.sin(x*.21)*Math.cos(z*.17)*1.6+2.5},30,groundMat));
  const arena=new THREE.Mesh(new THREE.CircleGeometry(14.6,96),new THREE.MeshStandardMaterial({map:tex(hexCanvas(),3),emissiveMap:tex(hexCanvas(),3),emissive:0xff3a08,emissiveIntensity:.25,roughness:.8,metalness:.2}));
  arena.rotation.x=-Math.PI/2;arena.position.y=.012;W.add(arena);
  // fossato di lava con un ponte verso i nemici
  const gap=.5,moat=new THREE.Mesh(new THREE.RingGeometry(15.4,19.5,120,1,Math.PI/2+gap,Math.PI*2-gap*2),lavaMat);moat.rotation.x=-Math.PI/2;moat.position.y=.03;W.add(moat);
  const rim=new THREE.MeshStandardMaterial({color:0x1a1514,roughness:.9,flatShading:true});
  for(const r of [15.1,19.8]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,.32,5,120,Math.PI*2-gap*2),rim);t.rotation.set(-Math.PI/2,0,Math.PI/2+gap);t.position.y=.05;W.add(t)}
  const bridge=new THREE.Mesh(new THREE.BoxGeometry(14.6,.12,5.2),new THREE.MeshStandardMaterial({map:tex(basaltCanvas(),4),roughness:.9}));bridge.position.set(0,.04,-17.4);W.add(bridge);
  // rocce frastagliate
  const rockM=new THREE.MeshStandardMaterial({color:0x17120f,roughness:1,flatShading:true});
  for(let i=0;i<40;i++){const a=rand(0,Math.PI*2),r=rand(24,150),h=rand(3,22),m=new THREE.Mesh(jitter(new THREE.ConeGeometry(rand(1.2,5),h,6,3),.18),rockM);m.position.set(Math.sin(a)*r,h/2-.5,Math.cos(a)*r);m.rotation.z=rand(-.25,.25);
    if(Math.abs(m.position.x)<9&&m.position.z<-14&&m.position.z>-34)continue;W.add(m)}
  // il vulcano
  const streak=mkCanvas(256,512),sg=streak.getContext('2d');sg.fillStyle='#000';sg.fillRect(0,0,256,512);
  for(let k=0;k<22;k++){let x=Math.random()*256,y=0;sg.strokeStyle=`rgba(255,${100+Math.random()*90|0},30,${rand(.4,1)})`;sg.lineWidth=rand(1.5,4);sg.beginPath();sg.moveTo(x,y);while(y<rand(150,420)){y+=rand(10,24);x+=rand(-6,6);sg.lineTo(x,y)}sg.stroke()}
  const vt=new THREE.CanvasTexture(streak);vt.colorSpace=THREE.SRGBColorSpace;vt.wrapS=THREE.RepeatWrapping;vt.repeat.x=4;
  const vol=new THREE.Mesh(jitter(new THREE.CylinderGeometry(14,130,120,28,10,true),.03),new THREE.MeshStandardMaterial({color:0x140f0d,roughness:1,flatShading:true,emissive:0xff5010,emissiveMap:vt,emissiveIntensity:2.2,side:THREE.DoubleSide}));
  vol.position.set(70,52,-330);W.add(vol);
  const crater=new THREE.Mesh(new THREE.CircleGeometry(14,24),new THREE.MeshBasicMaterial({color:C3(3,.9,.2)}));crater.rotation.x=-Math.PI/2;crater.position.set(70,111.5,-330);W.add(crater);
  const glowS=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:C3(2,.5,.1),transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glowS.scale.set(120,70,1);glowS.position.set(70,118,-325);W.add(glowS);
  const smokeM=[],smoke=[];for(let i=0;i<14;i++){const m=new THREE.SpriteMaterial({map:dotTex,color:0x2a1c18,transparent:true,opacity:.5,depthWrite:false,fog:false});const s=new THREE.Sprite(m);s.userData.t=i/14;W.add(s);smoke.push(s)}
  // luci della lava
  const lavaLights=[];for(const [x,z] of [[-14,-9],[14,-9],[0,17],[-15,9],[15,9]]){const l=new THREE.PointLight(0xff5a1a,9,26,1.3);l.position.set(x,1.2,z);W.add(l);lavaLights.push(l)}
  // braci e cenere
  const emb=particles(380,.07,C3(2.4,.8,.2),THREE.AdditiveBlending,(p,i)=>{const a=rand(0,Math.PI*2),r=rand(14,22);p[i*3]=Math.sin(a)*r;p[i*3+1]=rand(0,8);p[i*3+2]=Math.cos(a)*r});W.add(emb);
  const ash=particles(300,.05,0x6a625e,THREE.NormalBlending,(p,i)=>{p[i*3]=rand(-20,20);p[i*3+1]=rand(0,12);p[i*3+2]=rand(-30,6)});ash.material.opacity=.6;W.add(ash);
  const ep=emb.geometry.attributes.position,ap=ash.geometry.attributes.position;
  return{W,update(dt){lavaU.uTime.value=G.time;groundMat.emissiveIntensity=.75+.25*Math.sin(G.time*1.3);
    lavaLights.forEach((l,i)=>l.intensity=8+Math.sin(G.time*7+i*2)*1.2+Math.random()*1.2);
    for(let i=0;i<ep.count;i++){let y=ep.getY(i)+dt*(1+(i%5)*.4);if(y>9){y=0}ep.setY(i,y);ep.setX(i,ep.getX(i)+Math.sin(G.time*2+i)*dt*.3)}ep.needsUpdate=true;
    for(let i=0;i<ap.count;i++){let y=ap.getY(i)-dt*(.3+(i%4)*.1);if(y<0)y=12;ap.setY(i,y);ap.setX(i,ap.getX(i)+dt*.4)}ap.needsUpdate=true;
    for(const s of smoke){s.userData.t=(s.userData.t+dt*.03)%1;const t=s.userData.t;s.position.set(70+t*60+Math.sin(t*6)*6,115+t*140,-330);s.scale.setScalar(30+t*90);s.material.opacity=.55*Math.sin(t*Math.PI)}}}}

/* --- environment switching --- */
export const ENVS={
  space:{name:'Santuario Orbitale',sub:'Piattaforma sopra le nuvole',build:buildSpace,
    sky:{top:[.004,.005,.02],hor:[.05,.025,.08],low:[.05,.025,.08],tint:[.34,.1,.22],star:1,neb:1,ash:0},fogD:.011,fogMul:1,hemi:[0x7d8cff,0x241228,1.1],sun:[0xffc7a6,1.3,[-40,50,-60]],ring:[.25,.6,1]},
  desert:{name:'Dune di Kessara',sub:'Il tramonto dei due soli',build:buildDesert,
    sky:{top:[.03,.03,.11],hor:[.82,.32,.1],low:[.75,.32,.12],tint:[.9,.28,.06],star:.4,neb:0,ash:0,s1:[[-.42,.055,-1],[1.15,.5,.1],.042],s2:[[-.14,.12,-1],[1.05,.72,.2],.026]},fogD:.0055,fogMul:.62,hemi:[0xffb27a,0x7a4020,1.35],sun:[0xffa060,2.6,[-50,9,-120]]},
  volcano:{name:'Caldera di Vorhal',sub:'Fiumi di lava nel buio',build:buildVolcano,
    sky:{top:[.004,.002,.002],hor:[.08,.018,.008],low:[.1,.025,.01],tint:[.45,.07,.02],star:.3,neb:0,ash:1},fogD:.016,fogMul:1,hemi:[0x6a3030,0x2a0805,.55],sun:[0xff6030,.5,[20,40,-80]]}};
export const MODE_TINT={training:null,waves:{tint:[.45,.2,.06],ring:[1,.55,.2]},duel:{tint:[.55,.04,.05],ring:[1,.18,.12]}};
export let envKey=null,envObj={};
export function useEnv(k){if(!ENVS[k])k='space';envKey=k;
  for(const n in ENVS){const e=ENVS[n];if(n===k&&!envObj[n]){envObj[n]=e.build();scene.add(envObj[n].W)}if(envObj[n])envObj[n].W.visible=n===k}
  const e=ENVS[k],s=e.sky;skyU.uTop.value.setRGB(...s.top);skyU.uHor.value.setRGB(...s.hor);skyU.uLow.value.setRGB(...s.low);skyU.uStar.value=s.star;skyU.uNeb.value=s.neb;skyU.uAsh.value=s.ash;
  for(const [n,v] of [['1',s.s1],['2',s.s2]]){if(v){skyU['uS'+n+'d'].value.set(...v[0]).normalize();skyU['uS'+n+'c'].value.setRGB(...v[1]);skyU['uS'+n+'s'].value=v[2]}else skyU['uS'+n+'c'].value.setRGB(0,0,0)}
  scene.fog.density=e.fogD;hemi.groundColor.set(e.hemi[1]);hemi.intensity=e.hemi[2];sun.color.set(e.sun[0]);sun.intensity=e.sun[1];sun.position.set(...e.sun[2]);
  atm.tint.setRGB(...s.tint);atm.hemi.set(e.hemi[0]);setAtmos(G.mode?G.mode.key:'training')}
export let atm={tint:C3(.34,.1,.22),hemi:new THREE.Color(0x7d8cff),ring:C3(.25,.6,1)},atmT=null;
export function setAtmos(mk){const e=ENVS[envKey||'space'],mt=envKey==='space'?MODE_TINT[mk]:null;
  atmT={tint:C3(...(mt?mt.tint:e.sky.tint)),hemi:new THREE.Color(e.hemi[0]),ring:C3(...(mt?mt.ring:(e.ring||[.25,.6,1])))}}
export function updAtmos(dt){if(!atmT)return;const k=1-Math.exp(-dt*1.5);for(const n of ['tint','hemi','ring'])atm[n].lerp(atmT[n],k);
  const e=ENVS[envKey],h=e.sky.hor,f=e.fogMul;skyU.uTint.value.copy(atm.tint);
  scene.fog.color.setRGB((h[0]+atm.tint.r*.3)*f,(h[1]+atm.tint.g*.3)*f,(h[2]+atm.tint.b*.3)*f);hemi.color.copy(atm.hemi);ringMat.color.copy(atm.ring).multiplyScalar(1.3)}
export function updEnv(dt){skyU.uTime.value=G.time;if(envObj[envKey])envObj[envKey].update(dt)}
useEnv(G.env);

