/* =========================================================
   Équipement des personnages (modèle Quaternius UAL, CC0)
   Toutes les cotes sont en mètres, dans le repère du corps
   en pose T (pieds à y=0, regard vers +z, droite du corps = -x).
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);

/* ---------- palettes ---------- */
const PALETTES={
  lisible:{name:'Lisibilité',
    ally:{body:0xe9e8e3,joint:0xbfc1be,vest:0x8a9094,pouch:0x747a7e,helm:0x6c7277,pack:0x7d8387,strap:0x5a5f63},
    enemy:{body:0xc23b2e,joint:0x9b2c22,vest:0x6d2a22,pouch:0x5a211b,helm:0x6d2a22,pack:0x6d2a22,strap:0x4a1a15},
    snow:{body:0xf4f5f3,joint:0xd9dcda,vest:0xe3e5e2,pouch:0xcfd3d1,helm:0xe9ebe8,pack:0xdfe2df,strap:0x9aa0a3},
    nbc:{body:0xd5dac6,joint:0xb4ba9f,vest:0x8a9094,pouch:0x747a7e,helm:0x6c7277,pack:0x7d8387,strap:0x5a5f63},
    fs:{body:0xe9e8e3,joint:0xbfc1be,vest:0x565c61,pouch:0x474c50,helm:0x3f4448,pack:0x50565a,strap:0x34383b},
    pilot:{body:0x8f9c7a,joint:0x7a8668},diver:{body:0x4d555c,joint:0x3b4248},ghil:{body:0x77794f,joint:0x656743},ghilS:{body:0xe9ebe8,joint:0xd0d4d1},
    weapon:0x2a2c2f,metal:0x3b3e42,tube:0x55604a,wood:0x7a5a3c,flight:0x5c6650,neo:0x1f2326,canopy:0x9aa0a4,canopy2:0x868d91,hoodnbc:0x7b8468,hoodfs:0x2b2e31,eband:0xc23b2e},
  realiste:{name:'Réaliste',
    ally:{body:0x555c49,joint:0x464c3c,vest:0x7d6f53,pouch:0x6b5f47,helm:0x6a6553,pack:0x6f6a55,strap:0x4b4a3d},
    enemy:{body:0x6b5f4c,joint:0x5a503f,vest:0x4a4436,pouch:0x40392d,helm:0x3a3a36,pack:0x4a4436,strap:0x33302a},
    snow:{body:0xe6e8e6,joint:0xc9cdcb,vest:0xd7dad6,pouch:0xc2c6c3,helm:0xdfe2df,pack:0xd2d5d1,strap:0x8d9291},
    nbc:{body:0x3f4a3a,joint:0x333c2f,vest:0x7d6f53,pouch:0x6b5f47,helm:0x6a6553,pack:0x6f6a55,strap:0x4b4a3d},
    fs:{body:0x6f6a52,joint:0x5c5843,vest:0x4a4f3e,pouch:0x3f4435,helm:0x4a4a3c,pack:0x4c5040,strap:0x33362c},
    pilot:{body:0x6f7a5c,joint:0x606a50},diver:{body:0x25292c,joint:0x1b1e21},ghil:{body:0x5b6040,joint:0x4c5035},ghilS:{body:0xdfe2df,joint:0xc6cac8},
    weapon:0x222324,metal:0x333537,tube:0x4f5a46,wood:0x6b4a2e,flight:0x4a523f,neo:0x16191b,canopy:0x5d6550,canopy2:0x4f5745,hoodnbc:0x39432f,hoodfs:0x1f2224,eband:0xc23b2e}
};
const M={};
const LIN=!window.SOLDIER_GEAR_RAW;
function mat(k,c){if(!M[k]){M[k]=new T.MeshStandardMaterial({roughness:0.85,metalness:0.0,skinning:/(body|joint)$/.test(k)});if(/helm$|canopy|neo|hood/.test(k))M[k].side=T.DoubleSide;}M[k].color.setHex(c);if(LIN)M[k].color.convertSRGBToLinear();return M[k];}
function fx(c,o){const m=new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.8},o||{}));if(LIN){m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear();}return m;}
const FIX={yel:fx(0xe3b23c,{roughness:0.6,side:T.DoubleSide}),white:fx(0xf4f4f1),red:fx(0xc62828,{roughness:0.7}),orange:fx(0xe8702a,{roughness:0.7,side:T.DoubleSide}),
  visor:fx(0x1d2226,{roughness:0.15,metalness:0.3,side:T.DoubleSide}),phelm:fx(0xdfe2e2,{roughness:0.45,side:T.DoubleSide}),steel:fx(0x7d8287,{roughness:0.5,metalness:0.4}),
  black:fx(0x202224,{roughness:0.9}),screen:fx(0x2c5f73,{roughness:0.3,emissive:0x0d2530}),lead:fx(0x6a6e73,{roughness:0.6}),
  o2:fx(0x5f7d4a,{roughness:0.6}),water:new T.MeshBasicMaterial({color:0x4d9fc4,transparent:true,opacity:0.22,side:T.DoubleSide,depthWrite:false}),
  boot:fx(0x3a3632,{roughness:0.9}),tuft:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}),sand:fx(0xb9a57a,{side:T.DoubleSide}),rubber:fx(0x2a2f2b,{roughness:0.7}),nvg:fx(0x5fae6a,{roughness:0.3,emissive:0x1d4a25}),dogbag:fx(0x7d745f,{roughness:0.95})};
let PAL=PALETTES.lisible;
function applyPalette(key){PAL=PALETTES[key]||PALETTES.lisible;
  ['ally','enemy','snow','nbc','fs'].forEach(s=>{const p=PAL[s];for(const k in p)mat(s+k,p[k]);});
  ['pilot','diver','ghil','ghilS'].forEach(s=>{mat(s+'body',PAL[s].body);mat(s+'joint',PAL[s].joint);});
  ['weapon','metal','tube','wood','flight','neo','canopy','canopy2','hoodnbc','hoodfs','eband'].forEach(k=>mat(k,PAL[k]));}
applyPalette('lisible');
const G=(k,side)=>M[(side||'')+k];

/* ---------- géométries de base ---------- */
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const cyl=(r1,r2,h,s,open)=>new T.CylinderGeometry(r1,r2,h,s||10,1,!!open);
function mesh(geo,m,p,r,s){const o=new T.Mesh(geo,m);if(p)o.position.set(p[0],p[1],p[2]);if(r)o.rotation.set(r[0],r[1],r[2]);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;return o;}
function group(){const g=new T.Group();for(let i=0;i<arguments.length;i++)g.add(arguments[i]);return g;}
/* cylindre d'axe z : rayon arrière, rayon avant, longueur */
function zc(rb,rf,len,m,p,seg){return mesh(cyl(rf,rb,len,seg||10),m,p,[Math.PI/2,0,0]);}
/* barre entre deux points */
function bar(a,b,w,t,m){const A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),d=B.clone().sub(A),L=d.length();const o=new T.Mesh(box(w,t,L),m);
  o.position.copy(A).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(Z,d.normalize());o.castShadow=true;return o;}
function ribbon(pts,w,t,m){const g=new T.Group();for(let i=0;i<pts.length-1;i++)g.add(bar(pts[i],pts[i+1],w,t,m));return g;}
function tube(pts,r,m,seg){const g=new T.Group();for(let i=0;i<pts.length-1;i++){const A=new T.Vector3().fromArray(pts[i]),B=new T.Vector3().fromArray(pts[i+1]),d=B.clone().sub(A),L=d.length();
    const o=new T.Mesh(cyl(r,r,L,seg||6),m);o.position.copy(A).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(Y,d.normalize());o.castShadow=true;g.add(o);}return g;}
