/* =========================================================
   Répertoire de structures prêtes à poser.
   Repère local : x = longueur, z = profondeur (façade vers +z), y = hauteur, origine au centre de l'emprise, au sol.
   Chaque structure donne : id, cat, name, size [long, prof, haut], foot (emprise tactique), tac, cov, build(B, r, opt).
   Emprise tactique, par rectangles [type, x, z, long, prof, haut] :
     B = bâtiment (bloque le passage et la vue, protège)   M = mur (bloque, protège à sa hauteur)
     C = couvert (protège à sa hauteur, se contourne)       P = poste occupable (protège celui qui s'y tient)
     V = masque (cache sans protéger)                       O = obstacle (ralentit)
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const PAL={crepi:0xcbc2af,crepi2:0xb9ae98,pierre:0x9a948a,pierre2:0x837d73,bois:0x64503d,boisClair:0x98805e,tuile:0x99593f,ardoise:0x50565b,tole:0x8a9096,tole2:0x6f7f78,
  rouille:0x7b4a33,metal:0x474c50,beton:0xb1aea6,sombre:0x26282a,vitre:0x36434b,volet:0x566769,paille:0xc6ad68,terre:0x7b694f,sable:0xb5a37a,herbe:0x74834f,bache:0x55624a,
  vert:0x4f5d45,blanc:0xe4e2da,rouge:0xa23a2e,jaune:0xd0a93c,eau:0x5c7982,pneu:0x222426,fil:0x8e9396,brule:0x35302c};
function rng(a){a=a|0||1;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- constructeur : accumule la géométrie par matériau ---------- */
function Builder(){this.b={};this.M=new T.Matrix4();this.st=[];}
const _m=new T.Matrix4(),_p=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(1,1,1),_e=new T.Euler(0,0,0,'YXZ');
Builder.prototype.push=function(x,y,z,ry){this.st.push(this.M.clone());_e.set(0,ry||0,0);_q.setFromEuler(_e);_m.compose(_p.set(x,y,z),_q,_s.set(1,1,1));this.M.multiply(_m);return this;};
Builder.prototype.pop=function(){this.M.copy(this.st.pop());return this;};
Builder.prototype.add=function(mat,geo,x,y,z,ry,rx,rz,sx,sy,sz){const g=geo.index?geo.toNonIndexed():geo;_e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);
  _m.compose(_p.set(x,y,z),_q,_s.set(sx||1,sy||1,sz||1)).premultiply(this.M);g.applyMatrix4(_m);
  const k=this.b[mat]||(this.b[mat]={p:[],n:[]}),P=g.attributes.position.array,N=g.attributes.normal.array;for(let i=0;i<P.length;i++){k.p.push(P[i]);k.n.push(N[i]);}g.dispose();return this;};
/* boîte posée sur y (base), ou centrée avec boxc */
Builder.prototype.box=function(mat,w,h,d,x,y,z,ry,rx,rz){return this.add(mat,new T.BoxGeometry(w,h,d),x,y+h/2,z,ry,rx,rz);};
Builder.prototype.boxc=function(mat,w,h,d,x,y,z,ry,rx,rz){return this.add(mat,new T.BoxGeometry(w,h,d),x,y,z,ry,rx,rz);};
Builder.prototype.cyl=function(mat,rt,rb,h,x,y,z,seg){return this.add(mat,new T.CylinderGeometry(rt,rb,h,seg||10),x,y+h/2,z);};
Builder.prototype.cylX=function(mat,r,L,x,y,z,seg,ry){return this.add(mat,new T.CylinderGeometry(r,r,L,seg||10),x,y,z,ry||0,0,Math.PI/2);};
Builder.prototype.cylZ=function(mat,r,L,x,y,z,seg){return this.add(mat,new T.CylinderGeometry(r,r,L,seg||12),x,y,z,0,Math.PI/2,0);};
Builder.prototype.cone=function(mat,r,h,x,y,z,seg){return this.add(mat,new T.ConeGeometry(r,h,seg||10),x,y+h/2,z);};
Builder.prototype.blob=function(mat,x,y,z,sx,sy,sz,ry){return this.add(mat,new T.DodecahedronGeometry(1,0),x,y,z,ry||0,0.4,0.2,sx,sy,sz);};
/* barre de section carrée entre deux points */
Builder.prototype.bar=function(mat,a,b,t){const A=new T.Vector3(a[0],a[1],a[2]),Bv=new T.Vector3(b[0],b[1],b[2]),d=Bv.clone().sub(A),L=d.length(),g=new T.BoxGeometry(t,L,t);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),m=new T.Matrix4().compose(A.add(Bv).multiplyScalar(0.5),q,new T.Vector3(1,1,1));g.applyMatrix4(m);return this.add(mat,g,0,0,0);};
/* toit à deux pans : faîtage selon x (longueur L), portée S selon z, flèche h, base à y */
Builder.prototype.roof=function(mat,L,S,h,x,y,z,ov,t){ov=ov==null?0.35:ov;t=t||0.14;const a=Math.atan2(h,S/2),half=S/2+ov,sl=half/Math.cos(a);
  [1,-1].forEach(q=>this.boxc(mat,L+2*ov,t,sl,x,y+h-half/2*Math.tan(a)+t*0.5,z+q*half/2,0,q*a,0));return this;};
