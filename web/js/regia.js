// Regia del duello. Si usa la profondità già calcolata dalla scena per
// separare il fondale dal combattimento, senza disegnare i modelli due volte.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

export function regiaDuello(composer,camera,bloom,touch){
  const pass=new ShaderPass({
    uniforms:{
      tDiffuse:{value:null},profondita:{value:null},fuoco:{value:2},
      piani:{value:new THREE.Vector2(camera.near,camera.far)},
      tempo:{value:0},calore:{value:0},proiezione:{value:new THREE.Matrix4()},vista:{value:new THREE.Matrix4()}
    },
    defines:{CAMPIONI:touch?4:12},
    vertexShader:`
      varying vec2 uv0;
      void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
    fragmentShader:`
      varying vec2 uv0;
      uniform sampler2D tDiffuse,profondita;
      uniform vec2 piani;
      uniform float fuoco,tempo,calore;
      uniform mat4 proiezione,vista;
      float distanza(vec2 uv){
        float z=texture2D(profondita,uv).r;
        return piani.x*piani.y/mix(piani.y,piani.x,z);
      }
      void main(){
        vec2 uv=uv0, p=uv-.5;
        vec2 px=1./vec2(textureSize(tDiffuse,0));
        float d=distanza(uv);
        float fondo=smoothstep(fuoco+1.,fuoco+7.,d);
        vec3 col=texture2D(tDiffuse,uv).rgb;
        if(fondo>.02){
          // Disco di sfocatura a spirale. Esclude il primo piano sui bordi.
          float peso=1.;
          vec2 r=vec2(1.,0.);
          for(int i=0;i<CAMPIONI;i++){
            float t=(float(i)+.5)/float(CAMPIONI);
            vec2 q=uv+r*sqrt(t)*px*(.00165/px.y)*fondo;
            float w=step(fuoco+.7,distanza(q));
            col+=texture2D(tDiffuse,q).rgb*w;
            peso+=w;
            r=mat2(-.73737,.67549,-.67549,-.73737)*r;
          }
          col/=peso;
        }
        float lum=dot(col,vec3(.2126,.7152,.0722));
        vec3 freddo=mix(vec3(.18,.37,.62),vec3(.72,.29,.12),calore);
        float x=p.x-.38*p.y;
        float raggi=.55+.23*sin(22.*x+.25*tempo)+.13*sin(45.*x-.17*tempo)+.09*sin(97.*x);
        float luce=exp(-6.*pow(abs(x+.21),2.))*(.5+uv.y);
        vec3 aria=freddo*(.024+.14*luce*raggi);
        vec3 sfondo=mix(vec3(lum),col,.89)*.78+aria*.35;
        // Integrazione della foschia nel volume tra camera e prima superficie.
        if(d>2.){
          vec3 raggio=(proiezione*vec4(p*2.,1.,1.)).xyz;
          vec3 dir=mat3(vista)*raggio/abs(raggio.z);
          float tratto=min(18.,d)/float(CAMPIONI);
          float foschia=0.;
          for(int i=0;i<CAMPIONI;i++){
            vec3 q=vista[3].xyz+dir*(float(i)+.5)*tratto;
            float onda=sin(q.x*1.63+q.z*.6+tempo*.49)+sin(q.z*1.87-tempo*.34);
            foschia+=tratto*exp(-abs(q.y-.45-onda*.18)*2.1)*(.68+.15*onda);
          }
          sfondo=mix(sfondo,freddo*.46,1.-exp(-foschia*.094));
        }
        col=mix(col,sfondo,fondo);
        // Ombre fredde e luci calde prima della conversione ACES.
        col*=mix(vec3(.69,.85,1.08),vec3(1.09,.97,.89),smoothstep(.04,.78,lum));
        col*=1.-.56*smoothstep(.04,.48,dot(p,p));
        gl_FragColor=vec4(col,1.);
      }
    `
  });
  pass.material.depthTest=pass.material.depthWrite=false;
  pass.enabled=false;
  composer.insertPass(pass,1);
  const u=pass.uniforms;
  const riduci=matchMedia('(prefers-reduced-motion: reduce)');
  let tempo=0;
  return function aggiorna(duello,env,dt){
    if(!duello && !pass.enabled)return;
    pass.enabled=!!duello;
    bloom.strength=duello?.43:.85;
    bloom.radius=duello?.16:.42;
    let zoom=1;
    if(duello){
      // I due buffer si scambiano a ogni passaggio. Il primo contiene la scena.
      const src=composer.readBuffer;
      if(!src.depthTexture){
        src.dispose();
        src.depthTexture=new THREE.DepthTexture(src.width,src.height);
      }
      u.profondita.value=src.depthTexture;
      const distanza=-duello.root.z;
      u.fuoco.value=Math.max(2.2,distanza+.35);
      u.calore.value=duello.vhaar?0:1;
      tempo+=dt;
      u.tempo.value=tempo;
      if(!riduci.matches && duello.state==='intro'){
        const k=THREE.MathUtils.smoothstep(distanza,1.5,10.8);
        const x=duello.vhaar?1.22*k:-.94*k;
        zoom+=k*(duello.vhaar?3.5:2.1);
        camera.position.x+=x;
        camera.position.y-=k*(duello.vhaar?1.04:.75);
        camera.rotation.y+=Math.atan2(x,distanza);
        camera.rotation.x+=k*(duello.vhaar?.007:.035);
        camera.rotation.z+=Math.sin(k*Math.PI)*(duello.vhaar?-.065:.03);
      }
    }
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld();u.vista.value.copy(camera.matrixWorld);u.proiezione.value.copy(camera.projectionMatrixInverse)
  }
}