/* coque ellipsoïdale à bord variable : rim(theta) = hauteur du bord, theta=0 vers l'avant */
function shellGeo(a,b,c,rim,segT,segV){segT=segT||24;segV=segV||7;const pos=[],idx=[];
  for(let j=0;j<=segV;j++){const v=j/segV;for(let i=0;i<=segT;i++){const th=i/segT*Math.PI*2,ry=rim(th),y=ry+(b-ry)*Math.cos(v*Math.PI/2);
    const s=y>=0?Math.sqrt(Math.max(0,1-(y/b)*(y/b))):1;pos.push(a*s*Math.sin(th),y,c*s*Math.cos(th));}}
  for(let j=0;j<segV;j++)for(let i=0;i<segT;i++){const p=j*(segT+1)+i,q=p+segT+1;idx.push(p,q,p+1,q,q+1,p+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
function bandGeo(a,b,c,y0,y1,infl,th0,th1,seg){seg=seg||24;th0=th0||0;th1=th1==null?Math.PI*2:th1;const pos=[],idx=[];
  for(let j=0;j<2;j++){const y=j?y1:y0,s=y>=0?Math.sqrt(Math.max(0,1-(y/b)*(y/b))):1;for(let i=0;i<=seg;i++){const th=th0+(th1-th0)*i/seg;pos.push((a+infl)*s*Math.sin(th),y,(c+infl)*s*Math.cos(th));}}
  for(let i=0;i<seg;i++){const p=i,q=p+seg+1;idx.push(p,p+1,q,q,p+1,q+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
/* plaque à coins hauts coupés */
function plateGeo(w,h,d,cut){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y-cut);s.lineTo(x-cut,y);s.lineTo(-x+cut,y);s.lineTo(-x,y-cut);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g;}
function soft(o){o.traverse(n=>{n.userData.soft=true;});return o;}
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* =========================================================
   ARMES : origine à la poignée, canon vers +z, dessus vers +y
   userData : butt=[y,z] centre de la plaque de couche, fore = z de la main faible
   ========================================================= */
function bipod(z,y,m){const fold=group(zc(0.006,0.006,0.24,m,[0.022,y-0.012,z-0.12],6),zc(0.006,0.006,0.24,m,[-0.022,y-0.012,z-0.12],6));
  const open=group(tube([[0.012,y,z],[0.11,y-0.25,z+0.03]],0.006,m),tube([[-0.012,y,z],[-0.11,y-0.25,z+0.03]],0.006,m));open.visible=false;return {fold,open};}
function hk(kind,o){const w=G('weapon'),m=G('metal'),L=kind==='carbine'?0.19:kind==='dmr'?0.30:0.26,bl=kind==='dmr'?0.22:0.15,z0=0.1475;
  const g=group(
    mesh(box(0.044,0.078,0.215),w,[0,0.036,0.04]),                       // boîtier
    mesh(box(0.05,0.052,L),w,[0,0.043,z0+L/2]),                          // garde-main
    zc(0.009,0.009,bl,m,[0,0.043,z0+L+bl/2],8),                          // canon
    zc(0.0125,0.0125,0.045,m,[0,0.043,z0+L+bl],8),                       // cache-flamme
    zc(0.017,0.017,0.16,w,[0,0.04,-0.145],8),                            // tube de crosse
    mesh(box(0.04,0.115,0.085),w,[0,0.02,-0.262]),                       // crosse
    mesh(box(0.03,0.085,0.04),w,[0,-0.042,-0.012],[0.28,0,0]),           // poignée
    mesh(box(0.03,0.018,0.11),w,[0,0.083,0.04]));                        // rail
  if(kind==='dmr'){g.add(mesh(box(0.03,0.105,0.07),m,[0,-0.05,0.085],[0.08,0,0]));
    g.add(zc(0.017,0.017,0.27,m,[0,0.124,0.04]),zc(0.021,0.026,0.07,m,[0,0.124,0.2]),zc(0.022,0.02,0.045,m,[0,0.124,-0.115]),mesh(cyl(0.012,0.012,0.028,8),m,[0,0.148,0.05]),
      mesh(box(0.02,0.03,0.02),w,[0,0.1,-0.03]),mesh(box(0.02,0.03,0.02),w,[0,0.1,0.11]));
    const b=bipod(z0+L-0.03,0.017,m);g.add(b.fold,b.open);g.userData.bipod=b;g.userData.fore=0.28;}
  else{g.add(mesh(box(0.027,0.125,0.058),m,[0,-0.06,0.085],[0.16,0,0]));                 // chargeur
    g.add(mesh(box(0.036,0.045,0.07),m,[0,0.113,0.035]),mesh(box(0.012,0.028,0.012),w,[0,0.094,z0+L-0.02]));   // viseur, guidon
    g.userData.fore=kind==='carbine'?0.23:0.26;}
  if(o&&o.supp)g.add(zc(0.021,0.021,0.17,FIX.black,[0,0.043,z0+L+bl+0.09],10),mesh(box(0.034,0.034,0.075),FIX.black,[0.032,0.07,z0+L-0.07]));
  g.userData.butt=[0.02,-0.305];g.userData.id=kind;return g;}
function sniper(ghil,cols){const w=G('weapon'),m=G('metal');
  const g=group(
    mesh(box(0.046,0.065,0.30),w,[0,0.035,0.07]),mesh(box(0.042,0.045,0.26),w,[0,0.028,0.35]),
    zc(0.013,0.011,0.50,m,[0,0.05,0.47],8),zc(0.023,0.023,0.22,FIX.black,[0,0.05,0.83],10),
    mesh(box(0.036,0.11,0.26),w,[0,0.012,-0.21]),mesh(box(0.03,0.03,0.12),w,[0,0.085,-0.2]),
    mesh(box(0.03,0.085,0.04),w,[0,-0.042,-0.012],[0.28,0,0]),mesh(box(0.03,0.075,0.085),m,[0,-0.04,0.095]),
    mesh(cyl(0.006,0.006,0.05,6),m,[-0.045,0.045,-0.02],[0,0,1.2]),mesh(new T.SphereGeometry(0.011,6,5),m,[-0.07,0.036,-0.02]),
    zc(0.018,0.018,0.34,m,[0,0.127,0.06]),zc(0.026,0.031,0.09,m,[0,0.127,0.265]),zc(0.024,0.022,0.06,m,[0,0.127,-0.13]),
    mesh(cyl(0.014,0.014,0.03,8),m,[0,0.153,0.07]),mesh(cyl(0.014,0.014,0.03,8),m,[-0.027,0.127,0.07],[0,0,Math.PI/2]),
    mesh(box(0.02,0.035,0.02),w,[0,0.092,-0.03]),mesh(box(0.02,0.035,0.02),w,[0,0.092,0.14]));
  const b=bipod(0.44,0.005,m);g.add(b.fold,b.open);g.userData.bipod=b;
  if(ghil){const r=rng(77);const sam=()=>{const z=-0.3+r()*1.2,a=r()*6.283;return {p:new T.Vector3(Math.sin(a)*0.03,0.05+Math.cos(a)*0.035,z),nrm:new T.Vector3(Math.sin(a),Math.cos(a),0)};};
    g.add(soft(mesh(tuftGeo(26,r,sam,new T.Vector3(0,-1,0),0.8,cols),FIX.tuft)));
    [0.3,0.52,0.66].forEach(z=>g.add(zc(0.0145,0.0145,0.05,FIX.sand,[0,0.05,z],8)));}
  g.userData.butt=[0.012,-0.34];g.userData.fore=0.3;g.userData.id='sniper';return g;}
function lmg(){const w=G('weapon'),m=G('metal');
  const g=group(
    mesh(box(0.055,0.09,0.31),w,[0,0.04,0.075]),mesh(box(0.058,0.022,0.2),w,[0,0.096,0.07]),mesh(box(0.052,0.055,0.15),w,[0,0.03,0.305]),
    zc(0.011,0.011,0.26,m,[0,0.05,0.51],8),zc(0.014,0.014,0.04,m,[0,0.05,0.655],8),mesh(box(0.012,0.035,0.012),m,[0,0.08,0.39]),
    mesh(box(0.04,0.1,0.23),w,[0,0.025,-0.195]),mesh(box(0.03,0.085,0.04),w,[0,-0.042,-0.012],[0.28,0,0]),
    mesh(box(0.085,0.11,0.13),G('tube'),[0.012,-0.06,0.105]),mesh(box(0.036,0.04,0.07),m,[0,0.127,0.03]),
    mesh(box(0.012,0.012,0.1),m,[0.0,0.12,0.25]));
  const b=bipod(0.36,0.0,m);g.add(b.fold,b.open);g.userData.bipod=b;g.userData.butt=[0.025,-0.31];g.userData.fore=0.3;g.userData.id='lmg';return g;}
function pkm(){const w=G('weapon'),m=G('metal'),wd=G('wood');
  const g=group(
    mesh(box(0.05,0.085,0.36),w,[0,0.04,0.09]),mesh(box(0.052,0.02,0.22),w,[0,0.092,0.08]),
    zc(0.011,0.010,0.52,m,[0,0.05,0.53],8),zc(0.011,0.017,0.07,m,[0,0.05,0.825],8),zc(0.009,0.009,0.3,m,[0,0.02,0.42],6),
    mesh(box(0.035,0.12,0.25),wd,[0,0.005,-0.215]),mesh(box(0.03,0.085,0.04),wd,[0,-0.042,-0.012],[0.28,0,0]),
    mesh(box(0.075,0.12,0.2),G('tube'),[0.0,-0.075,0.12]),mesh(box(0.014,0.014,0.09),m,[0,0.108,0.3]));
  const b=bipod(0.6,0.02,m);g.add(b.fold,b.open);g.userData.bipod=b;g.userData.butt=[0.005,-0.34];g.userData.fore=0.27;g.userData.id='pkm';return g;}
function ak(){const w=G('weapon'),m=G('metal'),wd=G('wood');
  const g=group(
    mesh(box(0.04,0.065,0.25),w,[0,0.035,0.065]),mesh(box(0.046,0.05,0.15),wd,[0,0.028,0.265]),zc(0.011,0.011,0.16,wd,[0,0.064,0.27],8),
    zc(0.008,0.008,0.24,m,[0,0.04,0.46],8),mesh(box(0.012,0.045,0.014),m,[0,0.065,0.53]),mesh(box(0.02,0.02,0.03),m,[0,0.078,0.15]),
    mesh(box(0.034,0.085,0.25),wd,[0,0.005,-0.185],[-0.1,0,0]),mesh(box(0.028,0.08,0.038),wd,[0,-0.04,-0.01],[0.3,0,0]),
    mesh(box(0.026,0.062,0.052),m,[0,-0.035,0.09],[0.2,0,0]),mesh(box(0.026,0.062,0.052),m,[0,-0.085,0.105],[0.42,0,0]),mesh(box(0.026,0.062,0.052),m,[0,-0.13,0.13],[0.65,0,0]));
  g.userData.butt=[0.0,-0.31];g.userData.fore=0.26;g.userData.id='ak';return g;}
function pistol(){const w=G('weapon');const g=group(mesh(box(0.028,0.032,0.18),w,[0,0.035,0.05]),mesh(box(0.026,0.1,0.045),w,[0,-0.025,-0.005],[0.2,0,0]));g.userData.id='pistol';return g;}
function weapon(kind,o){return kind==='sniper'?sniper(o&&o.ghil,o&&o.cols):kind==='lmg'?lmg():kind==='pkm'?pkm():kind==='ak'?ak():kind==='pistol'?pistol():hk(kind,o);}
/* lanceurs : origine à la poignée de tir, axe du tube à y=axisY, appui d'épaule à z=restZ */
function at4(){const t=G('tube'),k=G('weapon');const g=group(zc(0.047,0.047,1.02,t,[0,0.1,-0.06],12),zc(0.058,0.058,0.07,k,[0,0.1,0.42],12),zc(0.058,0.058,0.07,k,[0,0.1,-0.54],12),
    mesh(box(0.03,0.085,0.035),k,[0,-0.0,0.0],[0.2,0,0]),mesh(box(0.03,0.06,0.03),k,[0,0.02,0.2]),mesh(box(0.02,0.04,0.07),k,[0.03,0.16,0.08]),mesh(box(0.05,0.03,0.05),k,[0,0.04,-0.2]));
  g.userData={id:'at4',tube:{axisY:0.1,restZ:-0.24,center:-0.06,fore:0.2,r:0.058}};return g;}
function manpads(){const t=G('tube'),k=G('weapon');const g=group(zc(0.04,0.04,1.5,t,[0,0.11,0.2],12),zc(0.05,0.05,0.09,t,[0,0.11,0.95],12),zc(0.046,0.046,0.05,k,[0,0.11,-0.55],12),
    mesh(box(0.05,0.11,0.2),k,[0,0.02,0.05]),mesh(box(0.03,0.085,0.035),k,[0,-0.045,-0.0],[0.2,0,0]),zc(0.03,0.03,0.11,k,[0,-0.035,0.16],8),
    mesh(box(0.012,0.14,0.2),k,[-0.055,0.14,0.42]),mesh(box(0.02,0.05,0.06),k,[0.045,0.17,0.12]));
  g.userData={id:'manpads',tube:{axisY:0.11,restZ:-0.2,center:0.2,fore:0.22,r:0.05,up:0.36}};return g;}
function rpg(){const k=G('weapon'),wd=G('wood'),t=G('tube');const g=group(zc(0.021,0.021,0.95,k,[0,0.085,-0.08],10),zc(0.046,0.03,0.14,k,[0,0.085,-0.6],10),zc(0.031,0.031,0.3,wd,[0,0.085,-0.2],10),
    mesh(box(0.028,0.085,0.035),wd,[0,0.01,0.0],[0.2,0,0]),mesh(box(0.028,0.075,0.03),wd,[0,0.015,-0.14],[0.1,0,0]),mesh(box(0.03,0.06,0.09),k,[0.04,0.13,0.02]),
    zc(0.03,0.043,0.12,t,[0,0.085,0.46],10),zc(0.043,0.043,0.07,t,[0,0.085,0.555],10),zc(0.043,0.008,0.17,t,[0,0.085,0.675],10));
  g.userData={id:'rpg',tube:{axisY:0.085,restZ:-0.18,center:0.05,fore:0.17,r:0.045}};return g;}

/* =========================================================
   MORPHOLOGIE : l'équipement est dessiné aux cotes du mannequin de référence (REF).
   À la préparation, le corps chargé est mesuré tranche par tranche (CUR) et chaque
   pièce est retaillée : ce qui est dans le volume du corps suit ses proportions,
   ce qui dépasse garde son épaisseur et se décale avec la surface.
   ========================================================= */
const NS=4;
function skinPts(tpl){const out=[];tpl.updateMatrixWorld(true);tpl.traverse(m=>{if(!m.isSkinnedMesh)return;const sk=m.skeleton;sk.update();const pos=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,bm=sk.boneMatrices;
    const dn=(at,v)=>{if(!at.normalized)return v;const a=at.array;return v/(a instanceof Int16Array?32767:a instanceof Uint16Array?65535:a instanceof Int8Array?127:a instanceof Uint8Array?255:1);};
    const Mx=new T.Matrix4(),v=new T.Vector3(),b=new T.Vector3(),acc=new T.Vector3();
    for(let i=0;i<pos.count;i++){b.set(dn(pos,pos.getX(i)),dn(pos,pos.getY(i)),dn(pos,pos.getZ(i))).applyMatrix4(m.bindMatrix);acc.set(0,0,0);let ws=0,wm=-1,bi=0;
      const ix=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],w=[dn(sw,sw.getX(i)),dn(sw,sw.getY(i)),dn(sw,sw.getZ(i)),dn(sw,sw.getW(i))];
      for(let k=0;k<4;k++){if(w[k]<=0)continue;Mx.fromArray(bm,ix[k]*16);v.copy(b).applyMatrix4(Mx);acc.addScaledVector(v,w[k]);ws+=w[k];if(w[k]>wm){wm=w[k];bi=ix[k];}}
      if(ws<=0)continue;acc.multiplyScalar(1/ws).applyMatrix4(m.bindMatrixInverse).applyMatrix4(m.matrixWorld);out.push({x:acc.x,y:acc.y,z:acc.z,b:sk.bones[bi].name});}});return out;}
function measure(tpl){const P=skinPts(tpl),J=n=>wpos(TB[n]),r4=v=>Math.round(v*1e4)/1e4,M={j:{}};
  for(const k in TB)if(!/^(index|middle|ring|pinky|thumb)_|^weapon$/.test(k)){const p=J(k);M.j[k]=[r4(p.x),r4(p.y),r4(p.z)];}
  const marks=(A)=>{const o=[];for(let i=0;i<A.length-1;i++)for(let k=0;k<NS;k++)o.push(A[i]+(A[i+1]-A[i])*k/NS);o.push(A[A.length-1]);return o;};
  const slab=(ax,c,test,h)=>P.filter(p=>Math.abs(p[ax]-c)<(h||0.02)&&test(p));
  const ext=(S,ax)=>{let a=1e9,b=-1e9;S.forEach(p=>{if(p[ax]<a)a=p[ax];if(p[ax]>b)b=p[ax];});return [a,b];};
  /* tranche d'épaisseur adaptée à la densité du maillage : fine sur un corps détaillé, plus large sur un mannequin anguleux */
  const cut=(ax,A,test,a1,a2)=>{const Q=P.filter(test);return marks(A).map(c=>{let S=[];for(let h=0.012;h<=0.061;h+=0.008){S=Q.filter(p=>Math.abs(p[ax]-c)<h);if(S.length>=40)break;}return S.length<3?[0,0,0,0]:ext(S,a1).concat(ext(S,a2));});};
  /* torse : demi-largeur, face avant, face arrière */
  const jy=['pelvis','spine_01','spine_02','spine_03','neck_01','Head'].map(n=>J(n).y);M.ty=[jy[0]-0.14].concat(jy).map(r4);
  M.t=cut('y',M.ty,p=>/^(pelvis|spine_|neck_|clavicle_)/.test(p.b)||(p.y<jy[0]+0.04&&/^thigh_/.test(p.b)),'x','z').map(e=>[r4(Math.max(-e[0],e[1])),r4(e[3]),r4(e[2])]);
  /* crâne */
  {const top=ext(P.filter(p=>p.b==='Head'),'y')[1],hy=top-0.12,S=P.filter(p=>p.b==='Head'&&p.y>hy),ex=ext(S,'x'),ez=ext(S,'z');M.h={c:[0,r4(hy),r4((ez[0]+ez[1])/2)],r:[r4(Math.max(-ex[0],ex[1])),0.12,r4((ez[1]-ez[0])/2)]};}
  const mid=e=>[r4((e[0]+e[1])/2),r4((e[1]-e[0])/2),r4((e[2]+e[3])/2),r4((e[3]-e[2])/2)];
  /* bras gauche (le droit est son miroir) : centre et demi-épaisseurs le long de x */
  const hx=J('hand_l').x;M.ax=[J('upperarm_l').x,J('lowerarm_l').x,hx,hx+0.10].map(r4);
  M.a=cut('x',M.ax,p=>/^(upperarm|lowerarm|hand|index_0\d|middle_0\d|ring_0\d|pinky_0\d|thumb_0\d)_l$/.test(p.b),'y','z').map(mid);
  /* jambe gauche : centre et demi-épaisseurs le long de y */
  M.ly=[J('thigh_l').y,J('calf_l').y,J('foot_l').y].map(r4);
  M.l=cut('y',M.ly,p=>/^(thigh|calf|foot)_l$/.test(p.b),'x','z').map(mid);
  /* pied gauche, mesuré dans son propre axe (axe principal des sommets, talon -> orteils), la cheville pour origine */
  {const a=J('foot_l'),b=J('ball_l'),Q=P.filter(p=>/^(foot|ball|ball_leaf)_l$/.test(p.b)&&p.y<a.y+0.02);let mx=0,mz=0,sxx=0,szz=0,sxz=0;
    Q.forEach(p=>{mx+=p.x;mz+=p.z;});mx/=Q.length||1;mz/=Q.length||1;Q.forEach(p=>{sxx+=(p.x-mx)*(p.x-mx);szz+=(p.z-mz)*(p.z-mz);sxz+=(p.x-mx)*(p.z-mz);});
    const yaw=Q.length>8?0.5*Math.atan2(2*sxz,szz-sxx):0,c=Math.cos(yaw),sn=Math.sin(yaw),S=Q.map(p=>({x:(p.x-a.x)*c-(p.z-a.z)*sn,y:p.y,z:(p.x-a.x)*sn+(p.z-a.z)*c}));
    const ex=ext(S,'x'),ey=ext(S,'y'),ez=ext(S,'z');M.f=Q.length?[ex[0],ex[1],ey[0],ey[1],ez[0],ez[1]].map(r4):[-0.05,0.05,0,0.1,-0.06,0.2];M.fyaw=r4(yaw);M.fball=r4((b.x-a.x)*sn+(b.z-a.z)*c);}
  M.arm=r4(J('upperarm_l').distanceTo(J('lowerarm_l'))+J('lowerarm_l').distanceTo(J('hand_l')));
  return M;}
/* mannequin de référence, mesuré une fois pour toutes (enveloppe sur trois tranches : son maillage est peu dense) */
const REF={"j":{"root":[0,0,0],"pelvis":[0,0.9167,-0.0501],"spine_01":[0,1.0505,-0.0156],"spine_02":[0,1.1736,-0.0004],"spine_03":[0,1.3148,-0.0049],"clavicle_l":[0.0188,1.4579,0.0714],"upperarm_l":[0.1919,1.4408,-0.0654],"lowerarm_l":[0.4663,1.4408,-0.0701],"hand_l":[0.7389,1.4408,-0.0654],"clavicle_r":[-0.0188,1.4579,0.0714],"upperarm_r":[-0.1919,1.4408,-0.0654],"lowerarm_r":[-0.4663,1.4408,-0.0701],"hand_r":[-0.7389,1.4408,-0.0654],"neck_01":[0,1.4876,-0.0105],"Head":[0,1.5687,0.0051],"thigh_l":[0.089,0.9321,0.0014],"calf_l":[0.089,0.5318,-0.0014],"foot_l":[0.089,0.1037,-0.0358],"ball_l":[0.089,0.0152,0.1132],"ball_leaf_l":[0.089,0.0152,0.1921],"thigh_r":[-0.089,0.9321,0.0014],"calf_r":[-0.089,0.5318,-0.0014],"foot_r":[-0.089,0.1037,-0.0358],"ball_r":[-0.089,0.0152,0.1132],"ball_leaf_r":[-0.089,0.0152,0.1921]},"ty":[0.7767,0.9167,1.0505,1.1736,1.3148,1.4876,1.5687],"t":[[0.1695,0.1009,-0.0777],[0.1695,0.1009,-0.0777],[0.1695,0.1009,-0.0879],[0.1437,0.0982,-0.1055],[0.1437,0.0986,-0.1168],[0.1307,0.112,-0.1189],[0.1368,0.112,-0.1189],[0.1368,0.1156,-0.1189],[0.1368,0.1243,-0.1132],[0.1343,0.1243,-0.1039],[0.1292,0.1243,-0.0894],[0.1292,0.1243,-0.0894],[0.1292,0.1146,-0.0894],[0.1463,0.1265,-0.099],[0.1666,0.1265,-0.1142],[0.1717,0.1265,-0.1593],[0.1765,0.1287,-0.1593],[0.1765,0.1287,-0.1621],[0.1765,0.1287,-0.1621],[0.1765,0.1287,-0.1621],[0.176,0.1145,-0.1621],[0.163,0.0577,-0.162],[0.163,0.0444,-0.1486],[0.163,0.0444,-0.1425],[0.1376,0.0444,-0.1284]],"h":{"c":[0,1.7074,0.0025],"r":[0.0866,0.12,0.1145]},"ax":[0.1919,0.4663,0.7389,0.8389],"a":[[1.4478,0.0731,-0.0609,0.0698],[1.4469,0.074,-0.0652,0.0741],[1.4468,0.0739,-0.0652,0.0741],[1.4362,0.0633,-0.0652,0.0741],[1.432,0.0609,-0.0702,0.0616],[1.432,0.0609,-0.0708,0.0582],[1.432,0.0609,-0.0708,0.0582],[1.432,0.0609,-0.0703,0.0577],[1.4255,0.0401,-0.0587,0.0495],[1.4227,0.0429,-0.053,0.0552],[1.4215,0.0416,-0.0535,0.0557],[1.412,0.0484,-0.0516,0.0696],[1.412,0.0484,-0.0516,0.0696]],"ly":[0.9321,0.5318,0.1037],"l":[[0.0917,0.0777,0.0051,0.0931],[0.0917,0.0777,0.0065,0.0945],[0.0917,0.0777,0.0116,0.0893],[0.0935,0.0665,0.0116,0.0893],[0.0934,0.0583,-0.0097,0.1073],[0.0934,0.0583,-0.0251,0.0926],[0.0934,0.0583,-0.0394,0.0783],[0.0928,0.0547,-0.0242,0.0935],[0.0893,0.0367,-0.0122,0.0815]],"arm":0.5471};
let CUR=null,FIT=null;
function locate(A,c){const n=A.length-1,s=A[n]>A[0]?1:-1;if((c-A[0])*s<=0)return {i:0,t:0,o:c-A[0]};if((c-A[n])*s>=0)return {i:n-1,t:1,o:c-A[n]};
  for(let i=0;i<n;i++)if((c-A[i+1])*s<=0)return {i,t:(c-A[i])/(A[i+1]-A[i]),o:0};return {i:n-1,t:1,o:0};}
function samp(tab,L,k){const f=(L.i+L.t)*NS,a=Math.min(tab.length-2,Math.floor(f)),u=f-a;return tab[a][k]*(1-u)+tab[a+1][k]*u;}
function along(A,L){return A[L.i]+(A[L.i+1]-A[L.i])*L.t+L.o;}
function so(d,a,b){const m=Math.abs(d);return m<=a?d*b/a:(d<0?-1:1)*(b+m-a);}
function mapper(R,C){
  const torso=v=>{const L=locate(R.ty,v.y);v.y=along(C.ty,L);v.x=so(v.x,samp(R.t,L,0),samp(C.t,L,0));
    const fR=samp(R.t,L,1),bR=samp(R.t,L,2),fC=samp(C.t,L,1),bC=samp(C.t,L,2);v.z=(fC+bC)/2+so(v.z-(fR+bR)/2,(fR-bR)/2,(fC-bC)/2);return v;};
  const head=v=>{for(let k=0;k<3;k++){const ax='xyz'[k];v[ax]=C.h.c[k]+so(v[ax]-R.h.c[k],R.h.r[k],C.h.r[k]);}return v;};
  const arm=q=>v=>{const L=locate(R.ax,v.x*q);v.x=q*along(C.ax,L);v.y=samp(C.a,L,0)+so(v.y-samp(R.a,L,0),samp(R.a,L,1),samp(C.a,L,1));v.z=samp(C.a,L,2)+so(v.z-samp(R.a,L,2),samp(R.a,L,3),samp(C.a,L,3));return v;};
  const leg=q=>v=>{const L=locate(R.ly,v.y);v.y=along(C.ly,L);v.x=q*(samp(C.l,L,0)+so(v.x*q-samp(R.l,L,0),samp(R.l,L,1),samp(C.l,L,1)));v.z=samp(C.l,L,2)+so(v.z-samp(R.l,L,2),samp(R.l,L,3),samp(C.l,L,3));return v;};
  const shift=n=>{const a=R.j[n],b=C.j[n];if(!a||!b)return null;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];return v=>{v.x+=d[0];v.y+=d[1];v.z+=d[2];return v;};};
  const of=n=>/^(pelvis|spine_)/.test(n)?torso:/^(neck_|Head)/.test(n)?head:/^(upperarm|lowerarm|hand)_l$/.test(n)?arm(1):/^(upperarm|lowerarm|hand)_r$/.test(n)?arm(-1):/^(thigh|calf)_l$/.test(n)?leg(1):/^(thigh|calf)_r$/.test(n)?leg(-1):shift(n);
  const memo={};return {of:n=>n in memo?memo[n]:(memo[n]=of(n))};}
function sameBody(R,C){let d=0;for(const k in R.j){const a=R.j[k],b=C.j[k];if(!b)return false;for(let i=0;i<3;i++)d=Math.max(d,Math.abs(a[i]-b[i]));}return d<0.003;}
/* point de dessin (cotes de référence) ramené sur le corps chargé */
function fp(bone,p){if(!FIT)return p;const f=FIT.of(bone);if(!f)return p;const v=f(new T.Vector3(p[0],p[1],p[2]));return [v.x,v.y,v.z];}
/* retaille une pièce : chaque sommet est déplacé dans le repère de dessin, la hiérarchie de la pièce est conservée */
function tailor(obj,bone){if(!FIT)return obj;const f=FIT.of(bone);if(!f)return obj;obj.updateMatrixWorld(true);const v=new T.Vector3(),inv=new T.Matrix4();
  obj.traverse(n=>{if(!(n.isMesh||n.isLine)||!n.geometry||!n.geometry.attributes.position)return;const g=n.geometry=n.geometry.clone(),p=g.attributes.position;inv.copy(n.matrixWorld).invert();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);f(v);v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);}
    p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();if(n.isMesh&&!g.attributes.color)g.computeVertexNormals();});return obj;}

