/* =========================================================
   Effets visuels : explosions, tirs, feu, fumées, poussières, fusées, lasers.
   Particules en panneaux tournés vers la caméra, dessinées par calcul (aucune
   image ni fichier externe), éclairées par le soleil et l'ambiance de la scène.
   Fx.create(scene,{camera}) -> système ; appeler update(dt) à chaque image.
   Trois nappes : soft (fumées, poussières, terre, eau : opaques, triées),
   fire (flammes, éclairs, étincelles, traçantes : lumineuses, additives),
   ir (lasers et balises infrarouges : visibles seulement en vision nocturne).
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const col=h=>new T.Color(h).convertSRGBToLinear();
const lin=h=>{const c=new T.Color(h).convertSRGBToLinear();return [c.r,c.g,c.b];};
const rnd=(a,b)=>a+Math.random()*(b-a);
/* état commun à tous les systèmes : mode de vision (posé par vision.js) */
const COMMUN={mode:'normale',uTherm:{value:0},uTime:{value:0},ir:[]};

const BRUIT=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const BRUME=`#ifdef USE_FOG
  #ifdef FOG_EXP2
    float ff=1.-exp(-fogDensity*fogDensity*vProf*vProf);
  #else
    float ff=smoothstep(fogNear,fogFar,vProf);
  #endif
#else
  float ff=0.;
#endif`;
/* panneau : face caméra, ou étiré entre deux points quand iDir est donné (étincelle, traçante, faisceau) */
const VERT=`attribute vec3 iPos;attribute vec4 iGeo;attribute vec4 iCol;attribute vec4 iPar;attribute vec3 iDir;
uniform float uPix;varying vec2 vUv;varying vec4 vCol,vPar;varying float vSeed,vProf;
void main(){vec2 q=position.xy;vec4 mv;
  if(dot(iDir,iDir)>0.){float L=iGeo.x*iGeo.y;vec3 A=(viewMatrix*vec4(iPos-iDir*L,1.)).xyz,B=(viewMatrix*vec4(iPos+iDir*L,1.)).xyz,P=mix(A,B,q.y*.5+.5);
    vec3 c=cross(B-A,P);float lc=length(c);vec3 s=lc>1e-6?c/lc:vec3(1.,0.,0.);float w=max(iGeo.x,uPix*iPar.w*max(-P.z,0.));mv=vec4(P+s*q.x*w,1.);}
  else{mv=viewMatrix*vec4(iPos,1.);float c=cos(iGeo.z),s=sin(iGeo.z);mv.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*vec2(iGeo.x,iGeo.x*iGeo.y);}
  gl_Position=projectionMatrix*mv;vUv=q;vCol=iCol;vPar=iPar;vSeed=iGeo.w;vProf=-mv.z;}`;
const FRAG_SOFT=`uniform vec3 uSunV,uSunC,uAmb,fogColor;uniform float uTherm,fogDensity,fogNear,fogFar;varying vec2 vUv;varying vec4 vCol,vPar;varying float vSeed,vProf;
${BRUIT}
void main(){vec2 p=vUv;float r=length(p);if(r>1.)discard;float u=vPar.x,dur=vPar.z;
  float n=fbm(p*1.7+vSeed*31.+vec2(0.,-u*.9)),m=fbm(p*3.3-vSeed*13.+u*.5);
  float d=(1.-r)+(n-.5)*mix(.35,1.25,u)*(1.-dur*.6);
  float a=smoothstep(.02,mix(.5,.16,dur),d);if(a<.004)discard;
  vec3 N=normalize(vec3(p+(vec2(n,m)-.5)*.9,sqrt(max(1.-r*r,0.))+.25));
  float l=clamp(dot(N,uSunV)*.6+.5,0.,1.);l=mix(l,floor(l*3.+.5)/3.,.4);
  vec3 c=vCol.rgb*(uAmb+uSunC*l)*(.82+.36*m);
  float h=vPar.y;c+=vec3(1.,.4,.07)*h*h*2.6*smoothstep(1.,.05,r)*(.5+m);
  gl_FragColor=vec4(c,a*vCol.a);
  #include <encodings_fragment>
  ${BRUME}
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);
  if(uTherm>.5)gl_FragColor=vec4(vec3(mix(.34,1.,h)),a*vCol.a*mix(.22,1.,h));}`;
/* nature (vPar.z) : 0 flamme, 1 éclair, 2 trait, 3 halo, 4 faisceau */
const FRAG_FIRE=`uniform float uTherm,uTime,fogDensity,fogNear,fogFar;varying vec2 vUv;varying vec4 vCol,vPar;varying float vSeed,vProf;
${BRUIT}
void main(){vec2 p=vUv;float r=length(p),k=vPar.z,u=vPar.x,i=0.;vec3 c=vCol.rgb;
  if(k<.5){float n=fbm(p*vec2(2.2,1.5)+vSeed*23.+vec2(0.,-u*2.2-uTime*1.6));float d=(1.-r)-(1.-n)*mix(.55,1.15,u)+.18;i=smoothstep(0.,.42,d);
    float t=i*(1.-u*.7);c=mix(vec3(.9,.12,.02),mix(vec3(1.,.48,.08),vec3(1.,.93,.7),smoothstep(.45,.95,t)),smoothstep(.05,.5,t))*mix(vec3(1.),vCol.rgb*1.6,.35);i*=1.15;}
  else if(k<1.5){float a=atan(p.y,p.x),s=pow(abs(cos(a*3.+vSeed*6.)),14.)+.6*pow(abs(cos(a*5.-vSeed*9.)),22.);i=exp(-r*r*5.5)*1.5+s*exp(-r*3.4)*.9;i*=smoothstep(1.,.7,r);if(vPar.w>.5)i*=smoothstep(-.6,.05,p.y);}
  else if(k<2.5){float w=1.-abs(p.x);i=w*w*smoothstep(-1.,-.2,p.y)*smoothstep(1.,.75,p.y)*(.35+.65*smoothstep(-1.,1.,p.y));c=mix(c,vec3(1.),w*w*w*.7);}
  else if(k<3.5){i=exp(-r*r*4.2)*smoothstep(1.,.6,r);if(vPar.w>.5)i*=smoothstep(-.6,.05,p.y);}
  else{float w=p.x*p.x;i=(exp(-w*30.)+.1*exp(-w*4.))*(.72+.28*n2(vec2(p.y*vPar.y*.6-uTime*2.5,vSeed*7.)))*smoothstep(1.,.985,abs(p.y));c=mix(c,vec3(1.),exp(-w*40.)*.6);}
  i*=vCol.a;if(i<.003)discard;
  gl_FragColor=vec4(c*i,1.);
  #include <encodings_fragment>
  ${BRUME}
  gl_FragColor.rgb*=1.-ff;
  if(uTherm>.5)gl_FragColor=vec4(vec3(k>3.5?0.:min(i*1.4,1.)),1.);}`;

function Pool(scene,N,genre,U){this.N=N;this.P=[];this.n=0;this.genre=genre;
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  const at=(nom,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(nom,a);return a;};
  this.aPos=at('iPos',3);this.aGeo=at('iGeo',4);this.aCol=at('iCol',4);this.aPar=at('iPar',4);this.aDir=at('iDir',3);g.instanceCount=0;this.geo=g;
  const uni=T.UniformsUtils.merge([T.UniformsLib.fog,{}]);uni.uTherm=COMMUN.uTherm;uni.uTime=COMMUN.uTime;uni.uPix=U.uPix;uni.uSunV=U.uSunV;uni.uSunC=U.uSunC;uni.uAmb=U.uAmb;
  const soft=genre==='soft';
  this.mat=new T.ShaderMaterial({uniforms:uni,vertexShader:VERT,fragmentShader:soft?FRAG_SOFT:FRAG_FIRE,transparent:true,depthWrite:false,fog:true,blending:soft?T.NormalBlending:T.AdditiveBlending,side:T.DoubleSide});
  this.mesh=new T.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.castShadow=false;this.mesh.renderOrder=soft?6:7;this.mesh.userData.soft=true;this.mesh.userData.fx=true;scene.add(this.mesh);}
/* écrit un panneau dans la nappe */
Pool.prototype.push=function(x,y,z,size,asp,rot,seed,r,g,b,a,u,heat,kind,ext,dx,dy,dz){const n=this.n;if(n>=this.N)return;
  let k=n*3;this.aPos.array[k]=x;this.aPos.array[k+1]=y;this.aPos.array[k+2]=z;this.aDir.array[k]=dx||0;this.aDir.array[k+1]=dy||0;this.aDir.array[k+2]=dz||0;
  k=n*4;this.aGeo.array[k]=size;this.aGeo.array[k+1]=asp;this.aGeo.array[k+2]=rot;this.aGeo.array[k+3]=seed;this.aCol.array[k]=r;this.aCol.array[k+1]=g;this.aCol.array[k+2]=b;this.aCol.array[k+3]=a;
  this.aPar.array[k]=u;this.aPar.array[k+1]=heat;this.aPar.array[k+2]=kind;this.aPar.array[k+3]=ext;this.n=n+1;};
