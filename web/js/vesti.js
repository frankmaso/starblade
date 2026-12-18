// Sartoria del Cavaliere. Le superfici seguono le ossa del modello.
import * as THREE from 'three';

function superficie(parent,materiale,n,m,punto){
  const geo=new THREE.PlaneGeometry(1,1,n,m);
  const pos=geo.attributes.position;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    pos.setXYZ(j*(n+1)+i,...punto(i/n,j/m))
  }
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,materiale);
  parent.add(mesh);
  return mesh
}

// Mappe locali condivise tra una partita e la successiva.
const trame=new Map();
export function trama(nome){
  if(!trame.has(nome)){
    const t=new THREE.TextureLoader().load(new URL('../assets/'+nome+'.webp',import.meta.url).href);
    t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;
    t.anisotropy=4;
    trame.set(nome,t)
  }
  return trame.get(nome)
}
export function stoffa(nome,color){
  const map=trama(nome);
  return new THREE.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.0013,
    emissive:color,emissiveMap:map,emissiveIntensity:.23,
    roughness:.92,side:THREE.DoubleSide})
}

const {sin,cos,PI,abs,pow}=Math;
export function maschera(head,acciaio,ferro,visor,nero){
  // Calotta e visiera ricavate da sezioni ellittiche. Le nervature
  // del respiratore sono incise nel profilo, senza decalcomanie.
  const vetro=new THREE.MeshStandardMaterial({color:0x050409,roughness:.8});
  const base=new THREE.Mesh(new THREE.SphereGeometry(.109,36,24),vetro);
  base.scale.set(.93,1.22,1.05);head.add(base);
  function fascia(mat,alto,basso,raggio,rilievo=0){
    superficie(head,mat,96,10,(u,v)=>{
      const a=(u-.5)*2.86,t=abs(a);
      const y=alto+(basso-alto)*v+.028*sin(t*1.35)-Math.max(0,alto-.025)*t*t*(1-v)*.58;
      const mento=Math.max(0,-y/.13);
      const r=raggio+.009*sin(PI*v)-.029*mento*mento;
      const coste=rilievo*pow(.5+.5*cos(a*35),5)*sin(PI*v)+.012*Math.exp(-t*13);
      return [(.104-.03*mento)*sin(a),y,cos(a)*(r+coste)+.008]
    })
  }
  fascia(vetro,.033,-.027,.118);
  fascia(ferro,.102,.017,.127);
  fascia(acciaio,.02,.014,.134);
  fascia(visor,.006,.001,.131);
  fascia(acciaio,-.008,-.014,.133);
  fascia(ferro,-.013,-.123,.126,.003);
  for(let i=0;i<4;i++){
    const y=-.023-i*.021;
    fascia(ferro,y,y-.018,.133,.003);
    fascia(acciaio,y-.018,y-.02,.135)
  }
  fascia(acciaio,-.114,-.126,.11);
  // Paragnatidi ricurve sui lati del filtro.
  for(const s of [-1,1]){
    superficie(head,ferro,18,18,(t,v)=>{
      const u=s<0?1-t:t;
      const a=.56+.72*u-.23*v;
      const y=-.019-.091*v+.042*u*v+.012*u;
      const r=.137-.016*v*v+.006*sin(PI*u);
      return [s*(.107-.024*v)*sin(a),y,r*cos(a)+.01]
    })
  }

  // Le sezioni del cappuccio si allargano dietro la fronte e
  // si raccolgono sotto il mento. Il bordo ripiegato fa ombra sul viso.
  function cappuccio(u,v){
    const a=2*PI*(u-.5),c=cos(a),s=sin(a);
    const piega=(.006*sin(9*a+v*3)+.004*cos(15*a-v*4))*(1-c*.62);
    const r=Math.sqrt(Math.max(0,1-v*v));
    const largo=.123+.054*sin(PI*v)+piega;
    const x=r*s*(largo-.007*c+.011*cos(3*a)-.03*Math.max(0,-c));
    const y=r*c*(.159+.069*sin(PI*v)+piega+.024*pow(Math.max(0,c),18))-.045+.024*v;
    const z=.14+.083*c-.334*v+.009*sin(4*a+v)+.013*cos(2*a);
    return [x,y,z]
  }
  superficie(head,nero,96,30,cappuccio);
  superficie(head,nero,96,8,(u,v)=>{
    const [x,y,z]=cappuccio(u,v*.032);
    return [x*(.96+.06*v),y*(.96+.06*v),z+.003+.005*sin(PI*v)]
  });
}