/* ---------- pièces qui épousent le corps ----------
   Tracées sur le contour mesuré du mannequin de référence ; la retouche les amène ensuite sur le corps chargé.
   P(j,i,dedans) donne le point de l'anneau j au secteur i, sur la face extérieure ou intérieure. */
function wrapGeo(P,nr,ns,flip,closed){const pos=[],idx=[],at=(j,i,inn)=>(inn?nr*(ns+1):0)+j*(ns+1)+i;
  for(let inn=0;inn<2;inn++)for(let j=0;j<nr;j++)for(let i=0;i<=ns;i++){const p=P(j,i,!!inn);pos.push(p[0],p[1],p[2]);}
  const tri=(a,b,c)=>flip?idx.push(a,c,b):idx.push(a,b,c);
  for(let j=0;j<nr-1;j++)for(let i=0;i<ns;i++){const a=at(j,i,0),b=at(j,i+1,0),c=at(j+1,i,0),d=at(j+1,i+1,0);tri(a,b,c);tri(b,d,c);}
  for(let i=0;i<ns;i++){let o=at(nr-1,i,0),o2=at(nr-1,i+1,0),n=at(nr-1,i,1),n2=at(nr-1,i+1,1);tri(o,o2,n);tri(o2,n2,n);o=at(0,i,0);o2=at(0,i+1,0);n=at(0,i,1);n2=at(0,i+1,1);tri(o,n,o2);tri(o2,n,n2);}
  if(!closed)for(let j=0;j<nr-1;j++){let o=at(j,0,0),o2=at(j+1,0,0),n=at(j,0,1),n2=at(j+1,0,1);tri(o,o2,n);tri(o2,n2,n);o=at(j,ns,0);o2=at(j+1,ns,0);n=at(j,ns,1);n2=at(j+1,ns,1);tri(o,n,o2);tri(o2,n,n2);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals();return g;}
const pw=(v,e)=>(v<0?-1:1)*Math.pow(Math.abs(v),e);
/* autour du torse, de y0 à y1 : e = écart à la peau, th0..th1 = secteur (0 = devant, puis vers la gauche du corps), t = épaisseur */
function torsoWrap(y0,y1,e,th0,th1,t){th0=th0||0;th1=th1==null?Math.PI*2:th1;t=t||0.014;const closed=th1-th0>6.28,nr=Math.max(2,Math.ceil((y1-y0)/0.035)+1),ns=Math.max(4,Math.round(32*(th1-th0)/6.283));
  return wrapGeo((j,i,inn)=>{const y=y0+(y1-y0)*j/(nr-1),th=th0+(th1-th0)*i/ns,L=locate(REF.ty,y),a=samp(REF.t,L,0),f=samp(REF.t,L,1),b=samp(REF.t,L,2),d=e-(inn?t:0);
    return [(a+d)*pw(Math.sin(th),0.8),y,(f+b)/2+((f-b)/2+d)*pw(Math.cos(th),0.8)];},nr,ns,false,closed);}
/* autour d'une jambe (q = 1 gauche, -1 droite) ; secteur 0 = devant */
function legWrap(q,y0,y1,e,th0,th1,t,B){B=B||REF;th0=th0||0;th1=th1==null?Math.PI*2:th1;t=t||0.012;const closed=th1-th0>6.28,nr=Math.max(2,Math.ceil(Math.abs(y1-y0)/0.04)+1),ns=Math.max(4,Math.round(18*(th1-th0)/6.283));
  return wrapGeo((j,i,inn)=>{const y=y0+(y1-y0)*j/(nr-1),th=th0+(th1-th0)*i/ns,L=locate(B.ly,y),d=e-(inn?t:0);
    return [q*(samp(B.l,L,0)+(samp(B.l,L,1)+d)*Math.sin(th)),y,samp(B.l,L,2)+(samp(B.l,L,3)+d)*Math.cos(th)];},nr,ns,q<0,closed);}
/* autour d'un bras, de x0 à x1 (distances à l'axe du corps) ; secteur 0 = dessus, puis vers l'avant */
function armWrap(q,x0,x1,e,th0,th1,t){th0=th0||0;th1=th1==null?Math.PI*2:th1;t=t||0.01;const closed=th1-th0>6.28,nr=Math.max(2,Math.ceil(Math.abs(x1-x0)/0.04)+1),ns=Math.max(4,Math.round(16*(th1-th0)/6.283));
  return wrapGeo((j,i,inn)=>{const x=x0+(x1-x0)*j/(nr-1),th=th0+(th1-th0)*i/ns,L=locate(REF.ax,x),d=e-(inn?t:0);
    return [q*x,samp(REF.a,L,0)+(samp(REF.a,L,1)+d)*Math.cos(th),samp(REF.a,L,2)+(samp(REF.a,L,3)+d)*Math.sin(th)];},nr,ns,q<0,closed);}

/* =========================================================
   ÉQUIPEMENT (cotes en pose T)
   ========================================================= */
const HEL={a:0.110,b:0.150,c:0.138,y:1.700,z:0.004};
function rimCombat(th){const f=(Math.cos(th)+1)/2,s=f*f*(3-2*f),q=Math.sin(th);return -0.055+0.085*s+0.014*q*q;}
function helmet(side,o){o=o||{};const h=G('helm',side),k=G('weapon'),g=new T.Group();g.position.set(0,HEL.y,HEL.z);
  g.add(mesh(shellGeo(HEL.a,HEL.b,HEL.c,rimCombat),h));
  if(o.nvg!==false)g.add(mesh(box(0.05,0.042,0.014),k,[0,0.062,0.128],[-0.42,0,0]));                 // platine JVN
  [-1,1].forEach(s=>{g.add(mesh(box(0.012,0.02,0.105),k,[s*0.1085,0.022,0.0]));                      // rails
    g.add(mesh(box(0.034,0.074,0.06),k,[s*0.1,-0.045,-0.012]));});                                   // casque radio
  g.add(mesh(box(0.075,0.04,0.026),G('pouch',side),[0,0.0,-0.143],[0.25,0,0]));                      // contrepoids
  if(o.goggles)g.add(mesh(bandGeo(HEL.a,HEL.b,HEL.c,0.036,0.074,0.012,-0.75,0.75,10),FIX.visor),mesh(bandGeo(HEL.a,HEL.b,HEL.c,0.046,0.064,0.006,0.75,Math.PI*2-0.75,20),FIX.black));
  if(o.strobe)g.add(mesh(box(0.03,0.028,0.045),FIX.orange,[0.045,0.128,-0.06],[0.3,0,-0.3]));
  if(o.bands)g.add(mesh(bandGeo(HEL.a,HEL.b,HEL.c,0.05,0.072,0.004),FIX.yel));
  if(o.bands>1)g.add(mesh(bandGeo(HEL.a,HEL.b,HEL.c,0.092,0.111,0.004),FIX.yel));
  return g;}
/* lunettes + masque à oxygène (chuteur) */
function jumpFace(){const g=new T.Group();g.position.set(0,HEL.y,HEL.z);
  g.add(mesh(box(0.15,0.058,0.03),FIX.black,[0,-0.002,0.112]),mesh(box(0.13,0.042,0.008),FIX.visor,[0,-0.002,0.13]));
  g.add(mesh(box(0.075,0.075,0.06),G('flight'),[0,-0.095,0.105]),zc(0.016,0.016,0.03,FIX.black,[0,-0.1,0.145],8));
  g.add(soft(tube([[0.03,-0.125,0.1],[0.075,-0.19,0.085],[0.1,-0.22,0.06]],0.013,FIX.black)));return g;}
/* masque de plongée + embout */
function diveFace(){const g=new T.Group();g.position.set(0,1.7,0.003);
  g.add(mesh(box(0.152,0.064,0.034),G('neo'),[0,0,0.112]),mesh(box(0.132,0.046,0.008),FIX.visor,[0,0,0.132]));
  g.add(mesh(bandGeo(0.087,1,0.114,-0.012,0.012,0.004,0.8,Math.PI*2-0.8,18),G('neo')));
  g.add(mesh(box(0.07,0.035,0.035),FIX.black,[0,-0.1,0.118]));return g;}
function flightHelmet(){const g=new T.Group();g.position.set(0,1.7,0.0);const A=0.118,B=0.155,C=0.146;
  const rim=th=>{const f=(Math.cos(th)+1)/2,s=f*f*(3-2*f);return -0.085+0.13*s;};
  g.add(mesh(shellGeo(A,B,C,rim),FIX.phelm));
  g.add(mesh(bandGeo(A,B,C,-0.045,0.05,0.004,-1.25,1.25,14),FIX.visor));                              // visière
  g.add(mesh(box(0.08,0.08,0.065),G('flight'),[0,-0.1,0.108]),zc(0.017,0.017,0.03,FIX.black,[0,-0.105,0.15],8));
  g.add(soft(tube([[0,-0.14,0.11],[0.02,-0.21,0.12],[0.05,-0.27,0.1]],0.014,FIX.black)));return g;}
/* gilet porte-plaques */
function vest(side,o){o=o||{};const v=G('vest',side),p=G('pouch',side),s=G('strap',side),g=new T.Group();
  g.add(mesh(torsoWrap(1.155,1.318,0.02,0,null,0.02),v));                                              // ceinture de gilet, au contour du torse
  g.add(mesh(plateGeo(0.26,0.285,0.056,0.05),v,[0,1.3075,0.130]));                                   // plaque avant
  g.add(mesh(plateGeo(0.26,0.285,0.05,0.05),v,[0,1.3075,-0.170]));                                   // plaque arrière
  [-1,1].forEach(q=>g.add(ribbon([[q*0.088,1.44,0.14],[q*0.088,1.532,0.072],[q*0.088,1.55,-0.04],[q*0.088,1.528,-0.13],[q*0.088,1.44,-0.178]],0.052,0.02,s)));
  if(o.front==='lmg')[-0.068,0.068].forEach(x=>g.add(mesh(box(0.112,0.125,0.05),p,[x,1.235,0.183])));
  else if(o.front==='med'){g.add(mesh(box(0.2,0.12,0.04),p,[0,1.235,0.178]),mesh(box(0.05,0.05,0.004),FIX.white,[0,1.235,0.2]),mesh(box(0.036,0.012,0.006),FIX.red,[0,1.235,0.201]),mesh(box(0.012,0.036,0.006),FIX.red,[0,1.235,0.201]));}
  else if(o.front!=='none')[-0.084,0,0.084].forEach(x=>g.add(mesh(box(0.072,0.115,0.036),p,[x,1.232,0.176])));
  if(o.tablet)g.add(mesh(box(0.18,0.115,0.016),G('weapon'),[0,1.378,0.172],[-0.12,0,0]),mesh(box(0.155,0.092,0.004),FIX.screen,[0,1.379,0.181],[-0.12,0,0]));
  else if(o.front!=='none')g.add(mesh(box(0.17,0.07,0.022),p,[0,1.378,0.169]));
  if(o.ptt!==false)g.add(mesh(box(0.034,0.045,0.022),G('weapon'),[0.088,1.492,0.112],[-0.65,0,0]));
  return g;}
/* brelage de poitrine (ennemi) */
function chestRig(side){const v=G('vest',side),p=G('pouch',side),s=G('strap',side),g=new T.Group();
  g.add(mesh(box(0.31,0.17,0.03),v,[0,1.27,0.143]));
  [-0.108,-0.036,0.036,0.108].forEach(x=>g.add(mesh(box(0.062,0.165,0.04),p,[x,1.262,0.178])));
  g.add(mesh(torsoWrap(1.226,1.274,0.016),s));
  [-1,1].forEach(q=>g.add(ribbon([[q*0.09,1.35,0.143],[q*0.09,1.532,0.072],[q*0.09,1.55,-0.04],[q*0.09,1.525,-0.135],[q*0.07,1.27,-0.176]],0.04,0.014,s)));
  return g;}
function belt(side,o){o=o||{};const s=G('strap',side),p=G('pouch',side),k=G('weapon'),g=new T.Group();
  g.add(mesh(torsoWrap(0.97,1.03,0.013,0,null,0.02),s));
  if(o.holster)g.add(mesh(box(0.036,0.15,0.075),k,[-0.192,0.93,0.0],[-0.12,0,0]),mesh(box(0.028,0.055,0.04),k,[-0.192,1.02,-0.03],[-0.12,0,0]));
  if(o.tools)g.add(mesh(box(0.04,0.12,0.09),G('wood'),[-0.18,0.96,0.0]),mesh(cyl(0.01,0.01,0.1,5),FIX.steel,[-0.18,1.04,0.02]),mesh(cyl(0.01,0.01,0.08,5),FIX.red,[-0.18,1.035,-0.02]));
  if(o.desig)g.add(mesh(box(0.085,0.11,0.15),k,[0.205,0.975,-0.01]),zc(0.024,0.024,0.03,G('metal'),[0.19,0.99,0.07],8),zc(0.024,0.024,0.03,G('metal'),[0.225,0.99,0.07],8));
  else g.add(mesh(box(0.034,0.09,0.085),p,[0.174,0.985,-0.02]));
  if(o.ammo)g.add(mesh(box(0.13,0.115,0.07),p,[0.105,0.995,-0.172]));
  if(o.leash)g.add(mesh(new T.TorusGeometry(0.035,0.01,5,12),FIX.black,[0.135,0.975,0.13]));
  g.add(mesh(box(0.12,0.08,0.045),p,[-0.05,1.0,-0.16]));                                             // trousse individuelle
  return g;}
function weightBelt(){const g=new T.Group();g.add(mesh(torsoWrap(1.006,1.054,0.014),FIX.black));
  [[-0.1,0.135],[0.1,0.135],[-0.165,0.03],[0.165,0.03],[-0.165,-0.06],[0.165,-0.06],[-0.07,-0.14],[0.07,-0.14]].forEach(a=>g.add(mesh(box(Math.abs(a[0])>0.15?0.03:0.06,0.055,Math.abs(a[0])>0.15?0.06:0.03),FIX.lead,[a[0],1.03,a[1]])));
  g.add(mesh(box(0.034,0.12,0.07),G('neo'),[0.168,0.95,-0.0]),mesh(box(0.034,0.12,0.07),G('neo'),[-0.168,0.95,-0.0]));return g;}
function kneePad(side,q){return group(mesh(legWrap(q,0.5,0.64,0.01,-1.25,1.25,0.016),G('strap',side)),mesh(legWrap(q,0.525,0.612,0.026,-0.8,0.8,0.02),G('pouch',side)));}
/* sacs : face avant contre la plaque arrière (z=-0.197) */
const PZ=-0.197;
function sack(side,w,h,d,top,m){return mesh(box(w,h,d),m||G('pack',side),[0,top-h/2,PZ-d/2]);}
function antenna(x,y,z,len,r,tiltX,tiltZ){const g=new T.Group();g.position.set(x,y,z);g.rotation.set(tiltX,0,tiltZ);
  g.add(mesh(cyl(r*1.6,r*1.6,0.07,6),G('metal'),[0,0.035,0]),mesh(cyl(r*0.6,r,len,5),G('metal'),[0,0.07+len/2,0]));return soft(g);}
function packAssault(side){return group(sack(side,0.27,0.3,0.11,1.42),mesh(box(0.19,0.13,0.035),G('pouch',side),[0,1.21,PZ-0.11-0.0175]));}
function packSlim(side){return group(sack(side,0.25,0.26,0.085,1.40));}
function packCdg(side){const g=packAssault(side);g.add(mesh(box(0.11,0.05,0.09),G('weapon'),[0.07,1.435,PZ-0.055]),antenna(0.115,1.45,PZ-0.085,0.42,0.005,-0.2,-0.08));return g;}
function packRadio(side){const g=group(sack(side,0.27,0.3,0.13,1.41),mesh(box(0.215,0.035,0.115),G('weapon'),[0,1.4275,PZ-0.065]),mesh(box(0.06,0.02,0.03),FIX.steel,[-0.05,1.45,PZ-0.05]));
  g.add(antenna(0.12,1.44,PZ-0.105,1.0,0.006,-0.26,-0.07));g.add(mesh(box(0.034,0.085,0.028),G('weapon'),[0.088,1.495,0.108],[-0.65,0,0]));return g;}
function packJtac(side){const g=group(sack(side,0.27,0.3,0.13,1.41),mesh(box(0.215,0.035,0.115),G('weapon'),[0,1.4275,PZ-0.065]));
  g.add(antenna(0.12,1.44,PZ-0.105,0.8,0.006,-0.26,-0.07));g.add(antenna(-0.12,1.44,PZ-0.105,0.26,0.012,-0.3,0.1));
  g.add(mesh(box(0.22,0.15,0.012),FIX.orange,[0,1.3,PZ-0.137]));g.add(mesh(box(0.034,0.085,0.028),G('weapon'),[0.088,1.495,0.108],[-0.65,0,0]));return g;}
function packMedic(side){const d=0.155,g=group(sack(side,0.31,0.32,d,1.42));const zb=PZ-d;
  g.add(mesh(box(0.15,0.15,0.008),FIX.white,[0,1.28,zb-0.004]),mesh(box(0.11,0.034,0.008),FIX.red,[0,1.28,zb-0.009]),mesh(box(0.034,0.11,0.008),FIX.red,[0,1.28,zb-0.009]));
  [-1,1].forEach(q=>g.add(mesh(box(0.04,0.17,0.1),G('pouch',side),[q*0.175,1.21,PZ-0.08])));g.add(mesh(box(0.24,0.07,0.05),G('pouch',side),[0,1.15,zb-0.025]));return g;}
function packDrone(side){const d=0.13,g=group(sack(side,0.28,0.32,d,1.41));const k=G('metal'),fr=new T.Group();
  fr.add(mesh(box(0.09,0.09,0.035),k),mesh(box(0.33,0.02,0.015),k,null,[0,0,Math.PI/4]),mesh(box(0.33,0.02,0.015),k,null,[0,0,-Math.PI/4]));
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(a=>fr.add(mesh(cyl(0.05,0.05,0.008,12),k,[a[0]*0.117,a[1]*0.117,-0.012],[Math.PI/2,0,0])));
  fr.position.set(0,1.26,PZ-d-0.022);g.add(fr);g.add(antenna(-0.115,1.42,PZ-0.1,0.2,0.006,-0.2,0.08));return g;}
function packBreach(side){const d=0.09,g=group(sack(side,0.25,0.28,d,1.40));const zb=PZ-d;
  g.add(bar([-0.13,1.06,zb-0.03],[0.2,1.5,zb-0.03],0.022,0.022,FIX.steel),mesh(box(0.1,0.03,0.035),FIX.steel,[0.215,1.515,zb-0.03],[0,0,0.55]),mesh(box(0.03,0.09,0.03),FIX.steel,[-0.135,1.05,zb-0.03],[0,0,0.55]));   // halligan
  g.add(bar([0.1,1.05,zb-0.06],[-0.17,1.44,zb-0.06],0.03,0.03,G('wood')),mesh(box(0.15,0.075,0.075),FIX.steel,[-0.185,1.465,zb-0.06],[0,0,-0.58]));   // masse
  g.add(mesh(cyl(0.045,0.045,0.22,10),FIX.black,[0,1.085,PZ-0.05],[0,0,Math.PI/2]),mesh(cyl(0.047,0.047,0.03,10),FIX.yel,[0,1.085,PZ-0.05],[0,0,Math.PI/2]));   // charge linéaire roulée
  return g;}
function packEng(side){const d=0.17,g=group(sack(side,0.32,0.33,d,1.41));const zb=PZ-d-0.02,s=G('metal'),wd=G('wood');
  g.add(mesh(cyl(0.014,0.014,0.26,6),wd,[0.09,1.27,zb]),mesh(box(0.14,0.16,0.012),s,[0.09,1.07,zb]));                    // pelle
  g.add(mesh(cyl(0.016,0.016,0.38,6),wd,[-0.09,1.2,zb]),mesh(box(0.27,0.032,0.032),s,[-0.09,1.395,zb]));               // pioche
  g.add(mesh(cyl(0.055,0.055,0.07,12),FIX.yel,[0.19,1.33,PZ-0.09],[0,0,Math.PI/2]),mesh(cyl(0.065,0.065,0.012,12),FIX.black,[0.228,1.33,PZ-0.09],[0,0,Math.PI/2]));   // dévidoir
  g.add(mesh(box(0.2,0.09,0.04),G('pouch',side),[0,1.15,PZ-d-0.04]));return g;}
function packRockets(side){const g=group(sack(side,0.26,0.3,0.1,1.38));const t=G('tube');
  [-0.07,0.07].forEach(x=>g.add(mesh(cyl(0.02,0.02,0.4,8),G('weapon'),[x,1.2,PZ-0.13]),mesh(cyl(0.042,0.03,0.1,8),t,[x,1.44,PZ-0.13]),mesh(cyl(0.008,0.042,0.13,8),t,[x,1.555,PZ-0.13])));return g;}
function armband(q){return group(mesh(armWrap(q,0.348,0.432,0.007),FIX.white),
  mesh(box(0.05,0.012,0.006),FIX.red,[q*0.39,1.447,0.007]),mesh(box(0.016,0.04,0.006),FIX.red,[q*0.39,1.447,0.007]));}
function idband(q){return group(mesh(armWrap(q,0.365,0.435,0.007),G('eband')));}
/* brassard de groupe ou de faction : une bande de couleur vive en haut de chaque bras */
const BANDS=[['rouge','Rouge',0xd23a2e],['bleu','Bleu',0x2f6fd6],['vert','Vert',0x3aa655],['jaune','Jaune',0xe8c531],['orange','Orange',0xe8782a],['violet','Violet',0x8d55c9],['blanc','Blanc',0xf2f2ee],['noir','Noir',0x1c1e20]];
const BANDM={};
function bandColor(c){if(c==null||c===''||c===false)return null;if(typeof c==='string'){const b=BANDS.find(a=>a[0]===c);c=b?b[2]:parseInt(c.replace('#',''),16);}return isFinite(c)?c:null;}
function bandMat(c){if(!BANDM[c]){const m=BANDM[c]=new T.MeshStandardMaterial({color:c,roughness:0.75,side:T.DoubleSide});if(LIN)m.color.convertSRGBToLinear();m.emissive.copy(m.color).multiplyScalar(0.18);}return BANDM[c];}
function groupBand(q,m){return group(mesh(armWrap(q,0.236,0.312,0.009,0,null,0.012),m));}
/* chaussures montantes, taillées sur le pied mesuré du corps chargé (pas de retouche) : tige sur le mollet, pied, bout */
function soleGeo(pts,y0,h,top){const sh=new T.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],-p[1]):sh.moveTo(p[0],-p[1]));sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y0,0);
  if(top){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>y0+h*0.5)p.setY(i,top(p.getZ(i)));g.computeVertexNormals();}return g;}
