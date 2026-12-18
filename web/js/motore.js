// Motore: stato del gioco G, renderer, scena, camera e post-processing (bloom).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {$} from './util.js';
import {store} from './salvataggi.js';
import {regiaDuello} from './regia.js';

/* ================= STATE ================= */
export const COLORS=[['Blu','#3a9cff'],['Verde','#3dff72'],['Viola','#b45cff'],['Oro','#ffc93a']];
export const G={state:'start',input:'mouse',hp:100,force:100,score:0,combo:0,time:0,mode:null,stats:{},timers:[],shake:0,swingCd:0,
  color:store.get('color','#3a9cff'),sens:store.get('sens',1.1),axis:store.get('axis','grip'),env:store.get('env','space'),best:store.get('best',{}),dead:0,lastMode:null};
export const isTouch=matchMedia('(pointer:coarse)').matches;


/* ================= RENDERER ================= */
export const canvas=$('#c');
export const renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,isTouch?1.25:1.75));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
export const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x000000,.011);
export const camera=new THREE.PerspectiveCamera(70,1,.03,900);camera.position.set(0,1.6,0);
export const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
export const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.85,.42,.9);composer.addPass(bloom);composer.addPass(new OutputPass());
export const regia=regiaDuello(composer,camera,bloom,isTouch);
export function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.fov=w/h<1.1?84:70;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

