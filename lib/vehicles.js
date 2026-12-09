/* =========================================================
   Engins génériques en volumes simples.
   Repère : avant vers +z, gauche de l'engin = +x, sol à y=0, cotes en mètres.
   Chaque engin expose : root, body, size, seats (places à bord),
   exits (points de débarquement), states, update(dt,state).
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
const PALETTES={
  lisible:{ally:{hull:0xc6cac5,hull2:0xa3a8a5,dark:0x62686d},enemy:{hull:0xc23b2e,hull2:0x9b2c22,dark:0x5a211b},
    tire:0x25272a,rim:0x7d8287,metal:0x35383c,blade:0x3d4145,inner:0x4b4f53,mark:0xc23b2e},
  realiste:{ally:{hull:0x5f6751,hull2:0x4c5342,dark:0x30352b},enemy:{hull:0x74694f,hull2:0x5c523c,dark:0x383224},
    tire:0x1c1d1f,rim:0x4a4d4a,metal:0x2a2c2e,blade:0x2c2f31,inner:0x33362f,mark:0xc23b2e}};
const LIN=!window.SOLDIER_GEAR_RAW;
const CV=h=>{const c=new T.Color(h);return LIN?c.convertSRGBToLinear():c;};
const SETC=(col,h)=>{col.setHex(h);if(LIN)col.convertSRGBToLinear();return col;};
const MT={};
function mat(k,c){if(!MT[k])MT[k]=new T.MeshStandardMaterial({roughness:0.82,metalness:0.02});SETC(MT[k].color,c);return MT[k];}
function applyPalette(key){const P=PALETTES[key]||PALETTES.lisible;['ally','enemy'].forEach(s=>{for(const k in P[s])mat(s+k,P[s][k]);});['tire','rim','metal','blade','inner','mark'].forEach(k=>mat(k,P[k]));}
applyPalette('lisible');
const GLASS=new T.MeshStandardMaterial({color:CV(0x22313b),roughness:0.15,metalness:0.2,transparent:true,opacity:0.42,depthWrite:false});
const DISC=new T.MeshBasicMaterial({color:0x3a3d40,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false});
const LAMP=new T.MeshStandardMaterial({color:0xf3f1e6,emissive:new T.Color(0x555040),roughness:0.4});
const FLASH=new T.MeshBasicMaterial({color:0xffd27a}),TRACE=new T.MeshBasicMaterial({color:0xffe6a0});
const BURNT=new T.MeshStandardMaterial({color:CV(0x2b2724),roughness:1});
const SMOKE=new T.MeshStandardMaterial({color:CV(0x3b3835),roughness:1,transparent:true,opacity:0.5,depthWrite:false});
const FLAME=new T.MeshBasicMaterial({color:0xff8a2a});
const ROPE=new T.MeshStandardMaterial({color:CV(0x6b5d3f),roughness:1});
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const cyl=(rt,rb,h,s)=>new T.CylinderGeometry(rt,rb,h,s||12);
function mesh(geo,m,p,r,s){const o=new T.Mesh(geo,m);if(p)o.position.set(p[0],p[1],p[2]);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;return o;}
function grp(p){const g=new T.Group();if(p)g.position.set(p[0],p[1],p[2]);for(let i=1;i<arguments.length;i++)g.add(arguments[i]);return g;}
function bx(w,h,d,m,x,y,z,r){return mesh(box(w,h,d),m,[x,y,z],r);}
function zc(rb,rf,len,m,p,seg){return mesh(cyl(rf,rb,len,seg||12),m,p,[Math.PI/2,0,0]);}
function xc(r,w,m,p,seg){return mesh(cyl(r,r,w,seg||14),m,p,[0,0,Math.PI/2]);}
/* tronc de cône entre deux points : rA au départ, rB à l'arrivée */
function beam(a,b,rA,rB,m,seg,sc){const A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),d=B.clone().sub(A),L=d.length(),o=new T.Mesh(cyl(rB,rA,L,seg||10),m);
  o.position.copy(A).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(Y,d.normalize());if(sc)o.scale.set(sc[0],1,sc[1]);o.castShadow=true;return o;}
/* plaque entre deux points (dans le plan y-z), largeur selon x */
function slab(a,b,w,t,m){const A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),d=B.clone().sub(A),L=d.length(),o=new T.Mesh(box(w,t,L),m);
  o.position.copy(A).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(Z,d.normalize());o.castShadow=true;return o;}
/* profil latéral [[z,y],...] extrudé sur la largeur */
function prism(pts,w,m,x){const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();const g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(w/2+(x||0),0,0);const o=new T.Mesh(g,m);o.castShadow=true;return o;}
function wheel(r,w){const g=new T.Group();g.add(xc(r,w,MT.tire,null,18),xc(r*0.56,w*1.05,MT.rim,null,10),bx(w*1.08,r*0.2,r*0.95,MT.tire,0,0,0));return g;}
/* arme de bord : origine aux poignées, canon vers +z */
function hmg(){const m=MT.metal,g=new T.Group();g.add(bx(0.11,0.13,0.55,m,0,0,0.33),zc(0.022,0.022,1.0,m,[0,0.01,1.1],8),zc(0.036,0.036,0.3,m,[0,0.01,0.76],8),bx(0.2,0.2,0.3,MT.allydark,0.17,-0.03,0.36),
    bx(0.03,0.1,0.03,m,0.06,0,0),bx(0.03,0.1,0.03,m,-0.06,0,0),bx(0.16,0.02,0.05,m,0,0,0.03));
  g.userData.fx=mkFx(g,1.62,0.07);return g;}
function mkFx(parent,z,r){const f=mesh(new T.ConeGeometry(r,r*5,6),FLASH,[0,0.01,z+r*2.4],[Math.PI/2,0,0]);f.castShadow=false;f.visible=false;const t=mesh(box(r*0.45,r*0.45,r*40),TRACE,[0,0.01,z]);t.castShadow=false;t.visible=false;parent.add(f,t);return {f,t,z,r};}
function fxMG(fx,t,on){fx.f.visible=on&&((t*16|0)%2===0);fx.t.visible=on;if(on)fx.t.position.z=fx.z+((t*70)%45);}
/* fumée et flammes d'un engin détruit */
function mkWreckFx(h,sc){const g=new T.Group();g.visible=false;const puffs=[];for(let i=0;i<9;i++){const p=mesh(new T.IcosahedronGeometry(0.5,1),SMOKE);p.castShadow=false;g.add(p);puffs.push(p);}
  const fl=[];for(let i=0;i<3;i++){const f=mesh(new T.ConeGeometry(0.22*sc,0.8*sc,5),FLAME,[(i-1)*0.5*sc,h,(i-1)*0.4]);f.castShadow=false;g.add(f);fl.push(f);}
  g.userData.update=t=>{puffs.forEach((p,i)=>{const ph=(t*0.22+i/9)%1;p.position.set(Math.sin(i*2.4+ph*3)*0.5*sc*ph,h+ph*5.5*sc,-ph*1.6*sc+Math.cos(i*1.7)*0.3);p.scale.setScalar((0.35+ph*1.5)*sc*Math.min(1,(1-ph)*3.5));});
    fl.forEach((f,i)=>{f.scale.y=0.7+0.5*Math.abs(Math.sin(t*9+i*2));});};
  g.traverse(n=>{n.userData.fx=true;});return g;}
function setBurnt(v,on){if(v._burnt===on)return;v._burnt=on;walk(v.body,n=>{if(!n.isMesh||n.userData.fx)return;if(on){if(!n.userData.m0)n.userData.m0=n.material;if(n.material===GLASS||n.material===DISC||n.material===FLASH||n.material===TRACE){n.userData.v0=n.visible;n.visible=false;}else n.material=BURNT;}
    else if(n.userData.m0){if(n.userData.v0!==undefined){n.visible=n.userData.v0;delete n.userData.v0;}n.material=n.userData.m0;}});v.wreck.visible=on;}
function walk(o,fn){if(o.userData.unit)return;fn(o);for(let i=0;i<o.children.length;i++)walk(o.children[i],fn);}
function base(id,side,name){const root=new T.Group(),body=new T.Group();root.add(body);return {id,side,name,root,body,seats:[],exits:[],k:{spd:0,open:0,alt:0,spin:0,yaw:0,rec:0},t:0,scroll:0};}
function seatBox(m,x,y,z,ry){const g=grp([x,y,z],bx(0.46,0.1,0.46,m,0,0.39,-0.33),bx(0.46,0.55,0.08,m,0,0.7,-0.6,[-0.12,0,0]));g.rotation.y=ry||0;return g;}
function hull(side){return {h:MT[side+'hull'],h2:MT[side+'hull2'],d:MT[side+'dark']};}

/* =========================================================
   1. Véhicule léger 4x4 (et sa version pick-up armé)
   ========================================================= */