function bootParts(q,m,ms){const f=CUR.f,jf=CUR.j.foot_l,e=0.007,xc=q*(f[0]+f[1])/2,hb=(f[1]-f[0])/2+e,hh=hb*0.8,zh=f[4]-e,zb=CUR.fball+0.008,zt=f[5]+0.018,y0=f[2];
  const turn=o=>{const g=new T.Group();g.position.set(q*jf[0],0,jf[2]);g.rotation.y=q*CUR.fyaw;o.forEach(c=>g.add(c));return group(g);};
  const hA=jf[1]+0.012,hB=y0+0.07,hT=y0+0.056,lerp=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
  const A=[[xc-hb,zb],[xc-hh,zh+0.035],[xc-hh*0.6,zh],[xc+hh*0.6,zh],[xc+hh,zh+0.035],[xc+hb,zb]],B=[[xc-hb,zb-0.005],[xc+hb,zb-0.005],[xc+hb*0.95,zt-0.045],[xc+hb*0.55,zt],[xc-hb*0.55,zt],[xc-hb*0.95,zt-0.045]];
  const grow=(P,k)=>P.map(p=>[xc+(p[0]-xc)*k,p[1]+(p[1]>zb-0.01&&p[1]<zb+0.001?0:(p[1]<zb?-0.004:0.004))]);
  const shaft=group(mesh(legWrap(q,jf[1]-0.035,jf[1]+0.15,0.011,0,null,0.014,CUR),m));
  const foot=turn([mesh(soleGeo(A,y0,0.1,z=>lerp(hA,hB,(z-0.03)/(zb-0.03))),m),mesh(soleGeo(grow(A,1.05),y0-0.012,0.018),ms)]);
  const toe=turn([mesh(soleGeo(B,y0,0.06,z=>lerp(hB,hT,(z-zb)/(zt-zb))),m),mesh(soleGeo(grow(B,1.05),y0-0.012,0.018),ms)]);
  return {shaft,foot,toe};}
function thighMed(side){const p=G('pouch',side);return group(mesh(box(0.05,0.15,0.12),p,[0.195,0.8,0.005]),mesh(box(0.004,0.05,0.05),FIX.white,[0.222,0.8,0.005]),mesh(box(0.006,0.036,0.012),FIX.red,[0.223,0.8,0.005]),mesh(box(0.006,0.012,0.036),FIX.red,[0.223,0.8,0.005]));}
/* parachute : sac-harnais, sangles, altimètre */
function paraRig(side){const s=FIX.black,g=new T.Group();
  g.add(mesh(box(0.34,0.39,0.15),G('pack',side),[0,1.262,PZ-0.075]),mesh(box(0.3,0.16,0.02),G('strap',side),[0,1.35,PZ-0.16]),mesh(box(0.05,0.03,0.02),FIX.red,[-0.12,1.36,PZ-0.172]));
  [-1,1].forEach(q=>{g.add(ribbon([[q*0.106,1.445,PZ-0.02],[q*0.106,1.535,-0.13],[q*0.106,1.557,-0.04],[q*0.106,1.538,0.074],[q*0.106,1.42,0.166],[q*0.118,1.1,0.158],[q*0.14,1.0,0.14]],0.045,0.014,s));
    g.add(mesh(box(0.05,0.03,0.02),FIX.steel,[q*0.106,1.47,0.14]));});
  g.add(mesh(box(0.22,0.035,0.014),s,[0,1.37,0.172]),mesh(box(0.05,0.045,0.02),FIX.steel,[0,1.37,0.178]));
  g.add(mesh(box(0.05,0.11,0.03),FIX.red,[0.107,1.27,0.175]),mesh(box(0.05,0.09,0.03),FIX.steel,[-0.107,1.28,0.175]));           // poignées
  g.add(mesh(cyl(0.035,0.035,0.26,10),FIX.o2,[0.2,1.13,PZ-0.07]),mesh(cyl(0.014,0.014,0.04,6),FIX.steel,[0.2,1.28,PZ-0.07]));    // bouteille O2
  g.add(soft(tube([[0.2,1.3,PZ-0.07],[0.17,1.45,-0.12],[0.13,1.52,0.02],[0.105,1.5,0.09]],0.011,FIX.black)));return g;}
