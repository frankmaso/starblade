// Modelli 3D dei nemici (allineati ai ritratti di arte/nemici.png) e loro materiali condivisi:
// drone (Addestramento), droide, monoruota e sfera (Ondate), Cavaliere Cremisi (Duello).
import {voltoVhaar} from './vhaar.js';
import {manica,maschera,stivale,stoffa,trama,tunica,veste} from './vesti.js';
import * as THREE from 'three';
import {clamp,lerp,rand,smooth,V,UP,_a,_b,_c,_d,_e,mkCanvas,tex,tipGeo,ik2} from './util.js';
import {G,scene} from './motore.js';
import {C3} from './arene.js';
import {sparks,debris} from './effetti.js';

export const emis=(c,i=2)=>new THREE.MeshStandardMaterial({color:0x110000,emissive:c,emissiveIntensity:i});
export const box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
export const cyl=(r1,r2,h,m,s=10)=>new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,s),m);
// Riflessi condivisi: pannelli di luce fredda e controluce caldo sul metallo.
// La mappa resta locale ai modelli, senza cambiare l'illuminazione delle arene.
const riflessi=(()=>{
  const c=mkCanvas(512,256),x=c.getContext('2d');
  const cielo=x.createLinearGradient(0,0,0,256);
  for(const [t,col] of [[0,'#899abc'],[.46,'#343855'],[.52,'#120f1c'],[1,'#615050']])cielo.addColorStop(t,col);
  x.fillStyle=cielo;x.fillRect(0,0,512,256);
  for(const [u,v,w,h,col] of [[30,48,74,95,'#b1ceff'],[150,75,15,113,'#ff8366'],
    [235,35,100,50,'#ffffff'],[350,58,25,118,'#bbdaff'],[425,80,48,74,'#ffdfce']]){
    x.fillStyle=col;x.fillRect(u,v,w,h)
  }
  const t=tex(c);t.mapping=THREE.EquirectangularReflectionMapping;return t
})();
const metallo={envMap:riflessi,envMapIntensity:2.1};