/* pignon triangulaire (portée S selon z), épaisseur selon x */
Builder.prototype.pignon=function(mat,S,h,t,x,y,z){const sh=new T.Shape();sh.moveTo(-S/2,0);sh.lineTo(S/2,0);sh.lineTo(0,h);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);g.rotateY(Math.PI/2);return this.add(mat,g,x,y,z);};
/* toit à un pan : monte de h0 (côté -z) à h1 (côté +z) */
Builder.prototype.lean=function(mat,L,S,h0,h1,x,z,ov,t){ov=ov==null?0.25:ov;t=t||0.1;const a=Math.atan2(h1-h0,S),sl=(S+2*ov)/Math.cos(a);return this.boxc(mat,L+2*ov,t,sl,x,(h0+h1)/2+t,z,0,-a,0);};
/* prisme (merlon, tente) : base w selon z, crête selon x */
Builder.prototype.prism=function(mat,L,S,h,x,y,z,top){top=top||0;const sh=new T.Shape();sh.moveTo(-S/2,0);sh.lineTo(S/2,0);sh.lineTo(top/2,h);sh.lineTo(-top/2,h);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:L,bevelEnabled:false});g.translate(0,0,-L/2);g.rotateY(Math.PI/2);return this.add(mat,g,x,y,z);};
/* joue latérale d'un toit à un pan : hauteur h0 côté -z, h1 côté +z */
Builder.prototype.joue=function(mat,S,h0,h1,t,x,y,z){const sh=new T.Shape();sh.moveTo(-S/2,0);sh.lineTo(S/2,0);sh.lineTo(S/2,h0);sh.lineTo(-S/2,h1);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.translate(0,0,-t/2);g.rotateY(Math.PI/2);return this.add(mat,g,x,y,z);};
Builder.prototype.geos=function(){const out={};for(const k in this.b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.b[k].p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.b[k].n,3));out[k]=g;}return out;};

/* ---------- éléments répétés ---------- */
function fen(B,x,y,z,w,h,volets,back){const s=back?-1:1;B.box('vitre',w,h,0.1,x,y,z);if(volets){B.box('volet',w*0.5,h,0.06,x-w*0.76,y,z+s*0.02);B.box('volet',w*0.5,h,0.06,x+w*0.76,y,z+s*0.02);}}
function roue(B,r,w,x,z){B.cylZ('pneu',r,w,x,r,z,14);B.cylZ('metal',r*0.5,w+0.03,x,r,z,10);}
function sacs(B,L,H,x,z,ry,r){B.push(x,0,z,ry);const n=Math.max(1,Math.round(L/0.62)),rows=Math.round(H/0.22);for(let j=0;j<rows;j++){const off=(j%2)*0.31,m=(j%2)?n-1:n;for(let i=0;i<m;i++){const px=-L/2+0.31+off+i*0.62;
    B.box('sable',0.6,0.2,0.34,px,j*0.22,(r()-0.5)*0.04,(r()-0.5)*0.08);}}B.pop();}
function echelle(B,h,x,z,ry){B.push(x,0,z,ry);B.box('boisClair',0.06,h,0.06,-0.22,0,0);B.box('boisClair',0.06,h,0.06,0.22,0,0);for(let y=0.35;y<h;y+=0.35)B.box('boisClair',0.5,0.04,0.05,0,y,0);B.pop();}
function balleRonde(B,x,y,z,ry){B.cylX('paille',0.75,1.2,x,y+0.75,z,14,ry);}

/* ---------- catalogue ---------- */
const DEFS=[];
const def=(id,cat,name,size,foot,tac,cov,place,build)=>DEFS.push({id,cat,name,size,foot,tac,cov,place,build});

/* ===== bâti ===== */
def('maison','bati','Maison de ferme',[10,7,7.6],[['B',0,0,10,7,7.6]],'Bâtiment : bloque le passage et les vues, protège','derrière la maison','Dans une ferme',(B,r)=>{
  B.box('pierre',10.1,0.6,7.1,0,0,0).box('crepi',10,5,7,0,0,0).roof('tuile',10,7,2.6,0,5,0,0.4).pignon('crepi',7,2.6,0.3,-4.85,5,0).pignon('crepi',7,2.6,0.3,4.85,5,0);
  B.box('pierre',0.7,1.7,0.7,2.8,6.5,-0.8).box('sombre',0.5,0.1,0.5,2.8,8.2,-0.8);
  B.box('bois',1.1,2.1,0.12,-0.3,0,3.5).box('pierre',1.5,0.12,0.5,-0.3,0,3.7);
  [[-3.2,1],[2.4,1],[-3.2,3.3],[-0.3,3.3],[2.4,3.3]].forEach(p=>fen(B,p[0],p[1],3.5,1,1.2,true));[[-2.5,1],[2.5,1],[0,3.3]].forEach(p=>fen(B,p[0],p[1],-3.5,1,1.2,false,true));});
def('grange','bati','Grange',[16,9,8.4],[['B',0,0,16,9,8.4]],'Bâtiment : bloque le passage et les vues, protège','derrière la grange','Dans une ferme',(B,r)=>{
  B.box('pierre',16,5,9,0,0,0).roof('tuile',16,9,3.4,0,5,0,0.5).pignon('pierre',9,3.4,0.4,-7.8,5,0).pignon('pierre',9,3.4,0.4,7.8,5,0);
  B.box('bois',3.4,3.8,0.14,-2,0,4.5).box('boisClair',0.12,3.8,0.16,-2,0,4.52).box('bois',1,2,0.12,4.6,0,4.5);
  [-6,1.5,6.5].forEach(x=>B.box('sombre',0.5,0.9,0.1,x,3.3,4.5));[-5,0,5].forEach(x=>B.box('sombre',0.5,0.9,0.1,x,3.3,-4.5));B.box('sombre',0.9,1.1,0.1,7.96,5.6,0,Math.PI/2);});