Pool.prototype.add=function(o){if(this.P.length>=this.N-40)return;const c=o.c||[0.5,0.5,0.5];
  this.P.push({x:o.p[0],y:o.p[1],z:o.p[2],vx:o.v?o.v[0]:0,vy:o.v?o.v[1]:0,vz:o.v?o.v[2]:0,age:0,life:o.life||2,s0:o.size||0.4,grow:o.grow||0,drag:o.drag==null?1:o.drag,g:o.g||0,rise:o.rise||0,
    wind:o.wind==null?1:o.wind,a0:o.alpha==null?0.6:o.alpha,fin:o.fin||0.12,c,c2:o.c2||null,floor:o.floor==null?-1e9:o.floor,sol:!!o.sol,flat:o.flat||1,
    tx:o.turb?(Math.random()*2-1)*o.turb:0,tz:o.turb?(Math.random()*2-1)*o.turb:0,rot:o.rot==null?Math.random()*6.283:o.rot,spin:o.spin==null?rnd(-0.5,0.5):o.spin,
    heat:o.heat||0,hd:o.hd==null?2.4:o.hd,kind:o.kind||0,trait:o.trait||0,bas:o.bas?1:0,seed:Math.random(),a:0,r:0,d:0});};
Pool.prototype.update=function(dt,S){const P=this.P,wind=S.wind,sol=S.sol,soft=this.genre==='soft';let n=0;
  for(let i=0;i<P.length;i++){const p=P[i];p.age+=dt;if(p.age>=p.life)continue;
    p.vx+=(wind.x*p.wind+p.tx-p.vx)*p.drag*dt;p.vy+=(-9.81*p.g+p.rise-p.vy*p.drag)*dt;p.vz+=(wind.z*p.wind+p.tz-p.vz)*p.drag*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    const fl=p.sol&&sol?sol(p.x,p.z)+p.floor:p.floor;if(p.y<fl){p.y=fl;if(p.vy<0)p.vy=0;}
    p.rot+=p.spin*dt;if(p.heat>0.002)p.heat*=Math.exp(-p.hd*dt);
    const u=p.age/p.life,f=u<0.55?1:1-(u-0.55)/0.45;p.a=p.a0*Math.min(1,p.age/p.fin)*f*f;p.r=p.s0+p.grow*Math.sqrt(p.age);P[n++]=p;}
  P.length=n;
  if(soft&&S.camera){const c=S.camera.position;for(let i=0;i<n;i++){const p=P[i],dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z;p.d=dx*dx+dy*dy+dz*dz;}P.sort((a,b)=>b.d-a.d);}
  this.n=0;
  for(let i=0;i<n;i++){const p=P[i],u=p.age/p.life;let r=p.c[0],g=p.c[1],b=p.c[2];if(p.c2){const k=Math.min(1,u*1.6);r+=(p.c2[0]-r)*k;g+=(p.c2[1]-g)*k;b+=(p.c2[2]-b)*k;}
    if(p.trait){const sp=Math.hypot(p.vx,p.vy,p.vz)||1e-4;this.push(p.x,p.y,p.z,p.r,Math.max(1.2,Math.min(sp*p.trait/2/p.r,60)),0,p.seed,r,g,b,p.a,u,p.heat,p.kind,1.1,p.vx/sp,p.vy/sp,p.vz/sp);}
    else this.push(p.x,p.y,p.z,p.r,p.flat,p.rot,p.seed,r,g,b,p.a,u,p.heat,p.kind,p.bas,0,0,0);}};
Pool.prototype.flush=function(){this.geo.instanceCount=this.n;this.aPos.needsUpdate=this.aGeo.needsUpdate=this.aCol.needsUpdate=this.aPar.needsUpdate=this.aDir.needsUpdate=true;};

const M4=new T.Matrix4(),Q0=new T.Quaternion(),V1=new T.Vector3(),V2=new T.Vector3(),C1=new T.Color();
/* décalque de sol : tache brûlée ou onde, posée sur le relief quand l'hôte fournit la hauteur du sol */
const FRAG_DEC=`uniform vec3 uCol;uniform float uA,uGenre,uU,uTherm;varying vec2 vUv;
${BRUIT}
void main(){vec2 p=vUv*2.-1.;float r=length(p),a;
  if(uGenre<.5){float n=fbm(p*3.+uU*40.),s=fbm(vec2(atan(p.y,p.x)*3.,r*2.));a=smoothstep(1.,.25,r+(n-.5)*.7+(s-.5)*.35*r)*(.55+.6*n);}
  else{float w=mix(.22,.07,uU);a=smoothstep(w,0.,abs(r-(1.-w)))*(1.-uU)*(1.-uU);}
  gl_FragColor=vec4(uCol,a*uA);
  #include <encodings_fragment>
  if(uTherm>.5)gl_FragColor=vec4(vec3(uGenre<.5?.55:.8),a*uA*(uGenre<.5?.6:.4));}`;
function decal(S,p,r,genre,hex,op){const seg=genre?1:6,g=new T.PlaneGeometry(2*r,2*r,seg,seg);g.rotateX(-Math.PI/2);const P=g.attributes.position;
  for(let i=0;i<P.count;i++){const x=p[0]+P.getX(i),z=p[2]+P.getZ(i);P.setY(i,(S.sol&&!genre?S.sol(x,z):p[1])+(genre?0.12:0.05));P.setX(i,x);P.setZ(i,z);}
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uCol:{value:col(hex)},uA:{value:op},uGenre:{value:genre},uU:{value:0},uTherm:COMMUN.uTherm},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:FRAG_DEC,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.userData.soft=true;m.userData.fx=true;m.renderOrder=2;m.frustumCulled=false;S.scene.add(m);return m;}

function System(scene,opt){opt=opt||{};this.scene=scene;this.camera=opt.camera||null;this.sol=opt.sol||null;this.wind=new T.Vector3(1.3,0,0.35);
  this.U={uPix:{value:0.0011},uSunV:{value:new T.Vector3(0.3,0.8,0.5)},uSunC:{value:new T.Vector3(0.85,0.82,0.76)},uAmb:{value:new T.Vector3(0.42,0.45,0.5)}};this.sunW=new T.Vector3(0.4,0.8,0.45).normalize();
  this.soft=new Pool(scene,1700,'soft',this.U);this.fire=new Pool(scene,900,'fire',this.U);this.ir=new Pool(scene,160,'fire',this.U);this.ir.mesh.visible=false;this.ir.mesh.userData.ir=true;COMMUN.ir.push(this.ir.mesh);
  this.deb=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xffffff,roughness:0.9}),200);this.deb.count=0;this.deb.frustumCulled=false;this.deb.userData.fx=true;this.deb.userData.therm='chaud';
  this.deb.setColorAt(0,new T.Color(1,1,1));scene.add(this.deb);this.D=[];
  /* lumières ponctuelles en réserve : éclairs d'explosion, feux, fusées (leur nombre ne change jamais : pas de recompilation) */
  this.L=[];for(let i=0;i<(opt.lumieres==null?3:opt.lumieres);i++){const l=new T.PointLight(0xffffff,0,10,2);l.userData.fx=true;scene.add(l);this.L.push({l,t:0,life:0,i0:0,tenu:false});}
  this.marks=[];this.tr=[];this.ev=[];this.em=[];this.obj=[];this.t=0;
  this.trGeo=new T.BoxGeometry(0.06,0.06,2.4);this.trMatD=new T.MeshBasicMaterial({color:col(0x34332f)});this.trMat=this.trMatE=this.trMatD;}
const FAUX={scale:{set(){}}};
System.prototype.puff=function(kind,o){(kind==='fire'?this.fire:this.soft).add(o);};
System.prototype.after=function(d,fn){this.ev.push({t:this.t+d,fn});};
/* émission continue : fn appelée `rate` fois par seconde pendant `dur` secondes */
System.prototype.emit=function(dur,rate,fn){const e={t0:this.t,dur,rate,acc:0,fn};this.em.push(e);return e;};
/* éclairage reçu par les fumées : direction du soleil (monde), sa couleur et son intensité, couleur et intensité d'ambiance */
System.prototype.lumiere=function(dir,cs,is,ca,ia){this.sunW.copy(dir).normalize();this.U.uSunC.value.set(cs.r*is,cs.g*is,cs.b*is);this.U.uAmb.value.set(ca.r*ia,ca.g*ia,ca.b*ia);};
/* opacité cumulée de la fumée le long d'un segment (0 = dégagé, au-delà de 1 = masqué) */
System.prototype.opacity=function(a,b){const P=this.soft.P,ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,L2=ax*ax+ay*ay+az*az;let s=0;
  for(let i=0;i<P.length;i++){const p=P[i];if(!p.r||p.a<0.02)continue;let t=((p.x-a.x)*ax+(p.y-a.y)*ay+(p.z-a.z)*az)/L2;t=t<0?0:t>1?1:t;
    const dx=a.x+ax*t-p.x,dy=(a.y+ay*t-p.y)/(p.flat||1),dz=a.z+az*t-p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<p.r*p.r)s+=p.a*(1-Math.sqrt(d2)/p.r);}
  return s;};