function light(side,pickup){const v=base(pickup?'pickup':'vl',side),C=hull(side),b=v.body,m=MT.metal;
  const FL=0.55,R=0.46;
  if(pickup){b.add(bx(2.0,0.75,2.75,C.h,0,0.925,1.075),bx(2.0,0.4,2.15,C.h,0,0.75,-1.375),bx(0.07,0.42,2.15,C.h,0.965,1.16,-1.375),bx(0.07,0.42,2.15,C.h,-0.965,1.16,-1.375),bx(2.0,0.42,0.07,C.h,0,1.16,-2.415),bx(1.86,0.04,2.1,C.d,0,0.96,-1.375));}
  else b.add(bx(2.0,0.75,4.9,C.h,0,0.925,0),bx(2.0,0.5,0.85,C.h,0,1.55,-2.02),zc(0.4,0.4,0.26,MT.tire,[0,1.3,-2.58],14));
  b.add(bx(1.9,0.28,1.5,C.h,0,1.44,1.7),bx(1.5,0.4,0.06,C.d,0,1.18,2.47),bx(2.1,0.18,0.18,C.d,0,0.68,2.5),bx(2.1,0.18,0.14,C.d,0,0.68,-2.5),bx(0.24,0.14,0.05,LAMP,0.76,1.3,2.47),bx(0.24,0.14,0.05,LAMP,-0.76,1.3,2.47));
  const zr=pickup?-0.32:-1.6,zm=(0.98+zr)/2,len=0.98-zr;
  b.add(bx(2.0,0.08,len+0.14,C.h,0,2.09,zm),slab([0,1.32,1.02],[0,2.06,0.84],1.86,0.04,GLASS),bx(2.0,0.78,0.08,C.h,0,1.69,zr));
  b.add(bx(1.3,0.4,0.03,GLASS,0,1.72,zr-0.045));
  [0.9,-0.28].concat(pickup?[]:[-1.56]).forEach(z=>[1,-1].forEach(q=>b.add(bx(0.09,0.78,0.09,C.h,q*0.955,1.69,z))));
  /* portières */
  v.doors=[];const dz=pickup?[[0.9,1.16]]:[[0.9,1.16],[-0.28,1.26]];
  dz.forEach(a=>[1,-1].forEach(q=>{const d=grp([q*1.0,0,a[0]],bx(0.05,0.72,a[1],C.h2,q*0.03,0.95,-a[1]/2),bx(0.03,0.58,a[1]-0.14,GLASS,q*0.02,1.66,-a[1]/2));d.userData.q=q;b.add(d);v.doors.push(d);}));
  /* roues */
  v.wheels=[];v.steer=[];[[1,1.6],[-1,1.6],[1,-1.6],[-1,-1.6]].forEach(a=>{const w=wheel(R,0.32),p=grp([a[0]*0.98,R,a[1]],w);b.add(p);v.wheels.push(w);if(a[1]>0)v.steer.push(p);});
  /* postes */
  b.add(seatBox(C.d,0.5,FL,0.25),seatBox(C.d,-0.5,FL,0.25));
  b.add(mesh(new T.TorusGeometry(0.17,0.02,5,14),m,[0.5,FL+0.79,0.36],[-0.5,0,0]),bx(1.8,0.25,0.25,C.d,0,1.28,0.8));
  v.seats.push({parent:b,p:[0.5,FL,0.25],ry:0,role:side==='enemy'?'FUS':'CREW',posture:'drive',kind:'crew',label:'pilote'},{parent:b,p:[-0.5,FL,0.25],ry:0,role:side==='enemy'?'FUS':'PAX',posture:'sit',kind:'pax',label:'chef de bord'});
  /* arme de bord sur circulaire */
  const ring=grp(pickup?[0,0.97,-1.35]:[0,2.13,-0.42]);b.add(ring);v.ring=ring;const gun=hmg();
  if(pickup){ring.add(mesh(cyl(0.05,0.09,1.15,8),m,[0,0.575,0.05]),bx(0.5,0.42,0.025,C.d,0,1.38,0.42));gun.position.set(0,1.31,-0.22);ring.add(gun);v.seats.push({parent:ring,p:[0,0,-0.55],ry:0,role:'FUS',posture:'gunner',kind:'gun',label:'tireur'});}
  else{b.add(seatBox(C.d,0.5,FL,-0.85),seatBox(C.d,-0.5,FL,-0.85));v.seats.push({parent:b,p:[0.5,FL,-0.85],ry:0,role:'PAX',posture:'sit',kind:'pax'},{parent:b,p:[-0.5,FL,-0.85],ry:0,role:'PAX',posture:'sit',kind:'pax'});
    ring.add(mesh(new T.TorusGeometry(0.43,0.035,6,20),m,[0,0,0],[Math.PI/2,0,0]),bx(0.55,0.36,0.025,C.d,0,0.3,0.42),mesh(cyl(0.03,0.03,0.2,6),m,[0,0.1,0.3]));gun.position.set(0,0.13,-0.02);ring.add(gun);
    v.seats.push({parent:ring,p:[0,-1.18,-0.35],ry:0,role:'CREW',posture:'gunner',kind:'gun',label:'tireur'});}
  v.gun=gun;b.add(soft(mesh(cyl(0.008,0.012,1.6,5),m,[-0.9,2.1,pickup?-0.4:-2.2])));
  if(side==='enemy')b.add(bx(2.02,0.12,0.5,MT.mark,0,1.15,1.4));
  v.exits=pickup?[[2.0,0.5],[-2.0,0.5]]:[[2.0,0.6],[-2.0,0.6],[2.3,-1.0],[-2.3,-1.0]];
  v.size=[5.0,2.2,pickup?2.5:2.6];v.states=['stop','move','open','fire','dead'];v.wreck=mkWreckFx(1.7,1);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);
    k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*2);k.open+=((st==='open'?1:0)-k.open)*Math.min(1,dt*3);k.yaw+=((st==='fire'?Math.sin(t*0.55)*0.7:0)-k.yaw)*Math.min(1,dt*3);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*8/R);v.steer.forEach(p=>p.rotation.y=Math.sin(t*0.7)*0.12*k.spd);
    b.position.y=Math.sin(t*7.3)*0.012*k.spd-(dead?0.1:0);b.rotation.x=Math.sin(t*3.1)*0.008*k.spd;b.rotation.z=Math.sin(t*2.3)*0.01*k.spd+(dead?0.07:0);
    v.doors.forEach(d=>d.rotation.y=-d.userData.q*k.open*1.15);ring.rotation.y=k.yaw;fxMG(gun.userData.fx,t,st==='fire');v.scroll=8*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}
function soft(o){o.traverse(n=>{n.userData.soft=true;});return o;}

/* =========================================================
   2. Blindé à roues 8x8 : transport, canon, ennemi
   ========================================================= */
function armored(side,variant){const v=base(variant==='canon'?'canon':side==='enemy'?'apcE':'apc',side),C=hull(side),b=v.body,m=MT.metal,R=0.62,FL=0.8;
  b.add(prism([[-0.95,0.65],[3.3,0.65],[3.88,1.15],[3.88,1.3],[-0.95,1.3]],1.9,C.h2));
  b.add(prism([[-0.95,1.25],[3.9,1.25],[3.9,1.55],[1.7,2.4],[-0.95,2.4]],2.9,C.h));
  /* compartiment arrière creux */
  b.add(bx(1.9,0.15,2.9,C.h2,0,0.725,-2.35),bx(2.9,0.1,2.9,C.h,0,2.35,-2.35));
  [1,-1].forEach(q=>{b.add(bx(0.08,0.5,2.9,C.h2,q*0.91,1.05,-2.35),bx(0.5,0.06,2.9,C.h2,q*1.2,1.28,-2.35),bx(0.08,1.1,2.9,C.h,q*1.41,1.85,-2.35),bx(0.46,1.1,0.1,C.h,q*1.22,1.85,-3.75));
    b.add(bx(0.42,0.1,2.6,C.d,q*0.72,FL+0.39,-2.35));});
  /* rampe */
  v.ramp=grp([0,FL,-3.78],bx(1.94,1.55,0.1,C.h2,0,0.775,0),bx(0.5,0.3,0.03,C.d,0,1.0,-0.06));b.add(v.ramp);
  /* détails */
  b.add(bx(0.7,0.12,0.6,C.d,0.75,2.0,2.35,[-0.37,0,0]),bx(0.26,0.16,0.05,LAMP,1.1,1.42,3.9),bx(0.26,0.16,0.05,LAMP,-1.1,1.42,3.9),zc(0.07,0.07,1.2,C.d,[-1.48,2.0,0.2],8),
    bx(0.3,0.35,1.3,C.h2,1.5,1.75,1.0),soft(mesh(cyl(0.008,0.014,1.9,5),m,[1.25,3.3,-3.3])),soft(mesh(cyl(0.008,0.014,1.4,5),m,[-1.25,3.05,-3.3])));
  if(side==='enemy')b.add(bx(2.92,0.16,0.7,MT.mark,0,1.95,-0.2));
  v.wheels=[];v.steer=[];[2.6,1.15,-0.75,-2.2].forEach(z=>[1,-1].forEach(q=>{const w=wheel(R,0.44),p=grp([q*1.23,R,z],w);b.add(p);v.wheels.push(w);if(z>0)v.steer.push(p);}));
  /* armement */
  const tur=grp(variant==='canon'?[0,2.4,0.3]:variant==='enemy'?[0,2.4,0.7]:[0,2.4,0.9]);b.add(tur);v.tur=tur;let gun;
  if(variant==='canon'){tur.add(prism([[-1.25,0],[1.3,0],[1.62,0.22],[1.05,0.64],[-1.25,0.64]],1.95,C.h),bx(1.5,0.3,0.55,C.h2,0,0.3,-1.5),bx(0.3,0.3,0.34,C.d,-0.55,0.78,0.35),
      mesh(cyl(0.3,0.3,0.06,12),C.d,[0.45,0.67,-0.3]),mesh(cyl(0.3,0.3,0.06,12),C.d,[-0.45,0.67,-0.45]));
    [1,-1].forEach(q=>[0,1,2].forEach(i=>tur.add(zc(0.045,0.045,0.22,C.d,[q*1.02,0.36+0.0,0.4+i*0.14],6).rotateZ(0).rotateX(-0.5))));
    gun=grp([0,0.33,1.45],bx(0.6,0.42,0.4,C.h2,0,0,0.05),zc(0.075,0.065,3.4,C.d,[0,0,1.9],10),zc(0.1,0.1,1.0,C.d,[0,0,1.5],10),zc(0.11,0.11,0.28,C.d,[0,0,3.5],10));gun.userData.fx=mkFx(gun,3.7,0.2);gun.userData.len=3.4;}
  else if(variant==='enemy'){tur.add(mesh(cyl(0.72,0.95,0.5,10),C.h,[0,0.25,0]),mesh(cyl(0.25,0.25,0.06,10),C.d,[-0.3,0.52,-0.2]));
    gun=grp([0,0.28,0.75],bx(0.3,0.25,0.3,C.h2,0,0,0),zc(0.035,0.03,2.3,C.d,[0,0,1.25],8),zc(0.05,0.05,0.2,C.d,[0,0,2.4],8));gun.userData.fx=mkFx(gun,2.5,0.1);}
  else{tur.add(mesh(cyl(0.2,0.26,0.3,8),m,[0,0.15,0]),bx(0.5,0.1,0.4,m,0,0.33,0),bx(0.22,0.3,0.3,C.d,-0.32,0.52,0.05));gun=hmg();gun.position.set(0,0.5,-0.3);}
  tur.add(gun);v.gun=gun;
  /* places */
  if(variant!=='canon'){[-1.35,-1.97,-2.59,-3.21].forEach(z=>[1,-1].forEach(q=>v.seats.push({parent:b,p:[q*0.41,FL,z],ry:-q*Math.PI/2,role:side==='enemy'?'FUS':'PAX',posture:'sit',kind:'pax'})));
    v.exits=[[-0.9,-6.4],[0.9,-6.4],[-2.0,-5.6],[2.0,-5.6],[-2.9,-4.5],[2.9,-4.5],[-3.2,-3.2],[3.2,-3.2]];}
  v.size=[7.8,2.9,variant==='canon'?3.1:variant==='enemy'?2.95:3.0];v.states=variant==='canon'?['stop','move','fire','dead']:['stop','move','open','fire','dead'];v.wreck=mkWreckFx(2.3,1.5);v.root.add(v.wreck);
  let shot=0;
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);
    k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.6);k.open+=((st==='open'?1:0)-k.open)*Math.min(1,dt*2.2);k.yaw+=((st==='fire'?Math.sin(t*0.45)*0.75:dead?0.6:0)-k.yaw)*Math.min(1,dt*2.5);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*8/R);v.steer.forEach((p,i)=>p.rotation.y=Math.sin(t*0.6)*(i<2?0.12:0.07)*k.spd);
    b.position.y=Math.sin(t*5.1)*0.012*k.spd-(dead?0.12:0);b.rotation.x=Math.sin(t*2.3)*0.006*k.spd;b.rotation.z=dead?0.05:0;
    v.ramp.rotation.x=-k.open*(Math.PI/2+0.53);tur.rotation.y=k.yaw;
    if(gun.userData.len){const fire=st==='fire';shot=fire?shot+dt:0;const ph=shot%2.6;k.rec+=((fire&&ph<0.12?0.35:0)-k.rec)*Math.min(1,dt*(ph<0.12?40:4));gun.position.z=1.45-k.rec;gun.userData.fx.f.visible=fire&&ph<0.09;gun.userData.fx.t.visible=fire&&ph<0.5;gun.userData.fx.t.position.z=3.7+ph*160;gun.rotation.x=dead?0.12:0;}
    else fxMG(gun.userData.fx,t,st==='fire');
    v.scroll=8*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* =========================================================
   3. Hélicoptère de manœuvre
   ========================================================= */