def('etable','bati','Étable',[22,9,5],[['B',0,0,22,9,5]],'Bâtiment : bloque le passage et les vues, protège','derrière l\'étable','Dans une ferme',(B,r)=>{
  B.box('beton',22,0.9,9,0,0,0).box('crepi2',21.9,3,8.9,0,0,0).roof('tole',22,9,2,0,3,0,0.5,0.1).pignon('boisClair',9,2,0.25,-10.85,3,0).pignon('boisClair',9,2,0.25,10.85,3,0);
  for(let x=-9;x<=9;x+=3)if(Math.abs(x)>1.6){B.box('sombre',1.4,0.7,0.1,x,1.9,4.46);B.box('sombre',1.4,0.7,0.1,x,1.9,-4.46);}
  B.box('tole2',3,2.7,0.12,0,0,4.5).box('metal',6.4,0.08,0.1,1.6,2.75,4.56).box('tole2',2.6,2.6,0.12,10.96,0,0,Math.PI/2);});
def('hangar','bati','Hangar agricole',[14,8,5.6],[['V',0,0,14,8,4.2],['C',-3.5,-1.6,5,3.4,2.4]],'Masque : cache sans protéger, sauf derrière les balles','derrière les balles du hangar','Dans une ferme',(B,r)=>{
  for(let x=-6.8;x<=6.8;x+=3.4)[-3.8,3.8].forEach(z=>B.box('bois',0.24,4.1,0.24,x,0,z));B.roof('tole',14,8,1.5,0,4.1,0,0.5,0.1);
  B.box('boisClair',14,2.6,0.08,0,1.5,-3.9).box('boisClair',0.08,2.6,7.6,-6.9,1.5,0);for(let x=-6.8;x<=6.8;x+=3.4)B.bar('bois',[x,4.1,-3.8],[x,4.1,3.8],0.14);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)balleRonde(B,-5.4+i*1.6,0,-2.4+j*1.5,Math.PI/2);for(let i=0;i<2;i++)balleRonde(B,-4.6+i*1.6,1.3,-1.65,Math.PI/2);});
def('remise','bati','Remise',[6,4,3.4],[['B',0,0,6,4,3.2]],'Bâtiment bas : bloque le passage et les vues','derrière la remise','Dans une ferme, en bord de champ',(B,r)=>{
  B.box('boisClair',6,2.5,4,0,0,0).box('boisClair',6,0.8,0.1,0,2.5,1.95).joue('boisClair',4,0.02,0.8,0.1,-2.95,2.5,0).joue('boisClair',4,0.02,0.8,0.1,2.95,2.5,0).lean('tole',6,4,2.55,3.35,0,0);
  B.box('bois',1.6,2.1,0.1,-1.2,0,2.02).box('sombre',0.7,0.6,0.08,1.8,1.3,2.02);});
def('silo','bati','Silo',[4.4,4.4,11.2],[['B',0,0,4.4,4.4,11]],'Repère haut, visible de loin ; bloque le passage','derrière le silo','Dans une ferme',(B,r)=>{
  B.cyl('beton',2.3,2.3,0.4,0,0,0,16).cyl('tole',2.2,2.2,8.8,0,0.4,0,16).cone('tole2',2.3,2,0,9.2,0,16);for(let y=1.6;y<9;y+=1.5)B.cyl('metal',2.24,2.24,0.08,0,y,0,16);
  B.box('metal',0.05,8.8,0.05,-0.2,0.4,2.26).box('metal',0.05,8.8,0.05,0.2,0.4,2.26);for(let y=0.8;y<9.2;y+=0.4)B.box('metal',0.44,0.03,0.04,0,y,2.26);});
def('cabane','bati','Cabane',[4,3,3.1],[['B',0,0,4,3,3]],'Petit bâtiment : bloque le passage et les vues','derrière la cabane','En lisière ou en clairière',(B,r)=>{
  B.box('bois',4,2.1,3,0,0,0).roof('ardoise',4,3,0.95,0,2.1,0,0.3,0.1).pignon('bois',3,0.95,0.2,-1.9,2.1,0).pignon('bois',3,0.95,0.2,1.9,2.1,0);
  B.box('boisClair',0.9,1.9,0.08,-0.8,0,1.52).box('vitre',0.7,0.6,0.08,0.9,1.1,1.52).box('metal',0.16,0.9,0.16,1.3,2.4,-0.6);});
def('ruine','bati','Ruine',[9,6,3.6],[['M',0,-2.75,9,0.6,2.4],['M',-4.2,0,0.6,6,1.6],['M',4.2,0,0.6,6,2.8],['C',-2.4,2.75,4,0.6,1.1]],'Murs épais : bon couvert, intérieur accessible par la brèche','derrière un mur en ruine','Isolée, en bord de piste ou de bois',(B,r)=>{
  const seg=(x0,x1,z,hs)=>{const n=hs.length,w=(x1-x0)/n;hs.forEach((h,i)=>B.box(i%2?'pierre2':'pierre',w+0.02,h,0.6,x0+w*(i+0.5),0,z));};
  seg(-4.5,4.5,-2.75,[2.2,2.6,3.1,2.4,1.7,2.3,3.4,3.6,2.9]);seg(-4.5,-0.4,2.75,[1.5,1.1,0.8,0.5]);seg(2.6,4.5,2.75,[1.2,2.4]);
  [[-4.2,[1.9,1.4,1.0,1.6,1.2]],[4.2,[3.3,2.8,2.2,2.6,2.0]]].forEach(a=>a[1].forEach((h,i)=>B.box(i%2?'pierre':'pierre2',0.6,h,1.02,a[0],0,-2+i*1.0)));
  for(let i=0;i<9;i++)B.blob('pierre2',-3+r()*6,0.15,-1.8+r()*4.2,0.25+r()*0.3,0.18+r()*0.15,0.25+r()*0.3,r()*3);B.bar('bois',[-3.8,0.2,-1.5],[1.5,1.9,-2.2],0.2);});
