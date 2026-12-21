import {test, expect, apriConMouse} from './fixtures.js';

test('Vhaar si teletrasporta, incrocia le lame e riceve il fulmine respinto @telefono',async ({page})=>{
  await page.setViewportSize({width:540,height:320});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await apriConMouse(page);
  const stato=await page.evaluate(async ()=>{
    const {deflect}=await import('./js/colpi.js');
    const {envObj,envKey}=await import('./js/arene.js');
    const L=window.__LS,d=L.Vhaar,s=L.saber,arena=envObj[envKey].W;
    L.startMode('vhaar');
    const luogo=d.scena.nome,nascosta=!arena.visible;
    d.root.z=-1.5;d.state='idle';d.st=0;d.update(.016);
    for(let i=0;i<17;i++)d.update(.02);
    const sparito=!d.k.g.visible&&!d.sab.group.visible&&!d.seconda.group.visible;
    for(let i=0;i<19;i++)d.update(.02);
    const tornato=d.k.g.visible&&d.state==='windup';
    d.state='idle';d.st=0;d.update(.016);
    const incrocio=d.incrocio;
    s.ign=1;s.base.set(0,1.22,-.8);s.tip.set(0,1.78,-.8);
    s.pBase.copy(s.base);s.pTip.copy(s.tip);
    d.root.x=0;d.state='strike';d.u=.4;d.done=d.blocked=false;d.update(.04);
    const parata=d.blocked;
    d.p2=true;d.toRanged(4);d.root.z=-7;d.update(.016);
    d.st=0;d.update(.016);
    const copie=d.magia.copie.map(c=>c.g);
    const visibili=copie.filter(g=>g.visible).length;
    const b=L.bolts.find(b=>b.arco);
    deflect(b,s.tip.clone());
    const reso=b.owner==='player'&&b.vel.z<0;
    L.goMenu();
    return {luogo,nascosta,sparito,tornato,incrocio,parata,visibili,reso,
      pulito:arena.visible&&copie.every(g=>!g.parent)&&!d.musica&&!d.scena};
  });
  expect(stato).toEqual({luogo:'Osservatorio del Tuono',nascosta:true,sparito:true,
    tornato:true,incrocio:true,parata:true,visibili:2,reso:true,pulito:true});
});

test('Le impugnature restano nei guanti durante guardia, caricamento e fendente',async ({page})=>{
  await apriConMouse(page);
  const errori=await page.evaluate(async ()=>{
    const {PRESA}=await import('./js/guanto.js');
    const L=window.__LS,misure=[];
    for(const modo of ['duel','vhaar']){
      L.startMode(modo);
      const d=L.G.mode;
      d.root.z=-1.5;d.update(.02);L.saber.ign=0;
      for(const lato of ['destra','sinistra']){
        d.plan=[{k:lato,sp:'slow'}];d.nextAtk();
        for(let i=0;i<60;i++){
          d.update(.02);
          for(const sb of [d.sab,d.seconda].filter(Boolean)){
            const destra=!d.vhaar||(sb===d.sab)===(d.lato===1);
            const mano=d.k.g.getObjectByName(destra?'guanto-r':'guanto-l');
            const centro=mano.getWorldPosition(new L.THREE.Vector3());
            const asse=new L.THREE.Vector3(0,1,0).transformDirection(mano.matrixWorld);
            misure.push(centro.addScaledVector(asse,PRESA).distanceTo(sb.pos))
          }
        }
      }
      L.goMenu()
    }
    return Math.max(...misure)
  });
  expect(errori).toBeLessThan(.0001);
});
