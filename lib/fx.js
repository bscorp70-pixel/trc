/* =========================================================
   Effets visuels : fumées, poussières, flammes, éclats, traçantes.
   Tout est fait de petits volumes instanciés, sans texture ni fichier externe.
   Fx.create(scene) -> système ; appeler update(dt) à chaque image.
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const col=h=>new T.Color(h).convertSRGBToLinear();
const lin=h=>{const c=new T.Color(h).convertSRGBToLinear();return [c.r,c.g,c.b];};
function alphaPatch(m){m.customProgramCacheKey=()=>'fx-alpha';m.onBeforeCompile=sh=>{sh.vertexShader='attribute float iAlpha;\nvarying float vIA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIA=iAlpha;');
    sh.fragmentShader='varying float vIA;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vIA;');};return m;}
function Pool(scene,mat,N){const geo=new T.IcosahedronGeometry(1,1);this.al=new T.InstancedBufferAttribute(new Float32Array(N),1);geo.setAttribute('iAlpha',this.al);
  this.mesh=new T.InstancedMesh(geo,alphaPatch(mat),N);this.mesh.frustumCulled=false;this.mesh.castShadow=false;this.mesh.renderOrder=6;this.mesh.userData.soft=true;
  this.mesh.setColorAt(0,new T.Color(1,1,1));this.mesh.count=0;scene.add(this.mesh);this.N=N;this.P=[];}
const M4=new T.Matrix4(),Q0=new T.Quaternion(),V1=new T.Vector3(),V2=new T.Vector3(),C1=new T.Color();
Pool.prototype.update=function(dt,wind){const P=this.P;let n=0;
  for(let i=0;i<P.length;i++){const p=P[i];p.age+=dt;if(p.age>=p.life)continue;
    p.vx+=(wind.x*p.wind+p.tx-p.vx)*p.drag*dt;p.vy+=(-9.81*p.g+p.rise-p.vy*p.drag)*dt;p.vz+=(wind.z*p.wind+p.tz-p.vz)*p.drag*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<p.floor){p.y=p.floor;if(p.vy<0)p.vy=0;}
    const u=p.age/p.life,s=p.s0+p.grow*Math.sqrt(p.age),f=u<0.55?1:1-(u-0.55)/0.45,a=p.a0*Math.min(1,p.age/p.fin)*f*f;
    p.a=a;p.r=s;V1.set(p.x,p.y,p.z);V2.set(s,s*p.flat,s);M4.compose(V1,Q0,V2);this.mesh.setMatrixAt(n,M4);C1.setRGB(p.c[0],p.c[1],p.c[2]);this.mesh.setColorAt(n,C1);this.al.array[n]=a;P[n++]=p;}
  P.length=n;this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;this.al.needsUpdate=true;};
Pool.prototype.add=function(o){if(this.P.length>=this.N)return;this.P.push({x:o.p[0],y:o.p[1],z:o.p[2],vx:o.v?o.v[0]:0,vy:o.v?o.v[1]:0,vz:o.v?o.v[2]:0,age:0,life:o.life||2,s0:o.size||0.4,grow:o.grow||0,drag:o.drag==null?1:o.drag,g:o.g||0,rise:o.rise||0,
    wind:o.wind==null?1:o.wind,a0:o.alpha==null?0.6:o.alpha,fin:o.fin||0.12,c:o.c||[0.5,0.5,0.5],floor:o.floor==null?-1e9:o.floor,flat:o.flat||1,tx:o.turb?(Math.random()*2-1)*o.turb:0,tz:o.turb?(Math.random()*2-1)*o.turb:0});};
function System(scene){this.scene=scene;this.wind=new T.Vector3(1.3,0,0.35);
  this.soft=new Pool(scene,new T.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,depthWrite:false}),1100);
  this.fire=new Pool(scene,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}),220);
  this.deb=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:new T.Color(0x2b2622).convertSRGBToLinear(),roughness:1}),160);this.deb.count=0;this.deb.frustumCulled=false;scene.add(this.deb);this.D=[];
  this.marks=[];this.tr=[];this.ev=[];this.em=[];this.t=0;
  this.trMat=new T.MeshBasicMaterial({color:col(0xffd98a)});this.trMatE=new T.MeshBasicMaterial({color:col(0xff4a2e)});this.trMatD=new T.MeshBasicMaterial({color:col(0x34332f)});this.trGeo=new T.BoxGeometry(0.06,0.06,2.4);}
const rnd=(a,b)=>a+Math.random()*(b-a);
System.prototype.puff=function(kind,o){(kind==='fire'?this.fire:this.soft).add(o);};
System.prototype.after=function(d,fn){this.ev.push({t:this.t+d,fn});};
/* émission continue : fn appelée `rate` fois par seconde pendant `dur` secondes */
System.prototype.emit=function(dur,rate,fn){const e={t0:this.t,dur,rate,acc:0,fn};this.em.push(e);return e;};
/* opacité cumulée de la fumée le long d'un segment (0 = dégagé, au-delà de 1 = masqué) */
System.prototype.opacity=function(a,b){const P=this.soft.P,ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,L2=ax*ax+ay*ay+az*az;let s=0;
  for(let i=0;i<P.length;i++){const p=P[i];if(!p.r||p.a<0.02)continue;let t=((p.x-a.x)*ax+(p.y-a.y)*ay+(p.z-a.z)*az)/L2;t=t<0?0:t>1?1:t;
    const dx=a.x+ax*t-p.x,dy=(a.y+ay*t-p.y)/(p.flat||1),dz=a.z+az*t-p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<p.r*p.r)s+=p.a*(1-Math.sqrt(d2)/p.r);}
  return s;};
