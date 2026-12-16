// Suoni generati al volo con Web Audio (nessun file audio).
/* ================= AUDIO ================= */
export class Sfx{
  init(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    try{const AC=window.AudioContext||window.webkitAudioContext;this.ctx=new AC()}catch(e){return}
    const c=this.ctx;this.out=c.createDynamicsCompressor();this.out.connect(c.destination);
    this.master=c.createGain();this.master.gain.value=.6;this.master.connect(this.out);
    const len=c.sampleRate*2,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.nbuf=buf;
    this.hum=this.makeHum(88);this.hum2=this.makeHum(61);
  }
  makeHum(f){const c=this.ctx,o1=c.createOscillator(),o2=c.createOscillator(),o3=c.createOscillator(),fl=c.createBiquadFilter(),g=c.createGain(),g3=c.createGain();
    o1.type=o2.type='sawtooth';o3.type='sine';o1.frequency.value=f;o2.frequency.value=f*1.013;o3.frequency.value=f*2;
    fl.type='lowpass';fl.frequency.value=340;fl.Q.value=3;g.gain.value=0;g3.gain.value=.5;
    o1.connect(fl);o2.connect(fl);o3.connect(g3);g3.connect(fl);fl.connect(g);g.connect(this.master);o1.start();o2.start();o3.start();
    return{o1,o2,fl,g,f}}
  setHum(h,ign,speed,vol=1){if(!this.ctx||!h)return;const t=this.ctx.currentTime,s=Math.min(speed,9),fr=h.f*(1+s*.045);
    h.g.gain.setTargetAtTime(ign*vol*(.05+s*.022),t,.04);h.o1.frequency.setTargetAtTime(fr,t,.04);h.o2.frequency.setTargetAtTime(fr*1.013,t,.04);h.fl.frequency.setTargetAtTime(320+s*260,t,.04)}
  tone(type,f0,f1,dur,vol,delay=0){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.05)}
  noise(dur,type,f0,f1,q,vol,delay=0){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.nbuf;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(f1,20),t+dur);f.Q.value=q;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(this.master);s.start(t,Math.random()*1.2);s.stop(t+dur+.05)}
  ignite(){this.tone('sawtooth',55,180,.32,.22);this.noise(.3,'bandpass',600,3200,1.5,.25)}
  retract(){this.tone('sawtooth',180,45,.32,.16);this.noise(.25,'bandpass',2500,500,1.5,.12)}
  blaster(){this.tone('sawtooth',1500,160,.22,.15);this.tone('square',2300,300,.12,.05)}
  deflect(){this.tone('sine',2800,650,.14,.22);this.noise(.1,'highpass',4000,2000,.7,.25);this.tone('sawtooth',420,200,.1,.08)}
  clash(){this.noise(.35,'bandpass',3000,900,2.5,.75);this.tone('square',1300,600,.15,.1);this.tone('sawtooth',240,90,.3,.22)}
  hit(){this.noise(.35,'bandpass',1500,300,1.5,.55);this.tone('sawtooth',300,60,.3,.22)}
  cut(){this.noise(.25,'bandpass',2000,400,2,.5);this.tone('sawtooth',260,70,.25,.18)}
  swing(){this.noise(.3,'bandpass',400,1800,1.2,.3)}
  boom(){this.noise(.9,'lowpass',1200,60,.8,.8);this.tone('sine',110,30,.6,.6)}
  force(){this.noise(.8,'lowpass',180,2400,1.2,.8);this.tone('sine',70,28,.7,.6)}
  hurt(){this.tone('square',160,55,.28,.18);this.noise(.2,'lowpass',800,200,1,.35)}
  beep(f=1800){this.tone('sine',f,f*.98,.08,.07)}
  ui(){this.tone('triangle',900,1400,.12,.1)}
}
export const sfx=new Sfx();