/* éclats solides : terre, tôle, pierre ; c = couleur, chaud = rougeoyants */
System.prototype.debris=function(p,n,sp,sz,c){c=c||[0.024,0.02,0.016];for(let i=0;i<n&&this.D.length<200;i++){const a=Math.random()*6.283,e=rnd(0.5,1.4),s=sp*rnd(0.5,1.2);
    this.D.push({x:p[0],y:p[1]+0.1,z:p[2],vx:Math.cos(a)*Math.cos(e)*s,vy:Math.sin(e)*s,vz:Math.sin(a)*Math.cos(e)*s,age:0,life:rnd(1.4,2.8),s:(sz||0.1)*rnd(0.6,1.5),r:Math.random()*6,c,l:1.4});}};
/* douille éjectée */
System.prototype.douille=function(p,v,t){if(this.D.length>=200)return;this.D.push({x:p[0],y:p[1],z:p[2],vx:v[0],vy:v[1],vz:v[2],age:0,life:1.6,s:0.022*(t||1),r:Math.random()*6,c:[0.6,0.42,0.12],l:2.6});};
/* lumière brève (éclair) ou tenue (feu, fusée) */
System.prototype.flash=function(p,hex,i,dist,life){let s=null,bas=1e9;for(const k of this.L){if(k.tenu)continue;const v=k.t>=k.life?0:k.l.intensity;if(v<bas){bas=v;s=k;}}if(!s||bas>i)return null;
  s.l.position.set(p[0],p[1],p[2]);s.l.color.copy(col(hex));s.l.distance=dist;s.i0=i;s.t=0;s.life=life;s.l.intensity=i;return s;};
System.prototype.tenir=function(hex,dist){for(const k of this.L)if(!k.tenu&&k.t>=k.life){k.tenu=true;k.l.color.copy(col(hex));k.l.distance=dist;k.l.intensity=0;return k;}return null;};
System.prototype.lacher=function(k){if(k){k.tenu=false;k.t=k.life=0;k.l.intensity=0;}};
/* zone marquée au sol, posée sur le relief : disque, ou secteur avec o.cap (direction, radians, 0 = +z) et o.ouverture (angle total).
   o.r rayon, o.r0 rayon intérieur, o.hex couleur, o.op opacité du fond, o.vie durée (0 = jusqu'à stop()) ; rend {stop()} */
System.prototype.zone=function(p,o){o=o||{};const S=this,r=o.r||5,r0=o.r0||0,ouv=o.ouverture==null?Math.PI*2:o.ouverture,cap=o.cap||0,plein=ouv>=Math.PI*2-1e-3,na=Math.max(8,Math.round(72*ouv/6.283)),nr=Math.max(1,Math.ceil((r-r0)/3));
  const y=(x,z)=>(S.sol?S.sol(x,z):p[1])+0.07,P=[],I=[],B=[];
  for(let a=0;a<=na;a++){const t=cap-ouv/2+ouv*a/na,sx=Math.sin(t),cz=Math.cos(t);for(let k=0;k<=nr;k++){const d=r0+(r-r0)*k/nr,x=p[0]+sx*d,z=p[2]+cz*d;P.push(x,y(x,z),z);}
    B.push(p[0]+sx*r,y(p[0]+sx*r,p[2]+cz*r)+0.03,p[2]+cz*r);}
  for(let a=0;a<na;a++)for(let k=0;k<nr;k++){const q=a*(nr+1)+k;I.push(q,q+1,q+nr+1,q+1,q+nr+2,q+nr+1);}
  if(!plein){const c=[p[0],y(p[0],p[2])+0.03,p[2]];if(r0<0.01){B.unshift(c[0],c[1],c[2]);B.push(c[0],c[1],c[2]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const c=col(o.hex==null?0xc8452f:o.hex),op=o.op==null?0.12:o.op;
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(B,3));const l=new T.Line(lg,new T.LineBasicMaterial({color:c,transparent:true,opacity:0.95,depthWrite:false}));
  const G=new T.Group();G.add(m,l);G.userData.fx=true;G.userData.soft=true;m.renderOrder=3;l.renderOrder=4;m.frustumCulled=l.frustumCulled=false;this.scene.add(G);
  const k={m:G,age:0,life:o.vie||1e9,zone:[[m.material,op],[l.material,0.95]],grow:0.2};this.marks.push(k);return {stop(){k.life=0;}};};
/* anneau de rayon d'effet */
System.prototype.ring=function(p,r,hex,life){return this.zone(p,{r,hex,vie:life||3,op:0.1});};
System.prototype.scorch=function(p,r,life){const m=decal(this,p,r*1.5,0,0x14110f,0.78);m.material.uniforms.uU.value=Math.random();this.marks.push({m,age:0,life:life||6,o:0.78,grow:0,dec:true});};
System.prototype.onde=function(p,r,life){const m=decal(this,p,r,1,0xe8e2d4,0.55);this.marks.push({m,age:0,life:life||0.4,o:0.55,grow:life||0.4,dec:true,onde:true});};
/* traçante : trait lumineux de a vers b ; rend la durée du vol */
System.prototype.tracer=function(a,b,speed,enemy){const A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),d=B.clone().sub(A),L=d.length()||1e-3;d.multiplyScalar(1/L);const v=speed||140;
  if(enemy==='dark'){const m=new T.Mesh(this.trGeo,this.trMatD);m.userData.fx=true;m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d);m.position.copy(A);this.scene.add(m);this.tr.push({m,obj:m,A,d,L,s:0,v});}
  else this.tr.push({m:FAUX,A,d,L,s:0,v,c:enemy?[1,0.16,0.07]:[1,0.8,0.42]});return L/v;};

/* ---------- tir ---------- */
/* départ de coup : p bouche de l'arme, d direction (vecteur unité), o.t taille (1 fusil, 1,6 mitrailleuse, 3 canon) */
System.prototype.tir=function(p,d,o){o=o||{};const t=o.t||1,x=p[0],y=p[1],z=p[2];
  if(!o.silencieux){this.fire.add({p:[x+d[0]*0.1*t,y+d[1]*0.1*t,z+d[2]*0.1*t],size:0.1*t,grow:0.34*t,life:0.055,alpha:1,fin:0.004,kind:1,c:lin(0xffe3a6),drag:0,wind:0,spin:0});
    this.fire.add({p:[x+d[0]*0.22*t,y+d[1]*0.22*t,z+d[2]*0.22*t],v:[d[0]*4,d[1]*4,d[2]*4],size:0.055*t,life:0.05,alpha:1,fin:0.004,kind:2,trait:1.2,c:lin(0xffc46a),drag:0,wind:0});
    if(o.lumiere)this.flash([x,y+0.2,z],0xffd9a0,1.4*t,8*t,0.07);}
  const n=o.silencieux?1:(Math.random()<0.6?2:1);for(let i=0;i<n;i++)this.soft.add({p:[x+d[0]*0.15,y+d[1]*0.15,z+d[2]*0.15],v:[d[0]*rnd(0.8,2.2)+rnd(-0.3,0.3),d[1]*rnd(0.8,2.2)+rnd(0.1,0.5),d[2]*rnd(0.8,2.2)+rnd(-0.3,0.3)],size:0.07*t,grow:0.26*t,life:rnd(0.7,1.3),alpha:0.3,fin:0.03,c:lin(0xb9bcbd),drag:2.4,rise:0.35});};
