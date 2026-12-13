/* =========================================================
   Paysages procéduraux. Le relief, les parcelles, l'eau et le semis sont générés à partir d'une graine ;
   les décors (arbres, roches, bâtiments) viennent de lib/decor.glb, modelé dans Blender, et sont posés par instances.
   Dynamique : vent dans la végétation, eau animée, heure du jour, météo.
   ========================================================= */
(function(){
"use strict";
const T=THREE,S=640,N=321,CS=S/(N-1),X0=-S/2;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function alea(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function h2(i,j,s){let h=(Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function vn(x,z,s){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);const a=h2(i,j,s),b=h2(i+1,j,s),c=h2(i,j+1,s),d=h2(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z,o,s){let t=0,a=0.5,f=1,n=0;for(let k=0;k<o;k++){t+=a*vn(x*f,z*f,s+k*17);n+=a;a*=0.5;f*=2.03;}return t/n;}
function crete(x,z,o,s){let t=0,a=0.5,f=1,n=0;for(let k=0;k<o;k++){const v=1-Math.abs(2*vn(x*f,z*f,s+k*13)-1);t+=a*v*v;n+=a;a*=0.5;f*=2.1;}return t/n;}
const lin=hex=>{const c=new T.Color(hex).convertSRGBToLinear();return [c.r,c.g,c.b];};
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/* ---------- bibliothèque de décors ---------- */
let LIB=null;const U={uTime:{value:0},uWind:{value:1},uSnow:{value:0},uSnowSol:{value:0},uVis:{value:null},uVisOn:{value:0},uCourbes:{value:0}};
const SOUPLE=/feuille|sapin|meleze|herbe|seche|palme|ble|mais|agave|fleur|foin/,DOUBLE=/herbe|seche|palme|ble|mais|agave|fleur/;
/* texture procédurale par matière : 1 feuillage, 2 écorce, 3 pierres, 4 tuiles, 5 planches, 6 enduit, 7 roche, 8 brins, 9 grès en strates */
const TEX=[[/feuille|sapin|meleze|palme|agave/,1],[/tronc/,2],[/pierre/,3],[/tuile|ardoise/,4],[/bois|porte|volet/,5],[/enduit|pise|toile|foin|metal/,6],[/roche/,7],[/herbe|seche|ble|mais/,8],[/gres/,9]];
function charger(cb){if(LIB)return cb();new T.GLTFLoader().load('lib/decor.glb',gl=>{LIB={};gl.scene.children.forEach(n=>{const parts=[];n.traverse(m=>{if(m.isMesh)parts.push({geo:m.geometry,mat:m.material});});const bb=new T.Box3().setFromObject(n);LIB[n.name]={parts,h:n.userData.h||1,bb:[bb.min.x,bb.min.z,bb.max.x,bb.max.z,bb.max.y]};});cb();},undefined,()=>{LIB=LIB||{};cb();});}
/* emprise d'un décor au sol : [xmin,zmin,xmax,zmax,hauteur] dans son repère */
const emprise=nom=>LIB&&LIB[nom]?LIB[nom].bb:null;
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
  m.onBeforeCompile=sh=>{sh.uniforms.uSnow=U.uSnowSol;sh.uniforms.uVis=U.uVis;sh.uniforms.uVisOn=U.uVisOn;sh.uniforms.uCourbes=U.uCourbes;
    sh.vertexShader='attribute vec4 aT1,aT2;attribute float aAng;varying vec4 vT1,vT2;varying float vAng,vNy;varying vec3 vMonde;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vT1=aT1;vT2=aT2;vAng=aAng;vNy=objectNormal.y;vMonde=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=`uniform float uSnow,uVisOn,uCourbes;uniform sampler2D uVis;varying vec4 vT1,vT2;varying float vAng,vNy;varying vec3 vMonde;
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
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.9,0.95),uSnow*smoothstep(0.2,0.65,vNy)*(0.9+0.1*n2(vMonde.xz*0.7)));
      if(uCourbes>0.&&abs(vMonde.x)<${(S/2).toFixed(1)}&&abs(vMonde.z)<${(S/2).toFixed(1)}){float hh=vMonde.y,a=abs(fract(hh/5.-0.5)-0.5)/fwidth(hh/5.),b=abs(fract(hh/25.-0.5)-0.5)/fwidth(hh/25.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.12,0.11,0.09),uCourbes*(0.12*(1.-min(a,1.))+0.3*(1.-min(b/1.5,1.))));}
      if(uVisOn>0.){vec2 uv=vMonde.xz/${S.toFixed(1)}+0.5;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.07,0.05),texture2D(uVis,uv).a*0.2*uVisOn);}`);};
  m.extensions={derivatives:true};
  return m;}
/* catégorie de chaleur d'un décor, pour la vision thermique */
const THERM=nom=>/^(herbe|fleurs|fougere|ble|mais|roseau|agave)/.test(nom)?'herbe':VEGETAL.test(nom)||/^haie/.test(nom)?'arbre':/^(rocher|bloc|gres|pierrier|cairn|mur_pierre)/.test(nom)?'roche':/^(tronc|tas_bois|balle|cloture|barriere|poteau|pylone|panneau|ruches|affut)/.test(nom)?'froid':'bati';
const VEGETAL=/^(herbe|fleurs|fougere|ble|mais|roseau|buisson|feuillu|grand_feuillu|sapin|pin|meleze|fruitier|peuplier|palmier|acacia|arbre_mort|agave)/;
const AMP={herbe:0.16,fleurs:0.14,fougere:0.14,roseau:0.4,ble:0.22,mais:0.3,palmier:0.6,buisson:0.12,haie:0.1,agave:0.03,peuplier:0.7,acacia:0.25};
function ampDe(nom,h){for(const k in AMP)if(nom.indexOf(k)===0)return AMP[k];return /feuillu|fruitier|sapin|meleze|pin_|arbre/.test(nom)?0.02*h+0.12:0;}

/* ---------- génération ----------
   Ordre : relief (grands traits tirés au sort, bosses et creux, falaises, carrière) -> eau (rivière, ruisseaux qui suivent la pente,
   lacs remplis jusqu'à leur déversoir, émissaires) -> nature du sol (parcelles, bois, marais, rocher) -> bâti et pistes (chemin de moindre
   effort, fossés, ponts) -> lignes électriques -> petits ouvrages -> teintes -> semis des décors. */
const K={PRE:0,BLE:1,LAB:2,MAIS:3,FRI:4,FF:5,FC:6,BCL:7,BRO:8,MAR:9,PIS:10,COUR:11,VER:12,ROC:13,SAB:14,NEI:15,EBO:16,ALP:17,PAL:18,TER:19};
/* teinte et nature de sol (0 herbe, 1 culture, 2 labour, 3 sable, 4 roche, 5 neige, 6 terre, 7 sous-bois) de chaque classe */
const SOLS=[[0x62833a,0],[0xcdb65c,1],[0x7b5d40,2],[0x5f8436,1],[0x8b8f56,0],[0x48602f,7],[0x3e5631,7],[0x587338,7],[0x6a7a42,0],[0x55683f,0],[0xa8926a,6],[0x8a8a56,0],[0x6c8a3e,0],[0x7d7a72,4],[0xcfa86e,3],[0xeef2f6,5],[0x8b877c,4],[0x667c3c,0],[0x8f9a52,0],[0xc9a877,6]];
function Tas(){this.k=[];this.v=[];}
Tas.prototype.push=function(k,v){const K_=this.k,V=this.v;let i=K_.length;K_.push(k);V.push(v);while(i>0){const p=(i-1)>>1;if(K_[p]<=k)break;K_[i]=K_[p];V[i]=V[p];i=p;}K_[i]=k;V[i]=v;};
Tas.prototype.pop=function(){const K_=this.k,V=this.v,n=K_.length-1,rk=K_[0],rv=V[0],k=K_.pop(),v=V.pop();if(n>0){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K_[c+1]<K_[c])c++;if(K_[c]>=k)break;K_[i]=K_[c];V[i]=V[c];i=c;}K_[i]=k;V[i]=v;}return [rk,rv];};
function chaikin(p,n){for(let r=0;r<n;r++){const o=[p[0]];for(let k=0;k<p.length-1;k++){const a=p[k],b=p[k+1];o.push([a[0]*0.75+b[0]*0.25,a[1]*0.75+b[1]*0.25],[a[0]*0.25+b[0]*0.75,a[1]*0.25+b[1]*0.75]);}o.push(p[p.length-1]);p=o;}return p;}

function generer(milieu,graine,opt){opt=opt||{};
  const R=alea(graine*2654435761>>>0||1),s=(graine*7919)%100003,NN=N*N,L2=S/2;
  const H=new Float32Array(NN),WL=new Float32Array(NN).fill(-1e9),LAC=new Uint8Array(NN),CLS=new Uint8Array(NN),SLP=new Float32Array(NN),DW=new Float32Array(NN),PISTE=new Float32Array(NN).fill(99),FOSSE=new Uint8Array(NN),OCC=new Uint8Array(NN),ROCH=new Float32Array(NN);
  const COL=new Float32Array(NN*3),T1=new Float32Array(NN*4),T2=new Float32Array(NN*4),ANG=new Float32Array(NN),D_=new Float32Array(NN),I_=new Float32Array(NN);
  const items={},eaux=[],rivs=[],cables=[],nomsEau=[],traits=[],pistes=[];let nPonts=0,nPyl=0,nArb=0;
  const p1=R()*6.283,p2=R()*6.283,p3=R()*6.283;
  const cel=(x,z)=>cl(Math.round((z-X0)/CS),0,N-1)*N+cl(Math.round((x-X0)/CS),0,N-1);
  const haut=(x,z)=>{let fx=(x-X0)/CS,fz=(z-X0)/CS;fx=cl(fx,0,N-1.001);fz=cl(fz,0,N-1.001);const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*N+i;return (H[k]*(1-tx)+H[k+1]*tx)*(1-tz)+(H[k+N]*(1-tx)+H[k+N+1]*tx)*tz;};
  const pente=(x,z)=>{const e=CS;return Math.hypot(haut(x+e,z)-haut(x-e,z),haut(x,z+e)-haut(x,z-e))/(2*e);};
  const eauA=(x,z)=>{const i=cl(Math.floor((x-X0)/CS),0,N-2),j=cl(Math.floor((z-X0)/CS),0,N-2),k=j*N+i;return Math.max(WL[k],WL[k+1],WL[k+N],WL[k+N+1]);};
  const dans=(x,z,m)=>Math.abs(x)<L2-(m||0)&&Math.abs(z)<L2-(m||0);
  const lisser=a=>{const b=a.slice();for(let i=1;i<a.length-1;i++)a[i]=(b[i-1]+2*b[i]+b[i+1])/4;};
  const choix=(base,n)=>base+'_'+(1+(R()*n|0));
  const boucle=(pas,fn)=>{for(let z=X0+pas;z<L2-pas;z+=pas)for(let x=X0+pas;x<L2-pas;x+=pas)fn(x+(R()-0.5)*pas*0.9,z+(R()-0.5)*pas*0.9);};
  const chaque=fn=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++)fn(j*N+i,X0+i*CS,X0+j*CS);};
  const autour=(cx,cz,r,fn)=>{const i0=cl(Math.floor((cx-r-X0)/CS),0,N-1),i1=cl(Math.ceil((cx+r-X0)/CS),0,N-1),j0=cl(Math.floor((cz-r-X0)/CS),0,N-1),j1=cl(Math.ceil((cz+r-X0)/CS),0,N-1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*CS,z=X0+j*CS,d=Math.hypot(x-cx,z-cz);if(d<r)fn(j*N+i,x,z,d);}};
  const aplanir=(cx,cz,r0,r1,h0)=>{if(h0==null)h0=haut(cx,cz);autour(cx,cz,r1,(k,x,z,d)=>{if(WL[k]<-1e8)H[k]=lerp(H[k],h0,sst(r1,r0,d));});return h0;};
  /* distance de chaque cellule à une ligne brisée (et position le long de la ligne), dans un rayon r */
  function tampon(L,r){D_.fill(999);for(let q=0;q<L.length-1;q++){const a=L[q],b=L[q+1],ux=b[0]-a[0],uz=b[1]-a[1],l2=ux*ux+uz*uz||1;
    const i0=cl(Math.floor((Math.min(a[0],b[0])-r-X0)/CS),0,N-1),i1=cl(Math.ceil((Math.max(a[0],b[0])+r-X0)/CS),0,N-1),j0=cl(Math.floor((Math.min(a[1],b[1])-r-X0)/CS),0,N-1),j1=cl(Math.ceil((Math.max(a[1],b[1])+r-X0)/CS),0,N-1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*CS,z=X0+j*CS,t=cl(((x-a[0])*ux+(z-a[1])*uz)/l2,0,1),d=Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t),k=j*N+i;if(d<D_[k]){D_[k]=d;I_[k]=q+t;}}}}
  const proche=(L,x,z)=>{let m=1e9,km=0,tm=0;for(let k=0;k<L.length-1;k++){const a=L[k],b=L[k+1],ux=b[0]-a[0],uz=b[1]-a[1],t=cl(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz||1),0,1),d=Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t);if(d<m){m=d;km=k;tm=t;}}return [m,km,tm];};
  const reserve=(x,z,r)=>autour(x,z,r,k=>{OCC[k]=1;});
  /* pose d'un décor : jamais dans l'eau (sauf plantes de berge), ni sur une piste, ni dans l'emprise d'un bâtiment */
  const pose=(nom,x,z,rot,ech,enf,ey,berge)=>{if(!dans(x,z,2))return false;const h=haut(x,z),e=eauA(x,z),k=cel(x,z);if(berge){if(h<e-0.3||h>e+0.35)return false;}else if(h<e+0.3)return false;
    if(PISTE[k]<0.5||OCC[k])return false;(items[nom]||(items[nom]=[])).push([x,h-(enf||0),z,rot==null?R()*6.283:rot,ech||1,ey||ech||1,ech||1]);return true;};
  const bati=(nom,x,z,rot,ech,r,enf)=>{if(!dans(x,z,3))return false;const h=haut(x,z);if(h<eauA(x,z)+0.3)return false;(items[nom]||(items[nom]=[])).push([x,h-(enf||0),z,rot==null?R()*6.283:rot,ech||1,ech||1,ech||1]);if(r)reserve(x,z,r);return true;};
  const poseA=(nom,x,y,z,rot,ex,ey,ez)=>{(items[nom]||(items[nom]=[])).push([x,y,z,rot,ex,ey,ez]);};
  const arbre=(nom,x,z,e)=>{if(ligne&&dLigne(x,z)<12)return false;if(pose(nom,x,z,null,e,0.25)){nArb++;return true;}return false;};
  const libre=(x,z,r)=>{let ok=true;autour(x,z,r,k=>{if(OCC[k]||WL[k]>-1e8||PISTE[k]<1)ok=false;});return ok;};
  const denivele=(x,z,r)=>{let a=1e9,b=-1e9;autour(x,z,r,k=>{a=Math.min(a,H[k]);b=Math.max(b,H[k]);});return b-a;};
  const essais=(n,fn)=>{for(let t=0;t<n;t++)if(fn())return true;return false;};
  const W={milieu,graine,H,COL,T1,T2,ANG,items,eaux,cables,haut,pente,eauA,foyer:{x:0,z:0},infos:{}};
  let ligne=null;const dLigne=(x,z)=>Math.abs((x-ligne.p[0])*ligne.d[1]-(z-ligne.p[1])*ligne.d[0]);

  /* ================= relief ================= */
  const bosses=[],bossesAlea=(n,a0,a1,r0,r1,pNeg)=>{for(let k=0;k<n;k++)bosses.push([(R()-0.5)*S*0.9,(R()-0.5)*S*0.9,(R()<pNeg?-1:1)*(a0+R()*(a1-a0)),r0+R()*(r1-r0)]);};
  const ra=R()*Math.PI,rc=Math.cos(ra),rs=Math.sin(ra),tiltx=(R()-0.5),tiltz=(R()-0.5);
  const somme=(x,z)=>{let h=0;for(const b of bosses){const dx=x-b[0],dz=z-b[1];h+=b[2]*Math.exp(-(dx*dx+dz*dz)/(b[3]*b[3]));}return h;};
  let PL=null;
  if(milieu==='campagne'){
    const amp=0.5+R()*1.0,ridge=0.2+R()*1.1;bossesAlea(2+(R()*4|0),10,30,50,130,0.3);
    chaque((k,x,z)=>{const xr=x*rc+z*rs,zr=-x*rs+z*rc,r=1-Math.abs(fbm(xr/420,zr/190,3,s+101)*2-1);
      H[k]=fbm(x/260,z/260,5,s)*52*amp+r*r*r*26*ridge+somme(x,z)+x*tiltx*0.05+z*tiltz*0.05+(fbm(x/40,z/40,2,s+202)-0.5)*4+(vn(x/11,z/11,s+304)-0.5)*0.7;});
    traits.push(amp>1.1?'collines marquées':amp<0.75?'relief doux':'collines');
  }else if(milieu==='montagne'){
    const types=['vallee','sommet','crete','versant','col','cirque'],type=types[R()*types.length|0],th=R()*6.283,ux=Math.cos(th),uz=Math.sin(th),cx=(R()-0.5)*130,cz=(R()-0.5)*130;
    const macro=(x,z)=>{const dx=x-cx,dz=z-cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux,d=Math.hypot(dx,dz);
      if(type==='vallee')return sst(15,300,Math.abs(v-55*Math.sin(u/170+p1)));
      if(type==='sommet')return Math.pow(sst(400,0,d),1.35);
      if(type==='crete')return Math.pow(sst(310,0,Math.abs(v-45*Math.sin(u/150+p1))),1.2);
      if(type==='versant')return sst(-350,350,v+40*Math.sin(u/130+p1));
      if(type==='col')return Math.pow(Math.max(sst(310,0,Math.hypot(dx-230*ux,dz-230*uz)),sst(310,0,Math.hypot(dx+230*ux,dz+230*uz))),1.2);
      return sst(40,290,d)*(1-0.85*sst(0.25,0.95,u/(d+1)));};
    bossesAlea(1+(R()*4|0),12,38,45,120,0.45);
    chaque((k,x,z)=>{const m=macro(x,z);H[k]=165*m*(0.45+0.8*crete(x/330,z/330,4,s))+26*fbm(x/80,z/80,3,s+3)+14*(1-m)*fbm(x/170,z/170,2,s+9)+4.5*fbm(x/20,z/20,2,s+6)+somme(x,z);});
    traits.push({vallee:'vallée encaissée',sommet:'massif au centre',crete:'crête traversante',versant:'grand versant',col:'col entre deux sommets',cirque:'cirque ouvert'}[type]);
  }else{
    const ad=R()*3.14,ca=Math.cos(ad),sa=Math.sin(ad);PL=new Float32Array(NN);bossesAlea(1+(R()*3|0),5,12,40,110,0.7);
    const buttes=[];for(let k=(R()*3|0);k>0;k--)buttes.push([(R()-0.5)*S*0.8,(R()-0.5)*S*0.8,16+R()*20,26+R()*30]);
    chaque((k,x,z)=>{const w=(x*ca+z*sa)/44+2.4*fbm(x/150,z/150,3,s),t=w-Math.floor(w),pr=t<0.72?sst(0,0.72,t):sst(1,0.72,t);
      let h=9.5*pr*(0.35+1.0*fbm(x/210,z/210,2,s+3))+3*fbm(x/55,z/55,3,s+5)+somme(x,z)+x*tiltx*0.03+z*tiltz*0.03,pl=sst(0.57,0.66,fbm(x/250,z/250,3,s+9));
      if(pl>0){const e=fbm(x/110,z/110,2,s+11);h=lerp(h,15+Math.floor(e*3.2)*7+1.6*fbm(x/14,z/14,2,s+13),pl);}
      for(const b of buttes){const d=Math.hypot(x-b[0],z-b[1])+6*(fbm(x/18,z/18,2,s+15)-0.5),t2=sst(b[3],b[3]*0.6,d);if(t2>0){h+=b[2]*t2;pl=Math.max(pl,t2);}}
      H[k]=h;PL[k]=pl;ANG[k]=ad;});
    traits.push('dunes'+(buttes.length?' et buttes rocheuses':''));
  }
  /* falaises : un côté relevé d'un coup, qui redescend en pente douce derrière (cuesta) */
  {const n=milieu==='montagne'?1+(R()*3|0):milieu==='campagne'?(R()<0.55?1:0)+(R()<0.15?1:0):(R()*2.2|0);
    for(let q=0;q<n;q++){const a=R()*6.283,dx=Math.cos(a),dz=Math.sin(a),px=(R()-0.5)*S*0.6,pz=(R()-0.5)*S*0.6,ht=milieu==='montagne'?18+R()*28:milieu==='campagne'?5+R()*9:9+R()*15,dos=90+R()*120,lh=110+R()*130,ph=R()*6;
      chaque((k,x,z)=>{const u=(x-px)*dx+(z-pz)*dz,v=-(x-px)*dz+(z-pz)*dx+16*Math.sin(u/55+ph)+7*(fbm(x/20,z/20,2,s+40+q)-0.5);if(v<-3||v>dos||Math.abs(u)>lh)return;
        const f=sst(-2.6,2.6,v)*sst(dos,22,v)*sst(lh,lh*0.6,Math.abs(u));H[k]+=ht*f;ROCH[k]=Math.max(ROCH[k],sst(4.5,0.5,Math.abs(v))*sst(lh,lh*0.7,Math.abs(u)));});}
    if(n)traits.push(n>1?'falaises':'falaise');}
  /* trous : dolines, et parfois une carrière à fond plat et parois raides */
  {const nd=milieu==='campagne'?(R()*3|0):(R()*2|0);for(let q=0;q<nd;q++){const x0=(R()-0.5)*S*0.8,z0=(R()-0.5)*S*0.8,r=11+R()*13,pr=4+R()*6;autour(x0,z0,r*2.2,(k,x,z,d)=>{H[k]-=pr*Math.exp(-d*d/(r*r));});}
    if(nd)traits.push(nd>1?'dolines':'doline');}
  let carriere=null;if(milieu!=='montagne'&&R()<0.3){const x0=(R()-0.5)*S*0.7,z0=(R()-0.5)*S*0.7,r=15+R()*13,pr=6+R()*6,f=haut(x0,z0)-pr;carriere={x:x0,z:z0,r};
    autour(x0,z0,r+4,(k,x,z,d)=>{const dd=d+3*(fbm(x/9,z/9,2,s+60)-0.5),t=sst(r+2.2,r-2.2,dd);if(H[k]>f)H[k]=lerp(H[k],f+0.3*fbm(x/6,z/6,2,s+61),t);ROCH[k]=Math.max(ROCH[k],sst(r+3,r-1,dd)*sst(r-6,r-2,dd));});
    traits.push(milieu==='desert'?'cratère':'carrière');}

  /* ================= eau ================= */
  /* rivière ou ruisseau le long d'une ligne : niveaux toujours descendants, lit et berges creusés. Options : creuse (vallée), lac (élargissement), plancher (niveau où elle se jette) */
  function riviere(L,o){
    if(o.creuse){tampon(L,o.creuse.wid*2.3);const w2=o.creuse.wid*o.creuse.wid;for(let k=0;k<NN;k++){const d=D_[k];if(d<o.creuse.wid*2.3)H[k]-=o.creuse.depth*Math.exp(-d*d/w2);}}
    let g=L.map(p=>haut(p[0],p[1]));lisser(g);lisser(g);lisser(g);if(!o.sens&&g[0]<g[g.length-1]){L=L.slice().reverse();g.reverse();}
    const n=L.length,w=[g[0]-o.fond];for(let i=1;i<n;i++)w[i]=Math.min(w[i-1]-o.pente*Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]),g[i]-o.fond);
    if(o.plancher!=null)for(let i=0;i<n;i++)w[i]=Math.max(w[i],o.plancher);
    lisser(w);lisser(w);
    /* lac sur le cours : placé là où la rivière descend le moins, pour qu'elle y entre et en sorte sans chute */
    let lac=null;if(o.lac&&n>40){const sp=Math.round(o.lac.r/4);let best=null;for(let kc=sp+6;kc<n-sp-6;kc+=3){const p=L[kc];if(!dans(p[0],p[1],o.lac.r+25))continue;const dr=w[kc-sp]-w[kc+sp]+Math.abs(kc/n-o.lac.pos)*0.6;if(!best||dr<best.dr)best={kc,dr,chute:w[kc-sp]-w[kc+sp]};}
      if(best&&best.chute<1.3){lac={kc:best.kc,k0:best.kc-sp,k1:best.kc+sp,r:o.lac.r};const y=w[lac.k1];for(let i=lac.k0;i<lac.k1;i++)w[i]=y;for(let i=lac.k0-1,q=1;i>=0&&q<=8;i--,q++)w[i]=Math.max(w[i]-(w[lac.k0-1+0]-y)*0,lerp(y,w[i],q/8)<w[i]?lerp(y,w[i],q/8):w[i]);}}
    tampon(L,o.vallee);
    for(let k=0;k<NN;k++){const d=D_[k];if(d>=o.vallee||LAC[k])continue;const q=Math.min(n-2,Math.floor(I_[k])),wl=lerp(w[q],w[q+1],I_[k]-q);
      if(d<o.demi){if(WL[k]>-1e8&&WL[k]<wl)continue;H[k]=wl-o.prof*(1-(d/o.demi)*(d/o.demi));WL[k]=wl;}
      else if(WL[k]<-1e8){const c=Math.max(Math.min(H[k],wl+0.3+(d-o.demi)*o.berge),wl+0.3+(d-o.demi)*0.03);H[k]=lerp(H[k],c,sst(o.vallee,o.vallee*0.45,d));}}
    if(lac){const c=L[lac.kc],y=w[lac.k1],liste=[];autour(c[0],c[1],lac.r*1.25,(k,x,z,d)=>{const dd=d+5*(fbm(x/16,z/16,2,s+70)-0.5);
        if(dd<lac.r){H[k]=Math.min(H[k],y-0.4-2.0*(1-(dd/lac.r)*(dd/lac.r)));WL[k]=y;LAC[k]=1;liste.push(k);}else H[k]=Math.max(Math.min(H[k],y+0.3+(dd-lac.r)*0.4),Math.min(H[k],y+0.3));});
      eaux.push({cellules:liste,y,prof:2.2});}
    rivs.push({L,w,demi:o.demi,prof:o.prof});return {L,w,lac:!!lac};}
  /* remplit une cuvette : l'eau monte depuis le point bas jusqu'au déversoir (ou jusqu'à une surface maximale) */
  function remplir(x,z,maxC,minC){let c=cel(x,z);for(let g=0;g<400;g++){let b=c;for(const d of [-1,1,-N,N,-N-1,-N+1,N-1,N+1]){const q=c+d;if(q>=0&&q<NN&&H[q]<H[b])b=q;}if(b===c)break;c=b;}
    const tas=new Tas(),vu=new Uint8Array(NN),pris=[];let niveau=H[c],dev=null;tas.push(H[c],c);vu[c]=1;
    while(tas.k.length){const e=tas.pop(),h=e[0],q=e[1],i=q%N,j=(q/N)|0;if(h<niveau-0.02&&pris.length>3){dev=q;break;}if(i<2||j<2||i>N-3||j>N-3){niveau=Math.max(niveau,h);break;}
      if(WL[q]>-1e8&&pris.length>3){niveau=Math.max(niveau,h);dev=-1;break;}niveau=Math.max(niveau,h);pris.push(q);if(pris.length>maxC)break;
      for(const d of [-1,1,-N,N]){const v=q+d;if(!vu[v]){vu[v]=1;tas.push(H[v],v);}}}
    const y=niveau-0.12,liste=pris.filter(q=>H[q]<y);if(liste.length<(minC||10))return null;
    /* profondeur : creuse en s'éloignant de la rive */
    const dist=new Float32Array(NN).fill(-1),file=[];for(const q of liste)LAC[q]=2;for(const q of liste){for(const d of [-1,1,-N,N])if(LAC[q+d]!==2){dist[q]=0;file.push(q);break;}}
    for(let a=0;a<file.length;a++){const q=file[a];for(const d of [-1,1,-N,N]){const v=q+d;if(LAC[v]===2&&dist[v]<0){dist[v]=dist[q]+1;file.push(v);}}}
    for(const q of liste){H[q]=Math.min(H[q],y-0.25-Math.min(2.6,0.4*Math.max(0,dist[q])));WL[q]=y;LAC[q]=1;}
    eaux.push({cellules:liste,y,prof:2.4});return {y,n:liste.length,dev:dev>0?[X0+(dev%N)*CS,X0+((dev/N)|0)*CS]:null};}
  /* ruisseau : part d'un point et descend la pente ; finit au bord de la carte, dans une eau existante, ou dans une cuvette qu'il remplit et d'où il peut ressortir */
  function descente(sx,sz){let x=sx,z=sz,dernier=haut(x,z),bloque=0,fin='bord';const pts=[[x,z]];
    for(let k=0;k<900;k++){const e=3,gx=(haut(x+e,z)-haut(x-e,z))/(2*e),gz=(haut(x,z+e)-haut(x,z-e))/(2*e),g=Math.hypot(gx,gz)||1,dx=-gx/g,dz=-gz/g,a=(vn(x/45,z/45,s+77)-0.5)*1.0,ca=Math.cos(a),sa=Math.sin(a);
      x+=(dx*ca-dz*sa)*4;z+=(dx*sa+dz*ca)*4;if(!dans(x,z,3)){fin='bord';break;}pts.push([x,z]);if(eauA(x,z)>-1e8&&k>2){fin='eau';break;}
      const h=haut(x,z);if(h>dernier-0.02)bloque++;else{bloque=0;dernier=h;}if(bloque>14){pts.length-=bloque;fin='cuvette';break;}}
    return {pts,fin};}
  function ruisseau(sx,sz,o,suite){const dsc=descente(sx,sz),pts=dsc.pts,fin=dsc.fin;
    if(pts.length<(suite?5:14))return null;
    const sp=pts.map((p,k)=>{if(k===0||k===pts.length-1)return p;let a=0,b=0,m=0;for(let t=-3;t<=3;t++){const q=pts[cl(k+t,0,pts.length-1)];a+=q[0];b+=q[1];m++;}return [a/m,b/m];});
    const fp=sp[sp.length-1],r=riviere(sp,{demi:o.demi,prof:o.prof,vallee:o.vallee,berge:0.45,pente:0.004,fond:0.5,sens:1,plancher:fin==='eau'?eauA(fp[0],fp[1])-0.1:null});
    const res={fin,n:1,lacs:0};
    if(fin==='cuvette'){const lc=remplir(fp[0],fp[1],o.maxLac);if(lc){res.lacs=1;if(lc.dev&&(suite||0)<2){const s2=ruisseau(lc.dev[0],lc.dev[1],Object.assign({},o,{demi:o.demi*1.15}),(suite||0)+1);if(s2){res.emissaire=1;res.lacs+=s2.lacs;}}}}
    return res;}
  const source=(test)=>{let b=null;for(let t=0;t<70;t++){const x=(R()-0.5)*S*0.86,z=(R()-0.5)*S*0.86;if(eauA(x,z)>-1e8||(test&&!test(x,z)))continue;const h=haut(x,z);if(!b||h>b[2])b=[x,z,h];}return b;};
  const ligneMeandre=()=>{const th=R()*6.283,c=Math.cos(th),sn=Math.sin(th),v0=(R()-0.5)*S*0.6,A1=25+R()*55,l1=120+R()*160,q1=R()*6.28,A2=8+R()*20,l2=50+R()*50,q2=R()*6.28;let run=[],best=[];
    for(let u=-700;u<=700;u+=4){const v=v0+A1*Math.sin(u/l1+q1)+A2*Math.sin(u/l2+q2)+(fbm(u/140,3.3,2,s+80)-0.5)*40,x=u*c-v*sn,z=u*sn+v*c;if(dans(x,z,-24))run.push([x,z]);else{if(run.length>best.length)best=run;run=[];}}
    if(run.length>best.length)best=run;return best;};
  let nRu=0,nLacs=0,nEmi=0,grande=null;
  /* lacs : on remplit les cuvettes du relief (ou on en creuse une) ; le trop-plein repart en émissaire, et un affluent vient d'en haut */
  function lacs(n,o){const creux=[];for(let j=14;j<N-14;j+=2)for(let i=14;i<N-14;i+=2){const k=j*N+i;if(WL[k]>-1e8)continue;let ok=true;for(let b=-4;b<=4&&ok;b+=2)for(let a=-4;a<=4;a+=2)if((a||b)&&H[k+b*N+a]<H[k]){ok=false;break;}if(ok)creux.push(k);}
    for(let q=0;q<n;q++){let lc=null,cx=0,cz=0;
      for(let e=0;e<8&&!lc&&creux.length;e++){const k=creux.splice(R()*creux.length|0,1)[0];cx=X0+(k%N)*CS;cz=X0+((k/N)|0)*CS;if(eauA(cx,cz)>-1e8)continue;lc=remplir(cx,cz,o.maxLac,o.minLac);}
      if(!lc){cx=(R()-0.5)*S*0.7;cz=(R()-0.5)*S*0.7;if(eauA(cx,cz)>-1e8)continue;const r=o.r0+R()*o.r1,pr=o.p0+R()*o.p1;autour(cx,cz,r*2.3,(k,x,z,d)=>{if(WL[k]<-1e8)H[k]-=pr*Math.exp(-d*d/(r*r));});lc=remplir(cx,cz,o.maxLac,o.minLac);}
      if(!lc)continue;nLacs++;
      if(lc.dev){const r=ruisseau(lc.dev[0],lc.dev[1],o.ru,1);if(r){nEmi++;nLacs+=r.lacs;}}
      if(R()<o.pAff)essais(50,()=>{const a=R()*6.283,d=70+R()*200,x=cx+d*Math.cos(a),z=cz+d*Math.sin(a);if(!dans(x,z,20)||eauA(x,z)>-1e8||haut(x,z)<lc.y+5)return false;const ds=descente(x,z);if(ds.fin!=='eau'||ds.pts.length<14)return false;const f=ds.pts[ds.pts.length-1];if(!LAC[cel(f[0],f[1])]&&Math.hypot(f[0]-cx,f[1]-cz)>90)return false;
        const r=ruisseau(x,z,o.ru);if(r){nRu++;nLacs+=r.lacs;}return true;});}}
  if(milieu==='campagne'){
    if(R()<0.62){const L=ligneMeandre();if(L.length>60){grande=riviere(L,{demi:3.5+R()*5,prof:1.7,vallee:110,berge:0.45,pente:0.006,fond:1.3,creuse:{depth:6+R()*11,wid:55+R()*50},lac:R()<0.4?{pos:0.3+0.4*R(),r:24+R()*22}:null});nomsEau.push(grande.lac?'rivière traversant un lac':'rivière');}}
    {const t=R();lacs(t<0.3?0:t<0.8?1:2,{maxLac:1600,minLac:45,r0:26,r1:26,p0:5,p1:5,pAff:0.75,ru:{demi:2.2,prof:0.7,vallee:20,maxLac:1500}});}
    for(let q=R()<0.3?0:1+(R()*2|0);q>0;q--){const b=source((x,z)=>!grande||proche(grande.L,x,z)[0]>70);if(!b)continue;const r=ruisseau(b[0],b[1],{demi:2.2,prof:0.7,vallee:20,maxLac:1500});if(r){nRu++;nLacs+=r.lacs;nEmi+=r.emissaire?1:0;}}
  }else if(milieu==='montagne'){
    let mn=1e9,mx=-1e9;for(let k=0;k<NN;k++){mn=Math.min(mn,H[k]);mx=Math.max(mx,H[k]);}
    {const t=R();lacs(t<0.22?0:t<0.75?1:2,{maxLac:5200,minLac:70,r0:34,r1:40,p0:7,p1:8,pAff:0.85,ru:{demi:2.8,prof:0.9,vallee:22,maxLac:5200}});}
    for(let q=R()<0.25?0:1+(R()*3|0);q>0;q--){const b=source((x,z)=>{const a=(haut(x,z)-mn)/(mx-mn);return a>0.3&&a<0.8;});if(!b)continue;const r=ruisseau(b[0],b[1],{demi:2.6+R()*1.6,prof:0.9,vallee:22,maxLac:5200});if(r){nRu++;nLacs+=r.lacs;nEmi+=r.emissaire?1:0;}}
  }
  let oasis=null,village=null;
  if(milieu==='desert'){
    const mode=R(),plat=(x,z)=>PL[cel(x,z)];
    if(mode<0.4){const L=ligneMeandre();if(L.length>60){grande=riviere(L,{demi:5+R()*4,prof:1.3,vallee:80,berge:0.1,pente:0.002,fond:1.2,creuse:{depth:3+R()*4,wid:60},lac:R()<0.45?{pos:0.3+0.4*R(),r:22+R()*18}:null});nomsEau.push(grande.lac?'oued traversant une guelta':'oued');
        const k=Math.round(L.length*(0.3+0.4*R())),a=grande.L[k-1],b=grande.L[k+1],nn=Math.hypot(b[0]-a[0],b[1]-a[1])||1,cote=R()<0.5?1:-1;oasis={x:grande.L[k][0],z:grande.L[k][1],oued:true};village={x:oasis.x-(b[1]-a[1])/nn*62*cote,z:oasis.z+(b[0]-a[0])/nn*62*cote};}}
    if(!oasis){let O=null;for(let k=0;k<300;k++){const x=(R()-0.5)*300,z=(R()-0.5)*300;let m=plat(x,z);for(let a=0;a<8;a++)m=Math.max(m,plat(x+90*Math.cos(a*0.785),z+90*Math.sin(a*0.785)));if(!O||m<O.m)O={x,z,m};}
      oasis={x:O.x,z:O.z,sec:mode>=0.8};const hb=aplanir(O.x,O.z,34,82);
      if(!oasis.sec){const r0=13+R()*9;autour(O.x,O.z,r0*1.5,(k,x,z,d)=>{H[k]-=2.6*sst(r0*1.3,r0*0.35,d+3*(fbm(x/10,z/10,2,s+90)-0.5));});const lc=remplir(O.x,O.z,900);if(lc){nomsEau.push('mare d\'oasis');
          /* une fois sur deux, un oued venu du bord de la carte s'y jette */
          if(R()<0.5){const a=R()*6.283,L=[];let ex=O.x,ez=O.z;while(dans(ex,ez,4)){ex+=Math.cos(a)*4;ez+=Math.sin(a)*4;}const nn=Math.round(Math.hypot(ex-O.x,ez-O.z)/4);
            for(let i=0;i<=nn;i++){const t=i/nn,w=Math.sin(t*Math.PI)*(30*Math.sin(t*7+p1)+14*Math.sin(t*17+p2));L.push([lerp(ex,O.x,t)-Math.sin(a)*w,lerp(ez,O.z,t)+Math.cos(a)*w]);}
            riviere(L,{demi:3.5,prof:0.9,vallee:45,berge:0.12,pente:0.002,fond:0.9,sens:1,plancher:lc.y-0.05,creuse:{depth:2,wid:30}});nomsEau.push('oued qui s\'y jette');}}}
      const av=R()*6.283;village={x:O.x+66*Math.cos(av),z:O.z+66*Math.sin(av)};}
  }
  if(nRu)nomsEau.push(nRu>1?nRu+' '+(milieu==='montagne'?'torrents':'ruisseaux'):(milieu==='montagne'?'torrent':'ruisseau'));
  if(nLacs)nomsEau.push(nLacs>1?nLacs+' '+(milieu==='montagne'?'lacs':'étangs'):(milieu==='montagne'?'lac':'étang'));if(nEmi)nomsEau.push('émissaire');
  /* distance à l'eau (cellules), pente */
  const majDW=()=>{for(let k=0;k<NN;k++)DW[k]=WL[k]>-1e8?0:999;for(let j=1;j<N;j++)for(let i=1;i<N-1;i++){const k=j*N+i;DW[k]=Math.min(DW[k],DW[k-1]+CS,DW[k-N]+CS,DW[k-N-1]+CS*1.41,DW[k-N+1]+CS*1.41);}
    for(let j=N-2;j>=0;j--)for(let i=N-2;i>=1;i--){const k=j*N+i;DW[k]=Math.min(DW[k],DW[k+1]+CS,DW[k+N]+CS,DW[k+N+1]+CS*1.41,DW[k+N-1]+CS*1.41);}};
  const majPente=()=>{for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;SLP[k]=Math.hypot(H[j*N+Math.min(N-1,i+1)]-H[j*N+Math.max(0,i-1)],H[Math.min(N-1,j+1)*N+i]-H[Math.max(0,j-1)*N+i])/(2*CS);}};
  majDW();majPente();
  let hmin=1e9,hmax=-1e9;for(let k=0;k<NN;k++){hmin=Math.min(hmin,H[k]);hmax=Math.max(hmax,H[k]);}const alt=h=>(h-hmin)/((hmax-hmin)||1);
  /* ligne à haute tension : tracée avant le classement, pour ouvrir la tranchée dans les bois */
  if(R()<(milieu==='campagne'?0.65:milieu==='montagne'?0.3:0.4)){const a=R()*Math.PI;ligne={p:[(R()-0.5)*260,(R()-0.5)*260],d:[Math.cos(a),Math.sin(a)]};}

  /* ================= nature du sol ================= */
  const isBois=t=>t===K.FF||t===K.FC||t===K.BCL;
  let nearestP=null,PARC=null;
  if(milieu==='campagne'){
    const PC=62+R()*26,ox=X0-PC,nx=Math.ceil((S+2*PC)/PC)+1,P=[];for(let b=0;b<nx;b++)for(let a=0;a<nx;a++)P.push({x:ox+(a+0.12+R()*0.76)*PC,z:ox+(b+0.12+R()*0.76)*PC});PARC=P;
    P.forEach(p=>{const x=cl(p.x,X0,L2),z=cl(p.z,X0,L2);let sl=0,m=0;for(let dx=-20;dx<=20;dx+=10)for(let dz=-20;dz<=20;dz+=10){sl+=SLP[cel(x+dx,z+dz)];m++;}
      p.sl=sl/m;p.hr=alt(haut(x,z));p.sc=fbm(x/330,z/330,3,s+303)+1.8*p.sl+0.15*p.hr+(R()-0.5)*0.15;p.dw=DW[cel(x,z)];});
    const sc=P.map(p=>p.sc).sort((a,b)=>a-b),ff=0.2+R()*0.24,thr=sc[Math.floor(sc.length*(1-ff))],thr2=sc[Math.floor(sc.length*Math.max(0,1-ff-0.12))];
    P.forEach(p=>{const r=R();if(p.sc>=thr)p.t=(p.hr>0.6||vn(p.x/200,p.z/200,s+404)>0.62)?K.FC:K.FF;else if(p.sc>=thr2)p.t=r<0.5?K.BCL:K.BRO;else if(p.dw<45&&p.sl<0.06)p.t=r<0.75?K.PRE:K.FRI;
      else p.t=r<0.24?K.BLE:r<0.38?K.LAB:r<0.52?K.MAIS:r<0.9?K.PRE:K.FRI;p.ang=R()*Math.PI;});
    nearestP=(x,z)=>{const wx=x+(vn(x/45,z/45,s+11)-0.5)*16,wz=z+(vn(x/45+7.3,z/45+2.1,s+11)-0.5)*16,a=Math.floor((wx-ox)/PC),b=Math.floor((wz-ox)/PC);let i1=-1,d1=1e18,i2=-1,d2=1e18;
      for(let bb=b-1;bb<=b+1;bb++){if(bb<0||bb>=nx)continue;for(let aa=a-1;aa<=a+1;aa++){if(aa<0||aa>=nx)continue;const id=bb*nx+aa,p=P[id],d=(p.x-wx)*(p.x-wx)+(p.z-wz)*(p.z-wz);if(d<d1){d2=d1;i2=i1;d1=d;i1=id;}else if(d<d2){d2=d;i2=id;}}}
      const A=P[i1],B=P[i2],sep=Math.hypot(A.x-B.x,A.z-B.z)||1;return {A,B,b:(d2-d1)/(2*sep),hp:(isBois(A.t)||isBois(B.t))?-1:h2(Math.min(i1,i2),Math.max(i1,i2),s+13),nx:(B.x-A.x)/sep,nz:(B.z-A.z)/sep};};
    chaque((k,x,z)=>{const q=nearestP(x,z);let t=q.A.t;const sl=SLP[k],fA=isBois(t),fB=isBois(q.B.t);
      if(fA){if(fbm(x/60,z/60,2,s+12)>0.74)t=K.PRE;else if(!fB&&q.b<vn(x/14,z/14,s+17)*9)t=K.BCL;}
      if((t===K.BRO||t===K.FRI||t===K.BCL)&&vn(x/18,z/18,s+25)>0.76)t=K.BRO;
      if((t===K.PRE||t===K.FRI)&&DW[k]<40&&sl<0.06&&vn(x/28,z/28,s+14)>0.42)t=K.MAR;
      if(DW[k]<24&&(t===K.BLE||t===K.MAIS||t===K.LAB))t=K.PRE;
      if(sl>0.9||ROCH[k]>0.5||(sl>0.6&&vn(x/16,z/16,s+16)>0.72))t=K.ROC;
      if(isBois(t)&&ligne&&dLigne(x,z)<13)t=K.BRO;
      CLS[k]=t;ANG[k]=q.A.ang;
      /* talus et fossés de limite de parcelle */
      if(q.hp>=0&&DW[k]>8){if(q.hp<0.3&&q.b<3.2)H[k]+=1.1*(1-(q.b/3.2)*(q.b/3.2));else if(q.hp>=0.56&&q.hp<0.63&&q.b<3)H[k]+=0.9*(1-(q.b/3)*(q.b/3));else if(q.hp>=0.63&&q.hp<0.7&&q.b<2){H[k]-=0.8*(1-(q.b/2)*(q.b/2));if(q.b<1.2)FOSSE[k]=1;}}});
  }else if(milieu==='montagne'){
    chaque((k,x,z)=>{const a=alt(H[k]),p=SLP[k],b=fbm(x/30,z/30,3,s+12);let t=K.ALP;
      if(a<0.56&&p<0.75&&fbm(x/90,z/90,3,s+31)>0.47)t=K.FC;if(sst(0.42,0.62,a+0.2*(b-0.5))>0.55)t=K.EBO;if(p>0.8||ROCH[k]>0.5)t=K.ROC;if(sst(0.56,0.7,a+0.16*(b-0.5))*sst(1.25,0.7,p)>0.5)t=K.NEI;
      if(t===K.FC&&ligne&&dLigne(x,z)<13)t=K.ALP;CLS[k]=t;});
  }else{
    chaque((k,x,z)=>{const p=SLP[k],pl=PL[k];let t=K.SAB;if(pl>0.5||ROCH[k]>0.5||(p>0.75&&pl>0.1))t=K.ROC;
      const dO=Math.hypot(x-oasis.x,z-oasis.z);if(oasis.oued?(DW[k]<30&&t!==K.ROC):(dO<46+6*(fbm(x/20,z/20,2,s+18)-0.5)))t=t===K.ROC?t:K.PAL;CLS[k]=t;});
  }

  /* ================= bâti et pistes ================= */
  /* chemin de moindre effort entre deux points, sur une grille de 8 m : évite les pentes et l'eau, réutilise les pistes existantes */
  const TS=8,TN=Math.round(S/TS)+1,surPiste=new Uint8Array(TN*TN);
  function chemin(a,b){const ni=x=>cl(Math.round((x-X0)/TS),0,TN-1),si=ni(a[0])+ni(a[1])*TN,ei=ni(b[0])+ni(b[1])*TN,dist=new Float64Array(TN*TN).fill(1e9),prev=new Int32Array(TN*TN).fill(-1),tas=new Tas();
    const TH=new Float32Array(TN*TN),TE=new Uint8Array(TN*TN);for(let j=0;j<TN;j++)for(let i=0;i<TN;i++){const x=X0+i*TS,z=X0+j*TS;TH[j*TN+i]=haut(x,z);TE[j*TN+i]=eauA(x,z)>-1e8?1:0;}
    dist[si]=0;tas.push(0,si);
    while(tas.k.length){const e=tas.pop(),c=e[1];if(e[0]>dist[c])continue;if(c===ei)break;const ci=c%TN,cj=(c/TN)|0;
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const i=ci+di,j=cj+dj;if(i<0||j<0||i>=TN||j>=TN)continue;const v=j*TN+i,len=TS*Math.hypot(di,dj),sl=(TH[v]-TH[c])/len;
        let co=len*(1+34*sl*sl+(isBois(CLS[cel(X0+i*TS,X0+j*TS)])?0.35:0));if(TE[v])co+=420;if(surPiste[v])co*=0.3;const nd=dist[c]+co;if(nd<dist[v]){dist[v]=nd;prev[v]=c;tas.push(nd,v);}}}
    if(prev[ei]<0)return null;const raw=[];for(let c=ei;c>=0;c=prev[c]){raw.push([X0+(c%TN)*TS,X0+((c/TN)|0)*TS]);surPiste[c]=1;}raw.reverse();raw[0]=a.slice();raw[raw.length-1]=b.slice();return chaikin(raw,3);}
  function piste(a,b,o){const P=chemin(a,b);if(!P||P.length<6)return null;const n=P.length,cum=[0];for(let k=1;k<n;k++)cum.push(cum[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));
    const raw=P.map(p=>haut(p[0],p[1])),th=raw.map((_,k)=>{let s0=0,m=0;for(let t=k;t>=0&&cum[k]-cum[t]<12;t--){s0+=raw[t];m++;}for(let t=k+1;t<n&&cum[t]-cum[k]<12;t++){s0+=raw[t];m++;}return s0/m;});
    const tr={P,cum,L:cum[n-1],hw:o.hw,fosse:!!o.fosse,creux:!!o.creux,type:o.type};
    /* ponts : là où la piste franchit l'eau */
    const mouille=P.map(p=>eauA(p[0],p[1])>-1e8),ponts=[];for(let k=0,run=-1;k<n;k++){if(mouille[k]&&run<0)run=k;if((!mouille[k]||k===n-1)&&run>=0){const ia=Math.max(0,run-2),ib=Math.min(n-1,k+1),pa=P[ia],pb=P[ib],e=Math.max(eauA(P[run][0],P[run][1]),eauA(P[Math.max(run,k-1)][0],P[Math.max(run,k-1)][1]));
        ponts.push({ia,ib,a:pa,b:pb,y:Math.max(haut(pa[0],pa[1]),haut(pb[0],pb[1]),e+1.25)});run=-1;}}
    ponts.forEach(pt=>{for(let k=Math.max(0,pt.ia-8);k<=Math.min(n-1,pt.ib+8);k++){const t=k<pt.ia?(pt.ia-k)/8:k>pt.ib?(k-pt.ib)/8:0;th[k]=lerp(pt.y-0.1,th[k],sst(0,1,t));}});
    tampon(P,o.hw+8);for(let k=0;k<NN;k++){const d=D_[k];if(d>=o.hw+8)continue;PISTE[k]=Math.min(PISTE[k],d-o.hw);if(WL[k]>-1e8||d>=o.hw+6)continue;
      const q=Math.min(n-2,Math.floor(I_[k]));let ht=lerp(th[q],th[q+1],I_[k]-q);if(tr.creux)ht-=1.5*cl(1-(d-o.hw)/3.5,0,1);const b2=cl(1-(d-o.hw)/5,0,1);H[k]=lerp(H[k],ht,b2*0.92);
      if(d<o.hw)CLS[k]=K.PIS;else if(tr.fosse&&!tr.creux&&d>o.hw+0.5&&d<o.hw+2.7&&DW[k]>6){H[k]-=0.75*Math.sin(Math.PI*(d-o.hw-0.5)/2.2);FOSSE[k]=1;}}
    ponts.forEach(pt=>{const dx=pt.b[0]-pt.a[0],dz=pt.b[1]-pt.a[1],l=Math.hypot(dx,dz)||1,petit=o.hw<1.2;poseA(petit?'passerelle_1':'pont_1',(pt.a[0]+pt.b[0])/2,pt.y,(pt.a[1]+pt.b[1])/2,Math.atan2(-dz,dx),(l+2)/(petit?6:10),1,petit?1:Math.max(0.75,o.hw/1.9));nPonts++;});
    pistes.push(tr);return tr;}
  const surPisteA=(tr,sA)=>{let k=0;while(k<tr.cum.length-2&&tr.cum[k+1]<sA)k++;const a=tr.P[k],b=tr.P[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=cl((sA-tr.cum[k])/l,0,1);return {p:[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],t:[(b[0]-a[0])/l,(b[1]-a[1])/l]};};
  const bordAlea=()=>{const c=R()*4|0,t=(R()-0.5)*S*0.7;return c===0?[X0+2,t]:c===1?[L2-2,t]:c===2?[t,X0+2]:[t,L2-2];};
  const bordProche=(x,z)=>{const d=[[X0+2,z],[L2-2,z],[x,X0+2],[x,L2-2]];d.sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z));return d;};
  const site=(n,test,rayon)=>{let b=null;for(let k=0;k<n;k++){const x=(R()-0.5)*(S-150),z=(R()-0.5)*(S-150);if(!test(x,z))continue;let p=0;for(let a=0;a<8;a++)p+=SLP[cel(x+rayon*Math.cos(a*0.785),z+rayon*Math.sin(a*0.785))];p+=SLP[cel(x,z)]*2;if(!b||p<b.p)b={x,z,p};}return b;};
  let F=null,acces=null,axe2=null;
  /* axe traversant (pour les briefings) : la piste d'accès est prolongée jusqu'à un bord éloigné */
  const autreBord=(dep,deja)=>{const bs=bordProche(F.x,F.z).filter(b=>Math.hypot(b[0]-deja[0],b[1]-deja[1])>S*0.45);for(const b of bs.reverse()){const t=piste(dep,b,{hw:1.7,type:2});if(t)return t;}return null;};
  if(milieu==='campagne'){
    F=site(320,(x,z)=>{const t=CLS[cel(x,z)];return DW[cel(x,z)]>38&&t!==K.MAR&&t!==K.ROC&&!(carriere&&Math.hypot(x-carriere.x,z-carriere.z)<carriere.r+45);},18)||{x:0,z:0};W.foyer=F;
    aplanir(F.x,F.z,26,46);const ah=R()*6.283,ca=Math.cos(ah),sa=Math.sin(ah),loc=(u,v)=>[F.x+u*ca-v*sa,F.z+u*sa+v*ca];
    autour(F.x,F.z,52,(k,x,z,d)=>{if(d<38+8*fbm(x/9,z/9,2,s+50))CLS[k]=K.COUR;const q=loc(0,0),u=(x-F.x)*ca+(z-F.z)*sa,v=-(x-F.x)*sa+(z-F.z)*ca;if(u>-31&&u<-12&&v>-18&&v<2)CLS[k]=K.VER;});
    /* pistes : la ferme reliée à deux bords de la carte, puis un chemin de traverse */
    const bs=bordProche(F.x,F.z),e1=bs[R()<0.7?0:1],e2=bs[2+(R()*2|0)],dep=loc(-12,-27);
    acces=piste(dep,e1,{hw:2.2,type:1,fosse:R()<0.75});const t2=piste(dep,e2,{hw:1.9,type:2,fosse:R()<0.6,creux:R()<0.35});if(t2&&t2.creux)traits.push('chemin creux');axe2=t2;
    const P=(nom,u,v,rot,e,r)=>{const q=loc(u,v);bati(nom,q[0],q[1],-ah+(rot||0),e||1,r);};
    P('ferme_1',0,0,0,1,7);P('grange_1',21,-9,Math.PI/2,1,8);P('hangar_1',-19,11,Math.PI,1,6);P('puits_1',7,13,0,1,1.5);P('tas_bois_1',-8,-7,0.3,1,1.5);P('tronc_couche_1',12,22,1);P('abreuvoir_1',26,8,0.4,1,1.5);
    for(let k=0;k<9;k++){P('mur_pierre_1',-30+k*4,26,0);if(k<3||k>5)P('mur_pierre_1',-30+k*4,-22,0);}for(let k=0;k<12;k++){P('mur_pierre_1',-32,-20+k*4,Math.PI/2);if(k<4||k>6)P('mur_pierre_1',36,-20+k*4,Math.PI/2);}
    P('barriere_1',-12,-22,0);for(let a=0;a<3;a++)for(let b=0;b<3;b++){const q=loc(-28+a*6+R()*1.5,-15+b*6+R()*1.5);pose(choix('fruitier',2),q[0],q[1],R()*6,0.9+R()*0.3);}
    for(let k=0;k<6;k++)P('balle_foin',-26+R()*9,16+R()*7,R()*3);P(choix('feuillu',3),15,10,null,1.1);P('ruches_1',-34,-30,0.3,1,2);
  }else if(milieu==='montagne'){
    F=site(500,(x,z)=>{const k=cel(x,z),a=alt(H[k]);return DW[k]>22&&a<0.45&&CLS[k]!==K.ROC&&CLS[k]!==K.NEI;},12)||{x:0,z:0};W.foyer=F;aplanir(F.x,F.z,12,26);
    const ah=R()*6.283;bati('chalet_1',F.x,F.z,ah,1,7);bati('tas_bois_1',F.x+9*Math.cos(ah+1.6),F.z+9*Math.sin(ah+1.6),-ah,1,1.5);bati('abreuvoir_1',F.x+11*Math.cos(ah-1.2),F.z+11*Math.sin(ah-1.2),ah,1,1.5);
    if(R()<0.6){const x=F.x+24*Math.cos(ah+2.6),z=F.z+24*Math.sin(ah+2.6);if(libre(x,z,7)&&denivele(x,z,7)<4){aplanir(x,z,6,12);bati('chalet_1',x,z,ah+1.57+(R()-0.5)*0.4,0.85,6);}}
    autour(F.x,F.z,22,k=>{if(CLS[k]===K.FC)CLS[k]=K.ALP;});
    {const dep=[F.x-10*Math.sin(ah),F.z+10*Math.cos(ah)],b0=bordProche(F.x,F.z)[0];acces=piste(dep,b0,{hw:1.7,type:2});if(opt.axe&&acces)axe2=autreBord(dep,b0);}
    /* refuge plus haut, relié par un sentier jalonné de cairns ; croix au sommet */
    const b2=site(400,(x,z)=>{const k=cel(x,z),a=alt(H[k]);return a>0.38&&a<0.62&&Math.hypot(x-F.x,z-F.z)>130&&DW[k]>15&&CLS[k]!==K.NEI;},7);
    if(b2){aplanir(b2.x,b2.z,6,14);bati('refuge_1',b2.x,b2.z,R()*6,1,5);bati('tas_bois_1',b2.x+5,b2.z+2,1,1,1.5);const st=piste([F.x+8,F.z+6],[b2.x+4,b2.z-4],{hw:0.8,type:3});
      if(st)for(let sA=40;sA<st.L-20;sA+=55+R()*30){const f=surPisteA(st,sA);pose('cairn_1',f.p[0]-f.t[1]*1.8,f.p[1]+f.t[0]*1.8,null,0.9+R()*0.5);}}
    let sm=-1,si=0;for(let j=14;j<N-14;j++)for(let i=14;i<N-14;i++){const k=j*N+i;if(H[k]>sm){sm=H[k];si=k;}}if(alt(sm)>0.8){const x=X0+(si%N)*CS,z=X0+((si/N)|0)*CS;bati('croix_sommet',x,z,R()*6,1.3,2,0.2);traits.push('croix de sommet');}
    if(R()<0.45)essais(300,()=>{const x=(R()-0.5)*(S-120),z=(R()-0.5)*(S-120),k=cel(x,z);if(CLS[k]!==K.ALP||!libre(x,z,8)||denivele(x,z,6)>3.5||Math.hypot(x-F.x,z-F.z)<90)return false;aplanir(x,z,5,10);return bati('ruine_pierre_1',x,z,R()*6,0.9,5,0.1);});
  }else{
    const V=village;aplanir(V.x,V.z,24,40);W.foyer={x:(oasis.x+V.x)/2,z:(oasis.z+V.z)/2};F=V;autour(V.x,V.z,42,(k,x,z,d)=>{if(d<36)CLS[k]=K.TER;});
    const maisons=[];for(let k=0;k<7;k++){for(let e=0;e<30;e++){const a=R()*6.283,r=6+R()*19,x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a);if(maisons.every(m=>Math.hypot(m.x-x,m.z-z)>11.5)){maisons.push({x,z});bati(k%3===0?'maison_pise_2':'maison_pise_1',x,z,Math.round(R()*4)*1.5708+(R()-0.5)*0.3,0.95+R()*0.15,5.5,0.1);break;}}}
    bati('puits_desert_1',V.x+2,V.z-1,R()*6,1,1.5);if(oasis.sec)bati('puits_desert_1',oasis.x,oasis.z,R()*6,1,1.5);
    const sortie=bordProche(V.x,V.z)[R()<0.6?0:1];{const dep=[V.x+(sortie[0]>V.x?1:-1)*3,V.z+(sortie[1]>V.z?1:-1)*3];acces=piste(dep,sortie,{hw:2.0,type:1});if(opt.axe&&acces)axe2=autreBord(dep,sortie);}
    for(let k=0;k<30;k++){const a=k/30*6.283,x=V.x+31*Math.cos(a),z=V.z+28*Math.sin(a);if(k%10<2||PISTE[cel(x,z)]<3)continue;const h=haut(x,z);if(h>eauA(x,z)+0.3)poseA('mur_pise_1',x,h-0.1,z,-a+Math.PI/2,1.62,1,1.62);}
    const av=Math.atan2(V.z-oasis.z,V.x-oasis.x);for(const d of [2.2,2.6]){const x=V.x+(38+d*3)*Math.cos(av+d),z=V.z+(38+d*3)*Math.sin(av+d);if(libre(x,z,4))bati('tente_1',x,z,R()*6,1,3.5);}
    if(R()<0.6)essais(200,()=>{const a=R()*6.283,r=55+R()*40,x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a);if(!dans(x,z,20)||!libre(x,z,6)||denivele(x,z,5)>3)return false;return bati('koubba_1',x,z,R()*6,1,4.5,0.1);});
    if(R()<0.6)essais(400,()=>{const x=(R()-0.5)*(S-90),z=(R()-0.5)*(S-90),k=cel(x,z);if(PL[k]<0.8||SLP[k]>0.2||Math.hypot(x-V.x,z-V.z)<90||!libre(x,z,5))return false;traits.push('tour de guet');return bati('tour_pise_1',x,z,R()*6,1,4,0.2);});
    if(R()<0.6)essais(200,()=>{const a=R()*6.283,x=V.x+125*Math.cos(a),z=V.z+125*Math.sin(a);if(!dans(x,z,20)||!libre(x,z,6)||denivele(x,z,5)>3)return false;return bati('ruine_1',x,z,R()*6,1.2,5,0.1);});
  }
  /* poteaux et fils le long de la piste d'accès */
  if(acces&&(milieu!=='desert'||R()<0.55)&&(milieu!=='montagne'||R()<0.6)){const run=[];for(let sA=10;sA<acces.L-4;sA+=36){const f=surPisteA(acces,sA),x=f.p[0]-f.t[1]*(acces.hw+3.2),z=f.p[1]+f.t[0]*(acces.hw+3.2);if(!dans(x,z,3)||eauA(x,z)>-1e8||OCC[cel(x,z)])continue;
      const h=haut(x,z),rot=Math.atan2(-f.t[0],-f.t[1]);poseA('poteau_1',x,h-0.1,z,rot,1,1,1);reserve(x,z,1);run.push([x,h,z,f.t]);}
    for(const dx of [-0.8,0.8]){const fil=run.map(q=>[q[0]-q[3][1]*dx,q[1]+7.62,q[2]+q[3][0]*dx]);if(fil.length>1)cables.push({pts:fil,fleche:0.022});}}
  /* ligne à haute tension : pylônes à treillis et sept câbles en chaînette */
  if(ligne){const d=ligne.d,p=ligne.p,pts=[];let t0=-900,t1=900;for(let t=-900;t<=900;t+=2){const x=p[0]+d[0]*t,z=p[1]+d[1]*t;if(dans(x,z,-140)){if(t0===-900)t0=t;t1=t;}}
    for(let t=t0+R()*60;t<=t1;t+=112+R()*16){let x=p[0]+d[0]*t,z=p[1]+d[1]*t;const hors=!dans(x,z,8);if(!hors){for(let e=0;e<4&&(eauA(x,z)>-1e8||PISTE[cel(x,z)]<3.5||OCC[cel(x,z)]);e++){t+=13;x=p[0]+d[0]*t;z=p[1]+d[1]*t;}if(!dans(x,z,8)||eauA(x,z)>-1e8)continue;}
      const h=hors?haut(cl(x,X0,L2),cl(z,X0,L2)):haut(x,z);if(!hors){poseA('pylone_ht',x,h-0.3,z,Math.atan2(-d[0],-d[1]),1,1,1);reserve(x,z,4);nPyl++;}pts.push([x,h,z]);}
    if(nPyl){for(const a of [[6.2,15.9],[-6.2,15.9],[5.0,19.4],[-5.0,19.4],[3.6,22.9],[-3.6,22.9],[0,27.4]])cables.push({pts:pts.map(q=>[q[0]-d[1]*a[0],q[1]+a[1],q[2]+d[0]*a[0]]),fleche:0.035});traits.push('ligne à haute tension');}}
  /* petits ouvrages de campagne */
  if(milieu==='campagne'){
    const ouvert=t=>t===K.PRE||t===K.FRI||t===K.BLE||t===K.LAB,xz=()=>[(R()-0.5)*(S-60),(R()-0.5)*(S-60)],loin=(x,z,d)=>Math.hypot(x-F.x,z-F.z)>d;
    if(pistes.length>1){const f=surPisteA(pistes[1],Math.min(pistes[1].L*0.5,60+R()*60));let n=0;for(let k=0;k<12&&n<2;k++){const a=k*0.5+R(),x=f.p[0]+Math.cos(a)*(pistes[1].hw+3.5),z=f.p[1]+Math.sin(a)*(pistes[1].hw+3.5);if(PISTE[cel(x,z)]>1.5&&libre(x,z,2)&&bati(n?'panneau_1':'calvaire_1',x,z,Math.atan2(f.p[0]-x,f.p[1]-z),1,1.5))n++;}}
    if(acces&&R()<0.4)essais(60,()=>{const f=surPisteA(acces,40+R()*(acces.L-80)),sd=R()<0.5?1:-1,x=f.p[0]-f.t[1]*sd*(acces.hw+9),z=f.p[1]+f.t[0]*sd*(acces.hw+9);if(!loin(x,z,110)||!libre(x,z,7)||denivele(x,z,6)>2.2)return false;aplanir(x,z,5,10);traits.push('chapelle');return bati('chapelle_1',x,z,Math.atan2(-(f.p[1]-z),f.p[0]-x)+Math.PI,1,6);});
    if(R()<0.65)essais(300,()=>{const p=xz(),t=CLS[cel(p[0],p[1])];if(!isBois(t)||!loin(p[0],p[1],110)||!libre(p[0],p[1],5)||denivele(p[0],p[1],4)>2)return false;aplanir(p[0],p[1],3.5,8);if(!bati('cabane_1',p[0],p[1],R()*6,1,4))return false;
      if(pistes.length){let b=null;pistes.forEach(tr=>tr.P.forEach(q=>{const dd=Math.hypot(q[0]-p[0],q[1]-p[1]);if(!b||dd<b.d)b={d:dd,q};}));if(b&&b.d>25)piste([p[0]+4,p[1]+3],b.q,{hw:0.8,type:3});}return true;});
    for(let n=1+(R()*2.5|0);n>0;n--)essais(600,()=>{const p=xz(),a=R()*6.283,ca=Math.cos(a),sa=Math.sin(a);if(!ouvert(CLS[cel(p[0],p[1])])||!isBois(CLS[cel(p[0]+ca*7,p[1]+sa*7)])||!ouvert(CLS[cel(p[0]-ca*12,p[1]-sa*12)])||!libre(p[0],p[1],3))return false;return bati('affut_1',p[0],p[1],Math.atan2(-ca,-sa)+Math.PI,1,2);});
    if(R()<0.7)essais(400,()=>{const p=xz(),k=cel(p[0],p[1]),t=CLS[k];if(!(t===K.FRI||t===K.BRO||t===K.BCL||t===K.PRE)||!loin(p[0],p[1],130)||!libre(p[0],p[1],6)||denivele(p[0],p[1],5)>2.2)return false;return bati('ruine_pierre_1',p[0],p[1],R()*6,1,5,0.1);});
    for(let n=3+(R()*4|0);n>0;n--)essais(200,()=>{const p=xz();if(!ouvert(CLS[cel(p[0],p[1])])||nearestP(p[0],p[1]).b>3.5||!libre(p[0],p[1],3))return false;return bati('pierrier_1',p[0],p[1],R()*6,0.8+R()*0.5,2.5,0.1);});
    for(let n=1+(R()*3|0);n>0;n--)essais(300,()=>{const p=xz();if(CLS[cel(p[0],p[1])]!==K.PRE||!loin(p[0],p[1],70)||!libre(p[0],p[1],3))return false;return bati('abreuvoir_1',p[0],p[1],R()*6,1,2);});
    for(let n=2+(R()*3|0);n>0;n--)essais(300,()=>{const p=xz(),k=cel(p[0],p[1]),t=CLS[k];if(!(t===K.BLE||t===K.PRE)||PISTE[k]<4||PISTE[k]>16||!loin(p[0],p[1],60)||!libre(p[0],p[1],4))return false;
      if(R()<0.5)return bati('balles_carrees',p[0],p[1],R()*6,1,2.5);for(let q=0;q<5;q++)bati('balle_foin',p[0]+(R()-0.5)*9,p[1]+(R()-0.5)*9,R()*6,1,1.2);return true;});
    pistes.forEach(tr=>{for(let sA=25+R()*50;sA<tr.L-25;sA+=70+R()*80){const f=surPisteA(tr,sA),sd=R()<0.5?1:-1,x=f.p[0]-f.t[1]*sd*(tr.hw+3),z=f.p[1]+f.t[0]*sd*(tr.hw+3);if(isBois(CLS[cel(x,z)])&&libre(x,z,2))bati('tas_bois_1',x,z,Math.atan2(-f.t[1],f.t[0]),1,2);}});
    if(carriere)for(let q=0;q<7;q++){const a=R()*6.283,r=R()*carriere.r*0.7;pose(R()<0.4?choix('bloc',3):choix('rocher',4),carriere.x+r*Math.cos(a),carriere.z+r*Math.sin(a),null,0.5+R()*0.6,0.3);}
  }
  majPente();

  /* ================= teintes ================= */
  const tw=new Float32Array(8),tBase=i=>{tw.fill(0);tw[i]=1;},tMix=(i,t)=>{if(t<=0)return;for(let q=0;q<8;q++)tw[q]*=1-t;tw[i]+=t;};
  const TON=SOLS.map(q=>lin(q[0])),rive=lin(milieu==='montagne'?0x8d8a76:milieu==='desert'?0x9a8358:0x8f8660),rocA=lin(milieu==='desert'?0xab7b55:0x7d7a72),rocB=lin(milieu==='desert'?0x8a5d41:0x5b5955),terre=lin(milieu==='desert'?0xb89a6a:0xa8926a),pre2=lin(0x7b9345),sab2=lin(0xdcbd88),alp2=lin(0x7d8a4a),marais=lin(0x4d5f3d);
  chaque((k,x,z)=>{const t=CLS[k],p=SLP[k];let c=TON[t];tBase(SOLS[t][1]);const b=fbm(x/45,z/45,2,s+21);
    if(t===K.PRE||t===K.VER||t===K.COUR)c=mixc(c,pre2,b);else if(t===K.SAB)c=mixc(c,sab2,fbm(x/26,z/26,3,s+15));else if(t===K.ALP)c=mixc(c,alp2,b);else if(t===K.MAR){c=mixc(c,marais,vn(x/7,z/7,s+22));tMix(6,0.3);}
    else if(t===K.ROC||t===K.EBO)c=mixc(t===K.EBO?c:rocA,rocB,fbm(x/30,z/30,3,s+12));else if(t===K.BCL)tMix(0,0.5);
    if(t===K.COUR)tMix(6,0.45);
    if(t===K.PAL&&milieu==='desert'){c=mixc(TON[K.SAB],c,0.7);tMix(3,0.35);}
    /* pente raide : la roche affleure */
    if(t!==K.ROC&&t!==K.NEI&&t!==K.PIS&&!(milieu==='desert'&&PL[k]<0.1&&ROCH[k]<0.2)){const r=sst(0.62,1.05,p);if(r>0){c=mixc(c,mixc(rocA,rocB,0.5),r);tMix(4,r);}}
    if(milieu==='montagne'&&t!==K.NEI){const a=alt(H[k]),n=sst(0.56,0.7,a+0.16*(fbm(x/30,z/30,3,s+12)-0.5))*sst(1.25,0.7,p);if(n>0){c=mixc(c,TON[K.NEI],n);tMix(5,n);}}
    /* piste, fossé, berge */
    if(PISTE[k]<2.2&&t!==K.PIS){const r=sst(2.2,0,PISTE[k])*0.7;c=mixc(c,terre,r);tMix(6,r);}
    if(FOSSE[k]){c=mixc(c,marais,0.55);tMix(6,0.4);}
    const e=WL[k]>-1e8?WL[k]:(DW[k]<CS*1.5?eauA(x,z):-1e9);if(e>-1e8){const r=sst(e+0.7,e-0.05,H[k]);if(r>0){c=mixc(c,[rive[0]*(H[k]<e?0.7:1),rive[1]*(H[k]<e?0.7:1),rive[2]*(H[k]<e?0.7:1)],r);tMix(6,r);}}
    const v=0.9+0.2*fbm(x/11,z/11,2,s+20);COL[k*3]=c[0]*v;COL[k*3+1]=c[1]*v;COL[k*3+2]=c[2]*v;for(let q=0;q<4;q++){T1[k*4+q]=tw[q];T2[k*4+q]=tw[4+q];}});

  /* ================= semis ================= */
  const pres=(x,z,r)=>Math.hypot(x-W.foyer.x,z-W.foyer.z)<r;
  if(milieu==='campagne'){
    boucle(6.8,(x,z)=>{const k=cel(x,z),t=CLS[k],dw=DW[k];if(t===K.COUR||t===K.PIS||t===K.VER)return;const r=R();
      if(t===K.FF){if(r<0.8)arbre(R()<0.2?choix('grand_feuillu',2):choix('feuillu',3),x,z,0.8+R()*0.45);if(R()<0.3)pose(R()<0.5?'fougere_1':choix('buisson',3),x+3,z+2,null,0.8+R()*0.5);if(R()<0.025)pose(R()<0.5?'souche_1':'tronc_couche_1',x-2,z+3);}
      else if(t===K.FC){if(r<0.84)arbre(R()<0.75?choix('sapin',3):choix('pin',2),x,z,0.8+R()*0.45);if(R()<0.15)pose('fougere_1',x+3,z+2);if(R()<0.02)pose('souche_1',x-2,z+3);}
      else if(t===K.BCL){if(r<0.3)arbre(R()<0.3?choix('pin',2):choix('feuillu',3),x,z,0.75+R()*0.4);else if(r<0.55)pose(choix('buisson',3),x,z,null,0.8+R()*0.6);else if(r<0.7)pose('fougere_1',x,z);}
      else if(t===K.BRO){if(r<0.5)pose(choix('buisson',3),x,z,null,0.8+R()*0.8);else if(r<0.58)arbre(R()<0.5?choix('fruitier',2):choix('arbre_mort',2),x,z,0.8+R()*0.3);else if(r<0.75)pose('fougere_1',x,z,null,1+R()*0.4);}
      else if(t===K.FRI){if(r<0.1)pose(choix('buisson',3),x,z,null,0.7+R()*0.5);else if(r<0.016+0.1)arbre(choix('fruitier',2),x,z,0.8+R()*0.3);}
      else if(t===K.MAR){if(r<0.5)pose('roseau_1',x,z,null,0.8+R()*0.6);else if(r<0.56)arbre(choix('arbre_mort',2),x,z,0.7+R()*0.3);else if(r<0.62)pose(choix('buisson',3),x,z);}
      else if(t===K.ROC){if(r<0.22)pose(choix('rocher',4),x,z,null,0.8+R()*1.3,0.25);else if(r<0.24)pose(choix('bloc',3),x,z,null,0.4+R()*0.4,0.5);}
      else if(dw>2&&dw<13&&!isBois(t)){if(r<0.2)arbre(R()<0.5?choix('peuplier',2):choix('feuillu',3),x,z,0.85+R()*0.4);else if(r<0.32)pose(choix('buisson',3),x,z);}
      else if(t===K.PRE){if(r<0.011)arbre(R()<0.3?choix('grand_feuillu',2):choix('feuillu',3),x,z,0.9+R()*0.4);else if(r<0.02)pose(choix('buisson',3),x,z);else if(r<0.023)pose(choix('rocher',3),x,z,null,1,0.15);}});
    /* limites de parcelle : haies (parfois sur talus), murets, clôtures ; roseaux dans les fossés */
    boucle(3.4,(x,z)=>{const k=cel(x,z),t=CLS[k];if(FOSSE[k]&&R()<0.25){pose('roseau_1',x,z,null,0.6+R()*0.4);return;}if(t===K.COUR||t===K.VER||isBois(t)||t===K.MAR||DW[k]<7||PISTE[k]<3)return;const q=nearestP(x,z);if(q.hp<0||q.b>1.8)return;
      const px=x+q.nx*q.b,pz=z+q.nz*q.b,rot=Math.atan2(-q.nx,-q.nz);
      if(q.hp<0.42){pose('haie_1',px,pz,rot,0.9+R()*0.3);if(R()<0.05)arbre(choix('feuillu',3),px,pz,0.8+R()*0.3);}else if(q.hp<0.56){if(R()<0.75)pose('cloture_1',px,pz,rot,1.1);}else if(q.hp>0.9){if(R()<0.8)pose('mur_pierre_1',px,pz,rot,0.9);}});
    boucle(2.5,(x,z)=>{if(!pres(x,z,215))return;const k=cel(x,z),t=CLS[k];if(PISTE[k]<1)return;const q=(t===K.BLE||t===K.MAIS)?nearestP(x,z):null;
      if(t===K.BLE&&q.b>2.5)pose('ble_1',x,z,null,1+R()*0.3);else if(t===K.MAIS&&q.b>2.5)pose('mais_1',x,z,null,0.9+R()*0.3);
      else if(t===K.PRE||t===K.COUR||t===K.VER||t===K.FRI||t===K.BCL){const r=R();if(r<(t===K.FRI?0.5:0.3))pose(r<0.2?'herbe_1':'herbe_2',x,z,null,(t===K.FRI?1.1:0.8)+R()*0.6);else if(r<0.36)pose('fleurs_1',x,z,null,0.9+R()*0.4);}});
  }else if(milieu==='montagne'){
    boucle(6.6,(x,z)=>{const k=cel(x,z),t=CLS[k],a=alt(H[k]),p=SLP[k],r=R();
      if(t===K.FC){if(r<0.62*sst(0.5,0.28,a)+0.14){const q=R();arbre(q<0.72?choix('sapin',3):q<0.92?choix('meleze',2):choix('arbre_mort',2),x,z,(0.75+R()*0.5)*lerp(1,0.65,sst(0.3,0.47,a)));}else if(r>0.97)pose(choix('rocher',4),x,z,null,0.8+R(),0.2);}
      else if(t===K.ROC||t===K.EBO){if(r<0.11)pose(choix('rocher',4),x,z,null,0.8+R()*1.4,0.25);else if(r<0.125&&p<0.7)pose(choix('bloc',3),x,z,null,0.6+R()*0.8,0.6);}
      else if(t===K.ALP){if(r<0.02)pose(choix('rocher',4),x,z,null,0.8+R()*1.2,0.2);else if(r<0.024)pose(choix('bloc',3),x,z,null,0.6+R()*0.6,0.6);else if(r<0.034&&a<0.4)arbre(R()<0.6?choix('meleze',2):choix('sapin',3),x,z,0.7+R()*0.3);else if(r<0.05&&DW[k]<14)pose(choix('buisson',3),x,z,null,0.7+R()*0.4);}});
    boucle(2.6,(x,z)=>{if(!pres(x,z,150))return;const k=cel(x,z);if(CLS[k]!==K.ALP||SLP[k]>0.7)return;const r=R();if(r<0.22)pose('herbe_2',x,z,null,0.7+R()*0.5);else if(r<0.27)pose('fleurs_1',x,z);else if(r<0.3)pose('fougere_1',x,z);});
    W.base={neige:0.55};
  }else{
    boucle(4.4,(x,z)=>{const k=cel(x,z),t=CLS[k],p=SLP[k],r=R(),dO=Math.hypot(x-oasis.x,z-oasis.z);if(t===K.TER||t===K.PIS)return;
      if(t===K.PAL){const dens=oasis.oued?0.3*sst(32,8,DW[k])*(0.3+0.7*sst(240,70,dO)):0.42*sst(48,22,dO)*(oasis.sec?0.6:1)+0.05;if(r<dens)arbre(choix('palmier',3),x,z,0.8+R()*0.45);else if(r<dens+0.2)pose(R()<0.5?'herbe_2':choix('buisson',3),x,z,null,0.7+R()*0.4);}
      else if(t===K.ROC){if(PL[k]<0.85&&r<0.05)pose(choix('gres',3),x,z,null,0.8+R()*0.8,1.2);else if(r<0.035)pose(choix('rocher',4),x,z,null,1+R()*1.5,0.2);else if(r<0.045)pose('agave_1',x,z,null,0.8+R()*0.7);}
      else if(p<0.25){if(r<0.006)arbre(choix('acacia',2),x,z,0.85+R()*0.4);else if(r<0.03)pose(choix('buisson_sec',2),x,z,null,0.8+R()*0.6);else if(r<0.04)pose('agave_1',x,z,null,0.8+R()*0.7);else if(r<0.043)pose(choix('rocher',3),x,z,null,1,0.15);}});
    boucle(2.8,(x,z)=>{if(!pres(x,z,130))return;const k=cel(x,z),t=CLS[k];if(t===K.ROC||t===K.TER)return;if(R()<(t===K.PAL?0.3:0.07))pose(t===K.PAL?'herbe_2':'herbe_seche_1',x,z,null,0.7+R()*0.5);});
    if(carriere)for(let q=0;q<6;q++){const a=R()*6.283,r=R()*carriere.r*0.7;pose(choix('rocher',4),carriere.x+r*Math.cos(a),carriere.z+r*Math.sin(a),null,0.8+R()*1.2,0.3);}
    W.base={neige:0};
  }
  /* roseaux les pieds dans l'eau, rochers au pied des falaises */
  if(eaux.length||rivs.length)boucle(3.0,(x,z)=>{if(DW[cel(x,z)]<CS*2&&R()<(milieu==='montagne'?0.12:0.45))pose('roseau_1',x,z,null,0.8+R()*0.5,0,null,true);});
  boucle(5,(x,z)=>{const k=cel(x,z);if(ROCH[k]>0.3&&R()<0.3)pose(R()<0.2?choix('bloc',3):choix(milieu==='desert'?'gres':'rocher',milieu==='desert'?3:4),x,z,null,0.6+R()*0.9,0.3);});
  /* rubans d'eau des rivières : coupés là où un lac les recouvre */
  rivs.forEach(r=>{let run=[];const finir=()=>{if(run.length>2)eaux.push({ruban:run,demi:r.demi+1.4,prof:r.prof});run=[];};
    for(let i=0;i<r.L.length;i++){const p=r.L[i];if(LAC[cel(p[0],p[1])]){if(run.length){const a=r.L[Math.max(0,i-1)],b=r.L[Math.min(r.L.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const n=Math.hypot(tx,tz)||1;run.push({x:p[0],z:p[1],nx:-tz/n,nz:tx/n,y:r.w[i],fx:tx/n,fz:tz/n});}finir();continue;}
      const a=r.L[Math.max(0,i-1)],b=r.L[Math.min(r.L.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const n=Math.hypot(tx,tz)||1;run.push({x:p[0],z:p[1],nx:-tz/n,nz:tx/n,y:r.w[i],fx:tx/n,fz:tz/n});}finir();});
  hmin=1e9;hmax=-1e9;for(let k=0;k<NN;k++){hmin=Math.min(hmin,H[k]);hmax=Math.max(hmax,H[k]);}W.min=hmin;W.max=hmax;
  let nb=0;for(const k in items)nb+=items[k].length;
  W.CLS=CLS;W.WL=WL;W.DW=DW;W.FOSSE=FOSSE;W.PISTE=PISTE;W.pistes=pistes;W.K=K;
  /* axe : d'un bord à l'autre en passant par le lieu habité */
  W.axe=acces?(axe2?acces.P.slice().reverse().concat(axe2.P.slice(1)):acces.P.slice().reverse()):null;W.axeLarge=acces?acces.hw:0;
  W.infos={arbres:nArb,decors:nb,denivele:Math.round(hmax-hmin),eau:nomsEau.length?nomsEau.join(', '):'aucun point d\'eau',relief:traits.join(', '),ponts:nPonts,pylones:nPyl,pistes:pistes.length};
  return W;}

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
  else if(e.cellules){const dedans=new Uint8Array(N*N),map=new Int32Array(N*N).fill(-1);let c=0;e.cellules.forEach(k=>{dedans[k]=1;});
    const v=k=>{if(map[k]>=0)return map[k];const i=k%N,j=(k/N)|0;pos.push(X0+i*CS,e.y,X0+j*CS);prof.push(Math.max(0,e.y-W.H[k])/e.prof);flux.push(0.18*Math.cos(k*0.37),0.18*Math.sin(k*0.37));return map[k]=c++;};
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const k=j*N+i;if(!(dedans[k]||dedans[k+1]||dedans[k+N]||dedans[k+N+1]))continue;const a=v(k),b=v(k+1),d=v(k+N),f=v(k+N+1);idx.push(a,d,b,b,d,f);}}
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
function monter(scene,cam,renderer,opt){opt=opt||{};
  const M={W:null,groupe:null,heure:10,vent:1,meteo:'clair',e:{couv:0.12,brume:0.0007,pluie:0,neige:0,sable:0}};
  /* lumières : celles de la page hôte si elle en fournit (opt.hemi, opt.sun), sinon les nôtres */
  const hemi=opt.hemi||new T.HemisphereLight(0xffffff,0x5a5a48,1);if(!opt.hemi)scene.add(hemi);
  const sun=opt.sun||new T.DirectionalLight(0xffffff,1.5);if(!opt.sun){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:10,far:900});sun.shadow.bias=-0.0008;sun.shadow.normalBias=0.6;scene.add(sun);scene.add(sun.target);}
  M.semis=[];M.soleil=new T.Vector3(0,1,0);M.U=U;let cache=false;M.cache=b=>{cache=!!b;};
  scene.fog=new T.FogExp2(0xbcd6ea,0.0007);
  const cielU={uSun:{value:new T.Vector3(0,1,0)},uLune:{value:new T.Vector3(-0.4,0.6,0.5).normalize()},uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSunCol:{value:new T.Color()},uNuage:{value:new T.Color()},uNuit:{value:0},uCouv:{value:0.1},uTime:U.uTime};
  const ciel=new T.Mesh(new T.SphereGeometry(4000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:cielU,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:CIEL_F}));ciel.frustumCulled=false;ciel.renderOrder=-10;ciel.userData.therm='ciel';scene.add(ciel);
  const pluie=particules(5000,true),neige=particules(6000,false),sable=particules(4500,true);scene.add(pluie,neige,sable);[pluie,neige,sable].forEach(o=>{o.userData.therm='cache';});
  Object.assign(pluie.material.uniforms,{uVit:{value:26},uLong:{value:0.9}});pluie.material.uniforms.uCoul.value.set(0.72,0.78,0.86);
  Object.assign(neige.material.uniforms,{uVit:{value:2.6},uTaille:{value:2.6},uOnde:{value:0.9}});sable.material.uniforms.uVit.value=0.6;sable.material.uniforms.uLong.value=0.022;sable.material.uniforms.uOnde.value=0.4;sable.material.uniforms.uCoul.value.set(0.93,0.82,0.6);
  let eauM=null,solMat=null;
  M.generer=(milieu,graine,o)=>M.construire(generer(milieu,graine,o));
  /* pose un décor isolé (mur, rocher, arbre...) hors génération : même habillage que le reste ; rend le groupe, à retirer par scene.remove */
  M.poser=(nom,x,y,z,rot,ech)=>{const d=LIB&&LIB[nom];if(!d)return null;const g=new T.Group(),tmp=new T.Object3D(),amp=ampDe(nom,d.h);tmp.position.set(x,y,z);tmp.rotation.set(0,rot||0,0);tmp.scale.setScalar(ech||1);tmp.updateMatrix();
    d.parts.forEach(p=>{const im=new T.InstancedMesh(p.geo,habille(p.mat,d.h,amp),1);im.userData.lib=1;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;im.setMatrixAt(0,tmp.matrix);im.userData.therm=THERM(nom);g.add(im);});scene.add(g);return g;};
  /* construit la scène d'un monde déjà généré (l'hôte a pu le retoucher : décors retirés, relief aplani) */
  M.construire=W=>{const milieu=W.milieu;M.semis=[];
    if(M.groupe){scene.remove(M.groupe);M.groupe.traverse(o=>{if(o.geometry&&!o.userData.lib)o.geometry.dispose();});}
    M.W=W;const G=M.groupe=new T.Group();G.userData.therm='sol';scene.add(G);
    const g=new T.BufferGeometry(),pos=new Float32Array(N*N*3),idx=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;pos[k*3]=X0+i*CS;pos[k*3+1]=W.H[k];pos[k*3+2]=X0+j*CS;if(i<N-1&&j<N-1)idx.push(k,k+N,k+1,k+1,k+N,k+N+1);}
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(W.COL,3));g.setAttribute('aT1',new T.BufferAttribute(W.T1,4));g.setAttribute('aT2',new T.BufferAttribute(W.T2,4));g.setAttribute('aAng',new T.BufferAttribute(W.ANG,1));g.setIndex(idx);g.computeVertexNormals();
    solMat=solMateriau();const sol=new T.Mesh(g,solMat);sol.receiveShadow=true;G.add(sol);
    /* au-delà de la carte, le terrain se prolonge lui-même : chaque point du bord est repris sur des anneaux de plus en plus larges,
       qui rejoignent en pente douce une hauteur moyenne, puis filent à plat jusqu'à l'horizon. Ni socle ni paroi : rien ne peut recouvrir la carte ni laisser de vide. */
    {const bord=[];for(let i=0;i<N;i++)bord.push(i);for(let j=1;j<N;j++)bord.push(j*N+N-1);for(let i=N-2;i>=0;i--)bord.push((N-1)*N+i);for(let j=N-2;j>=0;j--)bord.push(j*N);
      const nb=bord.length,ech=[1,1.03,1.07,1.12,1.18,1.26,1.36,1.5,1.7,2,2.5,3.5,6,10,15],nk=ech.length;let hm=0;const cm=[0,0,0],tm=new Float32Array(8),amp=Math.min(60,0.22*(W.max-W.min));bord.forEach(k=>{hm+=W.H[k]/nb;for(let q=0;q<3;q++)cm[q]+=W.COL[k*3+q]/nb;for(let q=0;q<4;q++){tm[q]+=W.T1[k*4+q]/nb;tm[4+q]+=W.T2[k*4+q]/nb;}});
      const ap=new Float32Array(nb*nk*3),ac=new Float32Array(nb*nk*3),a1=new Float32Array(nb*nk*4),a2=new Float32Array(nb*nk*4),aa=new Float32Array(nb*nk),ai=[];
      for(let r=0;r<nk;r++){const t=sst(1,2.2,ech[r]),tc=sst(1,1.3,ech[r]);for(let q=0;q<nb;q++){const k=bord[q],v=r*nb+q,x=pos[k*3]*ech[r],z=pos[k*3+2]*ech[r],ton=0.82+0.36*fbm(x/170,z/170,3,11);ap[v*3]=x;ap[v*3+1]=lerp(W.H[k],hm,t)+amp*sst(1,1.5,ech[r])*(fbm(x/260,z/260,3,7)-0.5);ap[v*3+2]=z;
          for(let c=0;c<3;c++)ac[v*3+c]=lerp(W.COL[k*3+c],cm[c]*ton,tc);for(let c=0;c<4;c++){a1[v*4+c]=lerp(W.T1[k*4+c],tm[c],tc);a2[v*4+c]=lerp(W.T2[k*4+c],tm[4+c],tc);}aa[v]=W.ANG[k];}}
      for(let r=0;r<nk-1;r++)for(let q=0;q<nb-1;q++){const a=r*nb+q,b=a+1,c=a+nb,d=c+1;ai.push(a,b,c,b,d,c);}
      const ga=new T.BufferGeometry();ga.setAttribute('position',new T.BufferAttribute(ap,3));ga.setAttribute('color',new T.BufferAttribute(ac,3));ga.setAttribute('aT1',new T.BufferAttribute(a1,4));ga.setAttribute('aT2',new T.BufferAttribute(a2,4));ga.setAttribute('aAng',new T.BufferAttribute(aa,1));ga.setIndex(ai);ga.computeVertexNormals();
      const mAp=new T.Mesh(ga,solMat);mAp.receiveShadow=true;mAp.frustumCulled=false;G.add(mAp);}
    const tmp=new T.Object3D();
    for(const nom in W.items){const d=LIB[nom];if(!d)continue;const L=W.items[nom],amp=ampDe(nom,d.h),ombre=d.h>1.4,veg=VEGETAL.test(nom);if(!L.length)continue;
      /* végétation : ordre brassé, pour qu'un affichage partiel (réglage de densité de l'hôte) éclaircisse partout à la fois */
      if(veg){const Rm=alea(977+L.length);for(let k=L.length-1;k>0;k--){const j=(Rm()*(k+1))|0,t=L[k];L[k]=L[j];L[j]=t;}}
      d.parts.forEach(p=>{const im=new T.InstancedMesh(p.geo,habille(p.mat,d.h,amp),L.length);im.userData.lib=1;im.castShadow=ombre;im.receiveShadow=true;im.frustumCulled=false;
        L.forEach((q,k)=>{tmp.position.set(q[0],q[1],q[2]);tmp.rotation.set(0,q[3],0);tmp.scale.set(q[4],q[5],q[6]==null?q[4]:q[6]);tmp.updateMatrix();im.setMatrixAt(k,tmp.matrix);});G.add(im);
        im.userData.therm=THERM(nom);if(veg)M.semis.push([im,L.length]);});}
    /* câbles : chaînettes entre supports */
    if(W.cables.length){const cp=[];W.cables.forEach(cb=>{for(let i=0;i<cb.pts.length-1;i++){const a=cb.pts[i],b=cb.pts[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]),f=cb.fleche*L;let px=a[0],py=a[1],pz=a[2];
        for(let q=1;q<=12;q++){const t=q/12,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t)-f*4*t*(1-t),z=lerp(a[2],b[2],t);cp.push(px,py,pz,x,y,z);px=x;py=y;pz=z;}}});
      const gc=new T.BufferGeometry();gc.setAttribute('position',new T.Float32BufferAttribute(cp,3));const lc=new T.LineSegments(gc,new T.LineBasicMaterial({color:0x15171a}));lc.frustumCulled=false;G.add(lc);}
    eauM=eauMat();eauM.uniforms.uFond.value.set(milieu==='montagne'?0x1f5560:milieu==='desert'?0x3a6a5a:0x35503c);W.eaux.forEach(e=>{const m=new T.Mesh(eauGeo(W,e),eauM);m.renderOrder=2;m.userData.therm='eau';G.add(m);});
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
    const nuit=jour<0.5,ld=nuit?cielU.uLune.value:sd;M.soleil.copy(ld);if(!opt.sun){sun.position.copy(cible).addScaledVector(ld,420);sun.target.position.copy(cible);}
    sun.color.copy(nuit?new T.Color(0x93a8d8):sc);sun.intensity=nuit?0.3*(1-jour*2)*(1-couv*0.6):1.2*(jour*2-1)*sst(-0.02,0.25,se)*(1-couv*0.72)*(1-e.sable*0.5);
    hemi.color.copy(zen).lerp(new T.Color(0xffffff),0.45);hemi.groundColor.set(0x5c5a4a);hemi.intensity=0.16+0.5*jour+couv*0.14*jour;
    scene.fog.color.copy(hor).convertSRGBToLinear();scene.fog.density=e.brume;
    if(eauM){const u=eauM.uniforms;u.uSun.value.copy(sd);u.uSunCol.value.copy(sc).multiplyScalar(jour*(1-couv*0.9));u.uCiel.value.copy(hor).lerp(zen,0.45);u.uLum.value=0.12+0.88*jour*(1-couv*0.35);u.uBrume.value=e.brume;u.uBrouillard.value.copy(hor);u.uPluie.value=e.pluie;}
    const vx=Math.cos(0.6)*M.vent*C.vent,vz=Math.sin(0.6)*M.vent*C.vent;
    [[pluie,e.pluie,0.55,4],[neige,e.neige,0.9,1.6],[sable,e.sable,0.4,9]].forEach(q=>{const u=q[0].material.uniforms;u.uAlpha.value=q[1]*q[2]*(0.35+0.65*Math.max(jour,0.25));u.uCam.value.copy(cam.position);u.uVent.value.set(vx*q[3],vz*q[3]);q[0].visible=q[1]>0.01&&!cache;});
    ciel.position.copy(cam.position);ciel.visible=!cache;M.jour=jour;};
  return M;}
window.Paysage={charger,monter,generer,emprise,METEO,TAILLE:S,K};
})();
