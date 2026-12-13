/* =========================================================
   Modes de vision : normale, nocturne (jumelles à intensification de lumière),
   thermique (caméra à infrarouge lointain).
   Vision.creer(renderer) -> V ; remplacer renderer.render(scene,camera) par
   V.rendre(scene,camera). V.mode = 'normale' | 'nocturne' | 'thermique'.
   Nocturne : l'image est amplifiée, verte ou blanche, avec grain et halo ; les
   lasers et balises infrarouges de fx.js n'apparaissent que dans ce mode.
   Thermique : chaque objet est redessiné selon sa chaleur. La catégorie se lit
   dans userData.therm (héritée des parents) : sol, roche, arbre, herbe, bati,
   eau, veh, epave, chien, chaud, froid, ciel et cache (masqués). Les
   personnages articulés sont reconnus d'office. userData.chaleur = valeur 0..1.
   Les objets de la couche 1 (pions, étiquettes) sont dessinés après, tels quels.
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const H21='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}';
const VQ='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
/* flou en deux passes sur une image réduite ; en nocturne seules les zones vives débordent (halo) */
const FLOU=`uniform sampler2D tSrc;uniform vec2 uPas;uniform float uSeuil;varying vec2 vUv;
uniform float uPremier;
vec4 f(vec2 d){vec4 t=texture2D(tSrc,vUv+d);vec3 c=t.rgb;float l=uPremier>.5?dot(c,vec3(.32,.5,.18)):t.a;if(uSeuil>0.)c*=smoothstep(uSeuil,uSeuil*2.2,l);return vec4(c,l);}
void main(){vec4 s=f(vec2(0.))*.2;s+=(f(uPas*1.4)+f(-uPas*1.4))*.17;s+=(f(uPas*3.3)+f(-uPas*3.3))*.12;s+=(f(uPas*5.2)+f(-uPas*5.2))*.075;s+=(f(uPas*7.1)+f(-uPas*7.1))*.035;gl_FragColor=s;}`;
const FINAL=`uniform sampler2D tScene,tFlou;uniform float uMode,uGain,uTime,uPhos,uPal,uTube;uniform vec2 uRes;varying vec2 vUv;
${H21}
vec3 fer(float t){return clamp(vec3(smoothstep(.12,.62,t)+.25*smoothstep(.0,.2,t)*(1.-smoothstep(.2,.45,t)),smoothstep(.42,.92,t),smoothstep(0.,.22,t)*(1.-smoothstep(.3,.62,t))*.85+smoothstep(.86,1.,t)),0.,1.);}
void main(){vec2 uv=vUv,q=(uv-.5)*vec2(uRes.x/uRes.y,1.);float r=length(q);vec3 o;
  if(uMode<1.5){
    vec2 d=(uv-.5)*r*r*.012;vec3 c=texture2D(tScene,uv-d).rgb,b=texture2D(tFlou,uv).rgb;
    float moy=0.;for(int j=0;j<4;j++)for(int i=0;i<4;i++)moy+=texture2D(tFlou,vec2((float(i)+.5)*.25,(float(j)+.5)*.25)).a;moy*=.0625;
    float gg=uGain*clamp(.4/max(moy*uGain,.02),.2,1.);   /* réglage automatique de la brillance : une forte lumière fait baisser le gain */
    float l=dot(c,vec3(.32,.5,.18))*gg,lb=dot(b,vec3(.32,.5,.18))*gg;
    l=l/(1.+l*.85)*1.18+lb/(1.+lb*.5)*.5;
    float g=h21(uv*uRes+fract(uTime*7.31)*vec2(37.,91.));l+=(g-.5)*.12*(1.3-min(l,1.));
    l+=step(.9988,h21(floor(uv*uRes*.5)+floor(uTime*30.)*7.3))*.3;
    l=clamp(l,0.,1.25);
    vec3 ph=mix(vec3(.2,1.,.34),vec3(.72,.93,1.),uPhos);o=ph*l+vec3(l*l*l*.22);
    float bord=mix(smoothstep(1.02,.5,r),smoothstep(.5,.47,r),uTube);o*=bord;
  }else{
    float t=mix(texture2D(tScene,uv).r,texture2D(tFlou,uv).r,.3);
    t+=(h21(uv*uRes*.5+fract(uTime*5.7)*vec2(13.,57.))-.5)*.03;t=smoothstep(.03,.97,t);
    o=uPal<.5?vec3(t):uPal<1.5?vec3(1.-t):fer(t);
    o*=.92+.08*step(.5,fract(uv.y*uRes.y*.5));o*=smoothstep(1.15,.55,r);
  }
  gl_FragColor=vec4(o,1.);}`;