function legStrap(q){return group(mesh(legWrap(q,0.875,0.92,0.008),FIX.black));}
function altimeter(){return group(mesh(armWrap(1,0.675,0.705,0.006),FIX.black),mesh(cyl(0.028,0.028,0.02,12),FIX.black,[0.69,1.5,-0.071]),mesh(cyl(0.022,0.022,0.006,12),FIX.white,[0.69,1.512,-0.071]));}
/* voile rectangulaire + suspentes (repère : épaules à y~1.5) */
function canopyWing(){const g=new T.Group(),c=G('canopy');const N=9,span=6.6,chord=2.9,R=5.6,H=5.0;
  const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(0.06,0.13);sh.lineTo(0.5,0.24);sh.lineTo(1.4,0.2);sh.lineTo(chord,0.02);sh.lineTo(chord,0);sh.closePath();
  const cw=span/N,geo=new T.ExtrudeGeometry(sh,{depth:cw-0.04,bevelEnabled:false});geo.rotateY(Math.PI/2);geo.translate(-(cw-0.04)/2,0,chord*0.3);   // bord d'attaque vers +z
  const pts=[];const top=1.5+H;
  for(let i=0;i<N;i++){const ph=(i-(N-1)/2)*(cw/R),x=R*Math.sin(ph),y=top-R*(1-Math.cos(ph));const m=new T.Mesh(geo,c);m.position.set(x,y,-0.3);m.rotation.set(0.1,0,-ph);g.add(m);
    if(i%2===0){[[0.15,0.55],[-0.15,-1.6]].forEach(a=>{const q=x<-0.01?-1:x>0.01?1:0;const sx=q===0?[-1,1]:[q];sx.forEach(s=>pts.push(s*0.17,1.66,a[0],x,y,a[1]-0.3+chord*0.0));});}}
  [-1,1].forEach(s=>{pts.push(s*0.2,1.8,0.06,s*2.6,top-0.75,-2.3);g.add(mesh(box(0.045,0.2,0.02),FIX.black,[s*0.17,1.6,-0.0]));});
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x55595c})));
  g.traverse(n=>{n.castShadow=false;n.userData.soft=true;});return g;}
/* voile hémisphérique (éjection) */
function canopyRound(mil){const g=new T.Group(),Rr=3.1,top=1.5+6.3,pts=[];const N=12,te=0.12+Math.PI*0.42;
  for(let i=0;i<N;i++){const geo=new T.SphereGeometry(Rr,3,6,i/N*Math.PI*2,Math.PI*2/N,0.12,Math.PI*0.42);const m=new T.Mesh(geo,mil?(i%2?G('canopy2'):G('canopy')):(i%2?FIX.orange:FIX.phelm));m.position.set(0,top-Rr,0);g.add(m);
    const a=i/N*Math.PI*2,rr=Rr*Math.sin(te),yy=top-Rr+Rr*Math.cos(te),px=-Math.cos(a)*rr,pz=Math.sin(a)*rr;const s=px>=0?1:-1;pts.push(s*0.17,1.66,0,px,yy,pz);}
  [-1,1].forEach(s=>g.add(mesh(box(0.045,0.22,0.02),FIX.black,[s*0.17,1.6,0])));
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x8b8f92})));
  g.traverse(n=>{n.castShadow=false;n.userData.soft=true;});return g;}
function jumpRuck(side){const g=new T.Group();g.add(mesh(box(0.32,0.46,0.24),G('pack',side),[0,-0.3,0.02]),mesh(box(0.24,0.14,0.05),G('pouch',side),[0,-0.3,0.165]));
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute([0.1,1.0,0.13,0.06,-0.07,0.05,-0.1,1.0,0.13,-0.06,-0.07,0.05],3));g.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x55595c})));
  g.traverse(n=>{n.userData.soft=true;});return g;}
/* nageur : recycleur ventral, palmes */
function rebreather(){const k=G('neo'),g=new T.Group();
  g.add(mesh(box(0.25,0.22,0.07),k,[0,1.315,0.165]),mesh(box(0.19,0.15,0.014),FIX.black,[0,1.315,0.206]),mesh(cyl(0.036,0.036,0.22,10),FIX.o2,[0,1.175,0.16],[0,0,Math.PI/2]),mesh(cyl(0.014,0.014,0.03,6),FIX.steel,[0.125,1.175,0.16],[0,0,Math.PI/2]));
  [-1,1].forEach(q=>{g.add(soft(tube([[q*0.095,1.42,0.175],[q*0.122,1.5,0.155],[q*0.105,1.575,0.14],[q*0.04,1.6,0.128]],0.016,FIX.black,7)));
    g.add(ribbon([[q*0.1,1.4,0.14],[q*0.1,1.532,0.07],[q*0.1,1.55,-0.04],[q*0.1,1.52,-0.135],[q*0.1,1.2,-0.135]],0.04,0.014,FIX.black));});
  g.add(mesh(torsoWrap(1.2,1.24,0.014),FIX.black));return g;}
function finGeo(){const s=new T.Shape();s.moveTo(-0.055,0);s.lineTo(0.055,0);s.lineTo(0.1,0.46);s.lineTo(0.03,0.5);s.lineTo(-0.03,0.5);s.lineTo(-0.1,0.46);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:0.012,bevelEnabled:false});g.rotateX(Math.PI/2);return g;}
function finFoot(q){return group(mesh(finGeo(),G('neo'),[q*0.098,0.03,0.17]),mesh(box(0.125,0.085,0.21),G('neo'),[q*0.098,0.045,0.1]));}
function finsBack(z){z=z||-0.185;const g=new T.Group();[-1,1].forEach(q=>{const f=mesh(finGeo(),G('neo'));f.rotation.set(Math.PI/2,0,q*0.1);f.position.set(q*0.08,1.44,z-(q>0?0.016:0));g.add(f);});return g;}
function knife(){return group(mesh(box(0.022,0.17,0.04),FIX.black,[-0.165,0.33,-0.02]),mesh(box(0.024,0.05,0.03),FIX.steel,[-0.165,0.44,-0.02]));}
/* pilote */
function survivalVest(){const f=G('flight'),k=G('weapon'),g=new T.Group();
  g.add(mesh(torsoWrap(1.17,1.41,0.016,0,null,0.016),f));
  [-0.085,0.085].forEach(x=>g.add(mesh(box(0.085,0.09,0.03),f,[x,1.25,0.14])));g.add(mesh(box(0.05,0.12,0.028),k,[0.1,1.37,0.14]),soft(mesh(cyl(0.004,0.004,0.1,5),G('metal'),[0.115,1.47,0.155])));
  [-1,1].forEach(q=>{g.add(ribbon([[q*0.09,1.41,0.14],[q*0.09,1.532,0.072],[q*0.09,1.55,-0.04],[q*0.09,1.528,-0.13],[q*0.09,1.41,-0.17]],0.05,0.016,f));
    g.add(mesh(box(0.065,0.19,0.035),FIX.orange,[q*0.07,1.41,0.142],[0,0,q*0.1]));});                       // gilet de sauvetage
  g.add(mesh(box(0.2,0.07,0.05),FIX.orange,[0,1.51,-0.125]));return g;}
function gsuit(q){const f=G('flight');return group(mesh(legWrap(q,0.61,0.91,0.012),f),mesh(box(0.07,0.13,0.035),f,[q*0.089,0.76,0.105]));}
function gsuitCalf(q){const f=G('flight');return group(mesh(legWrap(q,0.2,0.46,0.012),f));}
/* ghillie : lanières triangulaires */
const TUFTC=[0x8a8658,0x6f7446,0x9c9468,0x5d6240,0x857650,0x767a4c].map(c=>LIN?new T.Color(c).convertSRGBToLinear():new T.Color(c));
const TUFTS=[0xf2f3f1,0xe2e5e3,0xd3d7d6,0xc9cdcb,0xeceeed].map(c=>LIN?new T.Color(c).convertSRGBToLinear():new T.Color(c));let TUFTCUR=null;
function tuftGeo(n,r,sam,hang,scale,cols){scale=scale||1;const pos=[],col=[],nor=[],CC=cols||TUFTCUR||TUFTC;
  for(let i=0;i<n;i++){const s=sam();if(!s)continue;const L=(0.07+r()*0.09)*scale,w=(0.016+r()*0.02)*scale;
    const d=hang.clone().multiplyScalar(0.8).addScaledVector(s.nrm,0.3+r()*0.45).add(new T.Vector3(r()-0.5,r()-0.5,r()-0.5).multiplyScalar(0.5)).normalize();
    const sd=new T.Vector3().crossVectors(d,s.nrm);if(sd.lengthSq()<1e-4)sd.set(1,0,0);sd.normalize().applyAxisAngle(d,(r()-0.5)*1.6);
    const b0=s.p.clone().addScaledVector(s.nrm,0.004),a=b0.clone().addScaledVector(sd,w),b=b0.clone().addScaledVector(sd,-w),c=b0.clone().addScaledVector(d,L);
    const nn=new T.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();if(nn.dot(s.nrm)<0)nn.negate();const cc=CC[Math.floor(r()*CC.length)];
    [a,b,c].forEach(v=>{pos.push(v.x,v.y,v.z);nor.push(nn.x,nn.y,nn.z);col.push(cc.r,cc.g,cc.b);});}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;}
function limbSampler(r,A,B,rad,skip){const a=new T.Vector3().fromArray(A),ax=new T.Vector3().fromArray(B).sub(a),L=ax.length();ax.normalize();const u=new T.Vector3().crossVectors(ax,Math.abs(ax.y)>0.9?X:Y).normalize(),v=new T.Vector3().crossVectors(ax,u);
  return ()=>{for(let k=0;k<8;k++){const an=r()*6.283,n=u.clone().multiplyScalar(Math.cos(an)).addScaledVector(v,Math.sin(an));if(skip&&skip(n))continue;return {p:a.clone().addScaledVector(ax,r()*L).addScaledVector(n,rad),nrm:n};}return null;};}
function planeSampler(r,o,e1,e2,n){const O=new T.Vector3().fromArray(o),E1=new T.Vector3().fromArray(e1),E2=new T.Vector3().fromArray(e2),N=new T.Vector3().fromArray(n);return ()=>({p:O.clone().addScaledVector(E1,r()).addScaledVector(E2,r()),nrm:N});}
function ghillie(snow){TUFTCUR=snow?TUFTS:null;const r=rng(4242),D=new T.Vector3(0,-1,0),P={};const tm=(geo)=>soft(mesh(geo,FIX.tuft));
  /* capuche */
  const hood=new T.Group();hood.position.set(0,1.69,-0.008);const rim=th=>{const f=(Math.cos(th)+1)/2,s=f*f*(3-2*f);return -0.2+0.235*s;};
  hood.add(mesh(shellGeo(0.124,0.165,0.15,rim,20,7),G('helm',snow?'ghilS':'ghil')));
  const hs=()=>{for(let k=0;k<8;k++){const th=r()*6.283,y=-0.18+r()*0.34;if(y<rim(th)+0.01)continue;const s=y>=0?Math.sqrt(Math.max(0,1-(y/0.165)*(y/0.165))):1;
      const p=new T.Vector3(0.124*s*Math.sin(th),y,0.15*s*Math.cos(th));return {p,nrm:new T.Vector3(p.x/0.124,Math.max(0,y)/0.165*0.8,p.z/0.15).normalize()};}return null;};
  hood.add(tm(tuftGeo(120,r,hs,D)));P.Head=hood;
  /* buste */
  const b3=new T.Group();
  b3.add(tm(tuftGeo(90,r,planeSampler(r,[-0.19,1.2,-0.175],[0.38,0,0],[0,0.32,0],[0,0,-1]),D,1.15)));
  b3.add(tm(tuftGeo(46,r,planeSampler(r,[-0.21,1.535,-0.15],[0.42,0,0],[0,0,0.22],[0,1,0]),D)));
  b3.add(tm(tuftGeo(40,r,planeSampler(r,[-0.17,1.24,0.135],[0.34,0,0],[0,0.24,0],[0,0,1]),D)));
  [-1,1].forEach(q=>b3.add(tm(tuftGeo(26,r,planeSampler(r,[q*0.185,1.2,-0.16],[0,0,0.28],[0,0.22,0],[q,0,0]),D))));P.spine_03=b3;
  const b1=new T.Group();b1.add(tm(tuftGeo(46,r,planeSampler(r,[-0.15,1.0,-0.125],[0.3,0,0],[0,0.2,0],[0,0,-1]),D,1.1)));
  [-1,1].forEach(q=>b1.add(tm(tuftGeo(14,r,planeSampler(r,[q*0.15,1.0,-0.1],[0,0,0.2],[0,0.18,0],[q,0,0]),D))));P.spine_01=b1;
  const pv=new T.Group();pv.add(tm(tuftGeo(40,r,planeSampler(r,[-0.15,0.86,-0.13],[0.3,0,0],[0,0.14,0],[0,0,-1]),D,1.1)));
  [-1,1].forEach(q=>pv.add(tm(tuftGeo(16,r,planeSampler(r,[q*0.165,0.86,-0.1],[0,0,0.2],[0,0.14,0],[q,0,0]),D))));P.pelvis=pv;
  [['l',1],['r',-1]].forEach(a=>{const q=a[1],H=new T.Vector3(q,0,0);
    P['upperarm_'+a[0]]=tm(tuftGeo(50,r,limbSampler(r,[q*0.2,1.447,-0.065],[q*0.46,1.447,-0.065],0.076,n=>n.y<-0.75),H));
    P['lowerarm_'+a[0]]=tm(tuftGeo(38,r,limbSampler(r,[q*0.47,1.435,-0.07],[q*0.7,1.435,-0.07],0.062,n=>n.y<-0.8),H,0.9));
    P['thigh_'+a[0]]=tm(tuftGeo(56,r,limbSampler(r,[q*0.089,0.96,0.006],[q*0.089,0.58,0.006],0.096,n=>n.x*q<-0.6),D));
    P['calf_'+a[0]]=tm(tuftGeo(40,r,limbSampler(r,[q*0.092,0.5,-0.025],[q*0.092,0.16,-0.025],0.072,n=>n.x*q<-0.7),D,0.9));});
  TUFTCUR=null;return P;}
/* ---------- pièces propres aux variantes ---------- */
function hoodShell(m){const g=new T.Group();g.position.set(0,1.69,-0.006);const rim=th=>{const f=(Math.cos(th)+1)/2,s=f*f*(3-2*f);return -0.2+0.215*s;};g.add(mesh(shellGeo(0.1,0.142,0.128,rim,20,7),m));return g;}
function gasMask(){const k=FIX.rubber,g=new T.Group();g.position.set(0,1.655,0);
  g.add(mesh(new T.SphereGeometry(1,12,9),k,[0,0,0.07],null,[0.084,0.106,0.066]));
  [-1,1].forEach(q=>g.add(mesh(cyl(0.03,0.03,0.014,12),FIX.visor,[q*0.037,0.042,0.126],[Math.PI/2,0,-q*0.3])));
  g.add(mesh(cyl(0.044,0.044,0.055,12),G('metal'),[0.072,-0.048,0.105],[Math.PI/2,0,-0.95]),zc(0.022,0.022,0.02,k,[0,-0.035,0.137],8));return g;}
function nvg(up){const k=FIX.black,g=new T.Group(),h=new T.Group();g.position.set(0,HEL.y,HEL.z);h.position.set(0,0.062,0.135);g.add(h);
  [-1,1].forEach(q=>h.add(zc(0.021,0.019,0.085,k,[q*0.034,-0.062,0.033],10),zc(0.017,0.017,0.008,FIX.nvg,[q*0.034,-0.062,0.078],10)));
  h.add(mesh(box(0.1,0.03,0.035),k,[0,-0.048,0.015]),bar([0,0,-0.003],[0,-0.042,0.015],0.03,0.02,k));if(up)h.rotation.x=-1.7;return g;}
function nbcBag(q,gs){return group(mesh(box(0.06,0.24,0.18),G('pouch',gs),[q*0.202,0.7,0.0]),mesh(box(0.064,0.03,0.185),G('strap',gs),[q*0.202,0.78,0.0]));}
function skisBack(x,z){const g=new T.Group();[-1,1].forEach(q=>{g.add(mesh(box(0.012,1.72,0.085),FIX.white,[q*x,1.47,z]),mesh(box(0.012,0.13,0.085),FIX.white,[q*x,2.385,z-0.024],[0.4,0,0]),mesh(box(0.016,0.1,0.09),FIX.black,[q*x,1.3,z]));
    g.add(soft(mesh(cyl(0.007,0.007,1.25,5),G('metal'),[q*(x+0.02),1.36,z-0.02])),soft(mesh(cyl(0.035,0.035,0.008,8),G('metal'),[q*(x+0.02),0.8,z-0.02])));});
  g.add(mesh(box(2*x+0.04,0.03,0.1),FIX.black,[0,1.52,z]),mesh(box(2*x+0.04,0.03,0.1),FIX.black,[0,1.14,z]));return g;}