function helo(side){const v=base('helo',side),C=hull(side),b=v.body,m=MT.metal,FL=0.8;
  b.add(bx(2.2,0.3,7.9,C.h2,0,0.65,0.85),prism([[4.8,0.5],[5.6,0.85],[5.72,1.2],[5.45,1.5],[4.8,1.6]],1.9,C.h));
  b.add(slab([0,1.5,5.45],[0,2.47,3.9],1.9,0.04,GLASS),bx(2.0,0.12,1.3,C.h,0,2.51,3.25),bx(1.6,0.45,0.3,MT.inner,0,1.32,4.72));
  [1,-1].forEach(q=>{b.add(bx(0.08,0.75,2.25,C.h,q*1.06,1.175,3.7),bx(0.04,0.86,1.75,GLASS,q*1.06,1.98,3.5),bx(0.08,0.9,0.1,C.h,q*1.06,1.98,2.62),
      bx(0.08,0.75,1.8,C.h,q*1.11,1.175,1.7),bx(0.08,0.22,1.8,C.h,q*1.11,2.24,1.7),bx(0.08,0.6,0.1,C.h,q*1.11,1.85,0.85),bx(0.08,1.55,0.7,C.h,q*1.11,1.575,-1.55),
      bx(0.5,0.45,1.5,C.h2,q*1.3,0.72,-0.9),bx(0.08,0.4,0.08,m,q*1.36,0.45,-1.0));});
  b.add(bx(2.3,0.25,5.8,C.h,0,2.475,-0.3),bx(2.3,1.55,1.3,C.h,0,1.575,-2.55),bx(0.9,0.44,2.05,C.d,0,FL+0.22,-0.15));
  b.add(prism([[-3.7,2.6],[2.1,2.6],[1.55,3.12],[-2.6,3.3],[-3.7,2.95]],1.5,C.h2),bx(0.4,0.3,0.1,MT.inner,0.42,2.95,1.78,[-0.6,0,0]),bx(0.4,0.3,0.1,MT.inner,-0.42,2.95,1.78,[-0.6,0,0]),
    zc(0.14,0.16,0.5,MT.inner,[0.6,3.0,-3.0],8),zc(0.14,0.16,0.5,MT.inner,[-0.6,3.0,-3.0],8));
  b.add(beam([0,2.25,-3.0],[0,2.85,-9.3],0.68,0.2,C.h,10,[0.8,1]),prism([[-8.5,2.7],[-9.4,2.6],[-10.4,4.75],[-9.7,4.75]],0.14,C.h),bx(2.4,0.07,0.62,C.h,0,2.95,-8.7));
  /* trains */
  v.wheels=[];[[1.36,0.3,-1.0],[-1.36,0.3,-1.0],[0.14,0.27,4.0],[-0.14,0.27,4.0]].forEach(a=>{const w=wheel(a[1],0.2);w.position.set(a[0],a[1],a[2]);b.add(w);v.wheels.push(w);});b.add(bx(0.1,0.35,0.1,m,0,0.45,4.0));
  /* portes coulissantes */
  v.doors=[];[1,-1].forEach(q=>{const d=grp([q*1.17,0,-0.2],bx(0.05,1.55,2.0,C.h2,0,1.575,0),bx(0.06,0.6,0.9,GLASS,0,1.85,0.2));b.add(d);v.doors.push(d);});
  /* rotors */
  b.add(mesh(cyl(0.12,0.14,0.6,8),m,[0,3.5,0.2]));const rot=grp([0,3.85,0.2],mesh(cyl(0.32,0.32,0.16,10),m));v.blades=[];
  for(let i=0;i<4;i++){const p=new T.Group();p.rotation.y=i*Math.PI/2;const bl=grp(null,bx(0.42,0.04,7.4,MT.blade,0,0,4.0));p.add(bl);rot.add(p);v.blades.push(bl);}
  const disc=mesh(new T.CircleGeometry(7.75,40),DISC.clone(),[0,0.03,0],[-Math.PI/2,0,0]);disc.castShadow=false;disc.userData.fx=true;rot.add(disc);b.add(rot);v.rot=rot;v.disc=disc;
  const tr=grp([0.22,4.25,-9.95]);for(let i=0;i<4;i++){const p=new T.Group();p.rotation.x=i*Math.PI/2;p.add(bx(0.03,1.45,0.17,MT.blade,0,0.75,0));tr.add(p);}
  const td=mesh(new T.CircleGeometry(1.5,24),DISC.clone(),[0.02,0,0],[0,Math.PI/2,0]);td.castShadow=false;td.userData.fx=true;tr.add(td);b.add(tr,mesh(cyl(0.05,0.05,0.25,6),m,[0.1,4.25,-9.95],[0,0,Math.PI/2]));v.tr=tr;v.tdisc=td;
  /* armes de sabord */
  v.guns=[];[1,-1].forEach(q=>{const g=hmg();g.scale.setScalar(0.85);const piv=grp([q*0.9,FL+0.84,1.7],g);piv.rotation.y=q*Math.PI/2;g.position.set(0,0,0);b.add(piv,bx(0.06,0.3,0.06,m,q*1.11,1.6,1.7),seatBox(C.d,q*0.785,FL,1.7,q*Math.PI/2));v.guns.push({g,piv,q});
    v.seats.push({parent:b,p:[q*0.785,FL,1.7],ry:q*Math.PI/2,role:'EQP',posture:'sitgun',kind:'crew',label:'tireur de sabord'});});
  /* corde lisse */
  v.rope=grp([1.75,2.52,-0.2]);v.rope.add(bx(0.9,0.07,0.07,m,-0.42,0,0));v.ropeLine=mesh(cyl(0.03,0.03,1,6).translate(0,-0.5,0),ROPE);v.ropeLine.userData.soft=true;v.rope.add(v.ropeLine);v.rope.visible=false;b.add(v.rope);
  /* places */
  [1,-1].forEach(q=>{b.add(seatBox(C.d,q*0.5,FL,3.75));v.seats.push({parent:b,p:[q*0.5,FL,3.75],ry:0,role:'EQP',posture:'drive',kind:'crew',label:q>0?'pilote':'copilote'});
    b.add(bx(0.03,0.55,0.03,m,q*0.5,FL+0.5,3.95,[0.25,0,0]));});
  [1,-1].forEach(q=>{[0.45,-0.15,-0.75].forEach(z=>v.seats.push({parent:b,p:[q*0.62,FL,z],ry:q*Math.PI/2,role:'PAX',posture:'sit',kind:'pax'}));v.seats.push({parent:b,p:[q*0.55,FL,-1.2],ry:0,role:'PAX',posture:'sit',kind:'pax'});});
  v.exits=[[2.6,0.6],[-2.6,0.6],[3.2,-0.5],[-3.2,-0.5],[3.9,0.4],[-3.9,0.4],[4.3,-1.0],[-4.3,-1.0]];
  v.size=[16.2,15.5,4.8];v.states=['stop','move','open','fire','rope','dead'];v.wreck=mkWreckFx(2.4,1.6);v.root.add(v.wreck);v.riders=[];
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead',fly=st==='move'||st==='fire'||st==='rope';setBurnt(v,dead);
    const alt=st==='move'?5:st==='fire'?4:st==='rope'?11:0;k.alt+=(alt-k.alt)*Math.min(1,dt*0.9);k.spin+=(((st==='stop'||dead)?0:1)-k.spin)*Math.min(1,dt*0.8);
    k.open+=(((st==='open'||st==='fire'||st==='rope')?1:0)-k.open)*Math.min(1,dt*2.5);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.2);
    rot.rotation.y-=dt*k.spin*26;tr.rotation.x+=dt*k.spin*70;disc.material.opacity=0.2*k.spin*k.spin;td.material.opacity=0.22*k.spin*k.spin;
    v.blades.forEach(bl=>bl.rotation.x=(dead?0.22:0.05)*(1-k.spin));
    const hov=k.alt>0.3?1:0;b.position.y=k.alt+Math.sin(t*1.3)*0.12*hov;b.rotation.x=0.09*k.spd+Math.sin(t*0.9)*0.012*hov;b.rotation.z=dead?0.28:Math.sin(t*0.7)*0.02*hov;b.rotation.y=Math.sin(t*0.4)*0.03*hov;
    if(dead)b.position.y=0.35;
    v.doors.forEach(d=>d.position.z=-0.2-2.0*k.open);
    v.guns.forEach(a=>{a.piv.rotation.y=a.q*Math.PI/2+(st==='fire'?Math.sin(t*0.8+a.q)*0.35:0);a.g.rotation.x=st==='fire'?0.3:0.05;fxMG(a.g.userData.fx,t+a.q,st==='fire');});
    const rope=st==='rope'&&k.alt>8;v.rope.visible=st==='rope';const len=k.alt+2.4;v.ropeLine.scale.y=len;
    v.riders.forEach((u,i)=>{if(!u)return;const ph=(t*0.16+i*0.5)%1;u.hold.position.set(0.06,-1.9-ph*(k.alt+0.5),-0.3);u.root.visible=rope;});
    v.scroll=6*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* =========================================================
   4. Avion de transport tactique (bimoteur à hélices)
   ========================================================= */
