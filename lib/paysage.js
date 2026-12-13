/* =========================================================
   Paysages procéduraux. Le relief, les parcelles, l'eau et le semis sont générés à partir d'une graine ;
   les décors (arbres, roches, bâtiments) viennent de lib/decor.glb, modelé dans Blender, et sont posés par instances.
   Dynamique : vent dans la végétation, eau animée, heure du jour, météo.
   ========================================================= */
(function(){
"use strict";
const T=THREE,S=640,N=257,CS=S/(N-1),X0=-S/2;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function alea(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function h2(i,j,s){let h=(Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function vn(x,z,s){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);const a=h2(i,j,s),b=h2(i+1,j,s),c=h2(i,j+1,s),d=h2(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z,o,s){let t=0,a=0.5,f=1,n=0;for(let k=0;k<o;k++){t+=a*vn(x*f,z*f,s+k*17);n+=a;a*=0.5;f*=2.03;}return t/n;}
function crete(x,z,o,s){let t=0,a=0.5,f=1,n=0;for(let k=0;k<o;k++){const v=1-Math.abs(2*vn(x*f,z*f,s+k*13)-1);t+=a*v*v;n+=a;a*=0.5;f*=2.1;}return t/n;}
const lin=hex=>{const c=new T.Color(hex).convertSRGBToLinear();return [c.r,c.g,c.b];};
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/* ---------- bibliothèque de décors ---------- */
let LIB=null;const U={uTime:{value:0},uWind:{value:1},uSnow:{value:0},uSnowSol:{value:0}};
const SOUPLE=/feuille|sapin|meleze|herbe|seche|palme|ble|mais|agave|fleur|foin/,DOUBLE=/herbe|seche|palme|ble|mais|agave|fleur/;
/* texture procédurale par matière : 1 feuillage, 2 écorce, 3 pierres, 4 tuiles, 5 planches, 6 enduit, 7 roche, 8 brins, 9 grès en strates */
const TEX=[[/feuille|sapin|meleze|palme|agave/,1],[/tronc/,2],[/pierre/,3],[/tuile|ardoise/,4],[/bois|porte|volet/,5],[/enduit|pise|toile|foin|metal/,6],[/roche/,7],[/herbe|seche|ble|mais/,8],[/gres/,9]];
function charger(cb){if(LIB)return cb();new T.GLTFLoader().load('lib/decor.glb',gl=>{LIB={};gl.scene.children.forEach(n=>{const parts=[];n.traverse(m=>{if(m.isMesh)parts.push({geo:m.geometry,mat:m.material});});LIB[n.name]={parts,h:n.userData.h||1};});cb();});}
const BRUIT3=`float h31(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function habille(mat,h,amp){
  const m=mat.clone();m.name=mat.name;if(DOUBLE.test(mat.name))m.side=T.DoubleSide;m.roughness=1;m.metalness=0;const souple=SOUPLE.test(mat.name)?1:0;let tex=0;for(const q of TEX)if(q[0].test(mat.name)){tex=q[1];break;}
  m.onBeforeCompile=sh=>{sh.uniforms.uTime=U.uTime;sh.uniforms.uWind=U.uWind;sh.uniforms.uSnow=U.uSnow;sh.uniforms.uH={value:h};sh.uniforms.uAmp={value:amp*souple};sh.uniforms.uTex={value:tex};
    sh.vertexShader='uniform float uTime,uWind,uH,uAmp;varying float vNy,vVar;varying vec3 vObj,vNo;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip=instanceMatrix[3].xyz; vNy=normalize(mat3(instanceMatrix)*objectNormal).y;
      #else
        vec3 ip=vec3(0.); vNy=objectNormal.y;
      #endif
      vObj=position; vNo=objectNormal; vVar=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453);
      float ww=pow(clamp(transformed.y/uH,0.,1.),1.7)*uWind*uAmp; float ph=ip.x*0.071+ip.z*0.053;
      transformed.x+=ww*(sin(uTime*1.4+ph+transformed.y*0.35)*0.7+sin(uTime*3.3+ph*2.1+transformed.z*0.8)*0.25+0.5*uWind);
      transformed.z+=ww*(cos(uTime*1.1+ph*1.4+transformed.y*0.3)*0.5+sin(uTime*2.7+ph+transformed.x*0.9)*0.2);`);
    sh.fragmentShader='uniform float uSnow,uTex,uH;varying float vNy,vVar;varying vec3 vObj,vNo;\n'+BRUIT3+'\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 P=vObj;vec3 Na=abs(vNo);float d=1.;vec3 tn=vec3(1.);float lat=Na.x>Na.z?P.z:P.x;
      if(uTex<0.5){}
      else if(uTex<1.5){d=0.74+0.34*dn(P*1.2)+0.2*dn(P*4.7);d*=0.9+0.2*step(0.55,dn(P*13.));tn=mix(vec3(0.94,1.,0.92),vec3(1.14,1.06,0.78),dn(P*0.6+vVar*9.));d*=0.86+0.28*vVar;}
      else if(uTex<2.5){d=0.66+0.55*dn(vec3(P.x*11.,P.y*1.3,P.z*11.));d*=0.88+0.24*dn(P*26.);}
      else if(uTex<3.5){vec2 q=vec2(lat,P.y)/vec2(0.44,0.27);float rg=floor(q.y);q.x+=0.5*mod(rg,2.)+0.31*h31(vec3(rg,1.,2.));vec2 c=floor(q),f=fract(q);
        float jt=smoothstep(0.,0.07,f.x)*smoothstep(1.,0.93,f.x)*smoothstep(0.,0.1,f.y)*smoothstep(1.,0.9,f.y);float t=h31(vec3(c,3.));if(Na.y>0.7)jt=1.;d=mix(0.5,0.78+0.4*t,jt)*(0.9+0.2*dn(P*15.));tn=mix(vec3(1.),vec3(1.08,1.,0.88),t);}
      else if(uTex<4.5){vec2 q=vec2(P.x/0.3,P.y/0.19);float rg=floor(q.y);q.x+=0.5*mod(rg,2.);vec2 c=floor(q),f=fract(q);float t=h31(vec3(c,5.));
        d=(0.66+0.4*f.y)*(0.86+0.26*t)*mix(0.72,1.,smoothstep(0.,0.08,f.x));tn=mix(vec3(1.),vec3(1.1,0.94,0.86),t);}
      else if(uTex<5.5){float q=lat/0.19;float c=floor(q),f=fract(q);d=(0.8+0.34*h31(vec3(c,7.,1.)))*mix(0.5,1.,smoothstep(0.,0.07,f)*smoothstep(1.,0.93,f));d*=0.86+0.26*dn(vec3(q*2.5,P.y*0.9,c));}
      else if(uTex<6.5){d=0.82+0.22*dn(P*0.8)+0.12*dn(P*5.)+0.08*dn(P*28.);d*=mix(0.78,1.,smoothstep(0.,1.3,P.y));d*=mix(0.86,1.,smoothstep(0.01,0.035,abs(dn(P*1.1+9.)-0.5)));}
      else if(uTex<7.5){d=0.66+0.36*dn(P*1.5)+0.22*dn(P*6.5)+0.12*dn(P*24.);d*=mix(0.7,1.,smoothstep(0.01,0.04,abs(dn(P*1.6+5.)-0.5)));tn=mix(vec3(1.),vec3(0.9,0.98,0.86),smoothstep(0.55,0.8,dn(P*3.+2.))*step(0.4,vNy));}
      else if(uTex<8.5){d=mix(0.55,1.18,clamp(P.y/uH,0.,1.))*(0.86+0.28*vVar);}
      else{float st=P.y*2.6+dn(P*0.7)*2.2;d=0.7+0.34*dn(vec3(1.,st,1.))+0.16*dn(P*8.);tn=mix(vec3(1.),vec3(1.12,0.9,0.76),dn(vec3(3.,st*0.45,3.)));}
      diffuseColor.rgb*=d*tn;}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.9,0.95),uSnow*smoothstep(0.2,0.65,vNy));`);};
  m.customProgramCacheKey=()=>'decor2';return m;}
/* sol : détail procédural par nature de terrain (poids par sommet) */
function solMateriau(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  m.onBeforeCompile=sh=>{sh.uniforms.uSnow=U.uSnowSol;
    sh.vertexShader='attribute vec4 aT1,aT2;attribute float aAng;varying vec4 vT1,vT2;varying float vAng,vNy;varying vec3 vMonde;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vT1=aT1;vT2=aT2;vAng=aAng;vNy=objectNormal.y;vMonde=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=`uniform float uSnow;varying vec4 vT1,vT2;varying float vAng,vNy;varying vec3 vMonde;
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n2(p)*0.55+n2(p*2.1+3.)*0.3+n2(p*4.3+7.)*0.15;}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 p=vMonde.xz;float dist=length(cameraPosition-vMonde);float fin=smoothstep(170.,25.,dist),moy=smoothstep(520.,90.,dist);
      vec2 dr=vec2(cos(vAng),sin(vAng));float rang=dot(p,dr);
      float herbe=0.78+0.3*fb(p*0.3)+fin*(0.26*n2(p*3.3)+0.2*n2(p*10.)-0.18+0.16*step(0.66,n2(p*27.)));
      float cult=0.84+0.14*fb(p*0.25)+moy*0.2*sin(rang*7.4)+fin*0.14*(n2(p*8.)-0.5);
      float labo=0.8+0.12*fb(p*0.3)+moy*0.3*sin(rang*9.)+fin*0.22*(n2(p*7.)-0.5);
      float sabl=0.92+0.1*fb(p*0.12)+moy*0.09*sin(dot(p,vec2(0.8,0.6))*4.2+4.*n2(p*0.35))+fin*0.08*(n2(p*19.)-0.5);
      float roch=0.68+0.34*fb(p*0.55)+fin*0.3*(n2(p*5.5)-0.5);roch*=1.-fin*0.22*step(0.72,n2(p*13.));
      float neig=0.95+0.07*fb(p*0.4)+fin*0.05*step(0.86,n2(p*40.));
      float terr=0.82+0.2*fb(p*0.8)+fin*(0.16*(n2(p*6.)-0.5)-0.2*step(0.78,n2(p*15.)));
      float sous=0.74+0.3*fb(p*0.9)+fin*(0.3*step(0.58,n2(p*8.5))-0.12+0.14*(n2(p*23.)-0.5));
      float d=vT1.x*herbe+vT1.y*cult+vT1.z*labo+vT1.w*sabl+vT2.x*roch+vT2.y*neig+vT2.z*terr+vT2.w*sous;float sw=vT1.x+vT1.y+vT1.z+vT1.w+vT2.x+vT2.y+vT2.z+vT2.w;
      diffuseColor.rgb*=d/max(sw,0.001);}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.9,0.95),uSnow*smoothstep(0.2,0.65,vNy)*(0.9+0.1*n2(vMonde.xz*0.7)));`);};
  return m;}
const AMP={herbe:0.16,fleurs:0.14,fougere:0.14,roseau:0.4,ble:0.22,mais:0.3,palmier:0.6,buisson:0.12,haie:0.1,agave:0.03,peuplier:0.7,acacia:0.25};
function ampDe(nom,h){for(const k in AMP)if(nom.indexOf(k)===0)return AMP[k];return /feuillu|fruitier|sapin|meleze|pin_|arbre/.test(nom)?0.02*h+0.12:0;}

/* ---------- génération ---------- */
function generer(milieu,graine){
  const R=alea(graine*2654435761>>>0||1),s=(graine*7919)%100003,H=new Float32Array(N*N),COL=new Float32Array(N*N*3),T1=new Float32Array(N*N*4),T2=new Float32Array(N*N*4),ANG=new Float32Array(N*N),items={},eaux=[],rivs=[],plans=[];
  const p1=R()*6.28,p2=R()*6.28,p3=R()*6.28;
  const haut=(x,z)=>{let fx=(x-X0)/CS,fz=(z-X0)/CS;fx=cl(fx,0,N-1.001);fz=cl(fz,0,N-1.001);const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*N+i;return (H[k]*(1-tx)+H[k+1]*tx)*(1-tz)+(H[k+N]*(1-tx)+H[k+N+1]*tx)*tz;};
  const pente=(x,z)=>{const e=CS;return Math.hypot(haut(x+e,z)-haut(x-e,z),haut(x,z+e)-haut(x,z-e))/(2*e);};
  const proche=(L,x,z)=>{let m=1e9,km=0,tm=0;for(let k=0;k<L.length-1;k++){const a=L[k],b=L[k+1],ux=b[0]-a[0],uz=b[1]-a[1],t=cl(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz),0,1),d=Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t);if(d<m){m=d;km=k;tm=t;}}return [m,km,tm];};
  /* niveau de l'eau en un point (ou -1e9 hors de l'eau) et distance à la rivière la plus proche */
  const eauA=(x,z)=>{let e=-1e9;for(const p of plans)if(Math.hypot(x-p.x,z-p.z)<p.r)e=Math.max(e,p.y);for(const r of rivs){const q=proche(r.L,x,z);if(q[0]<r.hw)e=Math.max(e,lerp(r.w[q[1]],r.w[q[1]+1],q[2]));}return e;};
  const dRiv=(x,z)=>{let m=1e9;for(const r of rivs)m=Math.min(m,proche(r.L,x,z)[0]);return m;};
  /* pose d'un décor : jamais dans l'eau, sauf les plantes de berge qui n'y vont que les pieds */
  const pose=(nom,x,z,rot,ech,enf,ey,berge)=>{if(Math.abs(x)>S/2-2||Math.abs(z)>S/2-2)return false;const h=haut(x,z),e=eauA(x,z);if(berge){if(h<e-0.3||h>e+0.35)return false;}else if(h<e+0.3)return false;
    (items[nom]||(items[nom]=[])).push([x,h-(enf||0),z,rot==null?R()*6.283:rot,ech||1,ey||ech||1]);return true;};
  const choix=(base,n)=>base+'_'+(1+(R()*n|0));
  const aplanir=(cx,cz,r0,r1,h0)=>{if(h0==null)h0=haut(cx,cz);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,d=Math.hypot(x-cx,z-cz);if(d<r1)H[j*N+i]=lerp(H[j*N+i],h0,sst(r1,r0,d));}return h0;};
  const boucle=(pas,fn)=>{for(let z=X0+pas;z<S/2-pas;z+=pas)for(let x=X0+pas;x<S/2-pas;x+=pas)fn(x+(R()-0.5)*pas*0.9,z+(R()-0.5)*pas*0.9);};
  const lisser=a=>{const b=a.slice();for(let i=1;i<a.length-1;i++)a[i]=(b[i-1]+2*b[i]+b[i+1])/4;};
  /* rivière générique : suit une ligne, coule vers le bas, creuse son lit et ses berges. o.plancher = niveau d'un lac où elle se jette */
  function riviere(L,o){
    let g=L.map(p=>haut(p[0],p[1]));lisser(g);lisser(g);if(!o.sens&&g[0]<g[g.length-1]){L=L.slice().reverse();g.reverse();}
    const w=[g[0]-o.fond];for(let i=1;i<L.length;i++)w[i]=Math.min(w[i-1]-o.pente*Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]),g[i]-o.fond);
    if(o.plancher!=null){let fin=L.length;for(let i=2;i<L.length;i++)if(w[i]<=o.plancher){fin=i+1;break;}L=L.slice(0,fin);w.length=fin;for(let i=0;i<fin;i++)w[i]=Math.max(w[i],o.plancher);}
    lisser(w);lisser(w);if(L.length<3)return;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,q=proche(L,x,z),d=q[0];if(d>=o.vallee)continue;const k=j*N+i,wl=lerp(w[q[1]],w[q[1]+1],q[2]);
      if(d<o.demi)H[k]=Math.min(H[k],wl+0.3)-0;if(d<o.demi)H[k]=wl-o.prof*(1-(d/o.demi)*(d/o.demi))+0.0;
      else{const c=Math.max(Math.min(H[k],wl+0.3+(d-o.demi)*o.berge),wl+0.3+(d-o.demi)*0.03);H[k]=lerp(H[k],c,sst(o.vallee,o.vallee*0.45,d));}}
    const rub=[];for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const n=Math.hypot(tx,tz)||1;tx/=n;tz/=n;rub.push({x:L[i][0],z:L[i][1],nx:-tz,nz:tx,y:w[i],fx:tx,fz:tz});}
    eaux.push({ruban:rub,demi:o.demi+1.5,prof:o.prof});rivs.push({L,w,hw:o.demi+1.5});}
  /* plan d'eau : cuvette creusée dans un replat ; rend le niveau */
  function lac(cx,cz,r,prof){const h0=aplanir(cx,cz,r*0.9,r*2.0);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=Math.hypot(X0+i*CS-cx,X0+j*CS-cz);if(d<r*1.2)H[j*N+i]-=prof*sst(r*1.05,r*0.3,d)+0.35*sst(r*1.2,r*0.95,d);}
    const y=h0-0.75;eaux.push({plan:{x:cx,z:cz,r:r+10,y},prof});plans.push({x:cx,z:cz,r:r+10,y});return y;}
  const W={milieu,graine,H,COL,T1,T2,ANG,items,eaux,haut,pente,eauA,foyer:{x:0,z:0},infos:{}};
  /* nature du sol : 0 herbe, 1 culture, 2 labour, 3 sable, 4 roche, 5 neige, 6 terre, 7 sous-bois */
  const tw=new Float32Array(8),tBase=i=>{tw.fill(0);tw[i]=1;},tMix=(i,t)=>{if(t<=0)return;for(let q=0;q<8;q++)tw[q]*=1-t;tw[i]+=t;},tEcrit=k=>{for(let q=0;q<4;q++){T1[k*4+q]=tw[q];T2[k*4+q]=tw[4+q];}};
  const CP=82;function parcelle(x,z){const gi=Math.floor(x/CP),gj=Math.floor(z/CP);let d1=1e9,d2=1e9,id=0,sx=0,sz=0,tx=0,tz=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=gi+a,j=gj+b,px=(i+0.15+0.7*h2(i,j,s+1))*CP,pz=(j+0.15+0.7*h2(i,j,s+2))*CP,d=Math.hypot(x-px,z-pz);
      if(d<d1){d2=d1;tx=sx;tz=sz;d1=d;id=i*7919+j*104729;sx=px;sz=pz;}else if(d<d2){d2=d;tx=px;tz=pz;}}
    return {id,bord:(d2-d1)/2,nx:tx-sx,nz:tz-sz,t:h2(id,3,s+4)};}
  const tirage=R(),nomsEau=[];

  if(milieu==='campagne'){
    const aRiv=tirage<0.65,aEtang=tirage>=0.4&&tirage<0.9;
    const rz=x=>72*Math.sin(x/150+p1)+40*Math.sin(x/63+p2),drz=x=>72/150*Math.cos(x/150+p1)+40/63*Math.cos(x/63+p2),niv=x=>5-(x-X0)*0.011;
    const dr=aRiv?((x,z)=>Math.abs(z-rz(x))/Math.sqrt(1+drz(x)*drz(x))):(()=>1e9);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,d=dr(x,z),t=aRiv?sst(12,175,d):1;
      let h=(aRiv?niv(x):3)+0.9+(30*Math.pow(fbm(x/240,z/240,4,s),1.4)+7*fbm(x/60,z/60,3,s+3))*t+1.6*fbm(x/22,z/22,2,s+5)*(aRiv?sst(8,40,d):1);
      if(d<11)h-=(1-(d/11)*(d/11))*2.9;H[j*N+i]=h;}
    if(aRiv){const L=[],w=[],rub=[];for(let x=X0;x<=S/2;x+=4){const t=drz(x),n=Math.sqrt(1+t*t);L.push([x,rz(x)]);w.push(niv(x));rub.push({x,z:rz(x),nx:-t/n,nz:1/n,y:niv(x),fx:1/n,fz:t/n});}eaux.push({ruban:rub,demi:12.5,prof:2.0});rivs.push({L,w,hw:12.5});nomsEau.push('rivière');}
    const boise=(x,z)=>parcelle(x,z).t<0.2||fbm(x/170,z/170,3,s+8)>0.6;
    /* étang : de préférence au creux d'un bois, loin de la rivière */
    let E=null;if(aEtang){const enBois=R()<0.75;let b=null;for(let k=0;k<400;k++){const x=(R()-0.5)*440,z=(R()-0.5)*440;if(dr(x,z)<105)continue;if(enBois&&!boise(x,z))continue;const p=pente(x,z)+pente(x+15,z)+pente(x,z+15)+pente(x-15,z-15);if(!b||p<b.p)b={x,z,p};}
      if(b){E={x:b.x,z:b.z,r:17+R()*20};E.y=lac(E.x,E.z,E.r,2.3);nomsEau.push(enBois?'étang en forêt':'étang');}}
    /* hameau : le replat le plus doux, à distance de l'eau */
    let best=null;for(let k=0;k<300;k++){const x=(R()-0.5)*380,z=(R()-0.5)*420,d=dr(x,z);if(aRiv&&(d<70||d>170))continue;if(E&&Math.hypot(x-E.x,z-E.z)<E.r+85)continue;const p=pente(x,z)+pente(x+18,z)+pente(x,z+18);if(!best||p<best.p)best={x,z,p};}
    const F=W.foyer=best||{x:0,z:120};aplanir(F.x,F.z,26,46);const ah=R()*6.283,ca=Math.cos(ah),sa=Math.sin(ah),loc=(u,v)=>[F.x+u*ca-v*sa,F.z+u*sa+v*ca];
    const sgn=aRiv?(F.z>rz(F.x)?1:-1):(F.z>0?1:-1),chemin=[];for(let k=0;k<=40;k++){const t=k/40;chemin.push([F.x+Math.sin(t*5+p3)*26*t-18*ca*(1-t),F.z+sgn*t*(S/2-Math.abs(F.z)+20)]);}
    const dch=(x,z)=>proche(chemin,x,z)[0],dEt=(x,z)=>E?Math.hypot(x-E.x,z-E.z)-E.r:1e9;
    const classe=(x,z)=>{const p=parcelle(x,z),d=dr(x,z);let c=p.t<0.2?'foret':p.t<0.33?'ble':p.t<0.41?'mais':p.t<0.5?'labour':'pre';if(fbm(x/170,z/170,3,s+8)>0.6)c='foret';if(d<30&&c!=='pre')c='pre';
      const de=dEt(x,z);if(de<26&&(c==='ble'||c==='mais'||c==='labour'))c='pre';if(Math.hypot(x-F.x,z-F.z)<40+8*fbm(x/9,z/9,2,s+50))c='cour';return {c,p,d,de};};
    const TON={pre:lin(0x62833a),ble:lin(0xcdb65c),mais:lin(0x5f8436),labour:lin(0x7b5d40),foret:lin(0x48602f),cour:lin(0x8a8a56)},TY={pre:0,ble:1,mais:1,labour:2,foret:7,cour:0},berge=lin(0x9c8e68),lit=lin(0x4f5644),terre=lin(0xa8926a);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,k=j*N+i,q=classe(x,z);let c=TON[q.c];const v=0.9+0.2*fbm(x/13,z/13,2,s+20);tBase(TY[q.c]);if(q.c==='cour')tMix(6,0.45);
      if(q.c==='pre')c=mixc(c,lin(0x7b9345),fbm(x/45,z/45,2,s+21));
      if(q.d<15){c=mixc(lit,berge,sst(8,14,q.d));tBase(6);}else if(q.d<22){const t=sst(15,22,q.d);c=mixc(berge,c,t);tMix(6,1-t);}
      const dc=dch(x,z);if(dc<5){const t=sst(2.2,5,dc);c=mixc(terre,c,t);tMix(6,1-t);}
      COL[k*3]=c[0]*v;COL[k*3+1]=c[1]*v;COL[k*3+2]=c[2]*v;ANG[k]=q.p.t*17.3;tEcrit(k);}
    const P=(nom,u,v,rot,e)=>{const q=loc(u,v);pose(nom,q[0],q[1],-ah+(rot||0),e||1);};
    P('ferme_1',0,0,0);P('grange_1',21,-9,Math.PI/2);P('hangar_1',-19,11,Math.PI);P('puits_1',7,13,0);P('tas_bois_1',-8,-7,0.3);P('tronc_couche_1',12,22,1);
    for(let k=0;k<9;k++){P('mur_pierre_1',-30+k*4,26,0);if(k<3||k>5)P('mur_pierre_1',-30+k*4,-22,0);}for(let k=0;k<12;k++){P('mur_pierre_1',-32,-20+k*4,Math.PI/2);if(k<4||k>6)P('mur_pierre_1',36,-20+k*4,Math.PI/2);}
    P('barriere_1',-12,-22,0);for(let a=0;a<3;a++)for(let b=0;b<3;b++)P(choix('fruitier',2),-27+a*6+R()*1.5,-14+b*6+R()*1.5,R()*6,0.9+R()*0.3);
    for(let k=0;k<7;k++)P('balle_foin',-26+R()*9,16+R()*7,R()*3);P(choix('feuillu',3),15,10,null,1.1);P(choix('buisson',3),-4,5,null,1);
    for(let k=6;k<chemin.length-1;k+=5){const a=chemin[k];pose('poteau_1',a[0]+4,a[1],0,1);}
    for(let k=8;k<chemin.length-2;k++){const a=chemin[k],b=chemin[k+1],rot=-Math.atan2(b[1]-a[1],b[0]-a[0]);if(k%2===0)pose('cloture_1',a[0]-5,a[1],rot,1.15);}
    let nArb=0;const arbre=(n,x,z,e)=>{if(pose(n,x,z,null,e,0.2))nArb++;};
    boucle(7.2,(x,z)=>{const q=classe(x,z),dc=dch(x,z);if(dc<6||q.c==='cour')return;
      if(q.c==='foret'&&q.p.bord>2){if(R()<0.82){const con=fbm(x/120,z/120,2,s+31)>0.6;arbre(con?(R()<0.75?choix('sapin',3):choix('pin',2)):(R()<0.22?choix('grand_feuillu',2):choix('feuillu',3)),x,z,0.8+R()*0.45);}
        if(R()<0.35)pose(R()<0.5?'fougere_1':choix('buisson',3),x+3,z+2,null,0.8+R()*0.5);if(R()<0.03)pose(R()<0.5?'souche_1':'tronc_couche_1',x-2,z+3);}
      else if((q.d>14&&q.d<27)||(q.de>1.5&&q.de<12)){if(R()<0.16)arbre(R()<0.55?choix('peuplier',2):choix('feuillu',3),x,z,0.85+R()*0.4);else if(R()<0.1)pose(choix('buisson',3),x,z);}
      else if(q.c==='pre'){if(R()<0.011)arbre(R()<0.3?choix('grand_feuillu',2):choix('feuillu',3),x,z,0.9+R()*0.4);else if(R()<0.012)pose(choix('buisson',3),x,z);else if(R()<0.004)pose(choix('rocher',3),x,z,null,1,0.15);}});
    boucle(3.6,(x,z)=>{const q=classe(x,z);if(q.c==='cour'||q.c==='foret'||q.d<24||q.de<8||dch(x,z)<7)return;
      if(q.p.bord<1.9&&h2(q.p.id,7,s+40)<0.62){const L=Math.hypot(q.p.nx,q.p.nz)||1,ux=q.p.nx/L,uz=q.p.nz/L;pose('haie_1',x+ux*q.p.bord,z+uz*q.p.bord,Math.atan2(-ux,-uz),0.9+R()*0.3);if(R()<0.05)arbre(choix('feuillu',3),x+ux*q.p.bord,z+uz*q.p.bord,0.8+R()*0.3);}});
    boucle(2.5,(x,z)=>{if(Math.hypot(x-F.x,z-F.z)>215)return;const q=classe(x,z);if(dch(x,z)<3.5)return;
      if(q.c==='ble'&&q.p.bord>2.5)pose('ble_1',x,z,null,1+R()*0.3);else if(q.c==='mais'&&q.p.bord>2.5)pose('mais_1',x,z,null,0.9+R()*0.3);
      else if((q.c==='pre'||q.c==='cour')&&q.d>14){const r=R();if(r<0.3)pose(r<0.2?'herbe_1':'herbe_2',x,z,null,0.8+R()*0.6);else if(r<0.36)pose('fleurs_1',x,z,null,0.9+R()*0.4);}});
    W.rive=lin(0x8f8660);W.roseaux=0.45;W.infos={arbres:()=>nArb};
  }
  else if(milieu==='montagne'){
    const aLac=tirage<0.65,aTor=tirage>=0.35&&tirage<0.9;
    const vz=x=>60*Math.sin(x/170+p1);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,d=Math.abs(z-vz(x));
      H[j*N+i]=(150*crete(x/330,z/330,4,s)+26*fbm(x/80,z/80,3,s+3)+4.5*fbm(x/20,z/20,2,s+6))*(0.16+0.84*sst(10,300,d));}
    let lx=0,lz=0,lm=1e9;for(let k=0;k<400;k++){const x=(R()-0.5)*300,z=(R()-0.5)*300,h=haut(x,z);if(h<lm){lm=h;lx=x;lz=z;}}
    let niveau=-1e9;
    if(aLac){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,d=Math.hypot(x-lx,z-lz);H[j*N+i]-=7*Math.exp(-d*d/(52*52));}
      niveau=haut(lx,lz)+4.6;eaux.push({plan:{x:lx,z:lz,r:150,y:niveau},prof:4});plans.push({x:lx,z:lz,r:150,y:niveau});nomsEau.push('lac');}
    if(aTor){const L=[];if(aLac){const cote=haut(-S/2+8,vz(-S/2+8))>haut(S/2-8,vz(S/2-8))?-1:1;for(let x=cote*(S/2-2);cote*(x-lx)>40;x-=cote*4)L.push([x,vz(x)]);const a=L[L.length-1];for(let t=0.25;t<=1;t+=0.25)L.push([lerp(a[0],lx,t),lerp(a[1],lz,t)]);
        riviere(L,{demi:4.5,prof:1.1,vallee:20,berge:0.4,pente:0.004,fond:0.8,plancher:niveau-0.05,sens:1});}
      else{for(let x=X0+2;x<=S/2-2;x+=4)L.push([x,vz(x)]);riviere(L,{demi:4.5,prof:1.1,vallee:20,berge:0.4,pente:0.004,fond:0.8});}nomsEau.push('torrent');}
    let mn=1e9,mx=-1e9;for(let k=0;k<N*N;k++){mn=Math.min(mn,H[k]);mx=Math.max(mx,H[k]);}const alt=h=>(h-mn)/(mx-mn);
    let b1=null,b2=null;for(let k=0;k<600;k++){const x=lx+(R()-0.5)*280,z=lz+(R()-0.5)*280,d=Math.hypot(x-lx,z-lz),h=haut(x,z),p=pente(x,z)+pente(x+10,z+10)+pente(x-10,z+10);
      if(d>45&&d<120&&h>eauA(x,z)+2&&h>niveau+2.5&&(aLac?h<niveau+14:true)&&dRiv(x,z)>26&&(!b1||p<b1.p))b1={x,z,p};const a=alt(h);if(a>0.3&&a<0.5&&d>120&&(!b2||p<b2.p))b2={x,z,p};}
    const F=W.foyer=b1||{x:lx+70,z:lz};aplanir(F.x,F.z,11,24);const ah=Math.atan2(lz-F.z,lx-F.x);
    pose('chalet_1',F.x,F.z,-ah+Math.PI/2,1);pose('tas_bois_1',F.x+9*Math.cos(ah+1.6),F.z+9*Math.sin(ah+1.6),-ah);pose('puits_1',F.x+12*Math.cos(ah-1.2),F.z+12*Math.sin(ah-1.2),0,0.9);
    for(let k=0;k<6;k++)pose('cloture_1',F.x+14*Math.cos(ah)+(k-2.5)*3.3*Math.sin(ah),F.z+14*Math.sin(ah)-(k-2.5)*3.3*Math.cos(ah),-ah+Math.PI/2,1.1);
    if(b2){aplanir(b2.x,b2.z,6,14);pose('refuge_1',b2.x,b2.z,R()*6,1);pose('tas_bois_1',b2.x+5,b2.z+2,1);}
    const herbe=lin(0x667c3c),herbe2=lin(0x7d8a4a),roc=lin(0x76736d),roc2=lin(0x5b5955),neige=lin(0xeef2f6),eboulis=lin(0x8b877c);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,k=j*N+i,h=H[k],a=alt(h),p=pente(x,z),b=fbm(x/30,z/30,3,s+12);tBase(0);
      let c=mixc(herbe,herbe2,fbm(x/50,z/50,2,s+14)),t=sst(0.3,0.5,a+0.2*(b-0.5));c=mixc(c,eboulis,t);tMix(4,t*0.8);t=sst(0.55,0.95,p);c=mixc(c,mixc(roc,roc2,b),t);tMix(4,t);
      t=sst(0.44,0.56,a+0.16*(b-0.5))*sst(1.25,0.7,p);c=mixc(c,neige,t);tMix(5,t);
      const v=0.92+0.16*fbm(x/11,z/11,2,s+20);COL[k*3]=c[0]*v;COL[k*3+1]=c[1]*v;COL[k*3+2]=c[2]*v;tEcrit(k);}
    let nArb=0;
    boucle(6.6,(x,z)=>{const h=haut(x,z),a=alt(h),p=pente(x,z);if(Math.hypot(x-F.x,z-F.z)<17||(b2&&Math.hypot(x-b2.x,z-b2.z)<10))return;
      const dens=fbm(x/90,z/90,3,s+31);
      if(a<0.47&&p<0.75&&dens>0.5&&R()<0.6*sst(0.5,0.28,a)*sst(0.5,0.62,dens)+0.1){const r=R();if(pose(r<0.72?choix('sapin',3):r<0.92?choix('meleze',2):choix('arbre_mort',2),x,z,null,(0.75+R()*0.5)*lerp(1,0.65,sst(0.3,0.47,a)),0.3))nArb++;}
      else if(R()<0.035&&p<0.9)pose(choix('rocher',4),x,z,null,0.8+R()*1.2,0.2);else if(R()<0.0035&&p<0.6)pose(choix('bloc',3),x,z,null,0.7+R()*0.7,0.6);});
    boucle(2.6,(x,z)=>{if(Math.hypot(x-F.x,z-F.z)>150)return;const h=haut(x,z),a=alt(h);if(a>0.42||pente(x,z)>0.7)return;const r=R();if(r<0.22)pose('herbe_2',x,z,null,0.7+R()*0.5);else if(r<0.27)pose('fleurs_1',x,z);else if(r<0.3)pose('fougere_1',x,z);});
    W.base={neige:0.55};W.rive=lin(0x8d8a76);W.roseaux=0.12;W.infos={arbres:()=>nArb};
  }
  else{
    const mode=tirage<0.45?'mare':tirage<0.8?'oued':'sec';
    const ad=R()*3.14,ca=Math.cos(ad),sa=Math.sin(ad);
    const brut=(x,z)=>{const w=(x*ca+z*sa)/44+2.4*fbm(x/150,z/150,3,s),t=w-Math.floor(w),pr=t<0.72?sst(0,0.72,t):sst(1,0.72,t);
      let h=9.5*pr*(0.35+1.0*fbm(x/210,z/210,2,s+3))+3*fbm(x/55,z/55,3,s+5);const pl=sst(0.57,0.66,fbm(x/250,z/250,3,s+9));
      if(pl>0){const e=fbm(x/110,z/110,2,s+11);h=lerp(h,15+Math.floor(e*3.2)*7+1.6*fbm(x/14,z/14,2,s+13),pl);}return {h,pl};};
    const PL=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=brut(X0+i*CS,X0+j*CS);H[j*N+i]=q.h;PL[j*N+i]=q.pl;}
    const plat=(x,z)=>PL[cl(Math.round((z-X0)/CS),0,N-1)*N+cl(Math.round((x-X0)/CS),0,N-1)];
    let O,V,av=R()*6.283,hb;
    if(mode==='oued'){const L=[];for(let x=X0+2;x<=S/2-2;x+=4)L.push([x,95*Math.sin(x/190+p1)+32*Math.sin(x/70+p2)]);riviere(L,{demi:8,prof:1.3,vallee:75,berge:0.1,pente:0.002,fond:1.2});
      const rl=rivs[0].L,k=Math.round(rl.length*(0.3+0.4*R())),a=rl[k-1],b=rl[k+1],n=Math.hypot(b[0]-a[0],b[1]-a[1]),cote=R()<0.5?1:-1;O={x:rl[k][0],z:rl[k][1]};
      V={x:O.x-(b[1]-a[1])/n*60*cote,z:O.z+(b[0]-a[0])/n*60*cote};av=Math.atan2(V.z-O.z,V.x-O.x);hb=aplanir(V.x,V.z,24,40);nomsEau.push('oued');}
    else{O=null;for(let k=0;k<300;k++){const x=(R()-0.5)*300,z=(R()-0.5)*300;let m=plat(x,z);for(let a=0;a<8;a++)m=Math.max(m,plat(x+90*Math.cos(a*0.785),z+90*Math.sin(a*0.785)));if(!O||m<O.m)O={x,z,m};}
      hb=aplanir(O.x,O.z,34,82);if(mode==='mare'){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const d=Math.hypot(X0+i*CS-O.x,X0+j*CS-O.z);H[j*N+i]-=2.4*sst(17,5,d);}
        const y=hb-0.7;eaux.push({plan:{x:O.x,z:O.z,r:26,y},prof:1.6});plans.push({x:O.x,z:O.z,r:26,y});nomsEau.push('mare d\'oasis');}
      V={x:O.x+66*Math.cos(av),z:O.z+66*Math.sin(av)};aplanir(V.x,V.z,24,40,hb+0.6);}
    W.foyer={x:(O.x+V.x)/2,z:(O.z+V.z)/2};const oued=mode==='oued';
    const sable=lin(0xcfa86e),sable2=lin(0xdcbd88),roche=lin(0xab7b55),roche2=lin(0x8a5d41),vert=lin(0x8f9a52),terre=lin(0xc9a877);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,k=j*N+i,p=pente(x,z),pl=PL[k],dO=Math.hypot(x-O.x,z-O.z),dV=Math.hypot(x-V.x,z-V.z);tBase(3);
      let c=mixc(sable,sable2,fbm(x/26,z/26,3,s+15)),t=Math.max(pl*0.9,sst(0.75,1.2,p)*pl);c=mixc(c,mixc(roche,roche2,sst(0.3,0.9,p)),t);tMix(4,t);
      t=oued?sst(34,11,dRiv(x,z))*0.7:sst(46,20,dO)*(mode==='sec'?0.45:0.75);c=mixc(c,vert,t);tMix(0,t*0.8);t=sst(40,22,dV)*0.8;c=mixc(c,terre,t);tMix(6,t);
      const v=0.92+0.16*fbm(x/9,z/9,2,s+20);COL[k*3]=c[0]*v;COL[k*3+1]=c[1]*v;COL[k*3+2]=c[2]*v;ANG[k]=ad;tEcrit(k);}
    const maisons=[];for(let k=0;k<7;k++){for(let e=0;e<30;e++){const a=R()*6.283,r=6+R()*19,x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a);if(maisons.every(m=>Math.hypot(m.x-x,m.z-z)>11.5)){maisons.push({x,z});pose(k%3===0?'maison_pise_2':'maison_pise_1',x,z,Math.round(R()*4)*1.5708+(R()-0.5)*0.3,0.95+R()*0.15,0.1);break;}}}
    for(let k=0;k<30;k++){const a=k/30*6.283;if(k%10<2)continue;pose('mur_pise_1',V.x+31*Math.cos(a),V.z+31*Math.sin(a)*0.9,-a+Math.PI/2,1.62,0.1,1);}
    pose('puits_desert_1',V.x+2,V.z-1,R()*6);pose('tente_1',V.x+38*Math.cos(av+2.2),V.z+38*Math.sin(av+2.2),R()*6);pose('tente_1',V.x+44*Math.cos(av+2.6),V.z+44*Math.sin(av+2.6),R()*6);
    if(mode==='sec')pose('puits_desert_1',O.x,O.z,R()*6);
    const ar=av+Math.PI*0.7;pose('ruine_1',V.x+130*Math.cos(ar),V.z+130*Math.sin(ar),R()*6,1.2,0.1);
    let nArb=0;
    boucle(4.4,(x,z)=>{const dO=Math.hypot(x-O.x,z-O.z),dV=Math.hypot(x-V.x,z-V.z);if(dV<33)return;const dv=oued?dRiv(x,z):1e9;
      const palmeraie=oued?(dv<32?0.3*sst(34,12,dv)*(0.3+0.7*sst(240,70,dO)):0):(dO>(mode==='sec'?4:13)&&dO<46?0.42*sst(48,24,dO)*(mode==='sec'?0.6:1)+0.05:0);
      if(palmeraie>0){if(R()<palmeraie){if(pose(choix('palmier',3),x,z,null,0.8+R()*0.45,0.2))nArb++;}else if(R()<0.2)pose(R()<0.5?'herbe_2':choix('buisson',3),x,z,null,0.7+R()*0.4);}
      else{const pl=plat(x,z),p=pente(x,z),r=R();
        if(pl>0.2&&pl<0.8&&r<0.05)pose(choix('gres',3),x,z,null,0.8+R()*0.8,1.2);else if(pl>0.5&&r<0.03)pose(choix('rocher',4),x,z,null,1+R()*1.5,0.2);
        else if(pl<0.3&&p<0.25){if(r<0.006){if(pose(choix('acacia',2),x,z,null,0.85+R()*0.4,0.15))nArb++;}else if(r<0.03)pose(choix('buisson_sec',2),x,z,null,0.8+R()*0.6);else if(r<0.04)pose('agave_1',x,z,null,0.8+R()*0.7);else if(r<0.043)pose(choix('rocher',3),x,z,null,1,0.15);}}});
    boucle(2.8,(x,z)=>{if(Math.hypot(x-W.foyer.x,z-W.foyer.z)>130)return;const dO=Math.hypot(x-O.x,z-O.z);if(plat(x,z)>0.2)return;const pres=oued?dRiv(x,z)<30:dO<45;if(R()<(pres?0.3:0.07))pose(pres?'herbe_2':'herbe_seche_1',x,z,null,0.7+R()*0.5);});
    W.base={neige:0};W.rive=lin(0x9a8358);W.roseaux=0.5;W.infos={arbres:()=>nArb};
  }
  /* berges : teinte humide au bord de l'eau et roseaux les pieds dans l'eau */
  if(rivs.length||plans.length){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i*CS,z=X0+j*CS,k=j*N+i,e=eauA(x,z);if(e<-1e8)continue;const t=sst(e+0.7,e-0.05,H[k]);if(t<=0)continue;
      for(let q=0;q<3;q++)COL[k*3+q]=lerp(COL[k*3+q],W.rive[q]*(H[k]<e?0.7:1),t);for(let q=0;q<8;q++){tw[q]=q<4?T1[k*4+q]:T2[k*4+q-4];}tMix(6,t);tEcrit(k);}
    boucle(3.0,(x,z)=>{if(R()<W.roseaux)pose('roseau_1',x,z,null,0.8+R()*0.5,0,null,true);});}
  let mn=1e9,mx=-1e9;for(let k=0;k<N*N;k++){mn=Math.min(mn,H[k]);mx=Math.max(mx,H[k]);}W.infos.arbres=W.infos.arbres();W.infos.denivele=Math.round(mx-mn);W.min=mn;W.max=mx;W.infos.eau=nomsEau.length?nomsEau.join(' et '):'aucun point d\'eau';
  let nb=0;for(const k in items)nb+=items[k].length;W.infos.decors=nb;return W;}

/* ---------- eau ---------- */
const EAU_V=`attribute float aProf;attribute vec2 aFlux;varying vec3 vW;varying float vP;varying vec2 vF;
  void main(){vP=aProf;vF=aFlux;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EAU_F=`uniform float uTime,uBrume,uPluie,uLum;uniform vec3 uSun,uSunCol,uCiel,uFond,uBrouillard;varying vec3 vW;varying float vP;varying vec2 vF;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float vag(vec2 p){return n(p*0.9+vF*uTime*1.3)*0.6+n(p*2.3-vF.yx*uTime*0.8+3.7)*0.3+n(p*5.1+vF*uTime*2.1)*0.1;}
  void main(){vec2 p=vW.xz*0.55;float e=0.35;float a=vag(p),bx=vag(p+vec2(e,0.)),bz=vag(p+vec2(0.,e));
    vec3 nn=normalize(vec3((a-bx)*1.6,1.,(a-bz)*1.6));vec3 v=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(nn,v),0.),3.);
    float pr=smoothstep(0.,1.,vP);vec3 c=mix(uFond*1.35,uFond*0.55,pr)*uLum;c=mix(c,uCiel,0.25+0.6*fr);
    c+=uSunCol*pow(max(dot(reflect(-uSun,nn),v),0.),90.)*1.2;
    float ec=smoothstep(0.16,0.0,vP)*(0.5+0.5*n(vW.xz*1.7+uTime*0.6));c=mix(c,vec3(0.9,0.93,0.95)*max(uLum,0.25),ec*0.7);
    if(uPluie>0.01){vec2 g=vW.xz*1.3;vec2 ci=floor(g);float t=fract(uTime*1.3+h(ci)*7.);float d=length(fract(g)-0.5-0.3*(vec2(h(ci+3.),h(ci+7.))-0.5));c+=uPluie*0.25*smoothstep(0.03,0.,abs(d-t*0.45))*(1.-t);}
    float dist=length(cameraPosition-vW);float fg=1.-exp(-uBrume*uBrume*dist*dist);c=mix(c,uBrouillard,fg);
    gl_FragColor=vec4(c,smoothstep(0.,0.22,vP)*0.94+0.04);}`;
function eauMat(){return new T.ShaderMaterial({vertexShader:EAU_V,fragmentShader:EAU_F,transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uBrume:{value:0.001},uPluie:{value:0},uLum:{value:1},uSun:{value:new T.Vector3(0,1,0)},uSunCol:{value:new T.Color(1,1,1)},uCiel:{value:new T.Color(0.6,0.75,0.9)},uFond:{value:new T.Color(0.12,0.3,0.3)},uBrouillard:{value:new T.Color(0.7,0.8,0.9)}}});}
function eauGeo(W,e){
  const pos=[],prof=[],flux=[],idx=[];
  if(e.ruban){const M=6;e.ruban.forEach((r,k)=>{for(let m=0;m<=M;m++){const t=m/M*2-1,x=r.x+r.nx*t*e.demi,z=r.z+r.nz*t*e.demi;pos.push(x,r.y,z);prof.push(Math.max(0,r.y-W.haut(x,z))/e.prof);flux.push(r.fx,r.fz);}
      if(k>0)for(let m=0;m<M;m++){const a=(k-1)*(M+1)+m,b=a+M+1;idx.push(a,a+1,b,a+1,b+1,b);}});}
  else{const P=e.plan,n=Math.ceil(P.r*2/3),map={};let c=0;const v=(i,j)=>{const key=i+'_'+j;if(map[key]!=null)return map[key];const x=P.x-P.r+i*3,z=P.z-P.r+j*3;pos.push(x,P.y,z);prof.push(Math.max(0,P.y-W.haut(x,z))/e.prof);const a=Math.atan2(z-P.z,x-P.x);flux.push(0.25*Math.cos(a+1.2),0.25*Math.sin(a+1.2));return map[key]=c++;};
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=P.x-P.r+i*3,z=P.z-P.r+j*3;if(Math.min(W.haut(x,z),W.haut(x+3,z),W.haut(x,z+3),W.haut(x+3,z+3))>P.y+0.05)continue;const a=v(i,j),b=v(i+1,j),d=v(i,j+1),f=v(i+1,j+1);idx.push(a,d,b,b,d,f);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aProf',new T.Float32BufferAttribute(prof,1));g.setAttribute('aFlux',new T.Float32BufferAttribute(flux,2));g.setIndex(idx);return g;}

/* ---------- ciel ---------- */
const CIEL_F=`uniform vec3 uSun,uLune,uZen,uHor,uSunCol,uNuage;uniform float uNuit,uCouv,uTime;varying vec3 vD;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float f(vec2 p){float t=0.,a=.5;for(int k=0;k<5;k++){t+=a*n(p);p=p*2.03+7.1;a*=.5;}return t;}
  void main(){vec3 d=normalize(vD);float hh=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(hh,0.45));
    float s=max(dot(d,uSun),0.);c+=uSunCol*(smoothstep(0.9993,0.9997,s)*2.+pow(s,60.)*0.22+pow(s,6.)*0.12)*(1.-uCouv*0.9);
    float l=max(dot(d,uLune),0.);c+=vec3(0.85,0.9,1.)*(smoothstep(0.9995,0.9998,l)+pow(l,200.)*0.2)*uNuit*(1.-uCouv*0.9);
    vec2 g=d.xz/(abs(d.y)+0.25)*90.;c+=vec3(step(0.997,h(floor(g))))*uNuit*smoothstep(0.02,0.25,d.y)*(1.-uCouv)*(0.6+0.4*sin(uTime*2.+h(floor(g))*30.));
    vec2 p=d.xz/(d.y+0.14)*1.5+vec2(uTime*0.012,uTime*0.005);float nu=f(p);float seuil=1.-uCouv*0.78;float cv=smoothstep(seuil-0.36,seuil+0.02,nu)*smoothstep(0.,0.14,d.y);
    c=mix(c,uNuage*(0.72+0.5*f(p*2.+3.)),cv*0.92);c=mix(c,uHor,smoothstep(0.02,-0.12,d.y));gl_FragColor=vec4(c,1.);}`;

/* ---------- météo ---------- */
const METEO={clair:{couv:0.12,brume:0.0007,pluie:0,neige:0,sable:0,vent:1},nuageux:{couv:0.62,brume:0.0011,pluie:0,neige:0,sable:0,vent:1.2},brume:{couv:0.55,brume:0.0075,pluie:0,neige:0,sable:0,vent:0.5},
  pluie:{couv:1,brume:0.0032,pluie:1,neige:0,sable:0,vent:1.5},neige:{couv:0.92,brume:0.0042,pluie:0,neige:1,sable:0,vent:0.8},sable:{couv:0.45,brume:0.011,pluie:0,neige:0,sable:1,vent:2.4}};
const PART_V=`attribute float aBout;uniform float uTime,uVit,uLong,uTaille,uOnde;uniform vec3 uCam;uniform vec2 uVent;varying float vA;
  void main(){vec3 p=position;float t=uTime;p.y=mod(p.y-t*uVit,44.);p.x+=uVent.x*t+uOnde*sin(t*1.3+position.z);p.z+=uVent.y*t+uOnde*cos(t*1.1+position.x);
    p.xz=mod(p.xz-uCam.xz,90.)-45.+uCam.xz;p.y+=uCam.y-16.;p+=aBout*vec3(-uVent.x*uLong/uVit,uLong,-uVent.y*uLong/uVit);
    vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(uTaille*2.6,uTaille*90./max(1.,-mv.z));vA=smoothstep(60.,20.,-mv.z)*smoothstep(1.5,7.,-mv.z);}`;
const PART_F=`uniform vec3 uCoul;uniform float uAlpha;varying float vA;void main(){
  #ifdef POINTS
   float d=length(gl_PointCoord-0.5);if(d>0.5)discard;
  #endif
  gl_FragColor=vec4(uCoul,uAlpha*vA);}`;
function particules(n,lignes){const pos=[],bout=[],R=alea(77+n);for(let k=0;k<n;k++){const x=R()*90,y=R()*44,z=R()*90;if(lignes){pos.push(x,y,z,x,y,z);bout.push(0,1);}else{pos.push(x,y,z);bout.push(0);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aBout',new T.Float32BufferAttribute(bout,1));
  const m=new T.ShaderMaterial({vertexShader:PART_V,fragmentShader:PART_F,transparent:true,depthWrite:false,defines:lignes?{}:{POINTS:1},uniforms:{uTime:U.uTime,uVit:{value:20},uLong:{value:0.8},uTaille:{value:3},uOnde:{value:0},uCam:{value:new T.Vector3()},uVent:{value:new T.Vector2()},uCoul:{value:new T.Color(1,1,1)},uAlpha:{value:0}}});
  const o=lignes?new T.LineSegments(g,m):new T.Points(g,m);o.frustumCulled=false;o.renderOrder=5;return o;}

/* ---------- monde ---------- */
function monter(scene,cam,renderer){
  const M={W:null,groupe:null,heure:10,vent:1,meteo:'clair',e:{couv:0.12,brume:0.0007,pluie:0,neige:0,sable:0}};
  const hemi=new T.HemisphereLight(0xffffff,0x5a5a48,1);scene.add(hemi);
  const sun=new T.DirectionalLight(0xffffff,1.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:10,far:900});sun.shadow.bias=-0.0008;sun.shadow.normalBias=0.6;scene.add(sun);scene.add(sun.target);
  scene.fog=new T.FogExp2(0xbcd6ea,0.0007);
  const cielU={uSun:{value:new T.Vector3(0,1,0)},uLune:{value:new T.Vector3(-0.4,0.6,0.5).normalize()},uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSunCol:{value:new T.Color()},uNuage:{value:new T.Color()},uNuit:{value:0},uCouv:{value:0.1},uTime:U.uTime};
  const ciel=new T.Mesh(new T.SphereGeometry(4000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:cielU,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:CIEL_F}));ciel.frustumCulled=false;ciel.renderOrder=-10;scene.add(ciel);
  const pluie=particules(5000,true),neige=particules(6000,false),sable=particules(4500,true);scene.add(pluie,neige,sable);
  Object.assign(pluie.material.uniforms,{uVit:{value:26},uLong:{value:0.9}});pluie.material.uniforms.uCoul.value.set(0.72,0.78,0.86);
  Object.assign(neige.material.uniforms,{uVit:{value:2.6},uTaille:{value:2.6},uOnde:{value:0.9}});sable.material.uniforms.uVit.value=0.6;sable.material.uniforms.uLong.value=0.022;sable.material.uniforms.uOnde.value=0.4;sable.material.uniforms.uCoul.value.set(0.93,0.82,0.6);
  let eauM=null,solMat=null;
  M.generer=(milieu,graine)=>{
    if(M.groupe){scene.remove(M.groupe);M.groupe.traverse(o=>{if(o.geometry&&!o.userData.lib)o.geometry.dispose();});}
    const W=M.W=generer(milieu,graine),G=M.groupe=new T.Group();scene.add(G);
    const g=new T.BufferGeometry(),pos=new Float32Array(N*N*3),idx=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;pos[k*3]=X0+i*CS;pos[k*3+1]=W.H[k];pos[k*3+2]=X0+j*CS;if(i<N-1&&j<N-1)idx.push(k,k+N,k+1,k+1,k+N,k+N+1);}
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(W.COL,3));g.setAttribute('aT1',new T.BufferAttribute(W.T1,4));g.setAttribute('aT2',new T.BufferAttribute(W.T2,4));g.setAttribute('aAng',new T.BufferAttribute(W.ANG,1));g.setIndex(idx);g.computeVertexNormals();
    solMat=solMateriau();const sol=new T.Mesh(g,solMat);sol.receiveShadow=true;G.add(sol);
    /* socle : prolonge la carte jusqu'à l'horizon */
    const c0=[0,0,0];for(let k=0;k<N;k++){for(let q=0;q<3;q++)c0[q]+=(W.COL[k*3+q]+W.COL[((N-1)*N+k)*3+q])/(2*N);}
    const socle=new T.Mesh(new T.RingGeometry(S*0.49,5000,48,1),new T.MeshStandardMaterial({color:new T.Color(c0[0],c0[1],c0[2]),roughness:1}));socle.rotation.x=-Math.PI/2;socle.position.y=(W.H[0]+W.H[N-1]+W.H[N*N-1]+W.H[N*(N-1)])/4-1.5;G.add(socle);
    /* jupe : ferme les bords de la carte jusqu'au socle */
    {const jp=[],jc=[],ji=[],bas=W.min-40;let c=0;const bord=[];for(let i=0;i<N;i++)bord.push(i);for(let j=1;j<N;j++)bord.push(j*N+N-1);for(let i=N-2;i>=0;i--)bord.push((N-1)*N+i);for(let j=N-2;j>=0;j--)bord.push(j*N);
      bord.forEach((k,q)=>{jp.push(pos[k*3],pos[k*3+1],pos[k*3+2],pos[k*3],bas,pos[k*3+2]);for(let r=0;r<2;r++)jc.push(W.COL[k*3]*0.55,W.COL[k*3+1]*0.5,W.COL[k*3+2]*0.45);if(q>0){const a=(q-1)*2,b=q*2;ji.push(a,b,a+1,a+1,b,b+1);}});
      const gj=new T.BufferGeometry();gj.setAttribute('position',new T.Float32BufferAttribute(jp,3));gj.setAttribute('color',new T.Float32BufferAttribute(jc,3));gj.setIndex(ji);gj.computeVertexNormals();G.add(new T.Mesh(gj,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:T.DoubleSide})));}
    const tmp=new T.Object3D();
    for(const nom in W.items){const d=LIB[nom];if(!d)continue;const L=W.items[nom],amp=ampDe(nom,d.h),ombre=d.h>1.4;
      d.parts.forEach(p=>{const im=new T.InstancedMesh(p.geo,habille(p.mat,d.h,amp),L.length);im.userData.lib=1;im.castShadow=ombre;im.receiveShadow=true;im.frustumCulled=false;
        L.forEach((q,k)=>{tmp.position.set(q[0],q[1],q[2]);tmp.rotation.set(0,q[3],0);tmp.scale.set(q[4],q[5],q[4]);tmp.updateMatrix();im.setMatrixAt(k,tmp.matrix);});G.add(im);});}
    eauM=eauMat();eauM.uniforms.uFond.value.set(milieu==='montagne'?0x1f5560:milieu==='desert'?0x3a6a5a:0x35503c);W.eaux.forEach(e=>{const m=new T.Mesh(eauGeo(W,e),eauM);m.renderOrder=2;G.add(m);});
    M.neigeBase=(W.base&&W.base.neige)||0;return W;};
  M.maj=(dt,cible)=>{
    U.uTime.value+=dt;const C=METEO[M.meteo]||METEO.clair,e=M.e,k=Math.min(1,dt*0.9);for(const q in e)e[q]=lerp(e[q],C[q],k);
    U.uWind.value=lerp(U.uWind.value,M.vent*C.vent,Math.min(1,dt*1.5));U.uSnow.value=lerp(U.uSnow.value,Math.max(M.neigeBase||0,M.meteo==='neige'?0.95:0),Math.min(1,dt*(M.meteo==='neige'?0.12:0.35)));U.uSnowSol.value=lerp(U.uSnowSol.value,M.meteo==='neige'?0.9:0,Math.min(1,dt*(M.meteo==='neige'?0.09:0.3)));
    /* soleil, ciel, lumière */
    const h=M.heure,a=(h-6)/12*Math.PI,se=Math.sin(a),el=cl(se,-1,1)*1.05,sd=new T.Vector3(Math.cos(a)*Math.cos(el),Math.sin(el),0.38*Math.cos(el)).normalize();
    const jour=sst(-0.14,0.14,se),crep=sst(0.42,0.0,Math.abs(se))*sst(-0.3,-0.02,se),couv=e.couv;
    const zen=new T.Color(0x060a16).lerp(new T.Color(0x3478cc),jour),hor=new T.Color(0x0d1324).lerp(new T.Color(0xb9d4ea),jour);hor.lerp(new T.Color(0xf29a5c),crep*0.85);zen.lerp(new T.Color(0x56427a),crep*0.45);
    const gris=new T.Color(0x8d949b).multiplyScalar(0.12+0.88*jour);zen.lerp(gris,couv*0.85);hor.lerp(gris.clone().multiplyScalar(1.12),couv*0.8);
    if(e.sable>0.01){const sb=new T.Color(0xc9a46a).multiplyScalar(0.15+0.85*jour);zen.lerp(sb,e.sable*0.8);hor.lerp(sb,e.sable*0.9);}
    const sc=new T.Color(0xff8a4a).lerp(new T.Color(0xfff2dc),sst(0.02,0.42,se));
    cielU.uSun.value.copy(sd);cielU.uZen.value.copy(zen);cielU.uHor.value.copy(hor);cielU.uSunCol.value.copy(sc).multiplyScalar(jour);cielU.uNuit.value=1-jour;cielU.uCouv.value=couv;
    cielU.uNuage.value.copy(new T.Color(0xffffff).lerp(new T.Color(0x767d86),couv*0.75)).multiplyScalar(0.1+0.9*jour).lerp(new T.Color(0xffb27a),crep*0.5*(1-couv));
    const nuit=jour<0.5,ld=nuit?cielU.uLune.value:sd;sun.position.copy(cible).addScaledVector(ld,420);sun.target.position.copy(cible);
    sun.color.copy(nuit?new T.Color(0x93a8d8):sc);sun.intensity=nuit?0.3*(1-jour*2)*(1-couv*0.6):1.2*(jour*2-1)*sst(-0.02,0.25,se)*(1-couv*0.72)*(1-e.sable*0.5);
    hemi.color.copy(zen).lerp(new T.Color(0xffffff),0.45);hemi.groundColor.set(0x5c5a4a);hemi.intensity=0.16+0.5*jour+couv*0.14*jour;
    scene.fog.color.copy(hor).convertSRGBToLinear();scene.fog.density=e.brume;
    if(eauM){const u=eauM.uniforms;u.uSun.value.copy(sd);u.uSunCol.value.copy(sc).multiplyScalar(jour*(1-couv*0.9));u.uCiel.value.copy(hor).lerp(zen,0.45);u.uLum.value=0.12+0.88*jour*(1-couv*0.35);u.uBrume.value=e.brume;u.uBrouillard.value.copy(hor);u.uPluie.value=e.pluie;}
    const vx=Math.cos(0.6)*M.vent*C.vent,vz=Math.sin(0.6)*M.vent*C.vent;
    [[pluie,e.pluie,0.55,4],[neige,e.neige,0.9,1.6],[sable,e.sable,0.4,9]].forEach(q=>{const u=q[0].material.uniforms;u.uAlpha.value=q[1]*q[2]*(0.35+0.65*Math.max(jour,0.25));u.uCam.value.copy(cam.position);u.uVent.value.set(vx*q[3],vz*q[3]);q[0].visible=q[1]>0.01;});
    ciel.position.copy(cam.position);M.jour=jour;};
  return M;}
window.Paysage={charger,monter,METEO,TAILLE:S};
})();
