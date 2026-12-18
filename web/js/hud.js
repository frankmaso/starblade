// HUD: barre, punteggio, messaggi a schermo.
import {sfx} from './audio.js';
import {endMode} from './flusso.js';
import {G} from './motore.js';
import {Dual} from './poteri.js';
import {$,clamp} from './util.js';

/* ================= HUD ================= */
export let msgT=0,popT=0,flashA=0;
export function banner(t,sub='',dur=2,col=''){const m=$('#msg');m.innerHTML='';m.append(t);if(sub){const s=document.createElement('small');s.textContent=sub;m.append(s)}m.style.color=col;m.style.opacity=1;msgT=dur}
export function pop(t,col='#fff'){const p=$('#pop');p.textContent=t;p.style.color=col;popT=.9}
export function mult(){return Math.min(3,1+Math.floor(G.combo/5)*.5)}
export function addScore(n,txt,col){const v=Math.round(n*mult());G.score+=v;if(txt)pop(`${txt} +${v}`,col)}
export function hurt(n){if(G.state!=='play')return;G.hp=Math.max(0,G.hp-n);G.combo=0;flashA=.9;G.shake=Math.max(G.shake,.6);sfx.hurt();G.stats.subiti=(G.stats.subiti||0)+1;if(G.hp<=0)endMode(false)}
export function hint(t){$('#hint').textContent=t}
export const indEls={r:$('#ind .r'),l:$('#ind .l'),t:$('#ind .t'),b:$('#ind .b'),c:$('#ind .c')};
export function showInd(k,fast){for(const n in indEls){indEls[n].classList.toggle('show',n===k);indEls[n].classList.toggle('fast',!!fast&&n===k)}}
export function updHud(dt){
  $('#hpb').style.width=G.hp+'%';$('#hpt').textContent=Math.ceil(G.hp);$('#hpb').style.background=G.hp<30?'#ff5a46':'#5be39a';
  $('#fpb').style.width=G.force+'%';$('#fpt').textContent=Math.floor(G.force);
  if(Dual.unlocked){$('#cpb').style.width=Dual.meter+'%';$('#cpt').textContent=Dual.on?'doppia lama':Dual.ready?'pronta':Math.floor(Dual.meter);$('#cbar').classList.toggle('ready',Dual.ready)}
  $('#score').firstChild.nodeValue=G.score;$('#combo').textContent=`combo ×${mult()}`;
  if(msgT>0){msgT-=dt;if(msgT<=0)$('#msg').style.opacity=0}
  if(popT>0){popT-=dt;$('#pop').style.opacity=clamp(popT*2,0,1)}
  flashA=Math.max(0,flashA-dt*1.8);$('#flash').style.opacity=flashA}
export function bossBar(n,max){const b=$('#boss');if(n==null){b.classList.remove('on');return}b.classList.add('on');
  if(b.childElementCount!==max+1){b.innerHTML='<span>Cavaliere Cremisi</span>'+'<i></i>'.repeat(max)}
  b.firstElementChild.textContent=G.mode.boss;
  [...b.querySelectorAll('i')].forEach((e,i)=>e.classList.toggle('off',i>=n))}