function plane(side){const v=base('plane',side),C=hull(side),b=v.body,m=MT.metal,CY=2.35,RF=1.45;
  b.add(zc(RF,RF,16.2,C.h,[0,CY,0.4],14),beam([0,CY,8.3],[0,CY-0.35,11.6],RF,0.4,C.h,14),mesh(new T.SphereGeometry(0.4,10,8),C.d,[0,CY-0.35,11.6]),beam([0,CY,-7.5],[0,CY+1.45,-13.2],RF,0.42,C.h,14,[0.85,1]));
  b.add(slab([0,CY+1.02,8.55],[0,CY+0.42,10.2],1.9,0.5,GLASS),bx(1.75,0.5,0.9,MT.inner,0,CY+0.75,9.0,[0.35,0,0]));
  for(let i=0;i<6;i++)[1,-1].forEach(q=>b.add(mesh(cyl(0.16,0.16,0.04,10),MT.inner,[q*(RF-0.0),CY+0.45,5.5-i*1.9],[0,0,Math.PI/2])));
  b.add(bx(0.06,1.8,0.95,C.h2,RF-0.02,CY-0.2,-5.3));
  /* voilure haute, empennage */
  b.add(bx(26,0.3,3.0,C.h,0,CY+1.62,1.0),bx(3.3,0.55,4.6,C.h2,0,CY+1.48,1.0),prism([[-10.0,3.85],[-12.9,4.05],[-13.7,8.4],[-12.4,8.4]],0.24,C.h),bx(9.6,0.18,2.0,C.h,0,4.25,-12.3));
  [1,-1].forEach(q=>{b.add(bx(0.95,1.0,5.2,C.h2,q*1.55,1.4,-0.3),bx(0.12,0.5,0.12,m,q*1.72,0.75,-0.2));});
  v.wheels=[];[[1.72,0.5,-0.95],[1.72,0.5,0.55],[-1.72,0.5,-0.95],[-1.72,0.5,0.55],[0.18,0.38,7.6],[-0.18,0.38,7.6]].forEach(a=>{const w=wheel(a[1],0.3);w.position.set(a[0],a[1],a[2]);b.add(w);v.wheels.push(w);});b.add(bx(0.12,0.75,0.12,m,0,0.75,7.6));
  /* moteurs et hélices */
  v.props=[];[1,-1].forEach(q=>{b.add(zc(0.5,0.58,3.6,C.h2,[q*4.4,CY+1.2,2.3],12),zc(0.3,0.5,0.5,C.d,[q*4.4,CY+1.2,-0.1+0.4],10),bx(0.5,0.45,2.2,C.h2,q*4.4,CY+1.45,1.4));
    const p=grp([q*4.4,CY+1.2,4.25],zc(0.3,0.06,0.55,MT.metal,[0,0,0.12],10));for(let i=0;i<6;i++){const a=new T.Group();a.rotation.z=i*Math.PI/3;a.add(bx(0.24,1.85,0.05,MT.blade,0,1.05,0,[0,0.5,0]));p.add(a);}
    const d=mesh(new T.CircleGeometry(2.0,28),DISC.clone(),[0,0,0.05]);d.castShadow=false;d.userData.fx=true;p.add(d);p.userData.disc=d;b.add(p);v.props.push(p);});
  /* rampe arrière */
  b.add(slab([0,0.9,-7.5],[0,2.8,-11.9],2.0,0.06,MT.inner));
  v.ramp=grp([0,0.84,-7.3],bx(2.3,0.12,4.6,C.h2,0,0,-2.3));b.add(v.ramp);
  if(side==='enemy')b.add(bx(0.3,2.2,1.4,MT.mark,0,6.2,-12.9));
  for(let i=0;i<3;i++)v.seats.push({parent:v.root,p:[0,0,0],ry:Math.PI,role:'PAX',posture:'fall',kind:'jump'});
  for(let i=0;i<6;i++)v.seats.push({parent:v.root,p:[0,0,0],ry:Math.PI,role:'PAX',posture:'idle',kind:'pax',hidden:true});
  v.exits=[[-1.0,-13.6],[1.0,-13.6],[-2.2,-14.8],[2.2,-14.8],[-3.4,-16.0],[3.4,-16.0]];
  v.size=[24.8,26,8.4];v.states=['stop','move','open','drop','dead'];v.wreck=mkWreckFx(3.2,2.4);v.root.add(v.wreck);v.jumpers=[];
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead',fly=st==='move'||st==='drop';setBurnt(v,dead);
    k.alt+=((fly?9:0)-k.alt)*Math.min(1,dt*0.8);k.spin+=(((st==='stop'||dead)?0:1)-k.spin)*Math.min(1,dt*0.8);k.open+=(((st==='open'||st==='drop')?1:0)-k.open)*Math.min(1,dt*1.6);k.spd+=((fly?1:0)-k.spd)*Math.min(1,dt);
    v.props.forEach((p,i)=>{p.rotation.z+=dt*k.spin*(i?-1:1)*34;p.userData.disc.material.opacity=0.24*k.spin*k.spin;});
    const air=k.alt>0.5?1:0;b.position.y=k.alt+Math.sin(t*0.8)*0.2*air;b.rotation.z=dead?0.16:Math.sin(t*0.5)*0.04*air;b.rotation.x=dead?0.05:-0.03*air;
    const closed=0.41,opened=fly?-0.03:-0.184;v.ramp.rotation.x=closed+(opened-closed)*k.open;
    v.jumpers.forEach((u,i)=>{if(!u)return;const on=st==='drop'&&k.alt>7;u.root.visible=on;
      if(v.jumpAuto){const ph=(t*0.075+i/3)%1,e=Math.min(1,ph/0.09),q=Math.max(0,(ph-0.09)/0.91);u.want=ph<0.09?'fall':'chute';
        u.hold.position.set(Math.sin(i*2.1)*0.6,k.alt+0.3-e*2.2-q*(k.alt-2.2),-10-e*8.5-q*20);u.hold.rotation.x=0.5*Math.sin(Math.PI*Math.min(1,ph/0.12));}
      else{const ph=(t*0.2+i/3)%1;u.want='fall';u.hold.position.set(Math.sin(i*2.1)*0.5,k.alt+0.4-ph*ph*(k.alt-0.3),-9.5-ph*13);u.hold.rotation.x=0.9*Math.min(1,ph*4);}});
    v.scroll=12*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}


/* forme vue de dessus [[x,z],...] d'épaisseur donnée (voilures) */
function planform(pts,th,m,y){const sh=new T.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y,0);const o=new T.Mesh(g,m);o.castShadow=true;return o;}
function mirrorPts(pts){return pts.map(p=>[-p[0],p[1]]);}
const WATER=new T.MeshBasicMaterial({color:0x6fb3d2,transparent:true,opacity:0.5,depthWrite:false}),WAKE=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.55,depthWrite:false});
const GLASSD=new T.MeshStandardMaterial({color:CV(0x1b2228),roughness:0.2,metalness:0.3,transparent:true,opacity:0.9});
const TAIL=new T.MeshStandardMaterial({color:CV(0xb3261c),roughness:0.5});
function rotorSet(b,pos,len,n,chord){const rot=grp(pos,mesh(cyl(0.28,0.28,0.16,10),MT.metal)),blades=[];for(let i=0;i<n;i++){const p=new T.Group();p.rotation.y=i*Math.PI*2/n;const bl=grp(null,bx(chord,0.04,len,MT.blade,0,0,len/2+0.3));p.add(bl);rot.add(p);blades.push(bl);}
  const disc=mesh(new T.CircleGeometry(len+0.4,36),DISC.clone(),[0,0.03,0],[-Math.PI/2,0,0]);disc.castShadow=false;disc.userData.fx=true;rot.add(disc);b.add(rot);return {rot,blades,disc};}