def('chapelle','bati','Chapelle',[5,8,8.2],[['B',0,0,5,8,7]],'Repère ; bloque le passage et les vues, protège','derrière la chapelle','À un carrefour ou sur une hauteur',(B,r)=>{
  B.push(0,0,0,Math.PI/2);B.box('crepi',8,3.8,5,0,0,0).roof('ardoise',8,5,2.6,0,3.8,0,0.3).pignon('crepi',5,2.6,0.3,-3.85,3.8,0).pignon('crepi',5,2.6,0.3,3.85,3.8,0);B.pop();
  B.box('crepi',1.2,1.5,1,0,6,3.4).add('ardoise',new T.ConeGeometry(0.95,1.3,4),0,8.15,3.4,Math.PI/4).box('sombre',0.5,0.7,0.1,0,6.3,3.92).box('metal',0.07,0.8,0.07,0,8.7,3.4).box('metal',0.4,0.07,0.07,0,9.15,3.4);
  B.box('bois',1.3,2.3,0.12,0,0,4).box('pierre',1.7,0.14,0.6,0,0,4.2);[-2,0.6].forEach(z=>{B.box('vitre',0.1,1.6,0.6,-2.5,1.3,z).box('vitre',0.1,1.6,0.6,2.5,1.3,z);});});
def('lavoir','bati','Lavoir',[6,4,3.6],[['C',0,-0.4,4.4,1.8,0.65]],'Couvert bas : le bassin protège à plat ventre','derrière le bassin du lavoir','Près d\'un ruisseau',(B,r)=>{
  [-2.8,0,2.8].forEach(x=>[-1.8,1.8].forEach(z=>B.box('pierre',0.4,2.3,0.4,x,0,z)));B.roof('tuile',6,4,1.2,0,2.3,0,0.4).box('pierre',4.4,0.65,1.8,0,0,-0.4).box('eau',4,0.04,1.4,0,0.63,-0.4).box('pierre',6,0.8,0.3,0,0,-1.85);});
def('transfo','bati','Poste électrique',[2.6,2.6,3.3],[['B',0,0,2.6,2.6,3.2]],'Repère ; petit bâtiment qui protège','derrière le poste électrique','En bord de piste',(B,r)=>{
  B.box('beton',2.6,3,2.6,0,0,0).box('beton',3,0.2,3,0,3,0).box('tole2',1,2,0.08,0,0,1.31).box('jaune',0.3,0.3,0.03,0,2.2,1.33);});

/* ===== rural ===== */
def('calvaire','rural','Calvaire',[1.2,1.2,3.6],[['C',0,0,1.2,1.2,1.2]],'Repère ; le socle protège un homme à genou','derrière le socle du calvaire','À un carrefour de pistes',(B,r)=>{
  B.box('pierre',1.2,0.3,1.2,0,0,0).box('pierre2',0.9,0.9,0.9,0,0.3,0).box('pierre',0.24,2.3,0.24,0,1.2,0).box('pierre',1,0.22,0.22,0,2.8,0);});
def('affut','rural','Mirador de chasse',[1.8,1.8,5.4],[],'Repère en lisière ; poste d\'observation exposé','au pied du mirador','En lisière de bois',(B,r)=>{
  [[-0.9,-0.9],[0.9,-0.9],[0.9,0.9],[-0.9,0.9]].forEach((p,i,a)=>{B.bar('boisClair',[p[0]*1.25,0,p[1]*1.25],[p[0],3.3,p[1]],0.12);const n=a[(i+1)%4];B.bar('boisClair',[p[0]*1.2,0.6,p[1]*1.2],[n[0],3.2,n[1]],0.07);});
  B.box('boisClair',2,0.1,2,0,3.3,0);[[0,-0.96,0],[0.96,0,Math.PI/2],[-0.96,0,Math.PI/2]].forEach(w=>B.box('boisClair',1.9,1.05,0.06,w[0],3.4,w[1],w[2]));B.box('boisClair',1.2,1.05,0.06,-0.35,3.4,0.96);
  [[-0.9,-0.9],[0.9,-0.9],[0.9,0.9],[-0.9,0.9]].forEach(p=>B.box('boisClair',0.08,1.9,0.08,p[0],3.4,p[1]));B.lean('tole2',2.2,2.2,5.1,5.4,0,0,0.1,0.06);echelle(B,3.4,0.6,1.15,0);});
def('tasbois','rural','Tas de bois',[4,1.2,1.35],[['C',0,0,4,1.2,1.3]],'Couvert : protège un homme à genou','derrière un tas de bois','Le long d\'une piste forestière, dans une ferme',(B,r)=>{
  for(let j=0;j<4;j++)for(let i=0;i<(j%2?3:4);i++)B.cylX(j%2?'boisClair':'bois',0.15+r()*0.03,3.8+r()*0.3,(r()-0.5)*0.15,0.17+j*0.3,-0.45+i*0.3+(j%2)*0.15,7);
  [-1.6,1.6].forEach(x=>[-0.62,0.62].forEach(z=>B.box('bois',0.08,1.4,0.08,x,0,z)));});