/* impact de projectile : o.dur pierre, mur, tôle ; o.eau surface d'eau ; sinon terre */
System.prototype.impact=function(p,o){o=o||{};const x=p[0],y=p[1],z=p[2],t=o.t||1;
  if(o.eau){this.eclaboussure(p,0.35*t);return;}
  if(o.bois){for(let i=0;i<3;i++)this.soft.add({p:[x,y,z],v:[rnd(-1,1),rnd(0.2,1.2),rnd(-1,1)],size:0.07*t,grow:0.35*t,life:rnd(0.7,1.2),alpha:0.5,fin:0.02,c:lin(0xcdb78f),drag:2.2,wind:0.5});this.debris([x,y,z],3,2.6,0.035*t,[0.5,0.36,0.2]);return;}
  if(o.dur){for(let i=0;i<4;i++){const a=rnd(0,6.283),e=rnd(0.3,1.3),s=rnd(3,8);this.fire.add({p:[x,y,z],v:[Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s],size:0.022*t,life:rnd(0.14,0.32),alpha:1,fin:0.004,kind:2,trait:0.05,g:1,drag:0.6,wind:0,c:lin(0xffc76b)});}
    this.fire.add({p:[x,y,z],size:0.12*t,grow:0.25,life:0.05,alpha:0.9,fin:0.004,kind:3,c:lin(0xffe0a0),drag:0,wind:0});
    for(let i=0;i<3;i++)this.soft.add({p:[x,y,z],v:[rnd(-1.2,1.2),rnd(0.4,1.6),rnd(-1.2,1.2)],size:0.1*t,grow:0.5*t,life:rnd(0.9,1.5),alpha:0.5,fin:0.02,c:lin(0xb9b4a6),drag:2,wind:0.5});this.debris([x,y,z],2,2.4,0.04*t,[0.3,0.28,0.25]);
    if(Math.random()<0.18){const a=rnd(0,6.283);this.tracer([x,y,z],[x+Math.cos(a)*18,y+rnd(6,16),z+Math.sin(a)*18],90,o.ennemi);}}
  else{const c=o.c||lin(Math.random()<0.5?0x8d7a5c:0x7d6a4e);
    for(let i=0;i<4;i++)this.soft.add({p:[x,y+0.05,z],v:[rnd(-1,1),rnd(2,4.4),rnd(-1,1)],size:0.09*t,grow:0.5*t,life:rnd(0.9,1.5),alpha:0.72,fin:0.02,c,drag:1.6,g:0.35,wind:0.5,floor:y+0.05});
    for(let i=0;i<3;i++)this.soft.add({p:[x,y+0.05,z],v:[rnd(-1.6,1.6),rnd(3,6),rnd(-1.6,1.6)],size:0.035*t,life:rnd(0.5,0.8),alpha:0.9,fin:0.01,c:[c[0]*0.6,c[1]*0.6,c[2]*0.6],drag:0.3,g:1,wind:0.1,kind:1,trait:0.05,floor:y+0.03});}};
/* ---------- eau ---------- */
System.prototype.eclaboussure=function(p,s){const x=p[0],y=p[1],z=p[2],w=lin(0xe9f1f4);
  for(let i=0;i<Math.round(10*s+4);i++){const a=rnd(0,6.283),e=rnd(1.0,1.5),sp=rnd(4,8)*Math.sqrt(s);this.soft.add({p:[x,y+0.05,z],v:[Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp],size:0.12*s+0.05,grow:0.25*s,life:rnd(0.7,1.3),alpha:0.85,fin:0.02,c:w,drag:0.4,g:1,wind:0.15,kind:1,trait:0.06,floor:y});}
  for(let i=0;i<Math.round(9*s+3);i++){const a=i/9*6.283+rnd(-0.3,0.3),sp=rnd(1.5,3.5)*s+0.5;this.soft.add({p:[x,y+0.08,z],v:[Math.cos(a)*sp,rnd(0.3,1),Math.sin(a)*sp],size:0.2*s+0.06,grow:0.6*s+0.1,life:rnd(1,1.8),alpha:0.4,fin:0.05,c:w,drag:2.2,wind:0.5,floor:y+0.05,flat:0.6});}
  this.onde([x,y,z],1.6*s+0.4,0.7);};
/* ---------- explosion ---------- */
/* s = taille (0,6 grenade, 1 roquette, 1,5 mortier, 2,2 obus, 3,6 charge lourde) ; o.type : 'vehicule', 'eau', 'air' ; o.long : fumée durable */
System.prototype.explosion=function(p,s,o){o=o||{};const x=p[0],y=p[1],z=p[2],eau=o.type==='eau',veh=o.type==='vehicule',air=o.type==='air',long_=o.long?2.2:1,rs=Math.sqrt(s);
  const dark=lin(0x2c2a27),mid=lin(0x5b5752),dirt=o.terre||lin(0x6f5c42),pous=o.poussiere||lin(0xa39274);
  const dirA=(e0,e1)=>{const a=rnd(0,6.283),e=rnd(e0,e1);return [Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)];};
  this.fire.add({p:[x,y+1.1*s,z],size:1.5*s,grow:4.2*s,life:0.1,alpha:1,fin:0.006,kind:1,bas:1,rot:0,c:lin(0xfff0c8),drag:0,wind:0,spin:0});
  this.fire.add({p:[x,y+1.6*s,z],size:2.6*s,grow:3.4*s,life:0.2,alpha:0.4,fin:0.01,kind:3,bas:1,rot:0,spin:0,c:lin(0xffb561),drag:0,wind:0});
  this.flash([x,y+1.3*s,z],0xffc477,(eau?3:7)*s,34*rs*s,0.34);
  if(!eau){
    for(let i=0;i<Math.round(10*s);i++){const d=dirA(0.15,1.5),sp=rnd(2.5,6.5)*s;this.fire.add({p:[x,y+0.4*s,z],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.85*s,grow:2.2*s,life:rnd(0.3,0.6)*(veh?1.5:1),alpha:1,fin:0.02,kind:0,c:lin(0xffb347),drag:3.2,rise:2.6,wind:0});}
    for(let i=0;i<Math.round(20*s);i++){const col_=i%3===0,d=dirA(col_?1.0:0.2,1.5),sp=rnd(1.6,4.8)*s*(col_?1.5:1),k=rnd(0.55,1.25);this.soft.add({p:[x+rnd(-0.3,0.3)*s,y+0.45*s,z+rnd(-0.3,0.3)*s],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.6*s*k,grow:0.85*s*k,life:rnd(2.6,5)*long_,alpha:rnd(0.55,0.8),fin:0.1,c:Math.random()<(veh?0.9:0.55)?dark:mid,c2:mid,heat:1,hd:rnd(2,3.4),drag:1.7,rise:(col_?2.2:1.1)+0.5*s,wind:0.8,turb:0.5});}
    for(let i=0;i<Math.round(13*s);i++){const d=dirA(0.2,1.45),sp=rnd(7,17)*rs;this.fire.add({p:[x,y+0.3,z],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.045*s,life:rnd(0.4,1.0),alpha:1,fin:0.004,kind:2,trait:0.05,g:1,drag:0.5,wind:0,c:lin(Math.random()<0.5?0xffb04a:0xffd98a)});}}
  if(eau){const w=lin(0xeef4f6);
    for(let i=0;i<Math.round(18*s);i++){const d=dirA(1.15,1.52),sp=rnd(9,17)*rs;this.soft.add({p:[x,y+0.1,z],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.5*s,grow:0.8*s,life:rnd(1.5,2.4),alpha:0.85,fin:0.03,c:w,drag:0.5,g:1,wind:0.2,floor:y+0.05});}
    for(let i=0;i<Math.round(16*rs);i++){const a=i/16*6.283+rnd(-0.2,0.2),sp=rnd(4,8)*s;this.soft.add({p:[x,y+0.25,z],v:[Math.cos(a)*sp,rnd(0.4,1.4),Math.sin(a)*sp],size:0.5*s,grow:0.9*s,life:rnd(1.6,2.8),alpha:0.42,fin:0.05,c:w,drag:2.2,wind:0.6,floor:y+0.15,flat:0.6});}
    this.onde([x,y,z],6*s,0.9);}
  else if(o.dirt!==false&&!air){
    for(let i=0;i<Math.round(16*s);i++){const d=dirA(0.9,1.5),sp=rnd(5.5,10)*rs;this.soft.add({p:[x,y+0.1,z],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.2*s,grow:0.25*s,life:rnd(1.1,1.9),alpha:0.92,fin:0.03,c:dirt,drag:0.45,g:1,wind:0.15,kind:1,trait:0.09,floor:0.08,sol:true});}
    for(let i=0;i<Math.round(8*s);i++){const d=dirA(0.8,1.4),sp=rnd(3,6)*rs;this.soft.add({p:[x,y+0.2,z],v:[d[0]*sp,d[1]*sp,d[2]*sp],size:0.4*s,grow:0.7*s,life:rnd(1.5,2.4),alpha:0.6,fin:0.05,c:pous,drag:1.1,g:0.4,wind:0.5,floor:0.15,sol:true});}
    for(let i=0;i<Math.round(18*rs);i++){const a=i/18*6.283+rnd(-0.2,0.2),sp=rnd(4.5,8)*s;this.soft.add({p:[x,y+0.25,z],v:[Math.cos(a)*sp,0.4,Math.sin(a)*sp],size:0.5*s,grow:0.85*s,life:rnd(1.6,2.8),alpha:0.46,fin:0.05,c:pous,drag:2.4,wind:0.6,floor:0.22,sol:true,flat:0.65});}}
  if(!eau&&!air){this.debris(p,Math.round(10*s),6.5*rs,0.07*s,veh?[0.05,0.05,0.05]:[0.07,0.055,0.04]);this.scorch(p,0.95*s,o.long?14:8);this.onde(p,7.5*s,0.38);
    const e=this.emit((o.long?11:5)*Math.min(s,2),4,()=>this.soft.add({p:[x+rnd(-0.4,0.4)*s,y+0.15,z+rnd(-0.4,0.4)*s],v:[rnd(-0.3,0.3),rnd(0.5,1.2),rnd(-0.3,0.3)],size:0.25*s,grow:0.55*s,life:rnd(2.5,4.5),alpha:0.3,fin:0.4,c:mid,drag:0.9,rise:0.7,turb:0.4}));e.fumerolle=true;}
  if(o.radius)this.ring(p,o.radius,o.ringColor||0xc8452f,o.ringLife||3.2);};