System.prototype.debris=function(p,n,sp,sz){for(let i=0;i<n&&this.D.length<160;i++){const a=Math.random()*6.283,e=rnd(0.5,1.4),s=sp*rnd(0.5,1.2);
    this.D.push({x:p[0],y:p[1]+0.1,z:p[2],vx:Math.cos(a)*Math.cos(e)*s,vy:Math.sin(e)*s,vz:Math.sin(a)*Math.cos(e)*s,age:0,life:rnd(1.2,2.4),s:(sz||0.1)*rnd(0.6,1.5),r:Math.random()*6});}};
/* marque au sol : anneau de rayon d'effet ou trace de brûlé */
System.prototype.ring=function(p,r,hex,life){const m=new T.Mesh(new T.RingGeometry(r-0.12,r,64),new T.MeshBasicMaterial({color:col(hex),transparent:true,opacity:0.9,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p[0],0.03,p[2]);m.userData.soft=true;this.scene.add(m);
  const d=new T.Mesh(new T.CircleGeometry(r,48),new T.MeshBasicMaterial({color:col(hex),transparent:true,opacity:0.1,depthWrite:false}));d.rotation.x=-Math.PI/2;d.position.set(p[0],0.025,p[2]);d.userData.soft=true;this.scene.add(d);
  this.marks.push({m,age:0,life:life||3,o:0.9,grow:0.25},{m:d,age:0,life:life||3,o:0.1,grow:0.25});};
System.prototype.scorch=function(p,r,life){const m=new T.Mesh(new T.CircleGeometry(r,24),new T.MeshBasicMaterial({color:col(0x2a2622),transparent:true,opacity:0.55,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p[0],0.02,p[2]);m.userData.soft=true;this.scene.add(m);this.marks.push({m,age:0,life:life||6,o:0.55,grow:0});};
System.prototype.tracer=function(a,b,speed,enemy){const m=new T.Mesh(this.trGeo,enemy==='dark'?this.trMatD:enemy?this.trMatE:this.trMat);m.castShadow=false;m.userData.soft=true;const A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),d=B.clone().sub(A),L=d.length();d.normalize();m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d);m.position.copy(A);this.scene.add(m);
  this.tr.push({m,A,d,L,s:0,v:speed||140});return L/(speed||140);};
/* explosion paramétrée : s = taille (1 grenade, 1,5 roquette, 2,2 obus, 3,6 charge lourde) */
System.prototype.explosion=function(p,s,o){o=o||{};const x=p[0],y=p[1],z=p[2],dark=lin(0x3a3632),mid=lin(0x6b665f),dirt=lin(0x7a6548),long_=o.long?2.2:1;
  this.puff('fire',{p:[x,y+0.4*s,z],size:1.5*s,grow:3*s,life:0.14,alpha:1,fin:0.01,c:lin(0xfff3c4),drag:0,wind:0});
  for(let i=0;i<Math.round(7*s);i++){const a=Math.random()*6.283,e=rnd(0.2,1.5),sp=rnd(2,5)*s;this.puff('fire',{p:[x,y+0.3*s,z],v:[Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp],size:0.45*s,grow:1.3*s,life:rnd(0.3,0.6),alpha:0.95,fin:0.02,c:lin(Math.random()<0.5?0xff9a2e:0xffc94a),drag:3,wind:0,rise:2});}
  for(let i=0;i<Math.round(15*s);i++){const a=Math.random()*6.283,e=rnd(0.3,1.5),sp=rnd(1.5,4.5)*s;this.puff('soft',{p:[x+rnd(-0.3,0.3)*s,y+0.4*s,z+rnd(-0.3,0.3)*s],v:[Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp],size:0.55*s,grow:0.75*s,life:rnd(2.4,4.4)*long_,alpha:0.8,fin:0.15,c:Math.random()<0.6?dark:mid,drag:1.6,rise:1.1+0.5*s,wind:0.8});}
  if(o.dirt!==false){for(let i=0;i<Math.round(14*s);i++){const a=Math.random()*6.283,e=rnd(0.9,1.5),sp=rnd(5,9)*Math.sqrt(s);this.puff('soft',{p:[x,y+0.1,z],v:[Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp,Math.sin(a)*Math.cos(e)*sp],size:0.3*s,grow:0.35*s,life:rnd(1.1,1.8),alpha:0.85,fin:0.03,c:dirt,drag:0.5,g:0.9,wind:0.2,floor:0.1});}
    for(let i=0;i<Math.round(16*Math.sqrt(s));i++){const a=i/16*6.283+rnd(-0.2,0.2),sp=rnd(4,7)*s;this.puff('soft',{p:[x,0.25,z],v:[Math.cos(a)*sp,0.4,Math.sin(a)*sp],size:0.45*s,grow:0.7*s,life:rnd(1.4,2.4),alpha:0.5,fin:0.05,c:lin(0xa39274),drag:2.4,wind:0.6,floor:0.2,flat:0.7});}}
  this.debris(p,Math.round(9*s),6*Math.sqrt(s),0.07*s);this.scorch(p,0.9*s,o.long?12:7);if(o.radius)this.ring(p,o.radius,o.ringColor||0xc8452f,o.ringLife||3.2);};
System.prototype.clear=function(){this.soft.P.length=0;this.fire.P.length=0;this.D.length=0;this.soft.mesh.count=0;this.fire.mesh.count=0;this.deb.count=0;this.marks.forEach(k=>{this.scene.remove(k.m);});this.marks.length=0;this.tr.forEach(k=>this.scene.remove(k.m));this.tr.length=0;this.ev.length=0;this.em.length=0;};
System.prototype.update=function(dt){this.t+=dt;for(let i=this.ev.length-1;i>=0;i--)if(this.ev[i].t<=this.t){const e=this.ev.splice(i,1)[0];e.fn();}
  for(let i=this.em.length-1;i>=0;i--){const e=this.em[i];if(this.t>e.t0+e.dur||e.stop){this.em.splice(i,1);continue;}const r=typeof e.rate==='function'?e.rate():e.rate;e.acc+=r*dt;while(e.acc>=1){e.acc-=1;e.fn(this.t-e.t0);}}
  this.soft.update(dt,this.wind);this.fire.update(dt,this.wind);
  let n=0;for(let i=0;i<this.D.length;i++){const d=this.D[i];d.age+=dt;if(d.age>d.life)continue;d.vy-=9.81*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.y<0.04){d.y=0.04;d.vy*=-0.25;d.vx*=0.5;d.vz*=0.5;}
    V1.set(d.x,d.y,d.z);Q0.setFromAxisAngle(V2.set(0.6,0.5,0.6).normalize(),d.r+d.age*6);V2.set(d.s,d.s*0.6,d.s*1.4);M4.compose(V1,Q0,V2);this.deb.setMatrixAt(n,M4);this.D[n++]=d;}
  Q0.set(0,0,0,1);this.D.length=n;this.deb.count=n;this.deb.instanceMatrix.needsUpdate=true;
  for(let i=this.marks.length-1;i>=0;i--){const k=this.marks[i];k.age+=dt;const u=k.age/k.life;if(u>=1){this.scene.remove(k.m);this.marks.splice(i,1);continue;}k.m.material.opacity=k.o*(u<0.7?1:(1-u)/0.3);if(k.grow){const g=Math.min(1,k.age/k.grow);k.m.scale.set(g,g,1);}}
  for(let i=this.tr.length-1;i>=0;i--){const k=this.tr[i];k.s+=k.v*dt;if(k.s>=k.L){this.scene.remove(k.m);this.tr.splice(i,1);continue;}k.m.position.copy(k.A).addScaledVector(k.d,k.s);}};
window.Fx={create:s=>new System(s),lin};
})();