def('pierrier','rural','Tas de pierres',[3,2.4,1],[['C',0,0,3,2.4,0.9]],'Couvert bas : protège à plat ventre ou à genou','derrière un tas de pierres','En coin de parcelle',(B,r)=>{
  for(let i=0;i<14;i++){const a=r()*6.28,d=r()*1.1,s=0.3+r()*0.35;B.blob(i%3?'pierre':'pierre2',Math.cos(a)*d*1.25,0.2+(1-d/1.1)*0.45,Math.sin(a)*d,s,s*0.75,s,r()*3);}});
def('abreuvoir','rural','Abreuvoir',[2.2,0.8,0.65],[['C',0,0,2.2,0.8,0.6]],'Couvert bas : protège à plat ventre','derrière un abreuvoir','Dans une prairie, près d\'une clôture',(B,r)=>{
  B.box('beton',2.2,0.6,0.8,0,0,0).box('eau',2,0.03,0.6,0,0.59,0);});
def('balles','rural','Balles rondes empilées',[4.5,2.5,2.8],[['C',0,0,4.5,2.5,1.4],['V',0,0,4.5,2.5,2.7]],'Masque épais : arrête les éclats, pas toutes les balles','derrière des balles de paille','En bord de champ, dans une ferme',(B,r)=>{
  [-1.5,0,1.5].forEach(x=>[-0.62,0.62].forEach(z=>balleRonde(B,x,0,z,Math.PI/2)));[-0.75,0.75].forEach(x=>balleRonde(B,x,1.3,0,Math.PI/2));});
def('ballesCarrees','rural','Balles carrées empilées',[4.8,2.4,2.7],[['C',0,0,4.8,2.4,2.7],['V',0,0,4.8,2.4,2.7]],'Masque épais et haut : cache un homme debout','derrière un mur de paille','En bord de champ, dans une ferme',(B,r)=>{
  for(let j=0;j<3;j++)for(let i=0;i<(j===2?1:2);i++)B.box('paille',2.36,0.88,2.36-(j===2?1.2:0),-1.2+i*2.4+(j===2?1.2:0),j*0.9,0,(r()-0.5)*0.04);});
def('remorque','rural','Remorque agricole',[5.4,2.2,1.9],[['C',0.4,0,4.2,2.2,1.0],['V',0.4,0,4.2,2.2,1.8]],'Couvert partiel : les roues et le plateau protègent mal','derrière une remorque','Dans une ferme, en bord de champ',(B,r)=>{
  B.box('metal',4.2,0.14,2.1,0.4,0.9,0).box('tole2',4.2,0.7,0.06,0.4,1.04,1.02).box('tole2',4.2,0.7,0.06,0.4,1.04,-1.02).box('tole2',0.06,0.7,2.1,2.5,1.04,0).box('tole2',0.06,0.7,2.1,-1.7,1.04,0);
  roue(B,0.5,0.3,0.9,1.05);roue(B,0.5,0.3,0.9,-1.05);B.bar('metal',[-1.7,0.85,0],[-2.9,0.55,0],0.1).box('metal',0.1,0.55,0.1,-2.2,0,0);});
def('tracteur','rural','Tracteur',[4.2,2.2,2.8],[['C',0,0,4.2,2.2,1.5],['V',-0.6,0,2,1.6,2.7]],'Couvert : le bloc moteur et les roues protègent','derrière un tracteur','Dans une ferme, en bord de champ',(B,r)=>{
  B.box('rouge',2,0.8,0.9,0.9,0.85,0).box('metal',0.9,0.9,0.8,-0.2,0.6,0).box('sombre',0.5,0.5,0.7,1.95,0.8,0);B.box('rouge',1.5,0.1,1.6,-0.9,2.6,0);
  [[-0.2,0.7],[-0.2,-0.7],[-1.6,0.7],[-1.6,-0.7]].forEach(p=>B.box('metal',0.06,1.4,0.06,p[0],1.25,p[1]));B.box('vitre',0.04,1.1,1.3,-0.2,1.45,0).box('sombre',0.5,0.5,0.6,-1,1.2,0);
  roue(B,0.8,0.45,-1,0.9);roue(B,0.8,0.45,-1,-0.9);roue(B,0.45,0.28,1.5,0.8);roue(B,0.45,0.28,1.5,-0.8);B.box('metal',0.08,0.9,0.08,1.2,1.65,0.3);});
def('epave','rural','Épave de voiture',[4.2,1.8,1.35],[['C',0,0,4.2,1.8,1.1]],'Couvert : seul le bloc moteur arrête les balles','derrière une épave','En bord de piste',(B,r)=>{
  B.box('brule',4.2,0.55,1.75,0,0.25,0).box('rouille',2.1,0.5,1.6,-0.3,0.8,0,0,0,0.03).box('sombre',1.9,0.36,1.62,-0.3,0.84,0).box('rouille',1.3,0.08,1.7,1.4,0.78,0,0,0,-0.12);
  [[1.3,0.9],[1.3,-0.9],[-1.3,0.9],[-1.3,-0.9]].forEach((p,i)=>{if(i!==2)B.cylZ('brule',0.3,0.2,p[0],0.28,p[1],10);});});
def('citerne','rural','Citerne',[3.2,1.6,2.3],[['V',0,0,3.2,1.6,2.2]],'Masque seulement : ne protège pas','derrière une citerne','Dans une ferme, en prairie',(B,r)=>{
  B.cylX('tole2',0.75,3,0,1.5,0,14).cylX('metal',0.77,0.08,-1,1.5,0,14).cylX('metal',0.77,0.08,1,1.5,0,14);[-1,1].forEach(x=>[-0.5,0.5].forEach(z=>B.box('metal',0.1,0.9,0.1,x,0,z)));B.cyl('metal',0.14,0.14,0.2,0.3,2.24,0,8);});