function tailRotor(b,pos,r){const tr=grp(pos);for(let i=0;i<4;i++){const p=new T.Group();p.rotation.x=i*Math.PI/2;p.add(bx(0.03,r,0.15,MT.blade,0,r/2,0));tr.add(p);}const td=mesh(new T.CircleGeometry(r+0.05,22),DISC.clone(),[0.02,0,0],[0,Math.PI/2,0]);td.castShadow=false;td.userData.fx=true;tr.add(td);b.add(tr);return {tr,td};}

/* ================= 5. Embarcation d'assaut pneumatique ================= */
function zodiac(side){const v=base('zodiac',side),C=hull(side),b=v.body,m=MT.metal,tb=MT.blade,FL=0.08;
  [1,-1].forEach(q=>{b.add(zc(0.25,0.25,3.4,tb,[q*0.7,0.22,0],12),beam([q*0.7,0.22,1.7],[q*0.42,0.3,2.35],0.25,0.24,tb,12),beam([q*0.42,0.3,2.35],[0,0.4,2.72],0.24,0.2,tb,12),beam([q*0.7,0.22,-1.7],[q*0.7,0.27,-2.2],0.25,0.1,tb,12),
      mesh(new T.SphereGeometry(0.25,10,8),tb,[q*0.7,0.22,1.7]),mesh(new T.SphereGeometry(0.24,10,8),tb,[q*0.42,0.3,2.35]),bx(0.03,0.03,3.0,MT.rim,q*0.7,0.47,0));});
  b.add(mesh(new T.SphereGeometry(0.2,10,8),tb,[0,0.4,2.72]),bx(1.0,0.06,3.5,C.h2,0,0.05,0),bx(1.0,0.5,0.07,C.d,0,0.28,-1.72),bx(0.5,0.2,0.32,C.d,0,0.18,1.3),bx(0.05,0.03,1.5,MT.rim,0.36,0.11,0.2),bx(0.26,0.24,0.36,TAIL,-0.22,0.2,-1.4));
  const eng=grp([0,0.2,-1.78],bx(0.32,0.42,0.48,m,0,0.55,-0.2),bx(0.1,0.8,0.14,m,0,-0.05,-0.22),bx(0.04,0.04,0.6,m,0.1,0.45,0.28),mesh(cyl(0.13,0.13,0.03,8),m,[0,-0.42,-0.32],[Math.PI/2,0,0]));b.add(eng);
  const water=mesh(new T.CircleGeometry(13,48),WATER,[0,0.012,0],[-Math.PI/2,0,0]);water.castShadow=false;water.userData.fx=true;v.root.add(water);
  const wake=grp([0,0.02,0]);[1,-1].forEach(q=>{const w=mesh(new T.PlaneGeometry(0.9,6.5),WAKE,[q*0.9,0,-5.2],[-Math.PI/2,0,q*0.16]);w.castShadow=false;w.userData.fx=true;wake.add(w);});v.root.add(wake);
  v.seats.push({parent:b,p:[0.37,FL,-1.2],ry:-Math.PI/2,role:'PAX',posture:'drive',kind:'crew',label:'barreur'});
  [-0.45,0.3,1.05].forEach(z=>v.seats.push({parent:b,p:[0.37,FL,z],ry:-Math.PI/2,role:'PAX',posture:'sit',kind:'pax'}));
  [-0.85,-0.1,0.65].forEach(z=>v.seats.push({parent:b,p:[-0.37,FL,z],ry:Math.PI/2,role:'PAX',posture:'sit',kind:'pax'}));
  v.exits=[[1.7,2.3],[-1.7,2.3],[2.5,1.0],[-2.5,1.0],[0.9,3.6],[-0.9,3.6]];v.noScale=true;
  v.size=[4.9,1.9,1.1];v.states=['stop','move','open','dead'];v.wreck=mkWreckFx(0.6,0.8);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.5);
    b.position.y=dead?-0.22:Math.sin(t*1.7)*0.03+0.05*k.spd;b.rotation.x=-0.1*k.spd+Math.sin(t*1.3)*0.02;b.rotation.z=dead?0.3:Math.sin(t*1.1)*0.03;eng.rotation.y=Math.sin(t*0.6)*0.15*k.spd;
    wake.visible=k.spd>0.25;wake.children.forEach(w=>w.material.opacity=0.55*k.spd);v.scroll=7*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 6. Quad de reconnaissance ================= */
function quad(side){const v=base('quad',side),C=hull(side),b=v.body,m=MT.metal,R=0.3;
  b.add(bx(0.46,0.26,1.5,C.h,0,0.55,0),bx(0.3,0.12,0.8,C.d,0,0.8,-0.25),bx(0.4,0.22,0.45,C.h,0,0.72,0.45),bx(0.9,0.05,0.5,m,0,0.82,0.98),bx(0.9,0.05,0.55,m,0,0.8,-0.88),
    bx(0.5,0.3,0.4,C.h2,0,0.62,1.0),bx(0.12,0.1,0.05,LAMP,0.15,0.68,1.21),bx(0.12,0.1,0.05,LAMP,-0.15,0.68,1.21),slab([0,0.8,0.55],[0,1.2,0.2],0.05,0.05,m),bx(0.72,0.04,0.04,m,0,1.2,0.2),bx(0.55,0.3,0.42,C.d,0,0.98,-0.9),bx(0.3,0.22,0.3,C.d,0,0.96,1.0));
  [1,-1].forEach(q=>b.add(bx(0.34,0.05,0.55,C.h,q*0.5,0.68,0.82,[0.12,0,0]),bx(0.34,0.05,0.55,C.h,q*0.5,0.68,-0.75,[-0.12,0,0]),bx(0.2,0.04,0.5,m,q*0.36,0.4,0.08)));
  v.wheels=[];v.steer=[];[[1,0.75],[-1,0.75],[1,-0.75],[-1,-0.75]].forEach(a=>{const w=wheel(R,0.24),p=grp([a[0]*0.5,R,a[1]],w);b.add(p);v.wheels.push(w);if(a[1]>0)v.steer.push(p);});
  b.add(soft(mesh(cyl(0.006,0.01,1.3,5),m,[0.3,1.45,-1.05])));
  v.seats.push({parent:b,p:[0,0.42,0.08],ry:0,role:'PAX',posture:'drive',kind:'pax',label:'pilote'});v.exits=[[1.3,0.3]];
  v.size=[2.15,1.25,1.3];v.states=['stop','move','open','dead'];v.wreck=mkWreckFx(0.8,0.6);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*2);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*9/R);v.steer.forEach(p=>p.rotation.y=Math.sin(t*0.9)*0.2*k.spd);
    b.position.y=Math.sin(t*9)*0.015*k.spd-(dead?0.08:0);b.rotation.x=Math.sin(t*4.1)*0.012*k.spd;b.rotation.z=Math.sin(t*2.9)*0.015*k.spd+(dead?0.5:0);v.scroll=9*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 7. Char de combat chenillé ================= */
function tank(side){const en=side==='enemy',v=base(en?'tankE':'tank',side),C=hull(side),b=v.body,m=MT.metal;
  b.add(prism([[-3.3,0.72],[3.15,0.72],[3.55,1.2],[2.5,1.62],[-3.4,1.62],[-3.45,1.1]],2.3,C.h),bx(3.62,0.1,6.5,C.h,0,1.6,-0.15),bx(0.6,0.3,0.5,C.d,0.7,1.72,2.0,[-0.38,0,0]),zc(0.09,0.09,1.0,C.d,[-1.3,1.72,-2.9],8));
  v.wheels=[];[1,-1].forEach(q=>{b.add(bx(0.62,0.72,5.3,MT.tire,q*1.48,0.52,-0.1),xc(0.44,0.62,MT.tire,[q*1.48,0.6,2.6],14),xc(0.44,0.62,MT.tire,[q*1.48,0.6,-2.8],14),bx(0.05,0.5,5.9,C.h2,q*1.82,1.32,-0.15));
    for(let i=0;i<6;i++){const w=grp([q*1.5,0.38,-2.25+i*0.86],xc(0.36,0.66,MT.rim,null,12),bx(0.68,0.1,0.5,MT.tire,0,0,0));b.add(w);v.wheels.push(w);}});
  const tur=grp([0,1.65,-0.3]);b.add(tur);v.tur=tur;
  if(en)tur.add(mesh(new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2),C.h,[0,0,0],null,[1.3,0.72,1.5]),bx(1.2,0.3,0.5,C.h2,0,0.3,-1.5));
  else tur.add(prism([[-1.7,0],[1.25,0],[1.95,0.22],[1.35,0.7],[-1.7,0.7]],2.6,C.h),bx(2.2,0.35,0.7,C.h2,0,0.3,-2.0),bx(0.35,0.28,0.3,C.d,-0.7,0.84,0.5));
  tur.add(mesh(cyl(0.36,0.36,0.18,12),C.d,[0.55,en?0.7:0.79,-0.4]),mesh(cyl(0.3,0.3,0.06,12),C.d,[-0.55,en?0.66:0.73,-0.5]),soft(mesh(cyl(0.008,0.014,1.8,5),m,[-1.0,1.6,-1.3])));
  [1,-1].forEach(q=>[0,1,2].forEach(i=>tur.add(zc(0.045,0.045,0.22,C.d,[q*(en?1.15:1.33),0.4,0.2+i*0.15],6))));
  const mg=hmg();mg.scale.setScalar(0.8);mg.position.set(0.55,en?0.95:1.04,-0.6);tur.add(mg);
  const gun=grp([0,0.33,en?1.2:1.85],bx(0.9,0.5,0.5,C.h2,0,0,0.1),zc(0.09,0.075,5.0,C.d,[0,0,2.75],10),zc(0.125,0.125,0.8,C.d,[0,0,3.0],10),zc(0.1,0.1,0.25,C.d,[0,0,5.2],10));gun.userData.fx=mkFx(gun,5.35,0.24);tur.add(gun);const gz=gun.position.z;
  if(en)b.add(bx(3.64,0.16,0.7,MT.mark,0,1.63,1.9));
  v.size=[en?9.5:10.2,3.65,2.6];v.states=['stop','move','fire','dead'];v.wreck=mkWreckFx(2.3,1.7);v.root.add(v.wreck);let shot=0;
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead',fire=st==='fire';setBurnt(v,dead);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.3);k.yaw+=((fire?Math.sin(t*0.4)*0.8:dead?0.7:0)-k.yaw)*Math.min(1,dt*2);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*7/0.36);b.position.y=Math.sin(t*4.3)*0.015*k.spd-(dead?0.1:0);b.rotation.x=Math.sin(t*2.1)*0.008*k.spd;b.rotation.z=dead?0.04:0;tur.rotation.y=k.yaw;
    shot=fire?shot+dt:0;const ph=shot%3;k.rec+=((fire&&ph<0.12?0.45:0)-k.rec)*Math.min(1,dt*(ph<0.12?40:3.5));gun.position.z=gz-k.rec;gun.userData.fx.f.visible=fire&&ph<0.1;gun.userData.fx.t.visible=fire&&ph<0.5;gun.userData.fx.t.position.z=5.35+ph*170;gun.rotation.x=dead?0.14:0;
    fxMG(mg.userData.fx,t,false);v.scroll=7*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 8. Avion de chasse ================= */