export function tunica(chest,nero,rosso){
  // Sottoveste continua tra petto e cintura.
  superficie(chest,nero,96,32,(u,v)=>{
    const a=2*PI*u;
    const r=.155+.045*sin(v*PI)+.006*sin(a*16+v*4)+.003*cos(a*28-v*6);
    return [sin(a)*r,.316-.47*v,cos(a)*r*.732]
  });
  // Risvolti incrociati e pieghe raccolte alla cintura.
  for(const s of [-1,1]){
    function risvolto(u,v){
      const b=u-.5;
      const x=s*(.099-.187*v+.128*b+.051*sin(PI*v));
      const y=.35-.478*v+.037*b;
      const z=.112+.065*sin(PI*v)+.006*v-.033*b+.012*s+
        .009*sin(13*u+v*5)+.004*sin(28*u-4*v+sin(v*9));
      return [x,y,z]
    }
    superficie(chest,nero,36,24,risvolto);
    superficie(chest,nero,12,24,(u,v)=>{
      const [x,y,z]=risvolto(u*.29,v);
      return [x,y,z+.004]
    })
  }
  // Il mantello si raccoglie nella fibbia e scende sul braccio libero.
  superficie(chest,nero,40,36,(u,v)=>{
    const a=PI*u;
    const x=-.012-v*(.255+.06*u);
    const y=.337+(.031-.245*u)*v-.046*u-.032*sin(v*PI);
    const z=.171-.095*v+.09*sin(a)*v+.012*sin(31*u+v*3)+.007*cos(53*u-v*5);
    return [x,y,z]
  });
  for(let i=0;i<3;i++){
    superficie(chest,i===1?rosso:nero,64,12,(u,v)=>{
      const a=u*2*PI;
      const r=.125+.016*i+.012*sin(PI*v)+.005*cos(a*7+i);
      return [r*sin(a),.396-.029*i-.045*v-.037*cos(a)+.016*sin(2*a+i),r*cos(a)*.89]
    })
  }
}
// Fascia avvolta attorno alla vita e falde aperte davanti alle gambe.
export function veste(hips,nero,rosso){
  for(let i=0;i<3;i++){
    superficie(hips,i===1?nero:rosso,64,10,(u,v)=>{
      const a=2*PI*u;
      const r=.167+.01*sin(PI*v)+.005*i+.003*sin(5*a+v*13);
      return [r*sin(a),.149-.042*i-.075*v+.023*sin(a+i*.73),r*.82*cos(a)]
    })
  }
  const nodo=new THREE.Mesh(new THREE.TorusGeometry(.037,.022,10,26),rosso);
  nodo.scale.set(1.2,.7,.85);nodo.position.set(.079,.067,.148);nodo.rotation.set(.27,.55,.44);hips.add(nodo);
  const falde=[];
  for(const s of [-1,1]){
    const falda=superficie(hips,nero,32,20,(u,v)=>{
      const a=u*2.88+.04;
      const piega=.014*sin(26*u+2*v)+.009*cos(47*u-3*v);
      const r=.164+.123*v+piega*(1+v);
      return [s*(r*sin(a)+v*.028),.045-v*(.56+.137*u+.023*sin(16*u)),r*cos(a)*.85+.053*v]
    });
    falde.push(falda)
  }
  for(const s of [-1,1]){
    const lembo=superficie(hips,rosso,18,16,(u,v)=>{
      const x=.081+s*v*(.1+.045*sin(v*4))+(u-.5)*(.08+.041*v);
      const y=.062-v*((s>0?.59:.39)+.081*u);
      const z=.166+.076*v+.011*sin(13*u+v*4)-s*.016*v;
      return [x,y,z]
    });
    falde.push(lembo)
  }
  return (tempo,ritardo,slancio)=>{
    for(let i=0;i<falde.length;i++){
      const m=falde[i];
      m.rotation.z=ritardo*.32+sin(tempo*2+i)*.028;
      m.rotation.x=-.07-slancio*(i<2?.13:.24)+.023*sin(tempo*3+i)
    }
  }
}

// Manica con pieghe più fitte verso la giuntura.
export function manica(parent,mat){
  return superficie(parent,mat,24,32,(u,v)=>{
    const a=u*PI*2;
    const r=.077-.014*v+.005*sin(7*a+v*3)+(.002+.005*v)*sin(31*v+2*cos(a+5*v)+sin(a*4));
    return [r*sin(a),v,r*cos(a)]
  })
}
// Tomaia con punta arrotondata, collo alto e suola sagomata.
export function stivale(cuoio,ferro){
  const piede=new THREE.Group();
  function forma(u,v){
    const a=-PI*2*u;
    const c=cos(a),s=sin(a);
    const r=1-.19*v;
    const lunghezza=.146-.082*v*v;
    const x=.061*s*r*(1+.18*c);
    const z=.066*(1-v*v)+lunghezza*c;
    const y=-.074+v*(.142-.085*Math.max(0,c))+.005*sin(24*v)*(1-v);
    return [x,y,z]
  }
  superficie(piede,cuoio,36,22,forma);
  superficie(piede,ferro,36,6,(u,v)=>{
    const [x,y,z]=forma(1-u,0);
    const r=1+.044*sin(v*PI);
    return [x*r,y+.004-.02*v,z*r]
  });
  superficie(piede,cuoio,36,12,(u,v)=>{
    const a=-2*PI*u,r=.063+.004*sin(19*v+cos(a)*2);
    return [r*sin(a),.018+.099*v,r*cos(a)]
  });
  return piede
}