function skiFoot(q){return group(mesh(box(0.085,0.012,1.72),FIX.white,[q*0.098,0.006,0.24]),mesh(box(0.085,0.012,0.14),FIX.white,[q*0.098,0.033,1.16],[-0.4,0,0]),mesh(box(0.095,0.045,0.13),FIX.black,[q*0.098,0.03,0.05]));}
function polesHand(){const g=new T.Group();[-1,1].forEach(q=>{g.add(tube([[q*0.3,1.26,0.27],[q*0.37,0.07,-0.15]],0.008,G('metal'),5),mesh(cyl(0.04,0.04,0.008,8),G('metal'),[q*0.366,0.14,-0.125],[0.33,0,0]));});return soft(g);}
function snowshoe(q){const piv=new T.Group();piv.position.set(q*0.098,0.03,0.1);piv.add(mesh(cyl(1,1,0.02,14),G('strap','snow'),[0,-0.018,-0.03],null,[0.118,1,0.3]),mesh(box(0.1,0.04,0.13),FIX.black,[0,0.005,-0.04]));const g=group(piv);g.userData.piv=piv;return g;}
function dryBag(L){const k=G('neo'),g=new T.Group(),z0=-0.172,p=L.dry;g.add(mesh(box(0.27,0.28,0.125),k,[0,1.28,z0-0.0625]),mesh(cyl(0.035,0.035,0.27,8),k,[0,1.43,z0-0.06],[0,0,Math.PI/2]));
  if(p==='radio'||p==='jtac'||p==='cdg')g.add(antenna(0.118,1.44,z0-0.09,p==='cdg'?0.4:0.8,0.006,-0.26,-0.07));return g;}
function chiefBand(q,n){const g=group(mesh(armWrap(q,0.33,0.372,0.008),FIX.yel));if(n>1)g.add(mesh(armWrap(q,0.39,0.432,0.008),FIX.yel));return g;}
function paraRigAuto(side){const s=G('strap',side),g=new T.Group();
  g.add(mesh(box(0.36,0.5,0.17),G('pack',side),[0,1.25,PZ-0.085]),mesh(box(0.3,0.3,0.02),s,[0,1.27,PZ-0.18]));
  g.add(ribbon([[0.1,1.44,PZ-0.195],[0.0,1.36,PZ-0.195],[0.1,1.28,PZ-0.195],[0.0,1.2,PZ-0.195]],0.03,0.012,FIX.yel),mesh(box(0.05,0.07,0.025),FIX.steel,[0.1,1.48,PZ-0.19]));
  [-1,1].forEach(q=>g.add(ribbon([[q*0.106,1.445,PZ-0.02],[q*0.106,1.535,-0.13],[q*0.106,1.557,-0.04],[q*0.106,1.538,0.074],[q*0.106,1.42,0.166],[q*0.118,1.2,0.162]],0.045,0.014,s)));
  g.add(mesh(box(0.22,0.035,0.014),s,[0,1.37,0.172]));
  g.add(mesh(box(0.36,0.21,0.17),G('pack',side),[0,1.15,0.245]),mesh(box(0.06,0.09,0.03),FIX.red,[-0.14,1.15,0.34]),mesh(box(0.12,0.03,0.03),s,[0,1.265,0.25]));return g;}
function gaineFront(side){return group(mesh(box(0.34,0.42,0.2),G('pack',side),[0,0.8,0.37]),mesh(box(0.25,0.12,0.04),G('pouch',side),[0,0.82,0.485]));}
/* chien (malinois) */
function makeDog(o){o=o||{};
  const fur=fx(0xa27a45,{roughness:0.9}),dark=fx(0x2e251c,{roughness:0.9}),harn=fx(0x2f3438);
  const root=new T.Group(),body=new T.Group();root.add(body);
  body.add(mesh(box(0.22,0.24,0.62),fur,[0,0.52,0]),mesh(box(0.235,0.28,0.24),fur,[0,0.53,0.2]),mesh(box(0.24,0.14,0.3),harn,[0,0.6,0.16]),mesh(box(0.05,0.06,0.12),harn,[0,0.69,0.12]));
  const neck=new T.Group();neck.position.set(0,0.6,0.3);body.add(neck);
  neck.add(mesh(box(0.13,0.2,0.13),fur,[0,0.08,0.04],[-0.5,0,0]),mesh(new T.TorusGeometry(0.075,0.015,5,14),harn,[0,0.06,0.06],[1.1,0,0]));
  const head=new T.Group();head.position.set(0,0.19,0.09);neck.add(head);
  head.add(mesh(box(0.14,0.13,0.16),fur,[0,0,0]),mesh(box(0.08,0.07,0.13),dark,[0,-0.025,0.13]),mesh(new T.ConeGeometry(0.035,0.1,4),dark,[0.045,0.1,-0.02],[-0.15,0,0.15]),mesh(new T.ConeGeometry(0.035,0.1,4),dark,[-0.045,0.1,-0.02],[-0.15,0,-0.15]));
  const legs=[];[[0.075,0.24],[-0.075,0.24],[0.075,-0.24],[-0.075,-0.24]].forEach(a=>{const l=new T.Group();l.position.set(a[0],0.45,a[1]);l.add(mesh(cyl(0.032,0.026,0.45,6),fur,[0,-0.225,0]),mesh(box(0.05,0.03,0.07),dark,[0,-0.44,0.02]));body.add(l);legs.push(l);});
  const tail=new T.Group();tail.position.set(0,0.6,-0.31);tail.add(mesh(cyl(0.022,0.012,0.36,6),fur,[0,0,-0.17],[Math.PI/2+0.5,0,0]));body.add(tail);
  const ring=new T.Object3D();ring.position.set(0,0.72,0.12);body.add(ring);root.userData.ring=ring;
  let t=0;if(o.goggles)head.add(mesh(box(0.145,0.05,0.05),FIX.visor,[0,0.035,0.06]));
  if(o.bag){body.add(mesh(box(0.27,0.3,0.58),FIX.dogbag,[0,0.46,-0.09]),mesh(box(0.28,0.31,0.045),FIX.black,[0,0.46,-0.27]),mesh(box(0.28,0.31,0.045),FIX.black,[0,0.46,0.06]),mesh(box(0.012,0.04,0.26),FIX.black,[0.137,0.5,-0.1]),mesh(box(0.05,0.03,0.26),FIX.black,[0,0.62,-0.1]));tail.visible=false;}
  root.userData.update=(dt,state)=>{t+=dt;if(state==='carried'){legs.forEach((l,k)=>l.rotation.x=k<2?1.25:-1.25);tail.rotation.y=0;body.position.y=0;body.rotation.x=0;body.rotation.z=0;return;}const move={walk:5,jog:8,sprint:11,crouchWalk:4}[state]||0;
    legs.forEach((l,k)=>{const ph=(k===0||k===3)?0:Math.PI;l.rotation.x=move?Math.sin(t*move+ph)*0.5:0;});
    tail.rotation.y=Math.sin(t*(move?6:3))*0.35;
    const down=state==='prone'||state==='dead'?1:state==='kneel'?0.5:0;
    body.position.y+=(-(down>=1?0.36:down?0.12:0)-body.position.y)*Math.min(1,dt*5);
    body.rotation.x+=((down===0.5?-0.35:0)-body.rotation.x)*Math.min(1,dt*5);
    legs.forEach((l,k)=>{if(down>=1)l.rotation.x=k<2?-1.35:1.35;else if(down)l.rotation.x=k<2?0:1.2;});
    head.rotation.x=state==='aim'?-0.15:Math.sin(t*1.3)*0.05;
    body.rotation.z=state==='dead'?1.3:0;};
  return root;}

/* =========================================================
   SQUELETTE DE RÉFÉRENCE, PRISES ET POSTURES
   ========================================================= */
const POSTURES={idle:{clip:'Idle_Loop',sol:'carry'},walk:{clip:'Walk_Loop',sol:'carry'},jog:{clip:'Jog_Fwd_Loop',sol:'port'},sprint:{clip:'Sprint_Loop',sol:'port'},
  crouchWalk:{clip:'Crouch_Fwd_Loop',sol:'crouchWalk'},kneel:{clip:'Crouch_Idle_Loop',sol:'kneel'},aim:{clip:'Pistol_Aim_Neutral',sol:'aim'},
  prone:{clip:'Swim_Fwd_Loop',freeze:0.5,sol:'prone'},dead:{clip:'Death01',once:true},chute:{clip:'Jump_Loop',sol:'chute',rate:0.35},nage:{clip:'Swim_Fwd_Loop'},
  sit:{clip:'Sitting_Idle_Loop',sol:'sit'},drive:{clip:'Sitting_Idle_Loop',sol:'drive'},sitgun:{clip:'Sitting_Idle_Loop',sol:'sitgun'},gunner:{clip:'Pistol_Aim_Neutral',sol:'gun'},
  rope:{clip:'Jump_Loop',sol:'rope',rate:0.3},fall:{clip:'Jump_Loop',rate:0.6},ski:{clip:'A_TPose',sol:'ski'}};
/* recettes : pose de base, forme du buste, type de prise */
const RECIPE={
  carry:{clip:'A_TPose',t:0,mode:'carry',grip:[-0.06,1.25,0.3],dir:[0.7,-0.66,0.2],poleR:[-0.85,-0.5,-0.1],poleL:[0.95,-0.3,0.05]},
  port:{clip:'A_TPose',t:0,mode:'carry',grip:[-0.06,1.22,0.3],dir:[0.8,0.5,0.33],poleR:[-0.85,-0.5,-0.1],poleL:[0.9,-0.4,0.05],damp:0.5},
  aim:{clip:'Pistol_Aim_Neutral',t:0,mode:'shoulder',head:{pitch:0.2,yaw:0,roll:0.16}},
  kneel:{clip:'Crouch_Idle_Loop',t:0,mode:'shoulder',torso:{lean:0.16,twist:-0.5},head:{pitch:0.2,yaw:0,roll:0.16}},
  crouchWalk:{clip:'Crouch_Fwd_Loop',t:0,mode:'shoulder',torso:{lean:0.6,twist:-0.3},head:{pitch:0.3,yaw:0,roll:0.1},pitch:-0.22},
  prone:{clip:'Swim_Fwd_Loop',t:0.5,mode:'shoulder',torso:{lean:1.08,twist:0,s1:1.23,s2:1.11},head:{pitch:0.22,yaw:0,roll:0.12},poleR:[-0.75,-0.6,-0.25],poleL:[0.6,-0.75,0.1]},
  chute:{clip:'Jump_Loop',t:0.5,mode:'reach',targets:[0.21,1.82,0.07],pole:[0.5,-0.3,0.8],torso:{lean:0.06,twist:0},head:{pitch:0.25,yaw:0,roll:0}},
  rope:{clip:'Jump_Loop',t:0.5,mode:'reach',targets:[0.05,1.6,0.3],pole:[0.8,-0.5,0],torso:{lean:0.04,twist:0},head:{pitch:0.3,yaw:0,roll:0}},
  sit:{clip:'A_TPose',t:0,mode:'carry',grip:[0.02,1.236,0.347],dir:[0,-0.931,0.365],up:[0,0,1],fore:-0.13,poleR:[-0.8,-0.5,-0.2],poleL:[0.8,-0.5,-0.2]},
  drive:{clip:'A_TPose',t:0,mode:'reach',targets:[0.17,1.3,0.36],pole:[0.7,-0.7,-0.1]},
  sitgun:{clip:'A_TPose',t:0,mode:'reach',targets:[0.09,1.36,0.38],pole:[0.8,-0.6,-0.1]},
  gun:{clip:'Pistol_Aim_Neutral',t:0,mode:'reach',targets:[0.09,1.36,0.36],pole:[0.8,-0.6,-0.1],torso:{lean:0.1,twist:0},head:{pitch:0.06,yaw:0,roll:0}},
  resv:{clip:'A_TPose',t:0,mode:'carry',grip:[-0.13,1.345,0.365],dir:[1,0.04,0.05],poleR:[-0.8,-0.55,-0.1],poleL:[0.8,-0.55,-0.1]},
  ski:{clip:'A_TPose',t:0,mode:'reach',targets:[0.3,1.2,0.26],pole:[0.9,-0.3,-0.3],torso:{lean:0.22,twist:0},head:{pitch:0.02,yaw:0,roll:0},legs:{thigh:-0.35,calf:0.3,foot:0}},
  dogHold:{clip:'A_TPose',t:0,mode:'reach',targetsR:[-0.3,1.37,0.37],targetsL:[0.2,1.35,0.37],pole:[0.85,-0.5,-0.1]}};
let TPL=null,CLIPS=null,MX=null;const TB={},QT={},MT={},IT={},REST={},FQ={},SOL={};let GR=null,GL0=null;
const ARMB=[],FING=[];['l','r'].forEach(s=>{['clavicle','upperarm','lowerarm','hand'].forEach(n=>ARMB.push(n+'_'+s));['thumb','index','middle','ring','pinky'].forEach(f=>[1,2,3].forEach(k=>FING.push(f+'_0'+k+'_'+s)));});
const SPINE=['spine_01','spine_02','spine_03','neck_01','Head'],LEG=['thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'];
function pose(n,t){MX.stopAllAction();for(const k in REST)TB[k].quaternion.copy(REST[k]);MX.clipAction(CLIPS[n]).play();MX.setTime(t||0);TPL.updateMatrixWorld(true);}
function frame(pos,dir,up){const z=new T.Vector3(dir[0],dir[1],dir[2]).normalize(),u=up?new T.Vector3(up[0],up[1],up[2]):Y.clone(),x=new T.Vector3().crossVectors(u,z).normalize(),y=new T.Vector3().crossVectors(z,x);
  return new T.Matrix4().makeBasis(x,y,z).setPosition(pos[0],pos[1],pos[2]);}
function wpos(b){return new T.Vector3().setFromMatrixPosition(b.matrixWorld);}
function setWQ(b,wq){const pq=b.parent.getWorldQuaternion(new T.Quaternion());b.quaternion.copy(pq.invert().multiply(wq));b.updateMatrixWorld(true);}
function invT(n){return IT[n]||(IT[n]=MT[n].clone().invert());}

function t2w(bone,p){p=fp(bone,p);return new T.Vector3(p[0],p[1],p[2]).applyMatrix4(invT(bone)).applyMatrix4(TB[bone].matrixWorld);}
function fingers(c1,c2,c3,th){const o={};['l','r'].forEach(s=>{const sg=s==='l'?-1:1;
    ['index','middle','ring','pinky'].forEach(f=>[c1,c2,c3].forEach((c,k)=>{const n=f+'_0'+(k+1)+'_'+s,b=TB[n];if(!b)return;const pq=QT[b.parent.name],qc=new T.Quaternion().setFromAxisAngle(Z,sg*c);
      o[n]=pq.clone().invert().multiply(qc).multiply(pq).multiply(REST[n]);}));
    [1,2,3].forEach(k=>{const n='thumb_0'+k+'_'+s,b=TB[n];if(!b)return;const pq=QT[b.parent.name],qc=new T.Quaternion().setFromAxisAngle(X,th*(k===1?0.5:1));
      o[n]=pq.clone().invert().multiply(qc).multiply(pq).multiply(REST[n]);});});return o;}
function prepare(tpl,clips){TPL=tpl;CLIPS=clips;MX=new T.AnimationMixer(tpl);tpl.traverse(n=>{if(n.isBone)TB[n.name]=n;});
  MX.clipAction(clips.A_TPose).play();MX.setTime(0);tpl.updateMatrixWorld(true);
  for(const k in TB){REST[k]=TB[k].quaternion.clone();QT[k]=TB[k].getWorldQuaternion(new T.Quaternion());MT[k]=TB[k].matrixWorld.clone();}
  FQ.grip=fingers(1.0,1.15,0.8,0.55);FQ.relax=fingers(0.3,0.35,0.25,0.15);
  pose('Pistol_Aim_Neutral');const Rl=frame([-0.17,1.37,0.39],[0.02,0.01,1]),inv=Rl.clone().invert();GR=inv.clone().multiply(TB.hand_r.matrixWorld);GL0=inv.clone().multiply(TB.hand_l.matrixWorld);
  pose('A_TPose');CUR=measure(tpl);FIT=REF&&!sameBody(REF,CUR)?mapper(REF,CUR):null;ARML=CUR.arm*0.978;}