function fighter(side){const v=base('fighter',side),C=hull(side),b=v.body,m=MT.metal,CY=1.9;
  b.add(beam([0,CY,5.0],[0,CY-0.12,7.9],0.55,0.04,C.d,12),beam([0,CY,1.2],[0,CY,5.0],0.82,0.55,C.h,12),beam([0,CY,-6.3],[0,CY,1.2],0.72,0.82,C.h,12,[1.45,1]),zc(0.5,0.56,0.9,MT.inner,[0,CY,-6.7],12));
  b.add(mesh(new T.SphereGeometry(1,14,10),GLASS,[0,CY+0.52,3.0],null,[0.42,0.5,1.3]),bx(0.5,0.1,1.9,MT.inner,0,CY+0.45,3.0));
  [1,-1].forEach(q=>b.add(bx(0.55,0.6,2.5,C.h2,q*0.98,CY-0.22,1.0),bx(0.5,0.5,0.06,MT.inner,q*0.98,CY-0.22,2.27)));
  const W=[[0.7,1.7],[4.9,-2.3],[4.9,-3.3],[0.7,-4.2]],H=[[0.7,-4.9],[2.8,-6.4],[2.8,-7.1],[0.7,-6.9]],X=[[0.55,4.3],[1.3,1.7],[0.55,1.7]];
  b.add(planform(W,0.14,C.h,CY+0.12),planform(mirrorPts(W),0.14,C.h,CY+0.12),planform(H,0.1,C.h,CY+0.05),planform(mirrorPts(H),0.1,C.h,CY+0.05),planform(X,0.1,C.h2,CY+0.12),planform(mirrorPts(X),0.1,C.h2,CY+0.12));
  b.add(prism([[-3.4,CY+0.55],[-6.5,CY+0.55],[-7.3,CY+3.0],[-6.3,CY+3.0]],0.14,C.h));
  [1,-1].forEach(q=>b.add(zc(0.07,0.07,2.6,MT.rim,[q*4.95,CY+0.05,-2.7],8),zc(0.12,0.12,2.3,C.d,[q*2.6,CY-0.28,-1.6],8),bx(0.08,0.25,0.9,C.h2,q*2.6,CY-0.1,-1.7)));
  b.add(beam([0,CY-0.82,-2.6],[0,CY-0.82,1.6],0.3,0.3,C.h2,10),beam([0,CY-0.82,1.6],[0,CY-0.82,2.3],0.3,0.05,C.h2,10),beam([0,CY-0.82,-3.3],[0,CY-0.82,-2.6],0.05,0.3,C.h2,10));
  const gear=grp(null,bx(0.1,0.85,0.1,m,0,0.7,4.0));const gw=[[0,0.25,4.0],[1.3,0.32,-1.4],[-1.3,0.32,-1.4]];v.wheels=[];gw.forEach(a=>{const w=wheel(a[1],0.2);w.position.set(a[0],a[1],a[2]);gear.add(w);v.wheels.push(w);});
  [1,-1].forEach(q=>gear.add(slab([q*1.3,0.4,-1.4],[q*0.75,1.25,-1.4],0.1,0.1,m)));b.add(gear);
  const ab=mesh(new T.ConeGeometry(0.45,2.6,10),FLAME,[0,CY,-8.3],[-Math.PI/2,0,0]);ab.castShadow=false;ab.userData.fx=true;b.add(ab);
  const gfx=mkFx(b,4.2,0.09);gfx.f.position.set(-0.65,CY+0.15,4.4);gfx.t.position.x=-0.65;gfx.t.position.y=CY+0.15;
  if(side==='enemy')b.add(bx(0.16,1.2,0.9,MT.mark,0,CY+2.2,-6.6));
  v.seats.push({parent:b,p:[0,1.25,2.75],ry:0,role:'PIL',posture:'drive',kind:'crew',label:'pilote'});
  v.size=[15.8,9.9,4.9];v.states=['stop','move','fire','dead'];v.wreck=mkWreckFx(2.2,1.8);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead',fly=st==='move'||st==='fire';setBurnt(v,dead);k.alt+=((fly?10:0)-k.alt)*Math.min(1,dt*0.9);k.spd+=((fly?1:0)-k.spd)*Math.min(1,dt);
    const air=k.alt>0.6?1:0;b.position.y=dead?-0.35:k.alt+Math.sin(t*0.9)*0.15*air;b.rotation.z=dead?0.22:Math.sin(t*0.6)*0.12*air;b.rotation.x=dead?0.06:(st==='fire'?0.1:-0.03)*air;
    gear.visible=k.alt<1.2;ab.visible=k.spd>0.4&&!dead;ab.scale.y=0.8+0.25*Math.sin(t*30);fxMG(gfx,t,st==='fire'&&k.alt>8);v.scroll=14*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 9. Hélicoptère de combat ================= */
function attackHelo(side){const v=base('heloAtk',side),C=hull(side),b=v.body,m=MT.metal;
  b.add(prism([[-2.4,0.9],[3.4,0.9],[4.8,1.15],[4.9,1.45],[4.3,1.62],[-2.4,1.62]],1.0,C.h),prism([[-2.4,1.6],[0.6,1.6],[0.6,2.74],[-1.6,2.86],[-2.4,2.5]],1.15,C.h));
  b.add(prism([[4.3,1.6],[3.5,2.27],[2.5,2.32],[2.5,1.6]],0.85,GLASS),prism([[2.5,1.6],[2.5,2.32],[2.0,2.74],[0.6,2.74],[0.6,1.6]],0.9,GLASS),bx(0.92,0.06,0.06,C.d,0,2.32,2.5),bx(0.5,0.4,0.25,MT.inner,0,1.75,4.0));
  [1,-1].forEach(q=>b.add(bx(0.3,0.36,0.1,MT.inner,q*0.42,2.35,0.64),zc(0.13,0.15,0.5,MT.inner,[q*0.45,2.45,-2.5],8),zc(0.2,0.2,1.5,C.d,[q*1.45,1.32,0.2],10),bx(0.12,0.2,0.6,C.h2,q*1.45,1.48,0.1),
      bx(0.3,0.12,0.5,C.h2,q*2.05,1.42,0.1),zc(0.075,0.075,1.5,MT.rim,[q*1.95,1.3,0.25],8),zc(0.075,0.075,1.5,MT.rim,[q*2.15,1.3,0.25],8)));
  b.add(bx(4.5,0.1,0.8,C.h,0,1.55,0.1),beam([0,2.05,-2.3],[0,2.35,-8.3],0.5,0.14,C.h,10,[0.8,1]),prism([[-7.6,2.2],[-8.5,2.1],[-9.2,4.1],[-8.6,4.1]],0.12,C.h),bx(2.2,0.06,0.5,C.h,0,2.5,-7.8));
  b.add(mesh(cyl(0.11,0.13,0.6,8),m,[0,3.1,-0.7]),mesh(new T.SphereGeometry(0.22,10,8),C.d,[0,3.78,-0.7]));
  const R_=rotorSet(b,[0,3.45,-0.7],6.0,4,0.38),TR=tailRotor(b,[0.18,3.6,-8.9],1.15);
  v.wheels=[];[[1.05,0.3,1.6],[-1.05,0.3,1.6],[0,0.18,-7.4]].forEach(a=>{const w=wheel(a[1],0.18);w.position.set(a[0],a[1],a[2]);b.add(w);v.wheels.push(w);});
  [1,-1].forEach(q=>b.add(slab([q*1.05,0.35,1.6],[q*0.45,1.0,1.6],0.08,0.08,m)));b.add(bx(0.07,0.9,0.07,m,0,0.65,-7.4,[0.3,0,0]));
  const chin=grp([0,0.82,3.7],mesh(cyl(0.16,0.16,0.14,10),m),zc(0.03,0.03,1.3,m,[0,-0.08,0.7],8),bx(0.1,0.12,0.3,m,0,-0.08,0.1));chin.userData.fx=mkFx(chin,1.35,0.06);chin.userData.fx.f.position.y=-0.08;chin.userData.fx.t.position.y=-0.08;b.add(chin);
  if(side==='enemy')b.add(bx(1.17,0.2,0.8,MT.mark,0,2.2,-1.4));
  v.seats.push({parent:b,p:[0,0.78,3.55],ry:0,role:'EQP',posture:'drive',kind:'crew',label:'tireur'},{parent:b,p:[0,1.22,1.95],ry:0,role:'EQP',posture:'drive',kind:'crew',label:'pilote'});
  v.size=[14.2,12.6,3.9];v.states=['stop','move','fire','dead'];v.wreck=mkWreckFx(2.0,1.4);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);const alt=st==='move'?6:st==='fire'?5:0;k.alt+=(alt-k.alt)*Math.min(1,dt*0.9);k.spin+=(((st==='stop'||dead)?0:1)-k.spin)*Math.min(1,dt*0.8);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.2);
    R_.rot.rotation.y-=dt*k.spin*28;TR.tr.rotation.x+=dt*k.spin*75;R_.disc.material.opacity=0.2*k.spin*k.spin;TR.td.material.opacity=0.22*k.spin*k.spin;R_.blades.forEach(bl=>bl.rotation.x=(dead?0.22:0.05)*(1-k.spin));
    const hov=k.alt>0.3?1:0;b.position.y=dead?0.3:k.alt+Math.sin(t*1.3)*0.12*hov;b.rotation.x=0.1*k.spd+Math.sin(t*0.9)*0.012*hov+(st==='fire'?0.06*hov:0);b.rotation.z=dead?0.32:Math.sin(t*0.7)*0.02*hov;
    chin.rotation.y=st==='fire'?Math.sin(t*0.9)*0.5:0;fxMG(chin.userData.fx,t,st==='fire'&&k.alt>3);v.scroll=7*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 10. Camion : transport de troupe ou logistique ================= */