// Piastra a facce triangolari con un rilievo centrale e contorno simmetrico.
// Coordinate locali in millimetri, UV continue per graffi e crepe.
function piastre(parent,mat,centro,bordo){
  const p=[],uv=[];
  for(const lato of [-1,1])for(let i=0;i<bordo.length;i++){
    const a=bordo[i],b=bordo[(i+1)%bordo.length];
    const verso=(a[0]-centro[0])*(b[1]-centro[1])-(a[1]-centro[1])*(b[0]-centro[0]);
    for(const [x,y,z] of (verso*lato>0?[centro,a,b]:[centro,b,a])){
      p.push(lato*x/1000,y/1000,z/1000);uv.push(.5+lato*x/440,.32+y/520)
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();parent.add(new THREE.Mesh(geo,mat))
}

export const NM=(()=>{const rnd=(a,b)=>a+Math.random()*(b-a);
  // metallo brunito con pannelli, graffi e strisce rosse
  const plate=(base,seam,stripe)=>{const c=mkCanvas(256,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
    for(let i=0;i<900;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.02,.07)})`;x.fillRect(rnd(0,256),rnd(0,256),rnd(1,6),rnd(1,6))}
    x.strokeStyle=seam;x.lineWidth=2;for(const y of[64,140,200]){x.beginPath();x.moveTo(0,y+rnd(-6,6));x.lineTo(256,y+rnd(-6,6));x.stroke()}
    for(let i=0;i<9;i++){const X=rnd(0,256),Y=rnd(0,256);x.beginPath();x.moveTo(X,Y);x.lineTo(X+rnd(-4,4),Y+rnd(40,70));x.stroke()}
    x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=1;for(let i=0;i<40;i++){const X=rnd(0,256),Y=rnd(0,256);x.beginPath();x.moveTo(X,Y);x.lineTo(X+rnd(-18,18),Y+rnd(-6,6));x.stroke()}
    if(stripe){x.fillStyle=stripe;for(const o of[30,52]){x.save();x.translate(150,90);x.rotate(-.6);x.fillRect(-60,o-40,120,12);x.restore()}}
    const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  const gun=plate('#4a4a50','rgba(10,10,14,.75)','rgba(150,28,30,.85)'),bone=plate('#cfc8b8','rgba(60,52,44,.55)',null);
  return{gun:new THREE.MeshStandardMaterial({...metallo,map:gun,color:0xc4c4cc,metalness:.35,roughness:.5}),
    gunDark:new THREE.MeshStandardMaterial({...metallo,color:0x3a3a42,metalness:.35,roughness:.55}),
    side:new THREE.MeshStandardMaterial({...metallo,color:0x3a3a42,metalness:.35,roughness:.55,side:THREE.DoubleSide}),
    steel:new THREE.MeshStandardMaterial({...metallo,color:0xc8ccd4,metalness:.5,roughness:.32}),
    bone:new THREE.MeshStandardMaterial({...metallo,map:bone,color:0xffffff,metalness:.15,roughness:.62}),
    joint:new THREE.MeshStandardMaterial({color:0x34353c,metalness:.35,roughness:.5}),
    red:new THREE.MeshStandardMaterial({...metallo,color:0x8e1c1e,metalness:.2,roughness:.6}),
    tire:new THREE.MeshStandardMaterial({...metallo,map:gun,color:0x9a9aa2,metalness:.2,roughness:.72})}})();
export const redTip=emis(0xff2a1a,2.4);
export function starShape(r1,r2,n=4){const sh=new THREE.Shape();for(let i=0;i<=n*2;i++){const a=i/(n*2)*Math.PI*2+Math.PI/2,r=i%2?r2:r1;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}return sh}
// Diaframma scuro e anello interno, sincronizzati con il segnale di fuoco.
function ottica(parent,r,z,scuro,luce){
  const iris=cyl(r*.49,r*.62,r*.14,scuro,24);
  iris.rotation.x=Math.PI/2;iris.position.z=z;parent.add(iris);
  const anello=new THREE.Mesh(new THREE.TorusGeometry(r*.89,r*.073,6,32),NM.steel);
  anello.position.z=z-r*.21;parent.add(anello);
  const centro=cyl(r*.24,r*.26,r*.1,luce,16);
  centro.position.y=r*.095;iris.add(centro)
}
export function makeDrone(){
  const g=new THREE.Group(),eyeM=emis(0xff2a1a,1.5);
  // sfera corazzata a pannelli con strisce rosse
  const body=new THREE.Mesh(new THREE.SphereGeometry(.17,28,18),NM.gun);g.add(body);
  for(const r of[-.5,.5]){const seam=new THREE.Mesh(new THREE.TorusGeometry(.171,.004,4,40),NM.gunDark);seam.rotation.y=r;g.add(seam)}
  // obiettivo: alloggiamento ad anello + lente rossa
  const hous=cyl(.075,.085,.06,NM.gunDark,24);hous.rotation.x=Math.PI/2;hous.position.z=.145;g.add(hous);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.068,.012,8,28),NM.steel);rim.position.z=.177;g.add(rim);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.05,16,10),eyeM);eye.scale.z=.6;eye.position.z=.172;g.add(eye);
  ottica(g,.05,.202,NM.gunDark,eyeM);
  // spuntoni con punta luminosa
  const sg=new THREE.CylinderGeometry(.016,.032,.07,10),tg=new THREE.SphereGeometry(.014,8,6);
  for(const d of [[0,1,0],[0,-1,0],[.85,.45,-.2],[-.85,.45,-.2],[.8,-.5,-.25],[-.8,-.5,-.25],[0,.3,-.95]]){const n=V(...d).normalize(),q=new THREE.Quaternion().setFromUnitVectors(UP,n);
    const s=new THREE.Mesh(sg,NM.gunDark);s.position.copy(n).multiplyScalar(.19);s.quaternion.copy(q);g.add(s);const t=new THREE.Mesh(tg,redTip);t.position.copy(n).multiplyScalar(.228);g.add(t)}
  // due anelli orbitali in acciaio che ruotano
  const ringG=new THREE.TorusGeometry(.265,.007,4,56);ringG.scale(1,1,2.6);
  for(const [tx,tz,sp] of[[1.2,.35,.9],[.25,-1.1,-.7]]){const piv=new THREE.Group();piv.rotation.set(tx,0,tz);g.add(piv);const r=new THREE.Mesh(ringG,NM.steel);piv.add(r);
    for(let i=0;i<4;i++){const a=i/4*Math.PI*2,k=box(.022,.03,.03,NM.gunDark);k.position.set(Math.cos(a)*.265,Math.sin(a)*.265,0);r.add(k)}
    r.onBeforeRender=()=>{r.rotation.z=G.time*sp}}
  const glow=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(1,.15,.1).multiplyScalar(3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));glow.scale.setScalar(.1);glow.position.z=.19;g.add(glow);
  const thr=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(.3,.6,1).multiplyScalar(2),transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));thr.scale.set(.05,.025,.05);thr.position.y=-.25;g.add(thr);
  return{g,eyeM,glow}}
export function makeDroid(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const visor=emis(0xffa21a,2.2);
  const B=NM.bone,J=NM.joint,Rd=NM.red;
  // piastra tapered: box rastremato (wTop in alto, wBot in basso)
  const taper=(wt,wb,h,d,m)=>{const ge=new THREE.BoxGeometry(1,h,d,1,1,1),P=ge.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setX(i,P.getX(i)*(y>0?wt:wb))}ge.computeVertexNormals();return new THREE.Mesh(ge,m)};
  const pelvis=taper(.24,.14,.13,.15,B);pelvis.position.y=.95;body.add(pelvis);
  const crotch=box(.07,.08,.12,J);crotch.position.y=.88;body.add(crotch);
  const hips=[],knees=[];
  for(const s of [-1,1]){const hip=new THREE.Group();hip.position.set(s*.095,.93,0);body.add(hip);
    const hj=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),J);hip.add(hj);
    const thc=cyl(.03,.026,.42,J,8);thc.position.y=-.22;hip.add(thc);
    const th=taper(.1,.07,.3,.11,B);th.position.set(0,-.19,.012);th.rotation.x=.04;hip.add(th);
    const st=box(.012,.2,.004,Rd);st.position.set(s*.03,-.2,.068);st.rotation.z=s*.25;hip.add(st);
    const kn=new THREE.Group();kn.position.y=-.45;hip.add(kn);
    const kj=new THREE.Mesh(new THREE.SphereGeometry(.042,12,8),J);kn.add(kj);
    const cap=taper(.075,.05,.09,.05,B);cap.position.set(0,-.01,.045);kn.add(cap);
    const shc=cyl(.026,.022,.4,J,8);shc.position.y=-.21;kn.add(shc);
    const sh=taper(.085,.05,.3,.09,B);sh.position.set(0,-.2,.02);kn.add(sh);
    const ft=taper(.05,.08,.05,.22,J);ft.position.set(0,-.445,.05);kn.add(ft);
    const toe=new THREE.Mesh(new THREE.ConeGeometry(.04,.1,4),B);toe.rotation.x=Math.PI/2;toe.rotation.y=Math.PI/4;toe.scale.y=.5;toe.position.set(0,-.455,.19);kn.add(toe);
    hips.push(hip);knees.push(kn)}
  const torso=new THREE.Group();torso.position.y=1.0;torso.rotation.x=.14;body.add(torso);
  // addome a segmenti scuri, petto a V color osso
  for(let i=0;i<3;i++){const r=cyl(.075-i*.004,.085-i*.004,.05,J,10);r.scale.z=.7;r.position.y=.05+i*.055;torso.add(r)}
  const chest=taper(.4,.24,.3,.2,B);chest.position.y=.36;torso.add(chest);
  const keel=taper(.2,.04,.2,.06,B);keel.position.set(0,.3,.1);keel.rotation.x=-.12;torso.add(keel);
  const emb=new THREE.Mesh(new THREE.ShapeGeometry(starShape(.05,.014)),Rd);emb.position.set(0,.335,.152);torso.add(emb);
  piastre(torso,J,[69,431,134],[[2,475,115],[178,493,103],[153,416,107],[16,364,139]]);
  piastre(torso,Rd,[94,477,133],[[0,497,123],[182,503,109],[151,463,114],[0,426,141]]);
  piastre(torso,B,[100,360,144],[[8,404,149],[164,452,113],[131,313,117],[27,266,138]]);
  const pack=box(.22,.26,.1,J);pack.position.set(0,.36,-.13);torso.add(pack);
  const neck=cyl(.022,.026,.12,J,8);neck.position.y=.56;torso.add(neck);
  const head=new THREE.Group();head.position.y=.68;torso.add(head);
  // testa allungata con pinna dorsale e "orecchie" a lama
  const skull=taper(.13,.09,.11,.26,B);skull.position.set(0,.01,.03);head.add(skull);
  const brow=taper(.14,.13,.04,.12,B);brow.position.set(0,.06,.1);brow.rotation.x=.25;head.add(brow);
  const jaw=taper(.08,.05,.05,.12,J);jaw.position.set(0,-.06,.08);head.add(jaw);
  piastre(head,J,[45,12,179],[[0,44,177],[77,42,146],[62,-28,154],[0,-49,173]]);
  const vis=box(.116,.016,.04,visor);vis.position.set(0,.02,.166);head.add(vis);
  const fin=new THREE.Mesh(new THREE.ConeGeometry(.04,.22,4),B);fin.rotation.x=-1.9;fin.scale.z=.25;fin.position.set(0,.08,-.12);head.add(fin);
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.ConeGeometry(.022,.12,4),B);e.position.set(s*.075,.06,-.04);e.rotation.set(-1.2,0,-s*.5);head.add(e)}
  const arms=[];
  for(const s of [-1,1]){const sh=new THREE.Group();sh.position.set(s*.22,.46,0);torso.add(sh);
    const pa=new THREE.Mesh(new THREE.SphereGeometry(.075,14,10,0,Math.PI*2,0,Math.PI*.55),B);pa.scale.set(1.1,.8,1);pa.position.y=.02;pa.rotation.z=-s*.3;sh.add(pa);
    const ps=box(.012,.006,.11,Rd);ps.position.set(s*.03,.07,0);ps.rotation.z=-s*.5;sh.add(ps);
    const up=cyl(.026,.022,.3,J,8);up.position.y=-.15;sh.add(up);const ub=taper(.065,.05,.18,.07,B);ub.position.y=-.14;sh.add(ub);
    const el=new THREE.Group();el.position.y=-.3;sh.add(el);const ej=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),J);el.add(ej);
    const lo=cyl(.022,.018,.28,J,8);lo.position.y=-.14;el.add(lo);const lb=taper(.06,.045,.19,.065,B);lb.position.y=-.13;el.add(lb);
    const hand=box(.05,.07,.04,J);hand.position.y=-.3;el.add(hand);arms.push({sh,el})}
  arms[1].sh.rotation.x=-.5;arms[1].el.rotation.x=-1.05;
  const gun=new THREE.Group();gun.position.set(0,-.3,0);arms[1].el.add(gun);
  const gb=box(.05,.075,.34,J);gb.position.z=.08;gun.add(gb);const gp=box(.052,.03,.2,B);gp.position.set(0,.05,.06);gun.add(gp);
  const gbr=cyl(.016,.016,.16,NM.steel,8);gbr.rotation.x=Math.PI/2;gbr.position.z=.32;gun.add(gbr);
  const muzzle=new THREE.Object3D();muzzle.position.z=.42;gun.add(muzzle);
  gun.rotation.x=Math.PI/2+1.05+.5-Math.PI/2;
  const mg=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(1,.2,.1).multiplyScalar(3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));mg.scale.setScalar(.06);muzzle.add(mg);
  arms[0].sh.rotation.x=.15;arms[0].sh.rotation.z=-.15;
  return{g,body,hips,knees,arms,visor,muzzle,mg,head}}
export function makeRoller(){
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const seam=emis(0xff2a1a,2);
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.3,2),NM.gun);inner.add(core);
  for(const s of [-1,1]){
    const calotta=new THREE.Mesh(new THREE.SphereGeometry(.311,24,12,0,Math.PI*2,0,1.14),NM.red);
    calotta.rotation.z=-s*Math.PI/2;inner.add(calotta);
    const bordo=new THREE.Mesh(new THREE.TorusGeometry(.287,.012,6,32),NM.steel);
    bordo.rotation.y=Math.PI/2;bordo.position.x=s*.124;inner.add(bordo)
  }
  const band=new THREE.Mesh(new THREE.TorusGeometry(.302,.022,8,40),seam);band.rotation.y=Math.PI/2;inner.add(band);
  const band2=new THREE.Mesh(new THREE.TorusGeometry(.302,.008,6,40),NM.gunDark);inner.add(band2);
  const sg=new THREE.CylinderGeometry(.012,.05,.16,8),tg=new THREE.SphereGeometry(.018,8,6);
  for(let i=0;i<14;i++){const a=i*Math.PI/7,d=V(i%2?.54:-.54,Math.cos(a),Math.sin(a)).normalize(),s=new THREE.Mesh(sg,NM.gunDark);s.position.copy(d).multiplyScalar(.36);s.quaternion.setFromUnitVectors(UP,d);inner.add(s);
    if(i%2===0){const t=new THREE.Mesh(tg,redTip);t.position.copy(d).multiplyScalar(.445);inner.add(t)}}
  return{g,inner,seam}}
export function makeWheel(){
  // biruota: due ruote corazzate su asse comune, capsula ottagonale con occhio arancio al centro
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const visor=emis(0xff8a1a,2.4),R=.62;
  const spin=new THREE.Group();spin.position.y=R;body.add(spin);
  const tireG=new THREE.CylinderGeometry(R,R,.19,36,1,true);tireG.rotateZ(Math.PI/2);
  const sideG=new THREE.RingGeometry(R-.09,R,36);sideG.rotateY(Math.PI/2);
  const hubGlow=emis(0xff5a12,2.2);
  for(const x of [-.46,.46]){const w=new THREE.Group();w.position.x=x;spin.add(w);
    const t=new THREE.Mesh(tireG,NM.tire);w.add(t);
    for(const sx of[-.085,.085]){const sd=new THREE.Mesh(sideG,NM.side);sd.position.x=sx;w.add(sd)}
    // tacchetti sul battistrada e strisce rosse diagonali
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2,c=box(.2,.032,.105,NM.gunDark);c.position.set(0,Math.cos(a)*(R+.002),Math.sin(a)*(R+.002));c.rotation.x=a;w.add(c);
      if(i%3===0)for(const o of[-.04,.04]){const r=box(.17,.012,.03,NM.red);r.position.set(0,Math.cos(a+o)*(R+.02),Math.sin(a+o)*(R+.02));r.rotation.x=a+o;r.rotation.y=.5;w.add(r)}}
    // cerchio interno e quattro razze robuste
    const inner=new THREE.Mesh(new THREE.TorusGeometry(R-.13,.03,6,32),NM.gunDark);inner.rotation.y=Math.PI/2;w.add(inner);
    for(let i=0;i<4;i++){const sp=box(.05,R-.12,.07,NM.gun);sp.geometry.translate(0,(R-.12)/2,0);sp.rotation.x=i/4*Math.PI*2+.4;w.add(sp)}}
  const glow=new THREE.Mesh(new THREE.TorusGeometry(.085,.016,6,24),hubGlow);glow.rotation.y=Math.PI/2;glow.visible=false;spin.add(glow);
  // capsula sull'asse (non ruota con le ruote)
  const rider=new THREE.Group();rider.position.y=R;body.add(rider);
  const axle=cyl(.045,.045,.96,NM.joint,10);axle.rotation.z=Math.PI/2;rider.add(axle);
  for(const s of[-1,1]){const hb=cyl(.1,.11,.12,NM.gunDark,12);hb.rotation.z=Math.PI/2;hb.position.x=s*.3;rider.add(hb);
    const hr=new THREE.Mesh(new THREE.TorusGeometry(.085,.014,6,24),hubGlow);hr.rotation.y=Math.PI/2;hr.position.x=s*.37;rider.add(hr)}
  const pod=cyl(.26,.26,.34,NM.bone,8);pod.rotation.x=Math.PI/2;pod.rotation.y=Math.PI/8;rider.add(pod);
  const face=cyl(.19,.25,.07,NM.bone,8);face.rotation.x=Math.PI/2;face.rotation.y=Math.PI/8;face.position.z=.2;rider.add(face);
  const st=new THREE.Mesh(new THREE.ShapeGeometry(starShape(.035,.01)),NM.joint);st.position.set(0,.16,.237);rider.add(st);
  const slot=box(.02,.07,.01,visor);slot.position.set(-.14,0,.236);rider.add(slot);
  const eyeH=cyl(.085,.09,.04,NM.gunDark,16);eyeH.rotation.x=Math.PI/2;eyeH.position.z=.245;rider.add(eyeH);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.062,14,10),visor);eye.scale.z=.55;eye.position.z=.268;rider.add(eye);
  ottica(rider,.062,.302,NM.gunDark,visor);
  const muzzle=new THREE.Object3D();muzzle.position.z=.31;rider.add(muzzle);
  const mg=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(1,.35,.1).multiplyScalar(3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));mg.scale.setScalar(.08);muzzle.add(mg);
  return{g,body,spin,rider,visor,muzzle,mg,R,glowM:hubGlow}}
export function segMesh(r1,r2,mat,seg=12){const g=new THREE.CylinderGeometry(r2,r1,1,seg,1);g.translate(0,.5,0);return new THREE.Mesh(g,mat)}
export function placeSeg(m,a,b){m.position.copy(a);_b.subVectors(b,a);const l=_b.length();m.quaternion.setFromUnitVectors(UP,_b.normalize());m.scale.set(1,l,1)}
export function lathe(pts,mat,seg=24){return new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg),mat)}
export function makeKnight(vhaar=false){
  const g=new THREE.Group(),visor=emis(0xff1a10,3);
  // usura: graffi fissi (map) + crepe incandescenti disegnate progressivamente (emissiveMap)
  const scrT=trama('acciaio');
  const crk=mkCanvas(256,256),cx=crk.getContext('2d');cx.fillStyle='#000';cx.fillRect(0,0,256,256);const crkT=tex(crk);
  const crack=n=>{cx.lineCap='round';for(let j=0;j<n;j++){let X=rand(10,246),Y=rand(10,246),a=rand(0,6.3);cx.strokeStyle=`rgb(255,${(rand(70,130))|0},30)`;
    for(let k=0;k<7;k++){const L=rand(6,18),nx=X+Math.cos(a)*L,ny=Y+Math.sin(a)*L;cx.lineWidth=rand(1,2.6)*(1-k/9);cx.beginPath();cx.moveTo(X,Y);cx.lineTo(nx,ny);cx.stroke();
      if(Math.random()<.3){cx.lineWidth=.8;cx.beginPath();cx.moveTo(nx,ny);const b=a+rand(-1.4,1.4);cx.lineTo(nx+Math.cos(b)*L*.6,ny+Math.sin(b)*L*.6);cx.stroke()}X=nx;Y=ny;a+=rand(-.7,.7)}}crkT.needsUpdate=true};
  const A=new THREE.MeshStandardMaterial({...metallo,map:scrT,bumpMap:scrT,bumpScale:.001,color:0xc2c7dc,metalness:.72,roughness:.28,emissive:0xff4a14,emissiveMap:crkT,emissiveIntensity:0}),A2=new THREE.MeshStandardMaterial({...metallo,map:scrT,bumpMap:scrT,bumpScale:.001,color:0x625e70,metalness:.58,roughness:.39,emissive:0xff4a14,emissiveMap:crkT,emissiveIntensity:0}),
    CL=stoffa('lino',0xc4c3ce),RED=stoffa('cremisi',0xffe6db),
    LE=new THREE.MeshStandardMaterial({map:trama('cuoio'),bumpMap:trama('cuoio'),bumpScale:.001,roughness:.62});
  // --- torso hierarchy
  const hips=new THREE.Group();g.add(hips);
  const pelvis=lathe([[0,-.09],[.12,-.09],[.16,-.04],[.165,.04],[.14,.09],[0,.09]],A2,18);pelvis.scale.z=.75;hips.add(pelvis);
  const bronzo=new THREE.MeshStandardMaterial({...metallo,color:0xbb8957,metalness:.78,roughness:.36});
  const muoviVeste=veste(hips,CL,RED);
  const spine=new THREE.Group();spine.position.y=.08;hips.add(spine);
  const abd=lathe([[0,0],[.154,0],[.153,.08],[.169,.19],[0,.19]],CL,36);abd.scale.z=.75;spine.add(abd);
  const chest=new THREE.Group();chest.position.y=.16;spine.add(chest);
  const cuir=lathe([[0,-.01],[.153,-.01],[.185,.14],[.2,.24],[.18,.31],[.1,.36],[0,.37]],CL,36);cuir.scale.z=.67;chest.add(cuir);
  tunica(chest,CL,RED);
  const fibbia=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.046,.012),{
    depth:.004,bevelThickness:.004,bevelSize:.002,bevelSegments:2
  }),bronzo);
  fibbia.position.set(-.008,.302,.195);chest.add(fibbia);
  const gemma=new THREE.Mesh(new THREE.OctahedronGeometry(.011),A);
  gemma.position.z=.009;fibbia.add(gemma);
  const cremisi=new THREE.MeshStandardMaterial({...metallo,color:0xff3542,map:scrT,bumpMap:scrT,bumpScale:.0015,metalness:.66,roughness:.42});
  const shoulders=[];for(const s of [-1,1]){const sh=new THREE.Group();sh.position.set(s*.2,.29,0);chest.add(sh);shoulders.push(sh);
    sh.userData.lames=[];
    // Bordo ripiegato, nervatura e rivetti su ogni lamina.
    for(let i=0;i<3;i++){
      const l=lathe([[.086,-.013],[.098,-.012],[.099,-.005],[.096,0],[.096,.006],[.092,.009],
        [.086,.04],[.061,.066],[.036,.075],[0,.078]],s>0?cremisi:A2,36);
      l.scale.set(1-i*.09,1,1.14-i*.08);
      l.position.set(s*(.007+i*.009),-.002-i*.041,0);
      l.rotation.z=-s*(.3+i*.16);sh.add(l);sh.userData.lames.push(l);
      const ed=new THREE.Mesh(new THREE.TorusGeometry(.098,.0018,6,36),i===0?bronzo:A);
      ed.rotation.x=Math.PI/2;ed.position.y=-.006;l.add(ed);
      for(const a of [-.44,.44]){
        const rivetto=new THREE.Mesh(new THREE.SphereGeometry(.004,10,6),bronzo);
        rivetto.position.set(.091*Math.sin(a),.019,.091*Math.cos(a));l.add(rivetto)
      }
    }
  }
  // neck + head
  const neck=new THREE.Group();neck.position.y=.37;chest.add(neck);
  const nk=segMesh(.05,.045,LE,10);nk.scale.y=.08;neck.add(nk);
  const head=new THREE.Group();head.position.y=.12;neck.add(head);
  let espressione;
  if(vhaar){
    g.scale.setScalar(.58);
    espressione=voltoVhaar(head,visor);
    RED.map=RED.bumpMap=RED.emissiveMap=trama('lino');
    RED.color.setHex(0xa056ef);RED.emissive.copy(RED.color);
    cremisi.color.setHex(0x9844ef);A2.color.setHex(0x9062ba)
  }else maschera(head,A,A2,visor,CL);
  // Luce radente dietro il cappuccio: si muove col Cavaliere.
  const bordo=new THREE.PointLight(0x9acdff,1.25,1.65,1.6);
  bordo.position.set(-.51,.64,-.42);chest.add(bordo);
  const chiave=new THREE.PointLight(0xffe6ce,1.35,2.2,1.65);
  chiave.position.set(-.65,2.32,.82);g.add(chiave);
  // Mantello a pieghe con fodera cremisi
  const capeG=new THREE.PlaneGeometry(.62,1.3,32,18);capeG.translate(0,-.65,0);const cp=capeG.attributes.position,cape0=cp.array.slice();
  // mantello: alphaMap a strappi, l'alphaTest sale con l'usura e lo sfilaccia dal basso
  const CAPE=CL.clone(),CAPEIN=RED.clone();
  {const c=mkCanvas(64,128),x=c.getContext('2d');for(let yy=0;yy<128;yy++)for(let xx=0;xx<64;xx++){const t=yy/128,v=Math.max(0,1-t*.85-Math.random()*.16-(Math.sin(xx*.9)*.5+.5)*.12*t)*255|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(xx,yy,1,1)}
   const t=new THREE.CanvasTexture(c);CAPE.alphaMap=CAPEIN.alphaMap=t;CAPE.alphaTest=CAPEIN.alphaTest=.02}
  const cape=new THREE.Mesh(capeG,CAPE);cape.position.set(0,.33,-.13);chest.add(cape);
  const capeIn=new THREE.Mesh(capeG,CAPEIN);capeIn.position.set(0,.33,-.125);capeIn.scale.set(1,.99,1);chest.add(capeIn);
  // --- limbs (live in g space)
  const add=m=>{g.add(m);return m};
  const L={};
  for(const s of ['l','r']){
    L[s+'Thigh']=add(segMesh(.08,.069,CL,20));
    L[s+'Shin']=add(segMesh(.066,.052,LE,20));
    const ginocchio=new THREE.Mesh(new THREE.SphereGeometry(.067,18,14),LE);
    ginocchio.scale.set(1,1.35,.76);L[s+'Knee']=add(ginocchio);
    const gambale=lathe([[.059,0],[.071,.015],[.072,.075],[.068,.09],[.074,.16],
      [.069,.4],[.056,.74],[.061,.81],[.054,.87],[.06,.96],[.053,1]],LE,24);
    const bordo=cyl(.075,.075,.062,A2,24);bordo.position.y=.12;gambale.add(bordo);
    L[s+'Greave']=add(gambale);
    L[s+'Boot']=add(stivale(LE,A2));
    L[s+'Upper']=manica(g,CL);L[s+'Elbow']=add(new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),A));L[s+'Fore']=add(segMesh(.06,.04,LE,24));
    const bracer=lathe([[.051,0],[.065,.025],[.066,.07],[.061,.12],[.063,.16],
      [.055,.76],[.052,.8],[.054,.86],[.054,.95],[.05,1],[.041,1]],A2,28);
    for(const [y,r] of [[.06,.066],[.88,.054]]){
      const fascia=cyl(r,r+.001,.033,bronzo,28);fascia.position.y=y;bracer.add(fascia)
    }
    L[s+'Bracer']=add(bracer);
    const hand=new THREE.Group();const palm=new THREE.Mesh(new THREE.SphereGeometry(.047,16,12),LE);palm.scale.set(.93,1.19,.77);palm.position.y=-.01;hand.add(palm);hand.userData.dita=[];for(let i=0;i<4;i++){
      const dito=new THREE.Mesh(new THREE.SphereGeometry(.012,12,8),LE);dito.scale.set(3.2,1,1.65);dito.position.set(0,.022-i*.02,.022);hand.add(dito);hand.userData.dita.push(dito)
    }
    const th=new THREE.Mesh(new THREE.SphereGeometry(.015,12,8),LE);th.scale.y=1.95;th.position.set(s==='r'?.035:-.035,.0,.025);hand.add(th);L[s+'Hand']=add(hand)}
  const orb=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:C3(1,.15,.08).multiplyScalar(3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(orb);
  // feet state (world space so they stay planted)
  const feet=[{w:null,from:V(),to:V(),t:1},{w:null,from:V(),to:V(),t:1}],STANCE=[V(-.36,0,-.145),V(.32,0,.16)];
  const tmp={sh:V(),el:V(),wr:V(),hp:V(),kn:V(),an:V()};
  const detach=m=>{if(!m||!m.parent)return;const wp=m.getWorldPosition(V());scene.attach(m);debris.push({m,v:V(rand(-1.5,1.5),rand(1.8,3.2),rand(.6,2.2)),av:V(rand(-7,7),rand(-7,7),rand(-7,7)),life:rand(2.6,3.6)});sparks.emit(wp,24,0xffa050,3,.5)};
  const k={g,visor,orb,head,lh:V(-.3,1.0,.12),slancio:0,yaw:0,lean:0,crouch:0,hov:0,wearLv:0,flash:0,
    // usura collegata ai colpi subiti nel Duello: w = 1 - hp/max
    wear(w){const pr=this.wearLv;this.wearLv=w;crack(2+Math.round(w*5));this.flash=1;
      A.roughness=.28+w*.3;A2.roughness=.39+w*.3;CAPE.alphaTest=CAPEIN.alphaTest=.02+w*.3;
      if(pr<.37&&w>=.37){detach(shoulders[0].userData.lames[0]);detach(shoulders[1].userData.lames[2])}
      if(pr<.6&&w>=.6){detach(shoulders[1].userData.lames[0])}
      if(pr<.74&&w>=.74){detach(shoulders[0].userData.lames[1]);detach(fibbia)}},
    update(dt,o){ // o: {hand,dir,lhT,state,root,moving}
      const st=o.state,R=o.root;
      const hT=st!=='dead'&&((o.moving||0)>.06||st==='advance'||st==='retreat')?1:0;this.hov=lerp(this.hov,hT,1-Math.exp(-dt*(hT?5:3)));const hv=this.hov;
      // body posture from the sword hand
      const yawT=clamp(o.hand.x*.9,-.7,.7)*(st==='dead'?0:1),leanT=st==='strike'?.18:st==='windup'?-.06:st==='open'||st==='stagger'?-.12:st==='hit'?-.28:.04;
      const crT=st==='strike'?.165:st==='windup'?.104:st==='idle'?.09:st==='ranged'?.02:.045;
      const kk=1-Math.exp(-dt*9);this.yaw=lerp(this.yaw,yawT,kk);this.lean=lerp(this.lean,leanT,kk);this.crouch=lerp(this.crouch,crT,kk);
      const breath=Math.sin(G.time*1.6)*.006;
      hips.position.set(Math.sin(G.time*.9)*.014+this.yaw*.065,.97-this.crouch+breath,0);hips.rotation.set(0,this.yaw*.35,0);
      spine.rotation.set(this.lean*.5,this.yaw*.35,0);chest.rotation.set(this.lean*.5+breath*2,this.yaw*.3,0);
      // La testa segue il giocatore, il mantello ritarda il cambio di direzione.
      head.rotation.set(-this.lean*.7+.05+this.flash*.2,-this.yaw*.8,-this.flash*.16);
      this.slancio=lerp(this.slancio,this.yaw,1-Math.exp(-dt*4));
      const ritardo=this.slancio-this.yaw;
      const carica=st==='windup'||st==='ranged';
      visor.emissiveIntensity=lerp(visor.emissiveIntensity,carica?7:st==='dead'?0:st==='open'?.6:3,kk);
      if(vhaar){espressione(G.time,this.wearLv,st==='dead');head.rotation.x-=.16;head.rotation.z+=.1*Math.sin(G.time*2)}
      const sw=(o.moving||0)*.25+hv*.25+Math.max(0,this.lean)*.8;
      for(let i=0;i<cp.count;i++){
        const x=cape0[i*3],v=-cape0[i*3+1]/1.3;
        const onda=Math.sin(G.time*3-v*5+x*6);
        const piega=Math.cos(x*42+onda*v)*(.016+.027*v);
        cp.setZ(i,piega-v*v*(.19+sw)+onda*.036*v);
        cp.setX(i,x*(.79+v*.85)+v*v*(ritardo*.59+onda*.099-.23-sw*.45));
        cp.setY(i,-.071*Math.pow(x/.31,2)*(1-v)-1.3*v+v*v*(sw*.45+piega*.6+.22*Math.max(0,-x/.31)))
      }
      cp.needsUpdate=true;capeG.computeVertexNormals();
      muoviVeste(G.time,ritardo,sw);
      g.updateMatrixWorld(true);
      const toLocal=(obj,out)=>g.worldToLocal(obj.getWorldPosition(out));
      // --- arms
      const arm=(s,target,pole)=>{toLocal(shoulders[s==='l'?0:1],tmp.sh);tmp.sh.y-=.03;ik2(tmp.sh,target,vhaar?.39:.3,vhaar?.37:.28,pole,tmp.el,tmp.wr);
        placeSeg(L[s+'Upper'],tmp.sh,tmp.el);placeSeg(L[s+'Fore'],tmp.el,tmp.wr);L[s+'Elbow'].position.copy(tmp.el);
        _c.copy(tmp.el).lerp(tmp.wr,.35);placeSeg(L[s+'Bracer'],_c,_d.copy(tmp.el).lerp(tmp.wr,.85));return tmp.wr.clone()};
      if(vhaar){
        // Una mano attacca mentre l'altra prepara il colpo successivo.
        const attacco=st==='windup'||st==='strike';
        for(const lato of [-1,1]){
          const s=lato<0?'l':'r',mano=L[s+'Hand'],attiva=lato===o.lato;
          const bersaglio=attiva&&attacco?o.hand.clone().sub(_a.set(0,o.quota,0)).divideScalar(g.scale.x):
            V(lato*(attacco?.55:.42),attacco?1.12:1.04+.1*lato,.24);
          const direzione=attiva&&attacco?o.dir:V(lato*.78,attacco?.54:-.59,.18).normalize();
          const posa=mano.userData;
          if(!posa.dir){posa.dir=direzione.clone();posa.p=bersaglio.clone()}
          const mix=attiva&&st==='strike'?1:1-Math.exp(-dt*17);
          const dir=posa.dir.lerp(direzione,mix).normalize();
          const polso=arm(s,posa.p.lerp(bersaglio,mix),V(lato*.7,-.6,-.4));
          mano.position.copy(polso);mano.quaternion.setFromUnitVectors(UP,dir);
          if(attiva){this.rWrist=polso;this.dirAttiva=dir}
          else{this.altroPolso=polso;this.altraDir=dir}
        }
        orb.position.set(0,1.28,.51)
      }else{
        const rw=arm('r',o.hand,V(.8,-.6,-.4));this.rWrist=rw;
        L.rHand.position.copy(rw);L.rHand.quaternion.setFromUnitVectors(UP,o.dir);
        // left hand: on the hilt when it can reach, otherwise its own pose
        const grip=o.hand.clone().addScaledVector(o.dir,-.11);toLocal(shoulders[0],tmp.sh);
        const two=o.lhT==null&&grip.distanceTo(tmp.sh)<.56&&st!=='dead';
        this.lh.lerp(two?grip:(o.lhT||(st==='idle'||st==='strike'?V(-.55,1.18,.16):V(-.3,1.0,.12))),1-Math.exp(-dt*(two?16:7)));
        const lw=arm('l',this.lh,V(-.8,-.6,-.4));L.lHand.position.copy(lw);
        if(two)L.lHand.quaternion.setFromUnitVectors(UP,o.dir);else L.lHand.quaternion.setFromUnitVectors(UP,_a.set(0,-1,.4).normalize());
        // La mano libera si apre per bilanciare l'affondo.
        const apertura=two||st==='dead'?0:st==='ranged'?1:.86;
        L.lHand.userData.dita.forEach((dito,i)=>{
          const k=lerp(dito.rotation.z,apertura,kk);
          dito.rotation.z=k;
          dito.rotation.y=-k*(i-1.5)*.27;
          dito.position.set(-k*.032,.022-i*.02-k*.052,.022+k*(i-1.5)*.018)
        });
        orb.position.copy(lw).add(_a.set(0,.02,.09));
      }
      // --- legs with planted, stepping feet
      const anyStep=feet.some(f=>f.t<1);
      feet.forEach((f,i)=>{const ideal=_e.copy(STANCE[i]);ideal.x+=this.yaw*.05*(i?-1:1);ideal.add(R);ideal.y=R.y;
        if(!f.w){f.w=ideal.clone();f.to.copy(ideal)}
        if(hv>.05){f.w.copy(ideal);f.t=1}
        if(f.t>=1&&!anyStep&&f.w.distanceTo(ideal)>.2&&st!=='dead'){f.from.copy(f.w);f.to.copy(ideal);f.t=0}
        if(f.t<1){f.t=Math.min(1,f.t+dt/.2);f.w.lerpVectors(f.from,f.to,smooth(f.t));f.w.y=R.y+Math.sin(f.t*Math.PI)*.1}
        const s=i?'r':'l';toLocal(hips,tmp.hp);tmp.hp.x+=(i?.1:-.1);tmp.hp.y-=.06;
        if(st==='dead')tmp.an.copy(STANCE[i]);else tmp.an.copy(f.w).sub(R);tmp.an.y+=.09;
        if(vhaar&&st==='strike')tmp.an.y+=i?.24:.12;
        if(hv>.001)tmp.an.lerp(_b.set(STANCE[i].x*.7,.2+(i?.06:0),(i?-.12:.02)),hv);ik2(tmp.hp,tmp.an,.45,.44,V(i?.15:-.15,.1,1),tmp.kn,tmp.an);
        placeSeg(L[s+'Thigh'],tmp.hp,tmp.kn);placeSeg(L[s+'Shin'],tmp.kn,tmp.an);L[s+'Knee'].position.copy(tmp.kn).add(_a.set(0,0,.008));
        _c.copy(tmp.kn).lerp(tmp.an,.09);placeSeg(L[s+'Greave'],_c,_d.copy(tmp.kn).lerp(tmp.an,.9));
        L[s+'Boot'].position.copy(tmp.an);L[s+'Boot'].rotation.set(hv*.75,this.yaw*.4+(i?.25:-.15),0)});
      // crepe incandescenti: base proporzionale all'usura, lampo a ogni colpo, si spengono alla sconfitta
      this.flash=Math.max(0,this.flash-dt*2.5);const ce=st==='dead'?0:this.wearLv*(1.1+.35*Math.sin(G.time*5))+this.flash*2.5;A.emissiveIntensity=A2.emissiveIntensity=lerp(A.emissiveIntensity,ce,1-Math.exp(-dt*(st==='dead'?1.5:12)))
    }};
  return k}