/* grenade assourdissante : éclair blanc, gerbe d'étincelles, peu de fumée */
System.prototype.eclair=function(p){const x=p[0],y=p[1],z=p[2];this.fire.add({p:[x,y+1.2,z],size:2.2,grow:7,life:0.12,alpha:1,fin:0.004,kind:1,bas:1,rot:0,c:[1,1,1],drag:0,wind:0,spin:0});this.fire.add({p:[x,y+2,z],size:4,grow:4,life:0.28,alpha:0.5,fin:0.01,kind:3,bas:1,rot:0,spin:0,c:[1,1,1],drag:0,wind:0});
  this.flash([x,y+1,z],0xffffff,9,40,0.3);for(let i=0;i<26;i++){const a=rnd(0,6.283),e=rnd(0.1,1.4),s=rnd(5,13);this.fire.add({p:[x,y+0.2,z],v:[Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s],size:0.03,life:rnd(0.3,0.7),alpha:1,fin:0.004,kind:2,trait:0.05,g:0.8,drag:0.7,wind:0,c:[1,0.95,0.85]});}
  for(let i=0;i<5;i++)this.soft.add({p:[x,y+0.2,z],v:[rnd(-1,1),rnd(0.5,1.6),rnd(-1,1)],size:0.25,grow:0.6,life:rnd(1.5,2.5),alpha:0.4,fin:0.05,c:lin(0xd9dadb),drag:1.5,rise:0.5});};
/* ---------- feu ---------- */
/* foyer entretenu : o.t taille (1 feu de camp, 2,2 véhicule, 4 bâtiment), o.fumee, o.duree ; rend {stop(), p} */
System.prototype.feu=function(p,o){o=o||{};const t=o.t||1,S=this,pos=p.slice(),noir=lin(t<1.6?0x4a4845:0x191817),gris=lin(t<1.6?0x8a8884:0x4a4744),h={p:pos,actif:true,I:1};
  const lum=o.lumiere===false?null:this.tenir(0xff8a3c,13*t+6);
  const e1=this.emit(o.duree||1e9,9*t+4,()=>{const a=rnd(0,6.283),r=rnd(0,0.4)*t;S.fire.add({p:[pos[0]+Math.cos(a)*r,pos[1]+0.15*t,pos[2]+Math.sin(a)*r],v:[rnd(-0.3,0.3),rnd(1.1,2.5)*Math.sqrt(t),rnd(-0.3,0.3)],size:rnd(0.2,0.4)*t,grow:0.2*t,flat:1.9,rot:rnd(-0.3,0.3),spin:rnd(-0.6,0.6),life:rnd(0.42,0.82),alpha:0.5*h.I,fin:0.06,kind:0,c:lin(0xffa53d),drag:1.4,rise:2.2,wind:0.45});});
  const e2=this.emit(o.duree||1e9,2.5*t+1,()=>S.fire.add({p:[pos[0]+rnd(-0.3,0.3)*t,pos[1]+0.5*t,pos[2]+rnd(-0.3,0.3)*t],v:[rnd(-0.6,0.6),rnd(2,4.5),rnd(-0.6,0.6)],size:0.02*Math.sqrt(t)+0.008,life:rnd(0.9,2.2),alpha:0.95,fin:0.02,kind:2,trait:0.035,drag:0.7,rise:1.6,wind:1,turb:1.6,c:lin(0xff9a3a)}));
  const e3=o.fumee===false?null:this.emit(o.duree||1e9,3.6*t+1.4,()=>S.soft.add({p:[pos[0]+rnd(-0.25,0.25)*t,pos[1]+0.9*t,pos[2]+rnd(-0.25,0.25)*t],v:[rnd(-0.3,0.3),rnd(1.4,2.4)*Math.sqrt(t),rnd(-0.3,0.3)],size:0.42*t,grow:0.72*t,life:rnd(5,8.5),alpha:0.52*h.I,fin:0.5,c:noir,c2:gris,heat:0.5,hd:1.4,drag:0.55,rise:rnd(1.5,2.4),wind:1,turb:0.5}));
  const ob={maj(dt,tt){if(!h.actif){S.lacher(lum);return false;}
      const f=0.72+0.2*Math.sin(tt*11.3)+0.14*Math.sin(tt*23.7+1.3);S.fire.push(pos[0],pos[1]+0.7*t,pos[2],1.3*t,1,0,0.3,1,0.5,0.14,0.13*f*h.I,0,1,3,0,0,0,0);
      if(lum){lum.l.position.set(pos[0],pos[1]+1.1*t,pos[2]);lum.l.intensity=(1.1+0.5*t)*f*h.I;}return true;}};
  this.obj.push(ob);h.stop=()=>{h.actif=false;e1.stop=e2.stop=true;if(e3)e3.stop=true;};return h;};
/* ---------- fumées ---------- */
/* fumigène : o.couleur (blanc par défaut), o.duree en secondes, o.debit ; rend {stop()} */
System.prototype.fumigene=function(p,o){o=o||{};const S=this,x=p[0],y=p[1],z=p[2],c0=lin(o.couleur==null?0xd2d4d1:o.couleur),dur=o.duree||30,t=o.t||1;
  const c=()=>{const k=rnd(0.9,1.08);return [c0[0]*k,c0[1]*k,c0[2]*k];};
  this.fire.add({p:[x,y+0.25,z],size:0.4,grow:1.2,life:0.2,alpha:0.7,fin:0.02,kind:3,c:lin(0xfff0cf),drag:0,wind:0});
  this.emit(1.6,26,()=>{const a=rnd(0,6.283);S.soft.add({p:[x,y+0.15,z],v:[Math.cos(a)*rnd(1,3.2),rnd(0.8,2.6),Math.sin(a)*rnd(1,3.2)],size:0.16*t,grow:0.5*t,life:rnd(2,3.5),alpha:0.5,fin:0.05,c:c(),drag:2.4,rise:0.4,wind:0.5});});
  if(o.lourd)return this.emit(dur,o.debit||9,()=>S.soft.add({p:[x+rnd(-0.5,0.5),y+0.3,z+rnd(-0.5,0.5)],v:[rnd(-1.2,1.2),rnd(0.1,0.5),rnd(-1.2,1.2)],size:0.55*t,grow:1.05*t,life:rnd(13,18),alpha:0.5,fin:0.6,c:c(),drag:0.8,rise:0,turb:1.1,floor:0.3,sol:true,flat:0.55}));
  return this.emit(dur,o.debit||9,()=>S.soft.add({p:[x+rnd(-0.4,0.4),y+0.35,z+rnd(-0.4,0.4)],v:[rnd(-0.6,0.6),rnd(0.6,1.4),rnd(-0.6,0.6)],size:0.5*t,grow:0.85*t,life:rnd(11,15),alpha:0.62,fin:0.5,c:c(),drag:0.9,rise:rnd(0.05,0.3),turb:0.6,floor:y+0.4}));};
/* bouffée de poussière : roues, pas, chute ; o.v direction, o.c couleur */
System.prototype.poussiere=function(p,o){o=o||{};const t=o.t||1,v=o.v||[0,0,0],c=o.c||lin(0xa89878),n=o.n||3;
  for(let i=0;i<n;i++)this.soft.add({p:[p[0]+rnd(-0.3,0.3)*t,p[1]+0.15,p[2]+rnd(-0.3,0.3)*t],v:[v[0]+rnd(-0.6,0.6),rnd(0.4,1.3),v[2]+rnd(-0.6,0.6)],size:0.3*t,grow:0.75*t,life:rnd(1.8,3.2),alpha:0.36,fin:0.12,c,drag:1.5,rise:0.4,wind:0.6,floor:0.15,sol:true,flat:0.7});};