function truck(side,logi){const v=base(logi?'truckLog':'truck',side),C=hull(side),b=v.body,m=MT.metal,R=0.55,FC=1.15,BED=1.35;
  b.add(bx(1.0,0.3,7.0,C.d,0,0.95,-0.1),bx(2.4,0.78,1.95,C.h,0,1.5,2.45),bx(2.4,0.1,1.55,C.h,0,2.85,2.27),bx(2.4,1.0,0.08,C.h,0,2.35,1.52),slab([0,1.9,3.4],[0,2.8,3.02],2.2,0.04,GLASS),
    bx(2.5,0.3,0.2,C.d,0,0.95,3.47),bx(1.6,0.5,0.06,C.d,0,1.5,3.44),bx(0.26,0.16,0.05,LAMP,0.95,1.3,3.44),bx(0.26,0.16,0.05,LAMP,-0.95,1.3,3.44),bx(1.9,0.3,0.3,C.d,0,1.75,3.1));
  [1,-1].forEach(q=>b.add(bx(0.09,0.95,0.09,C.h,q*1.15,2.36,3.05,[0.4,0,0]),bx(0.04,0.8,1.25,GLASS,q*1.19,2.32,2.3),bx(0.5,0.5,0.7,C.d,q*0.95,1.0,0.6)));
  b.add(bx(2.5,0.12,5.0,C.h2,0,BED-0.06,-1.1),bx(2.5,1.0,0.06,C.h,0,BED+0.5,1.38));[1,-1].forEach(q=>b.add(bx(0.06,0.5,5.0,C.h,q*1.22,BED+0.25,-1.1)));
  v.gate=grp([0,BED,-3.6],bx(2.5,0.5,0.06,C.h,0,0.25,0));b.add(v.gate);
  b.add(seatBox(C.d,0.6,FC,2.55),seatBox(C.d,-0.6,FC,2.55),mesh(new T.TorusGeometry(0.2,0.022,5,14),m,[0.6,FC+0.79,2.66],[-0.5,0,0]));
  v.seats.push({parent:b,p:[0.6,FC,2.55],ry:0,role:'CREW',posture:'drive',kind:'crew',label:'pilote'},{parent:b,p:[-0.6,FC,2.55],ry:0,role:'PAX',posture:'sit',kind:'crew',label:'chef de bord'});
  if(logi){b.add(bx(2.52,0.05,5.02,C.h2,0,BED+2.03,-1.1),bx(0.05,1.55,5.02,C.h2,1.24,BED+1.275,-1.1),bx(0.05,1.55,5.02,C.h2,-1.24,BED+1.275,-1.1),bx(2.52,1.55,0.05,C.h2,0,BED+1.275,1.39),bx(1.05,0.75,1.0,C.d,0.6,BED+0.375,-2.95),bx(1.05,0.75,1.0,C.d,-0.6,BED+0.375,-2.95),bx(0.9,0.6,0.9,C.d,0.3,BED+1.05,-2.95));
    [0,1,2].forEach(i=>b.add(bx(0.18,0.46,0.34,C.d,1.32,1.05,-0.4-i*0.4)));v.exits=[];}
  else{[1.25,-0.3,-1.9,-3.5].forEach(z=>{b.add(bx(2.46,0.05,0.05,m,0,BED+1.98,z));[1,-1].forEach(q=>b.add(bx(0.05,1.5,0.05,m,q*1.21,BED+1.25,z)));});b.add(bx(2.5,0.04,4.85,C.h2,0,BED+2.02,-1.12));
    [1,-1].forEach(q=>{b.add(bx(0.4,0.08,4.6,C.d,q*0.95,BED+0.4,-1.1));[0.9,0.0,-0.9,-1.8,-2.7].forEach(z=>v.seats.push({parent:b,p:[q*0.62,BED,z],ry:-q*Math.PI/2,role:'PAX',posture:'sit',kind:'pax'}));});
    v.exits=[[-0.8,-5.2],[0.8,-5.2],[-1.9,-4.6],[1.9,-4.6],[-2.8,-3.8],[2.8,-3.8],[-3.3,-2.6],[3.3,-2.6],[-3.5,-1.3],[3.5,-1.3]];}
  v.wheels=[];v.steer=[];[2.4,-1.5,-2.8].forEach(z=>[1,-1].forEach(q=>{const w=wheel(R,0.36),p=grp([q*1.05,R,z],w);b.add(p);v.wheels.push(w);if(z>0)v.steer.push(p);}));
  v.size=[7.2,2.5,logi?3.4:3.4];v.states=['stop','move','open','dead'];v.wreck=mkWreckFx(2.4,1.4);v.root.add(v.wreck);
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*1.6);k.open+=((st==='open'?1:0)-k.open)*Math.min(1,dt*2.5);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*8/R);v.steer.forEach(p=>p.rotation.y=Math.sin(t*0.6)*0.12*k.spd);b.position.y=Math.sin(t*5.5)*0.014*k.spd-(dead?0.12:0);b.rotation.x=Math.sin(t*2.5)*0.006*k.spd;b.rotation.z=dead?0.05:0;
    v.gate.rotation.x=-k.open*Math.PI;v.scroll=8*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

/* ================= 11. Véhicules civils : berline et camionnette ================= */
const TINTS=[['Bleu',0x3f5f8a],['Sable',0xc9b78f],['Anthracite',0x4a4e53],['Vert',0x4f6b52],['Jaune',0xd2a93a],['Blanc',0xe9e8e2]];
function civil(kind){const v=base(kind,'civ'),b=v.body,m=MT.metal,body=new T.MeshStandardMaterial({roughness:0.55,metalness:0.1});v.tint=h=>{SETC(body.color,h);};v.tint(TINTS[0][1]);v.doors=[];v.wheels=[];v.steer=[];
  const wl=(R,w,x,z)=>[1,-1].forEach(q=>{const ww=wheel(R,w),p=grp([q*x,R,z],ww);b.add(p);v.wheels.push(ww);if(z>0)v.steer.push(p);});
  if(kind==='berline'){b.add(prism([[-2.25,0.3],[2.25,0.3],[2.3,0.62],[2.0,0.82],[0.95,0.9],[-1.75,0.9],[-2.3,0.8]],1.78,body),prism([[-1.7,0.88],[0.95,0.88],[0.35,1.4],[-1.1,1.4]],1.5,GLASSD),bx(1.44,0.05,1.5,body,0,1.42,-0.38),bx(1.53,0.5,0.08,body,0,1.14,-0.36),
      bx(1.8,0.16,0.12,m,0,0.42,2.28),bx(1.8,0.16,0.12,m,0,0.42,-2.28),bx(0.3,0.1,0.05,LAMP,0.62,0.68,2.3),bx(0.3,0.1,0.05,LAMP,-0.62,0.68,2.3),bx(0.3,0.1,0.05,TAIL,0.62,0.74,-2.3),bx(0.3,0.1,0.05,TAIL,-0.62,0.74,-2.3));
    [1,-1].forEach(q=>{const d=grp([q*0.9,0,0.85],bx(0.04,0.5,1.15,body,0,0.63,-0.6),bx(0.03,0.4,0.9,GLASSD,-q*0.06,1.1,-0.62,[0,0,q*0.22]));d.userData.q=q;b.add(d);v.doors.push(d);});
    wl(0.32,0.22,0.8,1.38);wl(0.32,0.22,0.8,-1.38);v.size=[4.6,1.8,1.45];v.R=0.32;}
  else{b.add(bx(2.0,1.75,3.4,body,0,1.35,-0.95),prism([[0.75,0.48],[2.55,0.48],[2.7,0.95],[2.5,1.25],[1.55,2.2],[0.75,2.22]],2.0,body),slab([0,1.3,2.5],[0,2.15,1.62],1.8,0.03,GLASSD),bx(0.5,0.12,2.0,body,0,2.24,0.5),
      bx(2.04,0.2,0.14,m,0,0.55,2.66),bx(2.04,0.2,0.14,m,0,0.55,-2.68),bx(0.26,0.14,0.05,LAMP,0.75,0.95,2.71),bx(0.26,0.14,0.05,LAMP,-0.75,0.95,2.71),bx(0.03,1.3,0.04,m,-1.01,1.3,-0.4),bx(0.03,0.04,1.3,m,-1.01,1.95,-1.05));
    [1,-1].forEach(q=>{b.add(bx(0.03,0.6,0.85,GLASSD,q*1.0,1.7,1.25),bx(0.12,0.3,0.05,TAIL,q*0.88,1.2,-2.68));const d=grp([q*0.99,0,-2.67],bx(0.97,1.62,0.05,body,-q*0.49,1.36,0),bx(0.6,0.5,0.03,GLASSD,-q*0.49,1.8,-0.03));d.userData.q=q;b.add(d);v.doors.push(d);});
    wl(0.36,0.24,0.88,1.7);wl(0.36,0.24,0.88,-1.9);v.size=[5.4,2.0,2.3];v.R=0.36;}
  v.states=['stop','move','open','dead'];v.wreck=mkWreckFx(kind==='berline'?1.2:1.8,1);v.root.add(v.wreck);const van=kind!=='berline';
  v.update=(dt,st)=>{const k=v.k;v.t+=dt;const t=v.t,dead=st==='dead';setBurnt(v,dead);k.spd+=((st==='move'?1:0)-k.spd)*Math.min(1,dt*2);k.open+=((st==='open'?1:0)-k.open)*Math.min(1,dt*3);
    v.wheels.forEach(w=>w.rotation.x+=dt*k.spd*9/v.R);v.steer.forEach(p=>p.rotation.y=Math.sin(t*0.7)*0.12*k.spd);b.position.y=Math.sin(t*7.5)*0.008*k.spd-(dead?0.08:0);b.rotation.z=dead?0.06:0;
    v.doors.forEach(d=>d.rotation.y=-d.userData.q*k.open*(van?1.9:1.15));v.scroll=9*k.spd;if(dead)v.wreck.userData.update(t);};
  return v;}