function shapeTorso(t,h){const set=(n,lean,yaw,roll)=>setWQ(TB[n],new T.Quaternion().setFromEuler(new T.Euler(lean,yaw,roll||0,'YXZ')).multiply(QT[n]));
  if(t){set('spine_01',t.lean*(t.s1||0.5),t.twist*0.3);set('spine_02',t.lean*(t.s2||0.8),t.twist*0.65);set('spine_03',t.lean,t.twist);}
  if(h){const base=t?t.lean:null;if(base!=null)set('neck_01',(base+h.pitch)*0.5,(t.twist+(h.yaw||0))*0.5,(h.roll||0)*0.5);set('Head',h.pitch,h.yaw||0,h.roll||0);}}
function aimBone(b,from,to){const q=new T.Quaternion().setFromUnitVectors(from,to),wq=b.getWorldQuaternion(new T.Quaternion());setWQ(b,q.multiply(wq));}
function ik(s,target,handQ,pole){const U=TB['upperarm_'+s],L=TB['lowerarm_'+s],H=TB['hand_'+s];TPL.updateMatrixWorld(true);
  const S=wpos(U),E0=wpos(L),H0=wpos(H),a=S.distanceTo(E0),b=E0.distanceTo(H0);let dir=target.clone().sub(S),d=dir.length();const dm=(a+b)*0.985;if(d>dm)d=dm;dir.normalize();
  const cosA=(a*a+d*d-b*b)/(2*a*d),sinA=Math.sqrt(Math.max(0,1-cosA*cosA));const p=new T.Vector3(pole[0],pole[1],pole[2]);p.addScaledVector(dir,-p.dot(dir)).normalize();
  const E=S.clone().addScaledVector(dir,a*cosA).addScaledVector(p,a*sinA),Tc=S.clone().addScaledVector(dir,d);
  aimBone(U,E0.sub(S).normalize(),E.clone().sub(S).normalize());TPL.updateMatrixWorld(true);
  const E1=wpos(L),H1=wpos(H);aimBone(L,H1.sub(E1).normalize(),Tc.clone().sub(E1).normalize());TPL.updateMatrixWorld(true);
  if(handQ)setWQ(H,handQ);}
function reach(s,target){return wpos(TB['upperarm_'+s]).distanceTo(target);}
let ARML=0.535;   // portée épaule-poignet utilisable
function handAt(R,G0,dz){const m=R.clone().multiply(new T.Matrix4().makeTranslation(0,0,dz||0)).multiply(G0);const p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();m.decompose(p,q,sc);return {p,q};}
function solve(name,W){const key=name+'|'+W.id;if(SOL[key])return SOL[key];const P=RECIPE[name];pose(P.clip,P.t);
  ARMB.forEach(n=>TB[n].quaternion.copy(REST[n]));TPL.updateMatrixWorld(true);
  if(P.torso||P.head)shapeTorso(P.torso,W.tube&&P.head?{pitch:0.08,yaw:0,roll:-0.1}:P.head);TPL.updateMatrixWorld(true);
  if(P.legs)['l','r'].forEach(s=>['thigh','calf','foot'].forEach(n=>setWQ(TB[n+'_'+s],new T.Quaternion().setFromAxisAngle(X,P.legs[n]).multiply(QT[n+'_'+s]))));
  let R=null;const S={key,quats:{},slot:null,fing:{}};
  if(P.mode==='reach'){['l','r'].forEach(s=>{const q=s==='l'?1:-1,tg=P[s==='l'?'targetsL':'targetsR']||[q*P.targets[0],P.targets[1],P.targets[2]];ik(s,t2w('spine_03',tg),null,[q*P.pole[0],P.pole[1],P.pole[2]]);});}
  else{
    if(P.mode==='carry')R=frame(P.grip,P.dir,P.up);
    else{const pt=P.pitch||0;
      if(W.tube){const up=W.tube.up||0,dir=[0,Math.sin(pt+up),Math.cos(pt+up)],Ps=t2w('spine_03',[-0.2,1.53+W.tube.r,-0.03]);R=frame([0,0,0],dir);const off=new T.Vector3(0,W.tube.axisY,W.tube.restZ).applyMatrix4(R);R.setPosition(Ps.x-off.x,Ps.y-off.y,Ps.z-off.z);}
      else{const dir=[0,Math.sin(pt),Math.cos(pt)],Pb=t2w('spine_03',[-0.155,1.47,0.108]);R=frame([0,0,0],dir);const off=new T.Vector3(0,W.butt[0],W.butt[1]).applyMatrix4(R);R.setPosition(Pb.x-off.x,Pb.y-off.y,Pb.z-off.z);}}
    const hr=handAt(R,GR,0);ik('r',hr.p,hr.q,P.poleR||[-0.55,-0.8,-0.25]);
    let fore=P.fore!=null?P.fore:(W.tube?W.tube.fore:W.fore),hl=handAt(R,GL0,fore);for(let k=0;k<12&&reach('l',hl.p)>ARML&&fore>0.08;k++){fore-=0.02;hl=handAt(R,GL0,fore);}
    ik('l',hl.p,hl.q,P.poleL||[0.4,-0.9,-0.1]);
    S.slot=invT('spine_03').clone();S.slot=TB.spine_03.matrixWorld.clone().invert().multiply(R);}
  ARMB.forEach(n=>S.quats[n]=TB[n].quaternion.clone());
  if(P.torso)SPINE.forEach(n=>S.quats[n]=TB[n].quaternion.clone());else if(P.head)S.quats.Head=TB.Head.quaternion.clone();
  if(P.damp)SPINE.forEach(n=>S.quats[n]={q:REST[n].clone(),w:P.damp});
  if(P.legs)LEG.forEach(n=>S.quats[n]=TB[n].quaternion.clone());
  for(const n in FQ.grip)S.quats[n]=FQ.grip[n];
  SOL[key]=S;return S;}

/* ---------- mesures (appui au sol) ---------- */
function bodyMinY(o){let mn=1e9;o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isSkinnedMesh)return;const sk=m.skeleton;sk.update();const pos=m.geometry.attributes.position,si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,bm=sk.boneMatrices;
    const dn=(at,v)=>{if(!at.normalized)return v;const a=at.array;return v/(a instanceof Int16Array?32767:a instanceof Uint16Array?65535:a instanceof Int8Array?127:a instanceof Uint8Array?255:1);};
    const Mx=new T.Matrix4(),v=new T.Vector3(),b=new T.Vector3(),acc=new T.Vector3();
    for(let i=0;i<pos.count;i+=2){b.set(dn(pos,pos.getX(i)),dn(pos,pos.getY(i)),dn(pos,pos.getZ(i))).applyMatrix4(m.bindMatrix);acc.set(0,0,0);let ws=0;
      const ix=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],w=[dn(sw,sw.getX(i)),dn(sw,sw.getY(i)),dn(sw,sw.getZ(i)),dn(sw,sw.getW(i))];
      for(let k=0;k<4;k++){if(w[k]<=0)continue;Mx.fromArray(bm,ix[k]*16);v.copy(b).applyMatrix4(Mx);acc.addScaledVector(v,w[k]);ws+=w[k];}
      acc.multiplyScalar(1/ws).applyMatrix4(m.bindMatrixInverse).applyMatrix4(m.matrixWorld);if(acc.y<mn)mn=acc.y;}});return mn;}
function gearMinY(o){let mn=1e9;const v=new T.Vector3();o.traverse(n=>{if(!n.isMesh||n.isSkinnedMesh||n.userData.soft||n.userData.weapon)return;let vis=true;for(let p=n;p&&p!==o.parent;p=p.parent)if(!p.visible){vis=false;break;}if(!vis)return;
    if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();const bb=n.geometry.boundingBox;for(let i=0;i<8;i++){v.set(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z).applyMatrix4(n.matrixWorld);if(v.y<mn)mn=v.y;}});return mn;}

/* =========================================================
   DOTATIONS PAR FONCTION
   ========================================================= */
const LOAD={
  FUS:{w:'std',pack:'assault'},
  CE:{w:'std',pack:'assault',bands:1,holster:1},
  CDG:{w:'std',pack:'cdg',bands:2,holster:1},
  MIT:{w:'lmg',pack:'assault',front:'lmg',ammo:1,holster:1},
  RAD:{w:'std',pack:'radio'},
  MED:{w:'carbine',pack:'medic',front:'med',armband:1,thighMed:1},
  AT:{w:'std',pack:'slim',tube:'at4'},
  DRO:{w:'carbine',pack:'drone',tablet:1},
  DMR:{w:'dmr',pack:'slim',holster:1},
  SNI:{w:'sniper',ghillie:1,holster:1,skin:'ghil'},
  JTAC:{w:'carbine',pack:'jtac',holster:1,strobe:1,desig:1},
  K9:{w:'carbine',pack:'slim',holster:1,leash:1},
  BRE:{w:'carbine',pack:'breach',holster:1},
  AA:{w:'carbine',pack:'slim',tube:'manpads'},
  GEN:{w:'carbine',pack:'eng',goggles:1,tools:1},
  PARA:{w:'carbine',para:1,holster:1,front:'none'},
  NAG:{w:'carbine',diver:1,skin:'diver'},
  PIL:{w:'pistol',pilot:1,skin:'pilot'},
  EQP:{w:'pistol',pilot:1,skin:'pilot',nogsuit:1},PAX:{w:'std'},CREW:{w:'carbine'}};
const LOAD_EN={FUS:{w:'ak'},MG:{w:'pkm',pack:'slim'},RPG:{w:'ak',tube:'rpg',pack:'rockets'}};
const PACKS={assault:packAssault,slim:packSlim,cdg:packCdg,radio:packRadio,jtac:packJtac,medic:packMedic,drone:packDrone,breach:packBreach,eng:packEng,rockets:packRockets};
const TUBES={at4:at4,manpads:manpads,rpg:rpg};
const BASE_P=['idle','walk','jog','sprint','crouchWalk','kneel','aim','prone','dead','sit'];
const VARIANTS={
  std:{name:'Standard',postures:BASE_P},
  neige:{name:'Neige',gs:'snow',add:{goggles:1,skis:1},postures:BASE_P.concat(['ski']),info:'Tenue blanche, lunettes au casque, raquettes aux pieds, skis et bâtons sur les côtés du sac. Posture « À skis » : skis aux pieds, bâtons en main, arme en bandoulière.'},
  nrbc:{name:'NRBC',gs:'nbc',add:{mask:1},postures:BASE_P,info:'Masque à cartouche filtrante côté gauche pour laisser la joue droite à la crosse, cagoule, tenue de protection, sac de transport du masque à la cuisse.'},
  fs:{name:'Forces spéciales',gs:'fs',add:{nvg2:1,supp:1,cagoule:1,holster:1},postures:BASE_P,info:'Cagoule, jumelles de vision nocturne abaissées, arme avec silencieux et désignateur, pistolet pour tous, équipement sombre.'},
  nageur:{name:'Nageur de combat',add:{diver:1},postures:BASE_P.concat(['nage']),info:'Combinaison, masque, recycleur ventral, lest, sac étanche pour le matériel de la spécialité. Palmes sur le sac à terre, aux pieds en nage, arme dans le dos.'},
  paraAuto:{name:'Para, ouverture automatique',add:{paraA:1},postures:['idle','walk','sit','chute'],info:'Dorsal à sangle d\'ouverture automatique, ventral de secours, gaine devant les jambes, arme en travers sur le ventral. Le matériel de spécialité est dans la gaine. Voile ronde, gaine larguée sous le parachutiste.'},
  paraFS:{name:'Para FS (HALO/HAHO)',gs:'fs',add:{para:1,holster:1,nvg2:'up',supp:1,cagoule:1},postures:['idle','walk','sit','fall','chute'],info:'Équipement forces spéciales : cagoule, vision nocturne relevée sur le casque, arme avec silencieux et désignateur, pistolet. Pour le saut : lunettes, masque et bouteille d\'oxygène, sac-harnais, altimètre au poignet, arme le long du flanc. Le matériel de spécialité est dans la gaine. Chute libre puis aile.'}};
function loadout(role,side,variant){const b=(side==='enemy'?LOAD_EN[role]:LOAD[role])||LOAD.FUS;if(side==='enemy'||!variant||variant==='std'||b.pilot||!VARIANTS[variant])return b;
  const V=VARIANTS[variant],L=Object.assign({},b,V.add,{gs:V.gs,variant});
  if(L.para||L.paraA){['pack','tube','ghillie','tablet','desig','tools','thighMed','ammo','goggles','strobe','skin'].forEach(k=>delete L[k]);L.front='none';}
  if(L.diver){L.dry=b.pack||'plain';['pack','ghillie','tablet','desig','tools','thighMed','ammo','front','goggles','strobe','holster'].forEach(k=>delete L[k]);L.skin='diver';}
  if(variant==='neige'&&b.ghillie)L.skin='ghilS';
  return L;}

/* repère à l'extrémité avant (dir=1) ou arrière (dir=-1) d'une arme encore posée à l'origine */
function tipOf(g,dir){g.updateMatrixWorld(true);let best=null,bz=-1e9;const bb=new T.Box3();g.traverse(n=>{if(!n.isMesh)return;if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();bb.copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld);const z=dir>0?bb.max.z:-bb.min.z;if(z>bz){bz=z;best=bb.clone();}});
  const o=new T.Object3D();if(best)o.position.set((best.min.x+best.max.x)/2,(best.min.y+best.max.y)/2,dir>0?best.max.z:best.min.z);g.add(o);return o;}