/* souffle de rotor : couronne de poussière chassée vers l'extérieur ; rend {stop(), p} */
System.prototype.souffle=function(p,r,o){o=o||{};const S=this,pos=p.slice(),c=o.c||lin(0xa89878);
  const e=this.emit(o.duree||1e9,o.debit||34,()=>{const a=rnd(0,6.283),d=rnd(0.35,1)*r,sp=rnd(5,10);S.soft.add({p:[pos[0]+Math.cos(a)*d,pos[1]+0.25,pos[2]+Math.sin(a)*d],v:[Math.cos(a)*sp,rnd(0.2,1.6),Math.sin(a)*sp],size:0.5,grow:1.25,life:rnd(1.6,3),alpha:0.34,fin:0.15,c,drag:1.3,rise:0.5,wind:0.4,floor:0.2,sol:true,flat:0.6});});
  return {p:pos,stop(){e.stop=true;}};};
/* ---------- fusées ---------- */
/* fusée éclairante (blanche, sous parachute, éclaire le terrain) ou de signalisation (o.couleur) ; rend {stop()} */
System.prototype.fusee=function(p,o){o=o||{};const S=this,ecl=o.couleur==null,hex=ecl?0xfff4dc:o.couleur,c=lin(hex),H=o.hauteur||(ecl?85:55),dur=o.duree||(ecl?26:7),h={actif:true};
  const pos=[p[0],p[1]+1,p[2]];let t=0,lum=null;const tm=1.9,v0=2*H/tm;
  const ob={maj(dt){if(!h.actif){S.lacher(lum);return false;}t+=dt;
      if(t<tm){pos[1]+=v0*(1-t/tm)*dt;pos[0]+=S.wind.x*0.3*dt;pos[2]+=S.wind.z*0.3*dt;if(Math.random()<dt*40)S.soft.add({p:pos.slice(),v:[rnd(-0.2,0.2),rnd(-0.5,0.2),rnd(-0.2,0.2)],size:0.14,grow:0.5,life:rnd(1.4,2.4),alpha:0.4,fin:0.03,c:lin(0xcfd1d0),drag:1,rise:0.1,wind:0.7});
        S.fire.push(pos[0],pos[1],pos[2],0.5,1,0,0.2,c[0],c[1],c[2],0.9,0,1,3,0,0,0,0);return true;}
      if(!lum)lum=S.tenir(hex,ecl?330:90);
      const u=(t-tm)/dur;if(u>=1){S.lacher(lum);h.actif=false;return false;}
      pos[1]-=(ecl?2.4:6)*dt;pos[0]+=S.wind.x*0.8*dt;pos[2]+=S.wind.z*0.8*dt;
      const f=(0.82+0.12*Math.sin(t*31)+0.08*Math.sin(t*57+2))*(u>0.85?(1-u)/0.15:1);
      S.fire.push(pos[0],pos[1],pos[2],ecl?2.4:1.3,1,t*0.7,0.6,c[0],c[1],c[2],f,0,1,1,0,0,0,0);S.fire.push(pos[0],pos[1],pos[2],ecl?10:4.5,1,0,0.4,c[0],c[1],c[2],0.4*f,0,1,3,0,0,0,0);
      if(lum){lum.l.position.set(pos[0],pos[1],pos[2]);lum.l.intensity=(ecl?2.6:1.2)*f;}
      if(Math.random()<dt*9)S.soft.add({p:[pos[0],pos[1]+0.4,pos[2]],v:[rnd(-0.2,0.2),rnd(0.3,0.9),rnd(-0.2,0.2)],size:0.3,grow:0.8,life:rnd(3,5),alpha:0.3,fin:0.2,c:lin(0xd6d7d5),heat:0.4,drag:0.8,rise:0.6,wind:1});
      if(Math.random()<dt*14)S.fire.add({p:pos.slice(),v:[rnd(-1,1),rnd(-3,-0.5),rnd(-1,1)],size:0.03,life:rnd(0.4,0.9),alpha:1,fin:0.01,kind:2,trait:0.05,g:0.5,drag:0.6,wind:0.5,c});
      return true;}};
  this.obj.push(ob);h.stop=()=>{h.actif=false;};h.p=pos;return h;};
/* ---------- roquette ---------- */
/* départ de lance-roquettes : éclair à la bouche, souffle arrière (flamme, fumée chassée, poussière levée) ; d = direction du tir */
System.prototype.depart=function(p,d,o){o=o||{};const S=this,x=p[0],y=p[1],z=p[2],r=o.arriere||[x-d[0]*0.9,y-d[1]*0.9,z-d[2]*0.9],gr=()=>lin(Math.random()<0.5?0xcfd1ce:0xb8bab7);
  this.fire.add({p:[x,y,z],size:0.3,grow:2.2,life:0.11,alpha:1,fin:0.004,kind:1,c:lin(0xffdf96),drag:0,wind:0});this.flash([x,y+0.3,z],0xffc477,2.4,14,0.14);
  for(let i=0;i<7;i++){const sp=rnd(18,34);this.fire.add({p:r.slice(),v:[-d[0]*sp+rnd(-2,2),rnd(-1,2),-d[2]*sp+rnd(-2,2)],size:0.26,grow:1.1,life:rnd(0.08,0.17),alpha:0.95,fin:0.005,kind:0,c:lin(0xffb14a),drag:2,wind:0});}
  for(let i=0;i<18;i++){const sp=rnd(12,30),a=rnd(-0.38,0.38),c=Math.cos(a),s=Math.sin(a),dx=-(d[0]*c-d[2]*s),dz=-(d[0]*s+d[2]*c);this.soft.add({p:r.slice(),v:[dx*sp,rnd(-0.05,0.18)*sp,dz*sp],size:0.32,grow:1.3,life:rnd(1.4,2.6),alpha:0.5,fin:0.03,c:gr(),drag:3,rise:1.2,wind:0.3});}
  for(let i=0;i<9;i++){const k=rnd(2,7);this.soft.add({p:[r[0]-d[0]*k,r[1]-1.1,r[2]-d[2]*k],v:[-d[0]*rnd(1,5),rnd(0.5,1.4),-d[2]*rnd(1,5)],size:0.42,grow:0.9,life:rnd(1.8,3),alpha:0.4,fin:0.12,c:o.poussiere||lin(0xa89878),drag:1.5,rise:0.5,wind:0.5,floor:0.2,sol:true,flat:0.7});}};
/* roquette en vol de a vers b : tuyère lumineuse, traînée de fumée ; à l'arrivée o.fin(b) ou une explosion de taille o.s ; rend la durée du vol */
System.prototype.roquette=function(a,b,o){o=o||{};const S=this,v=o.v||95,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3,d=[dx/L,dy/L,dz/L];let s=0,acc=0;
  this.obj.push({maj(dt){s+=v*dt;if(s>=L){if(o.fin)o.fin(b);else S.explosion(b,o.s||1,o.exp);return false;}
      const x=a[0]+d[0]*s,y=a[1]+d[1]*s,z=a[2]+d[2]*s;S.fire.push(x,y,z,0.5,1,0,0.3,1,0.72,0.34,0.9,0,1,3,0,0,0,0);S.fire.push(x-d[0]*0.7,y-d[1]*0.7,z-d[2]*0.7,0.09,7,0,0.4,1,0.6,0.2,1,0,1,2,2,d[0],d[1],d[2]);
      acc+=v*dt;while(acc>1.6){acc-=1.6;const k=s-Math.random()*1.6;S.soft.add({p:[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k],v:[rnd(-0.3,0.3),rnd(0,0.4),rnd(-0.3,0.3)],size:0.16,grow:0.55,life:rnd(1.6,2.8),alpha:0.46,fin:0.03,c:lin(0xc9cbc8),heat:0.6,hd:5,drag:1,rise:0.15,wind:0.6,turb:0.15});}
      return true;}});return L/v;};