def('puits','rural','Puits',[1.8,1.8,2.6],[['C',0,0,1.8,1.8,0.9]],'Couvert bas : la margelle protège un homme à genou','derrière la margelle du puits','Dans une cour de ferme',(B,r)=>{
  B.cyl('pierre',0.9,0.95,0.9,0,0,0,12).cyl('sombre',0.68,0.68,0.02,0,0.9,0,12);[-0.8,0.8].forEach(x=>B.box('bois',0.12,1.5,0.12,x,0.9,0));B.roof('tuile',2,1.3,0.5,0,2.3,0,0.1,0.08).cylX('bois',0.07,1.6,0,2,0,8);});
def('ruches','rural','Ruches',[4.2,0.6,0.85],[],'Aucune protection ; à contourner','près des ruches','En lisière, près d\'un verger',(B,r)=>{
  for(let i=0;i<5;i++){const x=-1.8+i*0.9;B.box('bois',0.5,0.2,0.5,x,0,0).box(i%2?'blanc':'volet',0.46,0.5,0.46,x,0.2,0).box('tole',0.56,0.06,0.56,x,0.7,0);}});
def('portail','rural','Portail',[4,0.3,1.5],[],'Point de passage obligé dans une clôture ou un mur','près du portail','À l\'entrée d\'une parcelle',(B,r)=>{
  [-1.9,1.9].forEach(x=>B.box('bois',0.2,1.5,0.2,x,0,0));[0.3,0.6,0.9,1.2].forEach(y=>B.box('metal',3.6,0.05,0.05,0,y,0));B.bar('metal',[-1.8,0.3,0],[1.8,1.2,0],0.05).box('metal',0.05,0.95,0.05,0,0.3,0);});
def('poteau','rural','Poteau électrique',[1.8,0.3,8.2],[],'Repère ; aucune protection','au pied du poteau','Le long d\'une piste',(B,r)=>{
  B.cyl('bois',0.1,0.15,8,0,0,0,8).box('bois',1.8,0.12,0.12,0,7.5,0);[-0.8,0,0.8].forEach(x=>B.cyl('blanc',0.04,0.04,0.16,x,7.62,0,6));});
def('panneau','rural','Panneau indicateur',[1.2,0.2,2.4],[],'Repère','près du panneau','À un carrefour de pistes',(B,r)=>{
  B.cyl('metal',0.04,0.04,2.4,0,0,0,6).box('blanc',1.1,0.26,0.03,0.5,2,0.05).box('blanc',0.9,0.26,0.03,-0.4,1.66,-0.05);});
def('cloture','rural','Clôture de piquets',[9,0.2,1.3],[],'Ralentit le franchissement ; ne masque ni ne protège','le long de la clôture','En limite de prairie',(B,r,o)=>{
  const L=(o&&o.L)||9,n=Math.round(L/3);for(let i=0;i<=n;i++)B.cyl('bois',0.05,0.06,1.25,-L/2+i*L/n,0,0,5);[0.5,0.8,1.1].forEach(y=>B.box('fil',L,0.02,0.02,0,y,0));});

/* ===== franchissements ===== */
def('pont','eau','Pont de pierre',[10,4,1.2],[['M',0,1.8,10,0.4,0.9],['M',0,-1.8,10,0.4,0.9]],'Point de passage obligé ; les parapets protègent à genou','derrière le parapet du pont','Là où une piste franchit la rivière',(B,r,o)=>{
  const L=(o&&o.L)||10,w=(o&&o.w)||4,ab=1.6,S=L-2*ab,rise=Math.min(S*0.42,2.2),Rr=(S*S/4+rise*rise)/(2*rise),phi=Math.asin(Math.min(1,S/(2*Rr))),cy=-0.75-Rr;
  B.box('pierre',L,0.5,w,0,-0.5,0);[1,-1].forEach(q=>{B.box('pierre2',L+0.6,0.95,0.38,0,0,q*(w/2-0.19));B.box('pierre',ab+0.4,3.4,w+0.3,q*(L/2-ab/2+0.2),-3.6,0);});
  const n=9;for(let k=0;k<n;k++){const th=-phi+(k+0.5)*2*phi/n;B.boxc(k%2?'pierre':'pierre2',2*Rr*Math.sin(phi/n)+0.06,0.42,w,Rr*Math.sin(th),cy+(Rr-0.2)*Math.cos(th),0,0,0,-th);}
  [1,-1].forEach(q=>{B.box('pierre',S*0.22,0.5,w,q*S*0.39,-1,0);B.box('pierre',S*0.12,0.5,w,q*S*0.44,-1.5,0);});});
def('passerelle','eau','Passerelle',[6,1.3,1.1],[],'Passage à pied seulement, un homme à la fois','près de la passerelle','Là où un sentier franchit le ruisseau',(B,r,o)=>{
  const L=(o&&o.L)||6;[-0.45,0.45].forEach(z=>B.box('bois',L,0.2,0.16,0,-0.25,z));for(let x=-L/2+0.15;x<L/2;x+=0.32)B.box('boisClair',0.28,0.05,1.2,x,-0.05,0);
  [-L/2+0.3,0,L/2-0.3].forEach(x=>B.box('bois',0.08,1.05,0.08,x,0,0.56));B.box('bois',L-0.4,0.07,0.07,0,0.98,0.56);});
