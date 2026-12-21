// Motivo in otto pulsazioni, con timbro, tonalità e ritmo propri dei due avversari.
import {sfx} from './audio.js';
import {G} from './motore.js';

const voci=new Map();
export function partitura(d){
  const c=sfx.ctx;
  if(!c)return {update(){},dispose(){}};
  const v=d.vhaar, nome=v?'abisso':'cenere';
  const base=v?73.42:55, note=v?[0,7,13,12,3,7,6,1]:[0,0,7,3,0,0,-2,-5];
  const bus=c.createGain();bus.gain.value=.42;bus.connect(sfx.master);
  let attivo=true,tempo=0,prossimo=0,pulsazione=0,voce=null,parlato=false,inPausa=null;
  let sorgente=null,inizio=0,offset=0;
  if(!voci.has(nome))voci.set(nome,fetch('assets/'+nome+'.wav').then(r=>r.arrayBuffer())
    .then(buf=>c.decodeAudioData(buf)).catch(()=>null));
  voci.get(nome).then(buf=>{voce=buf});
  function suona(f,durata,volume,tipo='sine'){
    const ora=c.currentTime,o=c.createOscillator(),g=c.createGain();
    o.type=tipo;o.frequency.value=f;
    g.gain.setValueAtTime(0,ora);g.gain.linearRampToValueAtTime(volume,ora+.036);
    g.gain.exponentialRampToValueAtTime(.0001,ora+durata);
    o.connect(g);g.connect(bus);o.start();o.stop(ora+durata)
  }
  function frase(){
    const eco=c.createDelay(),ritorno=c.createGain();
    sorgente=c.createBufferSource();
    sorgente.buffer=voce;sorgente.playbackRate.value=v?.96:.73;
    eco.delayTime.value=v?.17:.09;ritorno.gain.value=.23;
    sorgente.connect(bus);sorgente.connect(eco);eco.connect(ritorno);ritorno.connect(bus);
    inizio=c.currentTime;
    sorgente.start(inizio,offset)
  }
  return {
    update(dt){
      if(!attivo)return;
      const pausa=G.paused||G.resumeT>0;
      if(pausa!==inPausa){
        inPausa=pausa;
        bus.gain.setTargetAtTime(pausa?0:.46,c.currentTime,.04);
        if(pausa&&sorgente){
          offset+=(c.currentTime-inizio)*sorgente.playbackRate.value;
          sorgente.stop();sorgente=null
        }else if(!pausa&&parlato&&offset<voce.duration)frase()
      }
      if(pausa||dt<=0||G.state!=='play')return;
      tempo+=dt;
      if(voce&&!parlato&&tempo>.25&&tempo<1.6&&d.state==='intro'){parlato=true;frase()}
      if(tempo<prossimo||!d.alive)return;
      const fase=d.phase(),n=pulsazione++%8;
      prossimo=tempo+[0,.43,.34,.26][fase];
      if(n%4===0){
        suona(base,1.9,.26,'triangle');suona(base*1.5,1.65,.115)
      }
      const f=base*2**(note[n]/12);
      suona(f*2,.68,.12,'triangle');
      if(fase>1||n%2===0)suona(42,.21,.33);
      if(fase===3)suona(f*4,.31,.069)
    },
    dispose(){attivo=false;sorgente?.stop();bus.disconnect()}
  }
}