/* ---------- charges dirigées, canon, incendiaire ---------- */
/* mine à effet dirigé : gerbe d'éclats en éventail vers d (o.ouverture en radians, o.portee en mètres), poussière levée le long des trajectoires */
System.prototype.mine=function(p,d,o){o=o||{};const S=this,x=p[0],y=p[1],z=p[2],ouv=o.ouverture||1.05,R=o.portee||50,a0=Math.atan2(d[0],d[2]);
  this.fire.add({p:[x,y+0.4,z],size:0.9,grow:3,life:0.09,alpha:1,fin:0.005,kind:1,bas:1,rot:0,spin:0,c:lin(0xfff0c8),drag:0,wind:0});this.flash([x,y+0.8,z],0xffc477,4,26,0.25);
  for(let i=0;i<46;i++){const a=a0+rnd(-ouv/2,ouv/2),sp=rnd(70,130),e=rnd(-0.02,0.1);this.fire.add({p:[x,y+0.35,z],v:[Math.sin(a)*sp,Math.sin(e)*sp,Math.cos(a)*sp],size:0.03,life:R/sp*rnd(0.7,1.05),alpha:1,fin:0.004,kind:2,trait:0.03,drag:0.2,g:0.25,wind:0,c:lin(0xffd08a)});}
  for(let i=0;i<34;i++){const a=a0+rnd(-ouv/2,ouv/2),l=rnd(3,R),px=x+Math.sin(a)*l,pz=z+Math.cos(a)*l;this.after(l/110,()=>S.soft.add({p:[px,0.15,pz],v:[Math.sin(a)*rnd(2,6),rnd(0.8,2.2),Math.cos(a)*rnd(2,6)],size:0.28,grow:0.75,life:rnd(1.6,2.8),alpha:0.42,fin:0.06,c:o.poussiere||lin(0xa39274),drag:1.6,rise:0.4,wind:0.5,floor:0.15,sol:true,flat:0.7}));}
  for(let i=0;i<12;i++){const a=rnd(0,6.283),sp=rnd(1,4);this.soft.add({p:[x,y+0.3,z],v:[Math.sin(a)*sp-d[0]*3,rnd(0.6,2.4),Math.cos(a)*sp-d[2]*3],size:0.4,grow:0.8,life:rnd(2.4,4),alpha:0.7,fin:0.06,c:lin(Math.random()<0.6?0x2c2a27:0x5b5752),heat:0.8,hd:3,drag:1.6,rise:1,wind:0.8});}
  this.debris(p,8,5,0.05);this.scorch(p,0.7,8);};
/* départ d'un canon de gros calibre : p bouche, d direction ; flamme, jets latéraux du frein de bouche, couronne de poussière au sol */
System.prototype.canon=function(p,d,o){o=o||{};const S=this,t=o.t||1,x=p[0],y=p[1],z=p[2],lx=d[2],lz=-d[0],gs=this.sol?this.sol(x,z):y-2,gr=()=>lin(Math.random()<0.5?0xcfd1ce:0xa8aaa7);
  this.fire.add({p:[x+d[0]*0.8,y,z+d[2]*0.8],size:1.1*t,grow:3.2*t,life:0.1,alpha:1,fin:0.005,kind:1,c:lin(0xfff0c8),drag:0,wind:0,spin:0});this.flash([x+d[0]*2,y+0.5,z+d[2]*2],0xffc477,5*t,30*t,0.22);
  for(let i=0;i<10;i++){const sp=rnd(14,34);this.fire.add({p:[x,y,z],v:[d[0]*sp+rnd(-2,2),d[1]*sp+rnd(-1,2),d[2]*sp+rnd(-2,2)],size:0.5*t,grow:1.6*t,life:rnd(0.1,0.22),alpha:0.95,fin:0.006,kind:0,c:lin(0xffb347),drag:3,wind:0});}
  for(const q of [-1,1])for(let i=0;i<5;i++){const sp=rnd(8,18);this.fire.add({p:[x,y,z],v:[lx*q*sp,rnd(-0.5,1.5),lz*q*sp],size:0.3*t,grow:1.1*t,life:rnd(0.08,0.16),alpha:0.9,fin:0.006,kind:0,c:lin(0xffb347),drag:3,wind:0});}
  for(let i=0;i<16;i++){const sp=rnd(6,22),q=rnd(-0.35,0.35);this.soft.add({p:[x,y,z],v:[d[0]*sp+lx*q*sp,rnd(-0.5,2),d[2]*sp+lz*q*sp],size:0.5*t,grow:1.5*t,life:rnd(2.2,4),alpha:0.5,fin:0.05,c:gr(),heat:0.6,hd:5,drag:2.4,rise:0.9,wind:0.6});}
  if(y-gs<4){for(let i=0;i<26;i++){const a=i/26*6.283+rnd(-0.15,0.15),sp=rnd(4,10)*t,bx=x+d[0]*1.5,bz=z+d[2]*1.5;this.soft.add({p:[bx+Math.sin(a)*1.2,0.25,bz+Math.cos(a)*1.2],v:[Math.sin(a)*sp,rnd(0.4,1.6),Math.cos(a)*sp],size:0.5*t,grow:1.1*t,life:rnd(2,3.6),alpha:0.4,fin:0.08,c:o.poussiere||lin(0xa89878),drag:2,rise:0.5,wind:0.5,floor:0.2,sol:true,flat:0.65});}}};
/* grenade incendiaire : gerbe de fragments blancs qui retombent en laissant leur fumée, puis foyer et fumée blanche épaisse */
System.prototype.incendiaire=function(p,o){o=o||{};const S=this,x=p[0],y=p[1],z=p[2],bl=lin(0xeef0ee),h={};
  this.fire.add({p:[x,y+0.5,z],size:1.2,grow:3.5,life:0.12,alpha:1,fin:0.005,kind:1,bas:1,rot:0,spin:0,c:[1,1,0.95],drag:0,wind:0});this.flash([x,y+1,z],0xfff2d8,5,26,0.3);
  for(let i=0;i<26;i++){const a=rnd(0,6.283),e=rnd(0.35,1.35),sp=rnd(6,13),v=[Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp];
    this.fire.add({p:[x,y+0.3,z],v,size:0.07,life:rnd(1.1,1.9),alpha:1,fin:0.01,kind:2,trait:0.04,g:1,drag:0.35,wind:0.1,floor:0.1,sol:true,c:[1,0.97,0.86]});
    for(let k=1;k<=5;k++)this.after(k*0.09,()=>{const tt=k*0.09;S.soft.add({p:[x+v[0]*tt*0.85,y+0.3+v[1]*tt*0.85-4.9*tt*tt,z+v[2]*tt*0.85],v:[v[0]*0.15,0.3,v[2]*0.15],size:0.14,grow:0.5,life:rnd(2.5,4),alpha:0.5,fin:0.04,c:bl,drag:1.2,rise:0.4,wind:0.7});});}
  this.scorch(p,0.8,14);const f=this.feu([x,y,z],{t:o.t||0.9,duree:o.duree||14,fumee:false});
  const e=this.emit(o.duree||14,7,()=>S.soft.add({p:[x+rnd(-0.6,0.6),y+0.4,z+rnd(-0.6,0.6)],v:[rnd(-0.4,0.4),rnd(1,2),rnd(-0.4,0.4)],size:0.4,grow:0.95,life:rnd(6,9),alpha:0.6,fin:0.3,c:bl,heat:0.4,hd:2,drag:0.8,rise:rnd(0.6,1.2),wind:1,turb:0.5}));
  this.after(o.duree||14,()=>f.stop());h.stop=()=>{f.stop();e.stop=true;};return h;};
/* lampe : cône de lumière de a vers b. Blanche et visible, ou infrarouge (o.ir : visible en vision nocturne seulement) ; rend {set(a,b), stop()} */
System.prototype.lampe=function(a,b,o){o=o||{};const S=this,h={a:a.slice(),b:b.slice(),actif:true},c=o.ir?[0.9,1,0.9]:lin(o.couleur||0xfff4dc),lum=o.ir||o.lumiere===false?null:this.tenir(o.couleur||0xfff4dc,o.portee||16);
  this.obj.push({maj(){if(!h.actif){S.lacher(lum);return false;}const P=o.ir?S.ir:S.fire,A=h.a,B=h.b,dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],L=Math.hypot(dx,dy,dz)||1e-3,ev=o.evasement||0.11;
      for(let k=1;k<=30;k++){const f=k/30;P.push(A[0]+dx*f,A[1]+dy*f,A[2]+dz*f,0.05+L*ev*f,1,0,0.2,c[0],c[1],c[2],0.05*(1-f*0.55),0,1,3,0,0,0,0);}
      P.push(A[0],A[1],A[2],0.22,1,0,0.3,c[0],c[1],c[2],1,0,1,1,0,0,0,0);P.push(B[0],B[1]+0.15,B[2],L*ev*1.5,0.45,0,0.3,c[0],c[1],c[2],0.5,0,1,3,0,0,0,0);
      if(lum){lum.l.position.set(B[0]-dx/L*1.5,B[1]+1.2,B[2]-dz/L*1.5);lum.l.intensity=1.3;}return true;}});
  h.set=(a2,b2)=>{for(let k=0;k<3;k++){h.a[k]=a2[k];h.b[k]=b2[k];}};h.stop=()=>{h.actif=false;};return h;};