def('buse','eau','Buse sous la piste',[6,3,0.9],[],'Passage à sec ; les têtes de buse donnent un couvert bas','contre une tête de buse','Là où une piste franchit le ruisseau',(B,r,o)=>{
  const w=(o&&o.w)||5;B.cylZ('beton',0.55,w+1.6,0,-0.75,0,14).cylZ('sombre',0.46,w+1.64,0,-0.75,0,14);[1,-1].forEach(q=>{B.box('beton',2.6,1.5,0.3,0,-1.45,q*(w/2+0.55));B.box('beton',2.6,0.12,0.5,0,0.05,q*(w/2+0.55));});});
def('gue','eau','Gué',[5,2.4,0.3],[],'Passage à gué : lent et à découvert','au gué','Là où une piste secondaire franchit le ruisseau',(B,r,o)=>{
  const L=(o&&o.L)||5;for(let i=0;i<Math.round(L/0.8);i++)[-0.7,0.7].forEach(z=>{const s=0.3+r()*0.14;B.blob(i%2?'pierre':'pierre2',-L/2+0.4+i*0.8+(r()-0.5)*0.2,0.02,z+(r()-0.5)*0.3,s,0.14,s,r()*3);});});

/* ===== militaire ===== */
def('sacs','mil','Mur de sacs de terre',[3,0.4,1.1],[['C',0,0,3,0.6,1.1]],'Couvert : protège un homme à genou','derrière des sacs de terre','Position préparée',(B,r,o)=>{sacs(B,(o&&o.L)||3,1.1,0,0,0,r);});
def('poste','mil','Poste de combat en sacs',[3.6,3,1.3],[['C',0,1.2,3.6,0.6,1.3],['C',-1.6,-0.2,0.6,2.6,1.1],['C',1.6,-0.2,0.6,2.6,1.1],['P',0,0,2.4,2,1.1]],'Couvert sur trois faces, créneau de tir vers l\'avant','dans le poste de combat','Position préparée',(B,r)=>{
  sacs(B,1.3,1.32,-1.15,1.25,0,r);sacs(B,1.3,1.32,1.15,1.25,0,r);sacs(B,1.1,0.88,0,1.25,0,r);sacs(B,2.6,1.1,-1.6,-0.25,Math.PI/2,r);sacs(B,2.6,1.1,1.6,-0.25,Math.PI/2,r);});
def('emplacement','mil','Emplacement individuel',[2.8,2,0.6],[['P',0,-0.2,1.7,1,0.6],['C',0,0.6,2.6,0.8,0.55]],'Trou individuel : protège à plat ventre, parapet côté ennemi','dans un emplacement individuel','Position préparée',(B,r)=>{
  B.box('sombre',1.7,0.03,0.9,0,0,-0.15).prism('terre',2.5,1,0.42,0,0,0.85,0.3);[-1,1].forEach(q=>{B.push(q*1.15,0,-0.1,Math.PI/2);B.prism('terre',1.5,0.8,0.34,0,0,0,0.25);B.pop();});sacs(B,1.3,0.22,0,0.85,0,r);});
def('merlon','mil','Merlon de terre',[8,3.2,1.6],[['M',0,0,8,2.2,1.6]],'Levée de terre : arrête tous les tirs directs','derrière le merlon','Position préparée',(B,r,o)=>{const L=(o&&o.L)||8;B.prism('terre',L,3.2,1.5,0,0,0,0.8).box('herbe',L,0.12,0.9,0,1.46,0);});
def('hesco','mil','Mur de gabions',[4.6,1.2,1.4],[['M',0,0,4.6,1.2,1.4]],'Mur épais : arrête les tirs directs et les éclats','derrière les gabions','Position préparée, poste de contrôle',(B,r,o)=>{
  const n=(o&&o.n)||4;for(let i=0;i<n;i++){const x=-(n-1)*0.575+i*1.15;B.box('fil',1.12,1.37,1.12,x,0,0).box('sable',1.02,1.4,1.02,x,0.02,0);}});
def('chicane','mil','Chicane en blocs béton',[9,5,0.85],[['C',-2.6,1.4,2.6,0.7,0.8],['C',0,-1.4,2.6,0.7,0.8],['C',2.6,1.4,2.6,0.7,0.8]],'Ralentit les véhicules ; chaque bloc protège à genou','derrière un bloc béton','Poste de contrôle, sur une piste',(B,r)=>{
  [[-2.6,1.4],[0,-1.4],[2.6,1.4]].forEach(p=>{B.push(p[0],0,p[1],Math.PI/2);B.prism('beton',2.5,0.62,0.82,0,0,0,0.22);B.pop();});});
def('barbeles','mil','Réseau de barbelés',[8,1,1],[['O',0,0,8,1.2,1]],'Obstacle : arrête ou ralentit, ne masque ni ne protège','devant les barbelés','Position préparée',(B,r,o)=>{
  const L=(o&&o.L)||8;for(let x=-L/2;x<=L/2+0.01;x+=2)B.cyl('metal',0.03,0.03,1.15,x,0,0,5);for(let x=-L/2+0.25;x<L/2;x+=0.5)B.add('fil',new T.TorusGeometry(0.45,0.012,4,14),x,0.5,0,Math.PI/2+(r()-0.5)*0.5);B.box('fil',L,0.015,0.015,0,0.98,0);});
def('barriere','mil','Barrière de contrôle',[5.4,0.5,1.3],[],'Matérialise le point de contrôle ; aucune protection','près de la barrière','Poste de contrôle, sur une piste',(B,r)=>{
  B.box('beton',0.5,1.1,0.5,-2.3,0,0).box('metal',0.12,0.6,0.12,2.4,0,0);for(let i=0;i<8;i++)B.box(i%2?'blanc':'rouge',0.6,0.1,0.1,-2.2+0.3+i*0.6,1.0,0.32);B.box('metal',0.5,0.3,0.25,-2.75,0.9,0.32);});