/* matériau de chaleur : une valeur par catégorie, modulée par l'orientation, et par le soleil pour ce qui chauffe au soleil */
const TV=`#include <common>
#include <skinning_pars_vertex>
varying vec3 vN,vP;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN=normalize(transformedNormal);vec4 wp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;
  #endif
  vP=(modelMatrix*wp).xyz;}`;
const TF=`uniform float uH,uSol,uJour;uniform vec3 uSunV;varying vec3 vN,vP;
${H21}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 N=normalize(vN);float h=uH*(.8+.2*abs(N.z));
  h+=uSol*(uJour*max(dot(N,uSunV),0.)*.17+(n2(vP.xz*.35)-.5)*.05+(n2(vP.xz*.045)-.5)*.05);
  gl_FragColor=vec4(vec3(clamp(h,0.,1.)),1.);}`;
/* chaleur de base (0..1) et part de chauffe solaire, par catégorie : [nuit, jour, soleil] */
const CAT={sol:[0.2,0.29,1],herbe:[0.22,0.28,0.5],arbre:[0.27,0.31,0.5],roche:[0.34,0.33,1.4],bati:[0.31,0.36,1.1],eau:[0.1,0.12,0],veh:[0.42,0.48,0.6],epave:[0.95,0.95,0],
  chien:[0.94,0.94,0],chaud:[0.9,0.9,0],froid:[0.12,0.14,0],defaut:[0.25,0.3,0.8]};
/* personnage : peau chaude, tenue tiède, équipement et arme plus froids */
function persoH(nom){return /Superhero|Eyes|peau/i.test(nom)?1:/tenue|cagoule|gant|ghillie|tissu|voile/.test(nom)?0.74:/arme|metal|tube|verre|ecran|noir/.test(nom)?0.4:0.6;}
function vehH(nom){return /pneu/.test(nom)?0.62:/vitre|phare|chrome/.test(nom)?0.2:/sombre|metal/.test(nom)?0.55:null;}