const CATALOG=[
  {id:'vl',pax:['std','neige','nrbc','fs'],cat:'sol',side:'ally',name:'Véhicule léger 4x4',make:()=>light('ally',false),info:{Dimensions:'5,0 × 2,2 × 2,1 m, 2,6 m avec l\'arme',Places:'Pilote, chef de bord, tireur en tourelleau, 2 passagers',Armement:'Mitrailleuse sur circulaire de toit',Mobile:'Roues directrices, 4 portières, circulaire',Sortie:'Par les quatre portières'}},
  {id:'quad',pax:['fs','std','neige','nrbc'],cat:'sol',side:'ally',name:'Quad de reconnaissance',make:()=>quad('ally'),info:{Dimensions:'2,15 × 1,25 × 1,3 m',Places:'Un pilote',Armement:'Aucun, arme individuelle',Mobile:'Roues directrices',Sortie:'Le pilote met pied à terre à côté de l\'engin'}},
  {id:'apc',pax:['std','neige','nrbc','fs'],cat:'sol',side:'ally',name:'Blindé à roues, transport',make:()=>armored('ally','apc'),info:{Dimensions:'7,8 × 2,9 × 2,4 m, 3,0 m avec le tourelleau',Places:'Équipage sous blindage, 8 fantassins sur deux banquettes face à face',Armement:'Mitrailleuse en tourelleau téléopéré',Mobile:'8 roues dont 4 directrices, rampe arrière, tourelleau',Sortie:'Par la rampe arrière, en éventail'}},
  {id:'canon',cat:'sol',side:'ally',name:'Blindé à roues, canon',make:()=>armored('ally','canon'),info:{Dimensions:'Même caisse, 3,1 m en haut de tourelle, canon débordant de 1,2 m',Places:'Équipage sous blindage, pas de fantassins',Armement:'Canon en tourelle biplace, recul et départ de coup animés',Mobile:'Tourelle, canon, roues directrices',Sortie:'Aucun débarquement'}},
  {id:'tank',cat:'sol',side:'ally',name:'Char de combat',make:()=>tank('ally'),info:{Dimensions:'Caisse 7,0 m, 10,2 m avec le canon, largeur 3,65 m, hauteur 2,6 m',Places:'Équipage sous blindage',Armement:'Canon de gros calibre, mitrailleuse de toit',Mobile:'Train de roulement chenillé, tourelle, recul du canon',Sortie:'Aucun débarquement'}},
  {id:'truck',pax:['std','neige','nrbc','fs'],cat:'sol',side:'ally',name:'Camion, transport de troupe',make:()=>truck('ally',false),info:{Dimensions:'7,2 × 2,5 × 3,4 m',Places:'Pilote, chef de bord, 10 fantassins sur deux banquettes',Armement:'Aucun',Mobile:'Roues directrices, hayon',Sortie:'Par l\'arrière, hayon rabattu'}},
  {id:'truckLog',pax:['std','neige','nrbc','fs'],cat:'sol',side:'ally',name:'Camion logistique',make:()=>truck('ally',true),info:{Dimensions:'7,2 × 2,5 × 3,4 m',Places:'Pilote et chef de bord',Chargement:'Plateau bâché, caisses à l\'arrière, jerricans sur le flanc',Mobile:'Roues directrices, hayon'}},
  {id:'helo',pax:['std','neige','nrbc','fs','nageur'],cat:'air',side:'ally',name:'Hélicoptère de manœuvre',make:()=>helo('ally'),info:{Dimensions:'Fuselage 16 m, rotor 15,5 m, hauteur 4,8 m',Places:'2 pilotes, 2 tireurs de sabord, 8 passagers',Armement:'2 mitrailleuses de sabord',Mobile:'Rotors, portes coulissantes, armes de sabord, potence et corde lisse',Sortie:'Par les deux portes latérales, ou à la corde côté gauche'}},
  {id:'heloAtk',cat:'air',side:'ally',name:'Hélicoptère de combat',make:()=>attackHelo('ally'),info:{Dimensions:'Fuselage 14 m, rotor 12,6 m, hauteur 3,9 m',Places:'Tireur à l\'avant, pilote à l\'arrière, en tandem',Armement:'Canon sous le nez, paniers à roquettes et missiles sous les ailettes',Mobile:'Rotors, canon orientable'}},
  {id:'plane',pax:['paraAuto','paraFS','std','neige','nrbc','fs'],cat:'air',side:'ally',name:'Avion de transport tactique',make:()=>plane('ally'),info:{Dimensions:'Longueur 24,8 m, envergure 26 m, dérive à 8,4 m',Places:'Équipage non visible, soute pour une section',Armement:'Aucun',Mobile:'Hélices, rampe arrière',Sortie:'Par la rampe : au sol (posé d\'assaut) ou en vol. Le largage demande une tenue para : chute libre en para FS, voile ronde en ouverture automatique'}},
  {id:'fighter',cat:'air',side:'ally',name:'Avion de chasse',make:()=>fighter('ally'),info:{Dimensions:'Longueur 15,8 m, envergure 9,9 m, dérive à 4,9 m',Places:'Un pilote sous verrière',Armement:'Canon, missiles en bout d\'aile et sous voilure, réservoir ventral',Mobile:'Train rentré en vol, postcombustion',États:'« Tir » : passe canon en léger piqué'}},
  {id:'zodiac',pax:['nageur','fs','std'],cat:'eau',side:'ally',name:'Embarcation d\'assaut pneumatique',make:()=>zodiac('ally'),info:{Dimensions:'4,9 × 1,9 m, boudins de 50 cm',Places:'Un barreur et 6 équipiers assis sur les boudins',Armement:'Aucun, armes individuelles',Mobile:'Moteur hors-bord, assiette cabrée et sillage en route',Sortie:'Par l\'avant et les côtés, à la plage'}},
  {id:'berline',cat:'civ',side:'civ',name:'Berline',tints:TINTS,make:()=>civil('berline'),info:{Dimensions:'4,6 × 1,8 × 1,45 m',Places:'Occupants non représentés, vitres sombres',Teintes:'Six couleurs au choix pour varier les véhicules d\'une scène',Mobile:'Roues directrices, portières avant'}},
  {id:'van',cat:'civ',side:'civ',name:'Camionnette',tints:TINTS,make:()=>civil('van'),info:{Dimensions:'5,4 × 2,0 × 2,3 m',Places:'Occupants non représentés, vitres sombres',Teintes:'Six couleurs au choix',Mobile:'Roues directrices, portes arrière battantes'}},
  {id:'pickup',cat:'en',side:'enemy',name:'Pick-up armé',make:()=>light('enemy',true),info:{Dimensions:'5,0 × 2,2 × 2,1 m, arme à 2,5 m',Places:'Pilote, passager, tireur debout dans la benne',Armement:'Mitrailleuse lourde sur affût, tir par-dessus la cabine',Mobile:'Roues directrices, portières, affût',Sortie:'Par les deux portières'}},
  {id:'apcE',cat:'en',side:'enemy',name:'Blindé ennemi',make:()=>armored('enemy','enemy'),info:{Dimensions:'7,8 × 2,9 × 2,4 m, 2,95 m avec la tourelle',Places:'Équipage sous blindage, 8 fantassins',Armement:'Canon léger en tourelle monoplace',Mobile:'8 roues, rampe arrière, tourelle',Sortie:'Par la rampe arrière'}},
  {id:'tankE',cat:'en',side:'enemy',name:'Char ennemi',make:()=>tank('enemy'),info:{Dimensions:'Caisse 7,0 m, 9,5 m avec le canon',Places:'Équipage sous blindage',Armement:'Canon de gros calibre, tourelle en dôme',Mobile:'Chenilles, tourelle, recul du canon'}}];
const CATS=[['sol','Terrestres'],['air','Aériens'],['eau','Nautiques'],['civ','Civils'],['en','Ennemis']];
window.Vehicles={PALETTES,applyPalette,CATALOG,CATS,GLASS};
})();