def('tente','mil','Tente collective',[6,4.4,2.7],[['V',0,0,6,4.4,2.6]],'Masque seulement : ne protège pas','derrière la tente','Bivouac, poste de commandement',(B,r)=>{
  B.box('bache',6,1.3,4.4,0,0,0).roof('bache',6,4.4,1.35,0,1.3,0,0.12,0.08).pignon('bache',4.4,1.35,0.06,-2.97,1.3,0).pignon('bache',4.4,1.35,0.06,2.97,1.3,0).box('sombre',0.05,1.7,1.2,3.01,0,0);
  [-2.9,2.9].forEach(x=>[-3,3].forEach(z=>B.bar('fil',[x,1.3,z*0.73],[x*1.08,0,z],0.02)));});
def('conteneur','mil','Conteneur',[6.06,2.44,2.6],[['M',0,0,6.06,2.44,2.6]],'Bloque le passage et les vues ; la tôle protège mal','derrière le conteneur','Base, poste de contrôle',(B,r)=>{
  B.box('vert',6.06,2.59,2.44,0,0,0);for(let x=-2.8;x<=2.8;x+=0.4){B.box('bache',0.14,2.3,0.04,x,0.15,1.23);B.box('bache',0.14,2.3,0.04,x,0.15,-1.23);}
  [-0.6,0.6].forEach(z=>B.box('metal',0.04,2.3,0.05,3.05,0.15,z));B.box('metal',0.04,2.45,0.05,3.05,0.08,0);});
def('miradorMil','mil','Mirador',[2.6,2.6,7.8],[],'Poste d\'observation et de tir en hauteur ; repère visible de loin','au pied du mirador','Base, poste de contrôle',(B,r)=>{
  const c=[[-1.1,-1.1],[1.1,-1.1],[1.1,1.1],[-1.1,1.1]];c.forEach((p,i)=>{B.box('metal',0.12,5,0.12,p[0],0,p[1]);const n=c[(i+1)%4];B.bar('metal',[p[0],0.3,p[1]],[n[0],2.5,n[1]],0.06);B.bar('metal',[p[0],2.5,p[1]],[n[0],4.8,n[1]],0.06);});
  B.box('metal',2.6,0.12,2.6,0,5,0);B.push(0,5.12,0,0);[[0,-1.2,0],[1.2,0,Math.PI/2],[-1.2,0,Math.PI/2],[0,1.2,0]].forEach((w,i)=>sacs(B,i===3?1.3:2.4,1.1,w[0]+(i===3?-0.55:0),w[1],w[2],r));B.pop();
  c.forEach(p=>B.box('metal',0.08,2.3,0.08,p[0],5.1,p[1]));B.box('tole2',3,0.08,3,0,7.4,0);echelle(B,5.1,0.7,1.4,0);});
def('mat','mil','Mât d\'antenne',[6,6,12],[],'Repère ; signale un poste de commandement','au pied du mât','Poste de commandement',(B,r)=>{
  B.cyl('metal',0.05,0.07,12,0,0,0,6).box('metal',0.9,0.04,0.04,0,11.2,0).box('metal',0.04,0.04,0.9,0,10.6,0);[0,2.1,4.2].forEach(a=>B.bar('fil',[0,8,0],[Math.cos(a)*3,0,Math.sin(a)*3],0.02));});
def('filet','mil','Filet de camouflage',[7,5,2.6],[['V',0,0,7,5,2.5]],'Masque aux vues, y compris du ciel ; ne protège pas','sous le filet','Bivouac, position de véhicule',(B,r)=>{
  [[-3.3,-2.3,2.1],[3.3,-2.3,2.1],[3.3,2.3,2.1],[-3.3,2.3,2.1],[0,0,2.6]].forEach(p=>B.cyl('metal',0.03,0.03,p[2],p[0],0,p[1],5));
  [[1,0],[-1,0]].forEach(q=>{B.boxc('bache',3.4,0.04,5,q[0]*1.68,2.36,0,0,0,-q[0]*0.15);});[[-3.3,-2.3],[3.3,-2.3],[3.3,2.3],[-3.3,2.3]].forEach(p=>B.bar('bache',[p[0],2.1,p[1]],[p[0]*1.3,0,p[1]*1.35],0.04));});

const BY={};DEFS.forEach(d=>{BY[d.id]=d;});
const CATS=[['bati','Bâti'],['rural','Mobilier rural'],['eau','Franchissements'],['mil','Militaire']];
const MATS={};function mat(k){return MATS[k]||(MATS[k]=new T.MeshLambertMaterial({color:new T.Color(PAL[k]||0x888888).convertSRGBToLinear()}));}
/* maillages d'un constructeur : un par matériau */
function meshes(B,opts){const g=B.geos(),out=[];for(const k in g){const m=new T.Mesh(g[k],(opts&&opts.mat?opts.mat(k):mat(k)));m.castShadow=true;m.receiveShadow=true;m.userData.matKey=k;out.push(m);}return out;}
/* structure isolée, pour la page de validation */
function make(id,opt,seed){const d=BY[id],B=new Builder();d.build(B,rng(seed||7),opt);const grp=new T.Group();meshes(B).forEach(m=>grp.add(m));return {def:d,group:grp};}
window.Structures={PAL,DEFS,BY,CATS,Builder,meshes,make,rng,mat};
})();
