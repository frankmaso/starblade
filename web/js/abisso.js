import * as T from 'three';
import {V,clamp,smooth,lerp} from './util.js';
import {scene} from './motore.js';
import {sparks} from './effetti.js';
import {sfx} from './audio.js';

// Due copie spettrali della posa reale. Non hanno collisioni.
function illusione(d){
  const g=new T.Group(),parti=[];
  const mat=new T.MeshBasicMaterial({color:0x9f62ff,transparent:true,opacity:.12,
    blending:T.AdditiveBlending,depthWrite:false});
  for(const radice of [d.k.g,d.sab.group,d.seconda.group]){
    radice.traverse(o=>{
      if(!o.isMesh||o.material.transparent||o.geometry.attributes.position.count<32)return;
      const copia=new T.Mesh(o.geometry,mat);copia.matrixAutoUpdate=false;
      g.add(copia);parti.push([o,copia,radice])
    })
  }
  scene.add(g);
  return {g,mat,aggiorna(){
    for(const [o,c,radice] of parti){
      let p=o;while(p&&p!==radice)p=p.parent;
      c.visible=!!p;c.matrix.copy(o.matrixWorld);c.matrixWorldNeedsUpdate=true
    }
  }}
}

export function abisso(d){
  const riduci=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const copie=[];
  const staffa=new T.Group(),bronzo=new T.MeshStandardMaterial({color:0xbf8656,metalness:.5,roughness:.36});
  const asta=new T.Mesh(new T.CylinderGeometry(.017,.013,.93,12),bronzo);
  asta.position.y=.47;staffa.add(asta);
  const anello=new T.Mesh(new T.TorusGeometry(.098,.012,8,36),bronzo);
  anello.position.y=1.02;staffa.add(anello);
  const gemma=new T.Mesh(new T.OctahedronGeometry(.049),new T.MeshBasicMaterial({color:new T.Color(.85,.18,2)}));
  gemma.position.y=1.02;staffa.add(gemma);scene.add(staffa);
  let tempo=0,inizio=0,fine=0,rotazione=0,passo=0;
  return {copie,staffa,
    scatto(){
      inizio=d.root.x;fine=inizio>0?-.63:.63;
      d.state='scatto';d.st=.68;passo=0;
      sfx.tone('triangle',110,810,.37,.21);sfx.noise(.46,'bandpass',400,1700,2,.15)
    },
    muovi(dt){
      const u=clamp(1-d.st/.68,0,1);
      const x=lerp(inizio,fine,smooth(clamp((u-.22)/.42,0,1)));
      if(dt>0)for(let j=0;j<4;j++)sparks.emit(V(lerp(d.root.x,x,j/4),1.1,-1.62),2,0xa24bff,1.65,.42);
      d.root.x=x;
      rotazione=riduci?0:Math.PI*2*smooth(u)*Math.sign(fine);
      passo=Math.sin(Math.PI*u);
      if(d.st<=0){rotazione=0;passo=0;d.nextAtk()}
    },
    posa(){
      const g=d.k.g;
      const salto=d.state==='scatto';
      const a=salto?rotazione:0;
      // Ruota intorno al bacino e non intorno ai piedi.
      g.rotation.z=a;
      g.position.x+=.55*Math.sin(a);
      g.position.y+=.55*(1-Math.cos(a))+(salto?.67*passo:0);
      if(salto)g.position.z-=.36*passo;
      const visibile=riduci||!salto||passo<.955;
      g.visible=d.sab.group.visible=d.seconda.group.visible=visibile;
      d.shadow.visible=d.lev.visible=visibile
    },
    update(dt){
      tempo+=dt;
      const ingresso=d.state==='intro';
      if(ingresso&&d.root.z<-7.5){
        staffa.position.copy(d.root);staffa.position.x-=.29;staffa.position.z+=.14
      }else if(staffa.visible){
        staffa.rotation.z=Math.min(Math.PI*.495,staffa.rotation.z+dt*(1.9+staffa.rotation.z*3.4));
        if(staffa.rotation.z>=1.55&&!staffa.userData.caduto){
          staffa.userData.caduto=true;sfx.tone('triangle',610,165,.32,.14)
        }
        if(!ingresso)staffa.visible=false
      }
      gemma.rotation.y=tempo*4;
      const mostra=d.state==='ranged'&&d.phase()>=2;
      if(mostra&&!copie.length)copie.push(illusione(d),illusione(d));
      if(mostra)for(const obj of [d.k.g,d.sab.group,d.seconda.group])obj.updateMatrixWorld(true);
      copie.forEach(({g,mat,aggiorna},i)=>{
        g.visible=mostra;
        if(!mostra)return;
        g.position.set((i?1:-1)*(1.55+.28*Math.sin(tempo*2)),.22*Math.sin(tempo*3+i*3),.25);
        mat.opacity=.13+.04*Math.sin(tempo*4+i);
        aggiorna()
      })
    },
    dispose(){
      scene.remove(staffa);staffa.traverse(o=>o.geometry?.dispose());bronzo.dispose();gemma.material.dispose();
      for(const {g,mat} of copie){scene.remove(g);mat.dispose()}
    }
  }
}