/* bâton lumineux ou feu fixe de balisage : petite source colorée ; o.ir pour un marquage infrarouge ; rend {stop()} */
System.prototype.lueur=function(p,o){o=o||{};const S=this,c=o.ir?[1,1,1]:lin(o.couleur||0x6dff7a),h={actif:true,p:p.slice()},t=o.t||1;
  this.obj.push({maj(){if(!h.actif)return false;const P=o.ir?S.ir:S.fire;P.push(h.p[0],h.p[1],h.p[2],0.12*t,1,0,0.4,c[0],c[1],c[2],1,0,1,3,0,0,0,0);P.push(h.p[0],h.p[1],h.p[2],0.9*t,1,0,0.4,c[0],c[1],c[2],0.3,0,1,3,0,0,0,0);return true;}});
  h.stop=()=>{h.actif=false;};return h;};
/* ---------- infrarouge ---------- */
/* laser : faisceau de a à b. Infrarouge par défaut (visible seulement en vision nocturne) ; o.visible pour un laser visible ; rend {set(a,b), stop()} */
System.prototype.laser=function(a,b,o){o=o||{};const S=this,c=o.c||(o.visible?lin(o.couleur||0x55ff66):[0.95,1,0.95]),h={a:a.slice(),b:b.slice(),actif:true,I:1},w=o.largeur||0.011;
  const ob={maj(){if(!h.actif)return false;const P=o.visible?S.fire:S.ir,A=h.a,B=h.b,dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],L=Math.hypot(dx,dy,dz);if(L<0.05)return true;
      P.push((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,w,L/2/w,0,0.37,c[0],c[1],c[2],0.8*h.I,0,L,4,2.6,dx/L,dy/L,dz/L);
      P.push(B[0],B[1],B[2],0.16+L*0.0016,1,0,0.2,c[0],c[1],c[2],1.0*h.I,0,1,3,0,0,0,0);P.push(A[0],A[1],A[2],0.07,1,0,0.2,c[0],c[1],c[2],0.9*h.I,0,1,3,0,0,0,0);return true;}};
  this.obj.push(ob);h.set=(a2,b2)=>{h.a[0]=a2[0];h.a[1]=a2[1];h.a[2]=a2[2];h.b[0]=b2[0];h.b[1]=b2[1];h.b[2]=b2[2];};h.stop=()=>{h.actif=false;};return h;};
/* balise infrarouge clignotante (repérage ami) ; rend {p, stop()} */
System.prototype.balise=function(p,o){o=o||{};const S=this,h={p:p.slice(),actif:true},per=o.periode||1.1,ph=Math.random()*per;
  this.obj.push({maj(dt,t){if(!h.actif)return false;const u=((t+ph)%per)/per;if(u<0.09){S.ir.push(h.p[0],h.p[1],h.p[2],0.5,1,0,0.5,1,1,1,1,0,1,1,0,0,0,0);S.ir.push(h.p[0],h.p[1],h.p[2],2.2,1,0,0.5,1,1,1,0.5,0,1,3,0,0,0,0);}return true;}});
  h.stop=()=>{h.actif=false;};return h;};

System.prototype.clear=function(){this.soft.P.length=0;this.fire.P.length=0;this.D.length=0;this.deb.count=0;this.marks.forEach(k=>{this.scene.remove(k.m);if(k.dec){k.m.geometry.dispose();k.m.material.dispose();}if(k.zone)k.m.children.forEach(c=>{c.geometry.dispose();c.material.dispose();});});this.marks.length=0;
  this.tr.forEach(k=>{if(k.obj)this.scene.remove(k.obj);});this.tr.length=0;this.ev.length=0;this.em.length=0;this.obj.length=0;this.L.forEach(k=>{k.tenu=false;k.t=k.life=0;k.l.intensity=0;});
  this.soft.n=this.fire.n=this.ir.n=0;this.soft.flush();this.fire.flush();this.ir.flush();};
System.prototype.update=function(dt){this.t+=dt;COMMUN.uTime.value=this.t;
  for(let i=this.ev.length-1;i>=0;i--)if(this.ev[i].t<=this.t){const e=this.ev.splice(i,1)[0];e.fn();}
  for(let i=this.em.length-1;i>=0;i--){const e=this.em[i];if(this.t>e.t0+e.dur||e.stop){this.em.splice(i,1);continue;}const r=typeof e.rate==='function'?e.rate():e.rate;e.acc+=r*dt;let g=0;while(e.acc>=1&&g++<40){e.acc-=1;e.fn(this.t-e.t0);}}
  this.soft.update(dt,this);this.fire.update(dt,this);this.ir.n=0;
  for(let i=this.obj.length-1;i>=0;i--)if(!this.obj[i].maj(dt,this.t))this.obj.splice(i,1);
  /* traçantes : trait et pointe lumineuse */
  for(let i=this.tr.length-1;i>=0;i--){const k=this.tr[i];k.s+=k.v*dt;if(k.s>=k.L){if(k.obj)this.scene.remove(k.obj);this.tr.splice(i,1);continue;}
    if(k.obj){k.obj.position.copy(k.A).addScaledVector(k.d,k.s);continue;}
    const l=Math.min(3.2,k.s,k.L-k.s+0.4)/2,x=k.A.x+k.d.x*(k.s-l),y=k.A.y+k.d.y*(k.s-l),z=k.A.z+k.d.z*(k.s-l);
    this.fire.push(x,y,z,0.016,Math.max(l,0.2)/0.016,0,0.5,k.c[0],k.c[1],k.c[2],0.85,0,1,2,1.7,k.d.x,k.d.y,k.d.z);
    this.fire.push(k.A.x+k.d.x*k.s,k.A.y+k.d.y*k.s,k.A.z+k.d.z*k.s,0.09,1,0,0.5,k.c[0],k.c[1],k.c[2],0.4,0,1,3,0,0,0,0);}
  this.soft.flush();this.fire.flush();this.ir.flush();
  if(this.camera){this.U.uSunV.value.copy(this.sunW).transformDirection(this.camera.matrixWorldInverse);
    const c=this.camera;if(c.isPerspectiveCamera)this.U.uPix.value=2*Math.tan(c.fov*Math.PI/360)/(this.hauteurVue||720);}
  /* éclats et douilles */
  let n=0;for(let i=0;i<this.D.length;i++){const d=this.D[i];d.age+=dt;if(d.age>d.life)continue;d.vy-=9.81*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const fl=(this.sol?this.sol(d.x,d.z):0)+0.03;if(d.y<fl){d.y=fl;d.vy*=-0.3;d.vx*=0.5;d.vz*=0.5;}
    V1.set(d.x,d.y,d.z);Q0.setFromAxisAngle(V2.set(0.6,0.5,0.6).normalize(),d.r+d.age*7);V2.set(d.s,d.s*0.6,d.s*d.l);M4.compose(V1,Q0,V2);this.deb.setMatrixAt(n,M4);C1.setRGB(d.c[0],d.c[1],d.c[2]);this.deb.setColorAt(n,C1);this.D[n++]=d;}
  Q0.set(0,0,0,1);this.D.length=n;this.deb.count=n;this.deb.instanceMatrix.needsUpdate=true;if(this.deb.instanceColor)this.deb.instanceColor.needsUpdate=true;
  for(let i=this.marks.length-1;i>=0;i--){const k=this.marks[i];k.age+=dt;const u=k.age/k.life;if(u>=1){this.scene.remove(k.m);if(k.dec){k.m.geometry.dispose();k.m.material.dispose();}if(k.zone)k.m.children.forEach(c=>{c.geometry.dispose();c.material.dispose();});this.marks.splice(i,1);continue;}
    if(k.zone){const f=Math.min(1,k.age/k.grow)*(k.life>1e8?1:(u<0.75?1:(1-u)/0.25));k.zone.forEach(z=>{z[0].opacity=z[1]*f;});continue;}
    const op=k.o*(u<0.7?1:(1-u)/0.3);if(k.dec){k.m.material.uniforms.uA.value=k.onde?k.o:op;if(k.onde){k.m.material.uniforms.uU.value=u;const g=0.15+0.85*Math.sqrt(u),c=k.m.geometry.boundingSphere||(k.m.geometry.computeBoundingSphere(),k.m.geometry.boundingSphere);k.m.scale.set(g,1,g);k.m.position.set(c.center.x*(1-g),0,c.center.z*(1-g));}}
    else{k.m.material.opacity=op;if(k.grow){const g=Math.min(1,k.age/k.grow);k.m.scale.set(g,g,1);}}}
  for(const k of this.L){if(k.tenu)continue;if(k.t<k.life){k.t+=dt;const u=Math.min(1,k.t/k.life);k.l.intensity=k.i0*(1-u)*(1-u);}else k.l.intensity=0;}};
window.Fx={create:(s,o)=>new System(s,o),lin,commun:COMMUN};
})();
