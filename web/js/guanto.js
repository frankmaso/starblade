import * as T from 'three';
import {V,UP,clamp} from './util.js';

// Distanza tra centro della presa e bocca dell'elsa, in metri.
export const PRESA=.124;

export function guanto(lato,cuoio,metallo,piccolo){
  const mano=new T.Group(),segno=lato==='r'?1:-1;
  mano.name='guanto-'+lato;
  if(piccolo)mano.scale.setScalar(1.38);
  const pelle=new T.SphereGeometry(1,10,8);
  function parte(padre,x,y,z,a,b,c,mat=cuoio){
    const m=new T.Mesh(pelle,mat);
    m.scale.set(a,b,c);m.position.set(x,y,z);padre.add(m);return m
  }
  function snodo(padre,x,y,z){
    const g=new T.Group();g.position.set(x,y,z);padre.add(g);return g
  }
  parte(mano,0,0,-.031,.042,.054,.022);
  parte(mano,0,-.006,-.047,.034,.043,.009,metallo);
  const dita=[.081,.089,.083,.069].map((lunghezza,i)=>{
    const base=snodo(mano,segno*.028,.032-i*.021,-.025);
    let p=base;
    const falangi=[.43,.33,.24].map((k,j)=>{
      const l=lunghezza*k,r=.011-j*.001;
      const nodo=p;
      parte(p,0,0,l*.5,r,r,l*.5+.005);
      if(!j)parte(p,segno*.006,0,.002,.008,.01,.012,metallo);
      p=snodo(p,0,0,l);
      return nodo
    });
    return falangi
  });
  const pollice=snodo(mano,-segno*.024,.011,-.029);
  parte(pollice,0,0,.019,.016,.015,.028);
  const punta=snodo(pollice,0,0,.039);
  parte(punta,0,0,.016,.013,.013,.023);
  let apertura=0;
  const x=V(),z=V(),fronte=V(),assi=new T.Matrix4(),q=new T.Quaternion();
  mano.userData.posa=(centro,asse,gomito,apri,dt)=>{
    mano.position.copy(centro);
    // L'asse segue l'elsa. Limita la torsione quando avambraccio e lama si allineano.
    fronte.subVectors(centro,gomito).normalize();
    x.crossVectors(asse,fronte);
    if(x.lengthSq()>.012){
      x.normalize();z.crossVectors(x,asse);
      q.setFromRotationMatrix(assi.makeBasis(x,asse,z));
      mano.quaternion.rotateTowards(q,dt*11)
    }
    q.setFromUnitVectors(fronte.copy(UP).applyQuaternion(mano.quaternion),asse);
    mano.quaternion.premultiply(q).normalize();
    apertura+=(apri-apertura)*(1-Math.exp(-dt*17));
    dita.forEach(([a,b,c],i)=>{
      const t=clamp(apertura*(1.15-i*.05),0,1);
      a.rotation.x=(i-1.5)*.16*t;
      a.rotation.y=segno*(.06-.18*t);
      b.rotation.y=-segno*(1.16-1.04*t);
      c.rotation.y=-segno*(.98-.87*t)
    });
    pollice.rotation.x=-.69-.39*apertura;
    pollice.rotation.y=segno*(-.13-.68*apertura);
    punta.rotation.y=segno*(1.18-.87*apertura)
  };
  return mano
}