function equip(o,role,side,variant,opt){opt=opt||{};
  const B={};o.traverse(n=>{if(n.isBone)B[n.name]=n;});
  const L=loadout(role,side,variant),en=side==='enemy',gs=L.gs||side,r={role,side,load:L,variant:L.variant||'std'};
  const hold=(bone,m)=>{const h=new T.Group();(m||invT(bone)).decompose(h.position,h.quaternion,h.scale);B[bone].add(h);return h;};
  const put=(bone,obj,part)=>{const h=hold(bone);h.add(tailor(obj,bone));h.userData.part=part;return h;};
  let packDepth=0,idb=null;
  /* --- tête, buste, ceinture --- */
  if(en){put('spine_03',chestRig(side),'brelage');idb=[put('upperarm_l',idband(1),'brassard'),put('upperarm_r',idband(-1),'brassard')];put('pelvis',belt(side,{}),'ceinture');}
  else if(L.pilot){put('Head',flightHelmet(),'casque');put('spine_03',survivalVest(),'gilet');put('pelvis',group(mesh(torsoWrap(0.988,1.036,0.014),G('flight')),mesh(box(0.036,0.13,0.07),G('weapon'),[-0.192,0.93,0.0],[-0.12,0,0])),'ceinture');
    if(!L.nogsuit){put('thigh_l',gsuit(1),'anti-g');put('thigh_r',gsuit(-1),'anti-g');put('calf_l',gsuitCalf(1),'anti-g');put('calf_r',gsuitCalf(-1),'anti-g');}}
  else if(L.diver){put('Head',diveFace(),'masque');put('spine_03',rebreather(),'recycleur');put('pelvis',weightBelt(),'ceinture');put('calf_r',knife(),'poignard');put('spine_03',dryBag(L),'sac');packDepth=0.125;
    if(L.bands)put('upperarm_r',chiefBand(-1,L.bands),'brassard');}
  else if(L.ghillie){const P=ghillie(L.variant==='neige');for(const k in P)put(k,P[k],'ghillie');put('pelvis',belt(gs,{holster:1}),'ceinture');}
  else{put('Head',helmet(gs,{bands:L.bands,strobe:L.strobe,goggles:L.goggles,nvg:!(L.goggles||L.para||L.paraA||L.nvg2)}),'casque');
    put('spine_03',vest(gs,{front:L.front,tablet:L.tablet,ptt:!(L.pack==='radio'||L.pack==='jtac')}),'gilet');
    put('pelvis',belt(gs,{holster:L.holster,tools:L.tools,desig:L.desig,ammo:L.ammo,leash:L.leash&&!L.para&&!L.paraA}),'ceinture');
    put('thigh_l',kneePad(gs,1),'genouillère');put('thigh_r',kneePad(gs,-1),'genouillère');}
  if(L.cagoule&&!L.diver&&!L.ghillie)put('Head',hoodShell(M.hoodfs),'cagoule');
  if(L.mask){if(!L.ghillie)put('Head',hoodShell(M.hoodnbc),'cagoule');put('Head',gasMask(),'masque');const q=(L.thighMed||L.desig)?-1:1;put(q>0?'thigh_l':'thigh_r',nbcBag(q,gs),'sac du masque');}
  if(L.nvg2)put('Head',nvg(L.nvg2==='up'),'vision nocturne');
  if(L.para){put('Head',jumpFace(),'masque');put('spine_03',paraRig(gs),'parachute');put('thigh_l',legStrap(1),'cuissarde');put('thigh_r',legStrap(-1),'cuissarde');put('lowerarm_l',altimeter(),'altimètre');packDepth=0.15;}
  if(L.paraA){put('spine_03',paraRigAuto(gs),'parachute');put('thigh_l',legStrap(1),'cuissarde');put('thigh_r',legStrap(-1),'cuissarde');packDepth=0.17;}
  if(L.pack){put('spine_03',PACKS[L.pack](gs),'sac');packDepth={assault:0.145,slim:0.085,cdg:0.145,radio:0.13,jtac:0.145,medic:0.165,drone:0.17,breach:0.15,eng:0.2,rockets:0.16}[L.pack];}
  if(L.armband)put('upperarm_l',armband(1),'brassard');
  if(L.thighMed)put('thigh_l',thighMed(gs),'trousse');
  /* --- chaussures : par défaut sur un corps aux pieds nus (tout corps autre que le mannequin de référence) --- */
  if((opt.boots!=null?opt.boots:!!FIT)&&!L.diver)[['l',1],['r',-1]].forEach(a=>{const bp=bootParts(a[1],FIX.boot,FIX.black);
    [['calf_',bp.shaft],['foot_',bp.foot],['ball_',bp.toe]].forEach(c=>{const h=hold(c[0]+a[0]);h.add(c[1]);h.userData.part='chaussures';});});
  /* --- brassard de groupe : remplace le brassard d'identification ennemi quand une couleur est choisie --- */
  let gb=null;
  r.setBand=c=>{c=bandColor(c);r.band=c;if(gb){gb.forEach(h=>h.parent.remove(h));gb=null;}
    if(c!=null)gb=[put('upperarm_l',groupBand(1,bandMat(c)),'brassard de groupe'),put('upperarm_r',groupBand(-1,bandMat(c)),'brassard de groupe')];
    if(idb)idb.forEach(h=>h.visible=c==null);return r;};
  if(opt.band!=null)r.setBand(opt.band);
  /* --- extras selon la posture --- */
  const X_={};
  if(L.para){X_.canopy=put('spine_03',canopyWing(),'voile');if(!L.leash)X_.ruck=put('pelvis',jumpRuck(gs),'gaine');}
  if(L.paraA){X_.canopy=put('spine_03',canopyRound(true),'voile');if(!L.leash){X_.ruck=put('pelvis',jumpRuck(gs),'gaine');X_.gaine=put('pelvis',gaineFront(gs),'gaine');}}
  if(L.pilot&&!L.nogsuit)X_.canopy=put('spine_03',canopyRound(),'voile');
  if(L.skis){const hw={assault:0.135,slim:0.125,cdg:0.135,radio:0.135,jtac:0.135,medic:0.2,drone:0.14,breach:0.125,eng:0.16}[L.pack]||0.13,zs=L.pack?PZ-Math.min(0.1,packDepth*0.6):-0.2;
    X_.skisBack=put('spine_03',skisBack(hw+0.02,zs),'skis');X_.skisFeet=[put('foot_l',skiFoot(1),'skis'),put('foot_r',skiFoot(-1),'skis')];X_.poles=put('spine_03',polesHand(),'bâtons');
    const s1=snowshoe(1),s2=snowshoe(-1);X_.shoes=[put('foot_l',s1,'raquettes'),put('foot_r',s2,'raquettes')];X_.shoePiv=[s1.userData.piv,s2.userData.piv];}
  if(L.diver){X_.finsFeet=[put('foot_l',finFoot(1),'palmes'),put('foot_r',finFoot(-1),'palmes')];X_.finsBack=put('spine_03',finsBack(-0.325),'palmes');
    X_.water=new T.Mesh(new T.CircleGeometry(1.2,32),FIX.water);X_.water.rotation.x=-Math.PI/2;X_.water.userData.soft=true;X_.water.renderOrder=5;}
  if(L.leash){if(L.para||L.paraA){const h=hold(L.paraA?'pelvis':'spine_03');r.dogMount=new T.Object3D();r.dogMount.position.fromArray(fp(L.paraA?'pelvis':'spine_03',[0,L.paraA?0.3:0.66,L.paraA?0.35:0.3]));r.dogMount.rotation.y=-Math.PI/2;h.add(r.dogMount);}
    else{r.leashAnchor=new T.Object3D();const h=hold('pelvis');r.leashAnchor.position.fromArray(fp('pelvis',[0.135,0.975,0.165]));h.add(r.leashAnchor);}}
  r.extras=X_;
  /* --- armement --- */
  const W=weapon(L.w,{ghil:L.ghillie,supp:L.supp,cols:L.variant==='neige'?TUFTS:null});r.muzzle=tipOf(W,1);W.traverse(n=>{n.userData.weapon=true;});const wd=W.userData,pistolOnly=L.w==='pistol';
  const slots={};const slot=(k,bone,m)=>slots[k]||(slots[k]=(()=>{const h=hold(bone,m);h.userData.part='arme';return h;})());
  const backZ=PZ-packDepth-0.035;
  const backM=()=>invT('spine_03').clone().multiply(frame(fp('spine_03',[0.0,1.17,backZ]),[0.34,-0.94,0],[1,0,0]));
  const sideM=()=>invT('spine_03').clone().multiply(frame(fp('spine_03',[0.228,1.14,-0.01]),[0.04,-1,0.03],[0,0,1]));
  let Tb=null,tslots={};
  if(L.tube){Tb=TUBES[L.tube]();r.tubeFront=tipOf(Tb,1);r.tubeRear=tipOf(Tb,-1);Tb.traverse(n=>{n.userData.weapon=true;});const td=Tb.userData.tube;
    const dirB=L.tube==='manpads'?[-0.4,0.917,0]:[-0.5,0.866,0],sk=L.skis?0.06:0,cB=L.tube==='manpads'?[0.0,1.3,backZ-0.035-sk]:[0.0,1.22,backZ-0.035-sk];
    const cM=fp('spine_03',cB),Fb=frame([0,0,0],dirB,[0,0,1]);const off=new T.Vector3(0,td.axisY,td.center).applyMatrix4(Fb);Fb.setPosition(cM[0]-off.x,cM[1]-off.y,cM[2]-off.z);
    tslots.back=hold('spine_03',invT('spine_03').clone().multiply(Fb));tslots.back.userData.part='lanceur';tslots.back.add(Tb);}
  const pistolHand=pistolOnly?hold('hand_r',GR.clone().invert()):null;if(pistolHand)pistolHand.userData.part='arme';
  const sol=n=>solve(n,wd);
  /* --- état par posture --- */
  const ctrl=ARMB.concat(SPINE,FING,LEG).filter(n=>B[n]);let ov=null,from={},bt=1;const tmpQ=new T.Quaternion();
  function plan(k){const P=POSTURES[k]||POSTURES.idle;let s=null,ws='carry',ts='back';
    const free={chute:'chute',rope:'rope',drive:'drive',sitgun:'sitgun',gunner:'gun'}[k];
    if(pistolOnly){ws=k==='aim'?'hand':'none';s=free?solve(free,{id:'none'}):null;return {s,ws,ts};}
    if(L.paraA)return k==='chute'?{s:solve('chute',{id:'none'}),ws:'resv',ts}:{s:sol('resv'),ws:'resv',ts};
    if(L.leash&&L.para&&!free&&k!=='fall')return {s:solve('dogHold',{id:'none'}),ws:'side',ts};
    if(k==='ski')return {s:solve('ski',{id:'none'}),ws:'carry',ts};
    if(free)return {s:solve(free,{id:'none'}),ws:k==='chute'?'side':(k==='drive'||k==='sitgun')?'none':'back',ts};
    if(k==='fall')return {s:null,ws:'side',ts};
    if(k==='nage'){return {s:null,ws:'back',ts};}
    if(k==='dead'){return {s:null,ws:'ground',ts};}
    if(Tb&&(k==='aim'||k==='kneel')){return {s:solve(P.sol,Tb.userData),ws:'back2',ts:'sol'};}
    return {s:sol(P.sol),ws:P.sol,ts};}
  r.show=(k,instant)=>{const p=plan(k);r.posture=k;
    ctrl.forEach(n=>{from[n]=(from[n]||new T.Quaternion()).copy(B[n].quaternion);});ov=p.s?p.s.quats:null;bt=instant?1:0;
    /* arme individuelle */
    if(pistolOnly){W.visible=p.ws==='hand';if(W.visible)pistolHand.add(W);}
    else if(p.ws==='none'){W.visible=false;}
    else{W.visible=true;let h;if(p.ws==='ground'){h=slots.ground;if(!h){h=slots.ground=new T.Group();h.userData.part='arme';h.position.set(-0.62,0.03-(lifts.dead||0),-0.75);h.rotation.set(0,2.6,Math.PI/2);o.add(h);}}
      else if(p.ws==='side')h=slot('side','spine_03',sideM());else if(p.ws==='back')h=slot('back','spine_03',backM());
      else if(p.ws==='back2')h=slot('back2','spine_03',invT('spine_03').clone().multiply(frame(fp('spine_03',[0.03,1.15,PZ-packDepth-0.035]),[0.3,-0.954,0],[1,0,0])));
      else h=slot(p.ws+'|'+wd.id,'spine_03',solve(p.ws,wd).slot);
      h.add(W);}
    if(wd.bipod){const op=k==='prone';wd.bipod.open.visible=op;wd.bipod.fold.visible=!op;}
    if(Tb){if(p.ts==='sol'){const key='t|'+p.s.key;(tslots[key]||(tslots[key]=(()=>{const h=hold('spine_03',p.s.slot);h.userData.part='lanceur';return h;})())).add(Tb);}else tslots.back.add(Tb);}
    /* extras */
    if(X_.canopy)X_.canopy.visible=k==='chute';if(X_.ruck)X_.ruck.visible=k==='chute';if(X_.gaine)X_.gaine.visible=k!=='chute';
    if(X_.skisBack){const sk=k==='ski';X_.skisBack.visible=!sk;X_.skisFeet.forEach(f=>f.visible=sk);X_.poles.visible=sk;X_.shoes.forEach(f=>f.visible=!sk);}
    if(X_.finsFeet){const sw=k==='nage';X_.finsFeet.forEach(f=>f.visible=sw);X_.finsBack.visible=!sw;X_.water.visible=sw;}
  };
  /* Arme portée par l'os « weapon » du squelette : les clips Rifle_* placent eux-mêmes les deux mains,
     image par image. L'équipement ne fait plus que refermer les doigts. Repère de l'os : Y = canon, Z = dessus. */
  const WBONE=new T.Matrix4().set(-1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1);
  r.hasWeaponBone=!!B.weapon&&!pistolOnly;
  r.inHands=instant=>{if(!r.hasWeaponBone)return false;r.posture='hands';
    ctrl.forEach(n=>{from[n]=(from[n]||new T.Quaternion()).copy(B[n].quaternion);});ov=FQ.grip;bt=instant?1:0;
    W.visible=true;slot('os','weapon',WBONE).add(W);
    if(wd.bipod){wd.bipod.open.visible=false;wd.bipod.fold.visible=true;}
    if(Tb)tslots.back.add(Tb);return true;};
  const spread=L.pilot?[['upperarm_l',new T.Quaternion().setFromAxisAngle(Z,0.14)],['upperarm_r',new T.Quaternion().setFromAxisAngle(Z,-0.14)]].map(a=>{const pq=QT[TB[a[0]].parent.name];return [B[a[0]],pq.clone().invert().multiply(a[1]).multiply(pq)];}):null;
  const lvQ=new T.Quaternion(),lvQ2=new T.Quaternion(),lvV=new T.Vector3();
  const level=()=>{if(!X_.shoePiv||!X_.shoes[0].visible)return;X_.shoePiv.forEach(pv=>{pv.parent.getWorldQuaternion(lvQ);lvV.set(0,0,1).applyQuaternion(lvQ);lvQ2.setFromAxisAngle(Y,Math.atan2(lvV.x,lvV.z));pv.quaternion.copy(lvQ.invert()).multiply(lvQ2);});};
  r.update=dt=>{if(bt<1)bt=Math.min(1,bt+dt/0.3);const e=bt*bt*(3-2*bt);if(spread&&!ov)spread.forEach(a=>a[0].quaternion.premultiply(a[1]));
    for(let i=0;i<ctrl.length;i++){const n=ctrl[i],b=B[n];let tg=ov&&ov[n];if(!tg&&FQ.relax[n])tg=FQ.relax[n];
      if(tg&&tg.q){tmpQ.copy(b.quaternion).slerp(tg.q,tg.w);if(e<1)b.quaternion.copy(from[n]).slerp(tmpQ,e);else b.quaternion.copy(tmpQ);}
      else if(tg){if(e<1)b.quaternion.copy(from[n]).slerp(tg,e);else b.quaternion.copy(tg);}
      else if(e<1){tmpQ.copy(b.quaternion);b.quaternion.copy(from[n]).slerp(tmpQ,e);}}level();};
  /* hauteur d'appui au sol pour une posture (corps + équipement) */
  const lifts={};
  r.lift=k=>{if(k in lifts)return lifts[k];const P=POSTURES[k];if(k==='ski')return lifts[k]=-0.033;if(k==='fall')return lifts[k]=1.3;if(!(k==='prone'||k==='dead'||k==='nage'||k==='chute'))return lifts[k]=0;
    if(k==='chute')return lifts[k]=1.55;if(k==='nage')return lifts[k]=0.95;
    const keep=r.posture,mx=new T.AnimationMixer(o),a=mx.clipAction(CLIPS[P.clip]);a.play();mx.setTime(P.freeze!=null?P.freeze:Math.max(0,CLIPS[P.clip].duration-0.01));
    r.show(k,true);r.update(0);o.updateMatrixWorld(true);const bm=bodyMinY(o),gm=gearMinY(o);
    mx.stopAllAction();mx.uncacheRoot(o);if(keep)r.show(keep,true);
    return lifts[k]=k==='dead'?Math.min(0.07,-Math.min(bm,gm)):-Math.min(bm,gm+0.012);};
  o.traverse(n=>{if(n.isMesh&&n.castShadow!==false&&!n.userData.soft)n.castShadow=true;});
  r.show('idle',true);
  return r;
}
function skin(o,side,role,variant){const L=loadout(role,side,variant),pre=L.skin||L.gs||side;o.traverse(n=>{if(n.isSkinnedMesh){n.frustumCulled=false;n.castShadow=true;n.material=/Joint/i.test(n.material.name)?G('joint',pre):G('body',pre);}});}
mat('ghilhelm',0x6f7446);mat('ghilShelm',0xe6e8e6);
window.SoldierGear={PALETTES,POSTURES,VARIANTS,BANDS,ROLES:{ally:Object.keys(LOAD),enemy:Object.keys(LOAD_EN)},applyPalette,prepare,equip,skin,makeDog,_dbg:{SOL,TB,MT,solve,measure,get CUR(){return CUR;},get FIT(){return FIT;}}};
})();