function creer(renderer,opt){opt=opt||{};
  const V={mode:'normale',phosphore:'vert',palette:'blanc',tube:false,jour:1,gain:null,soleil:new T.Vector3(0.3,0.8,0.5)};
  const uJour={value:1},uSunV={value:new T.Vector3(0,1,0)},froid=new T.Color(0.045,0.045,0.045),v2=new T.Vector2();
  let rt=null,b1=null,b2=null,W=0,Hh=0,actif=false;const cache={};
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),geo=new T.PlaneGeometry(2,2),sc=new T.Scene(),quad=new T.Mesh(geo,null);quad.frustumCulled=false;sc.add(quad);
  const mFlou=new T.ShaderMaterial({uniforms:{tSrc:{value:null},uPas:{value:new T.Vector2()},uSeuil:{value:0},uPremier:{value:1}},vertexShader:VQ,fragmentShader:FLOU,depthTest:false,depthWrite:false});
  const mFin=new T.ShaderMaterial({uniforms:{tScene:{value:null},tFlou:{value:null},uMode:{value:1},uGain:{value:6},uTime:{value:0},uPhos:{value:0},uPal:{value:0},uTube:{value:0},uRes:{value:new T.Vector2(1,1)}},vertexShader:VQ,fragmentShader:FINAL,depthTest:false,depthWrite:false});
  function cibles(){renderer.getDrawingBufferSize(v2);if(v2.x===W&&v2.y===Hh&&rt)return;W=v2.x;Hh=v2.y;[rt,b1,b2].forEach(t=>t&&t.dispose());
    const gl2=renderer.capabilities.isWebGL2&&T.WebGLMultisampleRenderTarget;rt=gl2?new T.WebGLMultisampleRenderTarget(W,Hh,{format:T.RGBAFormat}):new T.WebGLRenderTarget(W,Hh);if(gl2)rt.samples=4;rt.texture.encoding=T.sRGBEncoding;
    const w4=Math.max(2,W>>2),h4=Math.max(2,Hh>>2),o={depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};b1=new T.WebGLRenderTarget(w4,h4,o);b2=new T.WebGLRenderTarget(w4,h4,o);}
  function mat(cat,h,sol,skin,side){const k=cat+'|'+h.toFixed(3)+'|'+sol+'|'+(skin?1:0)+'|'+side;let m=cache[k];if(m)return m;
    m=new T.ShaderMaterial({uniforms:{uH:{value:h},uSol:{value:sol},uJour,uSunV},vertexShader:TV,fragmentShader:TF,side});m.skinning=!!skin;m.userData.therm=true;return cache[k]=m;}
  function chaleur(o,m,cat){const nom=(m&&m.name)||'',side=m&&m.side!=null?m.side:T.FrontSide,j=uJour.value,ud=o.userData;
    if(ud.chaleur!=null)return mat('x',ud.chaleur,0,o.isSkinnedMesh,side);
    if(o.isSkinnedMesh&&(!cat||cat==='sol'||cat==='defaut'))return mat('perso',persoH(nom),0,true,side);
    if(cat==='perso')return mat('perso',persoH(nom),0,o.isSkinnedMesh,side);
    if(cat==='veh'){const h=vehH(nom);if(h!=null)return mat('veh',h,0.3,false,side);}
    const c=CAT[cat]||CAT.defaut;return mat(cat||'defaut',c[0]+(c[1]-c[0])*j,c[2],o.isSkinnedMesh,side);}
  const masques=[];
  function passe(o,cat){if(!o.visible)return;const ud=o.userData;if(ud.fx)return;if(ud.therm)cat=ud.therm;
    if(cat==='ciel'||cat==='cache'){o.visible=false;masques.push(o);return;}
    if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material!==ud._thM){ud._thO=o.material;ud._thJ=uJour.value;ud._thM=o.material=chaleur(o,o.material,cat);}
    const ch=o.children;for(let i=0;i<ch.length;i++)passe(ch[i],cat);}
  function rendre_(o){const ud=o.userData;if(ud._thM){if(o.material===ud._thM)o.material=ud._thO;ud._thM=ud._thO=null;}const ch=o.children;for(let i=0;i<ch.length;i++)rendre_(ch[i]);}
  let jRef=-1;
  V.rendre=function(scene,camera){
    const mode=V.mode;if(window.Fx){Fx.commun.mode=mode;Fx.commun.uTherm.value=mode==='thermique'?1:0;Fx.commun.ir.forEach(m=>{m.visible=mode==='nocturne';});}
    if(mode!=='thermique'&&actif){rendre_(scene);actif=false;}
    if(mode==='normale'){renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
    cibles();const fond=scene.background,masqueCam=camera.layers.mask;
    if(mode==='thermique'){uJour.value=Math.round(Math.max(0,Math.min(1,V.jour))*8)/8;if(actif&&uJour.value!==jRef){rendre_(scene);}jRef=uJour.value;
      camera.updateMatrixWorld();uSunV.value.copy(V.soleil).normalize().transformDirection(camera.matrixWorldInverse);
      masques.length=0;passe(scene,null);actif=true;scene.background=froid;}
    camera.layers.set(0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);
    if(mode==='thermique'){scene.background=fond;masques.forEach(o=>{o.visible=true;});}
    const g=V.gain!=null?V.gain:1.05+2.5*Math.pow(1-Math.max(0,Math.min(1,V.jour)),1.6);
    mFlou.uniforms.uSeuil.value=mode==='nocturne'?0.42:0;
    quad.material=mFlou;mFlou.uniforms.uPremier.value=1;mFlou.uniforms.tSrc.value=rt.texture;mFlou.uniforms.uPas.value.set(1/b1.width,0);renderer.setRenderTarget(b1);renderer.render(sc,cam);
    mFlou.uniforms.uSeuil.value=0;mFlou.uniforms.uPremier.value=0;mFlou.uniforms.tSrc.value=b1.texture;mFlou.uniforms.uPas.value.set(0,1/b1.height);renderer.setRenderTarget(b2);renderer.render(sc,cam);
    const u=mFin.uniforms;u.tScene.value=rt.texture;u.tFlou.value=b2.texture;u.uMode.value=mode==='nocturne'?1:2;u.uGain.value=g;u.uTime.value=performance.now()/1000%1000;u.uPhos.value=V.phosphore==='blanc'?1:0;
    u.uPal.value=V.palette==='noir'?1:V.palette==='couleur'?2:0;u.uTube.value=V.tube?1:0;u.uRes.value.set(W,Hh);
    quad.material=mFin;renderer.setRenderTarget(null);renderer.render(sc,cam);
    /* surimpressions (couche 1) : par-dessus l'image traitée, sans traitement */
    if(masqueCam&2){const ac=renderer.autoClear,bg=scene.background;renderer.autoClear=false;scene.background=null;renderer.clearDepth();camera.layers.set(1);renderer.render(scene,camera);renderer.autoClear=ac;scene.background=bg;}
    camera.layers.mask=masqueCam;};
  V.liberer=()=>{[rt,b1,b2].forEach(t=>t&&t.dispose());rt=b1=b2=null;};
  return V;}
window.Vision={creer,CAT};
})();
