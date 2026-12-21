// Vhaar, il Maestro dell'Abisso. Testa e corna in coordinate locali del collo.
import * as THREE from 'three';
import {V,lerp,clamp,smooth} from './util.js';
import {trama} from './vesti.js';

export function voltoVhaar(head,occhi){
  const map=trama('volto-vhaar');
  const pelle=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0016,roughness:.71,
    emissive:0xffe6ff,emissiveMap:map,emissiveIntensity:.3});
  const osso=new THREE.MeshStandardMaterial({color:0x805f59,roughness:.48,
    bumpMap:trama('acciaio'),bumpScale:.003});
  // Maschere dai pigmenti della pelle: solo iridi e venature emettono luce.
  pelle.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      float iride=smoothstep(.04,.31,diffuseColor.r-diffuseColor.b);
      float vena=smoothstep(.06,.24,diffuseColor.b-diffuseColor.g);
      totalEmissiveRadiance=diffuseColor.rgb*(.23+emissive*(iride*2.7+vena*vec3(1.,.12,2.4)));
    `)
  };
  head.position.y=.185;
  const geo=new THREE.SphereGeometry(1,112,84);
  const {position:p,uv}=geo.attributes;
  function rilievo(x,y,w,h){return Math.exp(-(x*x/(w*w)+y*y/(h*h)))}
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const a=Math.atan2(x,z),l=Math.abs(a);
    const u=clamp(.5+a*.38,.01,.99),v=.49-y*.56;
    uv.setXY(i,u,1-v);
    const dx=l-.54;
    const sopracciglio=.036*rilievo(dx,y-.105-.22*dx,.48,.116);
    const orbita=-.019*rilievo(dx,y+.08,.31,.14);
    const zigomo=.018*rilievo(dx,y+.275,.37,.11);
    const naso=.041*rilievo(a,y+.27,.14,.23);
    const mento=.025*rilievo(a,y+.65,.41,.19);
    p.setXYZ(i,.223*x*(1+.36*y),.07+.292*y,
      .209*(z-.25*y)+sopracciglio+orbita+zigomo+naso+mento)
  }
  geo.computeVertexNormals();
  // Movimento delle sopracciglia e della mascella.
  const rabbia=p.clone(),sorriso=p.clone();
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i);
    if(p.getZ(i)<.09)continue;
    rabbia.setY(i,y-.027*rilievo(x,y-.092,.093,.05)+.012*rilievo(x-.14,y-.1,.061,.05));
    sorriso.setY(i,y+.029*rilievo(x-.09,y+.07,.04,.05)-.019*rilievo(x,y+.13,.066,.055))
  }
  geo.morphAttributes.position=[rabbia,sorriso];
  const viso=new THREE.Mesh(geo,pelle);head.add(viso);
  for(const s of [-1,1]){
    const lato=(x,y,z)=>[x*s,y,z];
    const asse=new THREE.CatmullRomCurve3([lato(.142,.217,0),lato(.223,.26,.016),
      lato(.324,.183,.022),lato(.33,.062,.048),lato(.269,-.036,.11),lato(.231,-.083,.154)].map(q=>V(...q)));
    // Rastremazione e anelli di crescita lungo la curva del corno.
    const corno=new THREE.TubeGeometry(asse,108,1,16),pos=corno.attributes.position;
    for(let i=0;i<=108;i++){
      const t=i/108,c=asse.getPointAt(t),r=.085*(1-t)**.81*(.95+.05*Math.cos(t*135));
      for(let j=0;j<=16;j++){
        const k=i*17+j;
        pos.setXYZ(k,lerp(c.x,pos.getX(k),r),lerp(c.y,pos.getY(k),r),lerp(c.z,pos.getZ(k),r))
      }
    }
    corno.computeVertexNormals();head.add(new THREE.Mesh(corno,osso))
  }
  return (time,usura,st,dt)=>{
    const morto=st==='dead';
    const m=viso.morphTargetInfluences;
    m[0]+=((morto?0:st==='windup'||st==='strike'?1:usura*.7)-m[0])*(1-Math.exp(-dt*13));
    m[1]+=((st==='intro'||st==='ranged'?.56+.43*Math.sin(time*10):0)-m[1])*(1-Math.exp(-dt*22));
    const furia=clamp((usura-.4)*5,0,1);
    pelle.emissiveIntensity=morto?0:occhi.emissiveIntensity*.26+furia*(1.8+.5*Math.sin(time*8))
  }
}

// Il salto porta le mani alla quota delle traiettorie di parata.
export function quotaVhaar(d,dt){
  const fase=d.phase(),st=d.state;
  const attacca=st==='windup'||st==='strike';
  const t=st==='windup'?smooth(clamp(1-d.st/d.wTot,0,1)):1;
  const fondo=fase===3?.56:.19;
  const quota=attacca?lerp(fondo,Math.max(.43,d.hand.y-.78),t):
    st==='dead'?0:st==='intro'?.06:st==='open'||st==='stagger'?.47:fondo;
  d.quota=lerp(d.quota,quota,1-Math.exp(-dt*(attacca?22:9)));
  return d.quota
}
