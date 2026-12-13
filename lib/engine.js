/* Moteur commun des drills TRC — terrain, personnages, effets, caméras, interface.
   Chargé APRÈS le fichier de scénario : le moteur lit la constante DRILL que celui-ci déclare. */
"use strict";
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const lerp=(a,b,t)=>a+(b-a)*t;
function fail(m){const l=$('loading');l.hidden=false;l.textContent=m;}
if(typeof THREE==='undefined'){fail("Three.js n'a pas pu se charger.");throw new Error("three");}

/* =================== grilles =================== */
const MW=1400,MD=900,CS=2,GX=MW/CS+1,GZ=MD/CS+1,X0=-MW/2,Z0=-MD/2,NC=GX*GZ;
const C4=4,GX4=MW/C4+1,GZ4=MD/C4+1;
const Hg=new Float32Array(NC),CL=new Uint8Array(NC),PID=new Uint16Array(NC),RD=new Float32Array(NC),RI=new Float32Array(NC),
  SD=new Float32Array(NC),SI=new Float32Array(NC),TD=new Float32Array(NC),TT=new Uint8Array(NC),OP=new Float32Array(NC),
  VH=new Float32Array(NC),SL=new Float32Array(NC),TMPD=new Float32Array(NC),TMPI=new Float32Array(NC);
const VIS4=new Uint8Array(GX4*GZ4);
const TAL=new Float32Array(NC),DIT=new Uint8Array(NC),FEN=new Uint8Array(NC),LOGM=new Uint8Array(NC),PROTH=new Float32Array(NC);

/* classes de terrain */
const C={PRE:0,BLE:1,LAB:2,MAIS:3,FRI:4,FF:5,FC:6,BCL:7,BRO:8,MAR:9,EAU:10,PIS:11,BAT:12,COUR:13,VER:14,ROC:15,HAIE:16,MUR:17,RIPI:18,RON:19,MURH:20};
const COLS=[[121,134,88],[182,165,108],[118,100,80],[100,120,70],[138,136,98],[76,90,60],[62,74,54],[100,110,74],[106,112,78],[98,110,86],[64,82,88],[160,150,128],[108,102,94],[140,133,120],[116,132,88],[136,133,126],[82,96,62],[136,131,121],[80,94,62],[64,68,52],[150,144,134]];
const OPM=[0,0.05,0,0.6,0.05,0.9,1.0,0.3,0.35,0.12,0,0,99,0,0.25,0,3.5,0,0.8,2.0,99];
const VHT=[0,0.9,0,2.6,0.8,18,20,14,2.2,1.6,0,0,8,0,4,0,3,0,12,1.6,2.2];
const CSC=[0,0.15,0,0.5,0.1,1,1,0.6,0.7,0.2,0,0,1,0.1,0.4,1,1,1,0.9,0.6,1];
const MCOST=[0,0.15,0.25,0.4,0.25,0.5,0.5,0.3,0.8,1.6,40,0,1e9,0,0.2,2,3,1.2,0.6,60,1e9];
const HWT=[0,2.2,1.5,0.7];
const isForest=t=>t===C.FF||t===C.FC||t===C.BCL;

/* =================== bruit & aléa =================== */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function h2(i,j,s){let h=(Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
const RT=new Float32Array(65536);
function seedTable(R){for(let k=0;k<65536;k++)RT[k]=R();}
function vn(x,z,s){s=s%997;x+=s*13.17;z+=s*7.31;const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  const i0=i&255,i1=(i+1)&255,j0=(j&255)<<8,j1=((j+1)&255)<<8;
  const a=RT[i0|j0],b=RT[i1|j0],c=RT[i0|j1],d=RT[i1|j1];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z,o,s){let t=0,a=0.5,f=1,n=0;for(let k=0;k<o;k++){t+=a*vn(x*f,z*f,s+k*17);n+=a;a*=0.5;f*=2.03;}return t/n;}
function samp(A,x,z){let fx=(x-X0)/CS,fz=(z-Z0)/CS;fx=fx<0?0:fx>GX-1.001?GX-1.001:fx;fz=fz<0?0:fz>GZ-1.001?GZ-1.001:fz;
  const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*GX+i;return (A[k]*(1-tx)+A[k+1]*tx)*(1-tz)+(A[k+GX]*(1-tx)+A[k+GX+1]*tx)*tz;}
function cidx(x,z){const i=Math.round((x-X0)/CS),j=Math.round((z-Z0)/CS);if(i<0||j<0||i>=GX||j>=GZ)return -1;return j*GX+i;}
const hAt=(x,z)=>samp(Hg,x,z);
const clAt=(x,z)=>{const q=cidx(x,z);return q<0?C.PRE:CL[q];};
const inMap=(x,z,m)=>{m=m||0;return x>X0+m&&x<-X0-m&&z>Z0+m&&z<-Z0-m;};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

function stamp(pts,maxD,D,I){
  for(let k=0;k<pts.length-1;k++){
    const a=pts[k],b=pts[k+1],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-6;
    const i0=Math.max(0,Math.floor((Math.min(a[0],b[0])-maxD-X0)/CS)),i1=Math.min(GX-1,Math.ceil((Math.max(a[0],b[0])+maxD-X0)/CS));
    const j0=Math.max(0,Math.floor((Math.min(a[1],b[1])-maxD-Z0)/CS)),j1=Math.min(GZ-1,Math.ceil((Math.max(a[1],b[1])+maxD-Z0)/CS));
    for(let j=j0;j<=j1;j++){const z=Z0+j*CS;for(let i=i0;i<=i1;i++){const x=X0+i*CS;let t=((x-a[0])*dx+(z-a[1])*dz)/L2;t=t<0?0:t>1?1:t;
      const px=a[0]+dx*t-x,pz=a[1]+dz*t-z,d=Math.sqrt(px*px+pz*pz),q=j*GX+i;if(d<D[q]){D[q]=d;if(I)I[q]=k+t;}}}
  }
}
function chaikin(p,n){for(let r=0;r<n;r++){const o=[p[0]];for(let k=0;k<p.length-1;k++){const a=p[k],b=p[k+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}o.push(p[p.length-1]);p=o;}return p;}
function cumOf(p){const c=[0];for(let k=1;k<p.length;k++)c.push(c[k-1]+dist(p[k],p[k-1]));return c;}
function polyAt(P,c,s){const L=c[c.length-1];s=clamp(s,0,L-0.001);let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m;}
  const a=P[lo],b=P[hi],t=(s-c[lo])/((c[hi]-c[lo])||1),tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1;
  return {p:[a[0]+tx*t,a[1]+tz*t],t:[tx/l,tz/l],l:[tz/l,-tx/l]};}

/* tas binaire */
function Heap(){this.k=[];this.v=[];}
Heap.prototype.push=function(key,val){const k=this.k,v=this.v;let i=k.length;k.push(key);v.push(val);while(i>0){const p=(i-1)>>1;if(k[p]<=key)break;k[i]=k[p];v[i]=v[p];i=p;}k[i]=key;v[i]=val;};
Heap.prototype.pop=function(){const k=this.k,v=this.v;const top=v[0],tk=k[0];const lk=k.pop(),lv=v.pop();if(k.length){let i=0;const n=k.length;while(true){let l=2*i+1,r=l+1,m=i,mk=lk;if(l<n&&k[l]<mk){m=l;mk=k[l];}if(r<n&&k[r]<mk){m=r;}if(m===i)break;k[i]=k[m];v[i]=v[m];i=m;}k[i]=lk;v[i]=lv;}this.lastKey=tk;return top;};

/* =================== génération =================== */
let G=null;
function genHeights(R,s){
  const hills=[];const nh=2+Math.floor(R()*4);
  for(let k=0;k<nh;k++)hills.push([(R()-.5)*MW*.95,(R()-.5)*MD*.95,(R()<.22?-1:1)*(15+R()*40),90+R()*190]);
  const ra=R()*Math.PI,rc=Math.cos(ra),rs=Math.sin(ra);
  const amp=0.6+R()*0.9,ridge=0.2+R()*1.1,tx=(R()-.5)*0.05,tz=(R()-.5)*0.05;
  for(let j=0;j<GZ;j++){const z=Z0+j*CS;for(let i=0;i<GX;i++){const x=X0+i*CS;
    let h=fbm(x/430,z/430,5,s)*70*amp;
    const xr=x*rc+z*rs,zr=-x*rs+z*rc;const r=1-Math.abs(fbm(xr/750,zr/320,3,s+101)*2-1);h+=r*r*r*36*ridge;
    for(let k=0;k<hills.length;k++){const hl=hills[k],dx=x-hl[0],dz=z-hl[1];h+=hl[2]*Math.exp(-(dx*dx+dz*dz)/(hl[3]*hl[3]));}
    h+=x*tx+z*tz+(fbm(x/55,z/55,2,s+202)-.5)*5+(vn(x/7,z/7,s+303)-.5)*0.5+(vn(x/16,z/16,s+304)-.5)*0.8;
    Hg[j*GX+i]=h;}}
}
function genRiver(R,s){
  RD.fill(999);
  if(R()<0.12)return null;
  const th=R()*Math.PI*2,c=Math.cos(th),sn=Math.sin(th);
  const v0=(R()-.5)*Math.min(MW,MD)*0.75;
  const A1=30+R()*70,l1=160+R()*220,p1=R()*6.28,A2=10+R()*25,l2=60+R()*70,p2=R()*6.28;
  let run=[],best=[];
  for(let u=-1200;u<=1200;u+=4){const v=v0+A1*Math.sin(u/l1+p1)+A2*Math.sin(u/l2+p2)+(fbm(u/140,3.3,2,s)-.5)*50;
    const x=u*c-v*sn,z=u*sn+v*c;if(inMap(x,z,-40))run.push([x,z]);else{if(run.length>best.length)best=run;run=[];}}
  if(run.length>best.length)best=run;
  if(best.length<60)return null;
  const hw=2.5+R()*4.5;
  stamp(best.filter((_,k)=>k%3===0),220,RD,RI);for(let q=0;q<NC;q++)if(RD[q]<220)RI[q]*=3;stamp(best,8,RD,RI);
  const depth=10+R()*18,wid=90+R()*70;
  for(let q=0;q<NC;q++){const d=RD[q];if(d<220)Hg[q]-=depth*Math.exp(-(d*d)/(wid*wid));}
  const n=best.length,hs=best.map(p=>hAt(p[0],p[1])),lvl=new Float32Array(n);
  const sm=hs.map((_,k)=>{let a=0,m=0;for(let t=-6;t<=6;t++){const kk=k+t;if(kk>=0&&kk<n){a+=hs[kk];m++;}}return a/m;});
  if(sm[0]>=sm[n-1]){lvl[0]=sm[0]-1.4;for(let k=1;k<n;k++)lvl[k]=Math.min(lvl[k-1]-0.01,sm[k]-1.4);}
  else{lvl[n-1]=sm[n-1]-1.4;for(let k=n-2;k>=0;k--)lvl[k]=Math.min(lvl[k+1]-0.01,sm[k]-1.4);}
  for(let q=0;q<NC;q++){const d=RD[q];if(d>=130)continue;const L=lvl[clamp(Math.round(RI[q]),0,n-1)];
    if(d<hw)Hg[q]=Math.min(Hg[q],L-0.5-1.3*(1-(d/hw)*(d/hw)));else Hg[q]=Math.min(Hg[q],L+0.3+(d-hw)*0.5);}
  return {pts:best,lvl,hw};
}
function genStream(R,s,river){
  SD.fill(999);
  if(R()<0.25)return null;
  let st=null;
  for(let t=0;t<60;t++){const x=(R()-.5)*MW*.8,z=(R()-.5)*MD*.8;if(river&&samp(RD,x,z)<260)continue;const h=hAt(x,z);if(!st||h>st[2])st=[x,z,h];}
  if(!st)return null;
  let x=st[0],z=st[1],lastH=st[2],stuck=0,pit=false;const pts=[[x,z]];
  for(let k=0;k<800;k++){
    const e=3,gx=(hAt(x+e,z)-hAt(x-e,z))/(2*e),gz=(hAt(x,z+e)-hAt(x,z-e))/(2*e),g=Math.hypot(gx,gz)||1;
    const dx=-gx/g,dz=-gz/g,w=(vn(x/45,z/45,s)-.5)*1.1,ca=Math.cos(w),sa=Math.sin(w);
    x+=(dx*ca-dz*sa)*4;z+=(dx*sa+dz*ca)*4;if(!inMap(x,z,4))break;pts.push([x,z]);
    const h=hAt(x,z);if(h>lastH-0.03)stuck++;else{stuck=0;lastH=h;}
    if(river&&samp(RD,x,z)<river.hw+1)break;
    if(stuck>16){pit=true;pts.splice(pts.length-stuck,stuck);break;}
  }
  if(pts.length<25)return null;
  let sp=pts.map((p,k)=>{let a=0,b=0,m=0;for(let t=-3;t<=3;t++){const q=pts[clamp(k+t,0,pts.length-1)];a+=q[0];b+=q[1];m++;}return [a/m,b/m];});
  const n=sp.length,lvl=new Float32Array(n);lvl[0]=hAt(sp[0][0],sp[0][1])-0.5;
  for(let k=1;k<n;k++)lvl[k]=Math.min(lvl[k-1]-0.005,hAt(sp[k][0],sp[k][1])-0.5);
  const hw=1.2;stamp(sp,26,SD,SI);
  for(let q=0;q<NC;q++){const d=SD[q];if(d>=26)continue;const L=lvl[clamp(Math.round(SI[q]),0,n-1)];
    if(d<hw)Hg[q]=Math.min(Hg[q],L-0.25-0.5*(1-(d/hw)*(d/hw)));else Hg[q]=Math.min(Hg[q],L+0.15+(d-hw)*0.45);}
  let pond=null;
  if(pit){const p=sp[n-1],r=11+R()*14,L=lvl[n-1];pond={x:p[0],z:p[1],r,lvl:L};
    for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const xx=X0+i*CS,zz=Z0+j*CS,d=Math.hypot(xx-p[0],zz-p[1]);if(d>r+30)continue;const q=j*GX+i;
      if(d<r)Hg[q]=Math.min(Hg[q],L-0.4-1.6*(1-(d/r)*(d/r)));else Hg[q]=Math.min(Hg[q],L+0.2+(d-r)*0.35);}}
  return {pts:sp,lvl,hw,pond};
}
function calcSlope(){for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const q=j*GX+i;
  const a=Hg[j*GX+Math.min(GX-1,i+1)]-Hg[j*GX+Math.max(0,i-1)],b=Hg[Math.min(GZ-1,j+1)*GX+i]-Hg[Math.max(0,j-1)*GX+i];SL[q]=Math.hypot(a,b)/(2*CS);}}
function genParcels(R,s){
  const PC=100+R()*35,ox=X0-PC,oz=Z0-PC,nx=Math.ceil((MW+2*PC)/PC)+1,nz=Math.ceil((MD+2*PC)/PC)+1;
  const P=[];for(let b=0;b<nz;b++)for(let a=0;a<nx;a++)P.push({x:ox+(a+0.12+R()*0.76)*PC,z:oz+(b+0.12+R()*0.76)*PC});
  let hmin=1e9,hmax=-1e9;for(let q=0;q<NC;q++){if(Hg[q]<hmin)hmin=Hg[q];if(Hg[q]>hmax)hmax=Hg[q];}
  P.forEach(p=>{const x=clamp(p.x,X0,-X0),z=clamp(p.z,Z0,-Z0);let sl=0,m=0;
    for(let dx=-30;dx<=30;dx+=15)for(let dz=-30;dz<=30;dz+=15){sl+=samp(SL,x+dx,z+dz);m++;}
    p.sl=sl/m;p.hr=(hAt(x,z)-hmin)/((hmax-hmin)||1);p.sc=fbm(x/650,z/650,3,s+303)+1.8*p.sl+0.15*p.hr+(R()-.5)*0.15;p.rd=samp(RD,x,z);});
  const sc=P.map(p=>p.sc).sort((a,b)=>a-b),ff=0.2+R()*0.22;
  const thr=sc[Math.floor(sc.length*(1-ff))],thr2=sc[Math.floor(sc.length*Math.max(0,1-ff-0.12))];
  P.forEach(p=>{const r=R();
    if(p.sc>=thr)p.t=(p.hr>0.55||vn(p.x/300,p.z/300,s+404)>0.62)?C.FC:C.FF;
    else if(p.sc>=thr2)p.t=r<0.5?C.BCL:C.BRO;
    else if(p.rd<70&&p.sl<0.06)p.t=r<0.75?C.PRE:C.FRI;
    else p.t=r<0.24?C.BLE:r<0.38?C.LAB:r<0.52?C.MAIS:r<0.9?C.PRE:C.FRI;
    p.ang=R()*Math.PI;p.tint=0.92+R()*0.16;});
  G.P=P;G.PC=PC;G.pox=ox;G.poz=oz;G.pnx=nx;G.pnz=nz;
}
function nearestP(x,z){const a=Math.floor((x-G.pox)/G.PC),b=Math.floor((z-G.poz)/G.PC);let i1=-1,d1=1e18,i2=-1,d2=1e18;
  for(let bb=b-1;bb<=b+1;bb++){if(bb<0||bb>=G.pnz)continue;for(let aa=a-1;aa<=a+1;aa++){if(aa<0||aa>=G.pnx)continue;const id=bb*G.pnx+aa,p=G.P[id],d=(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z);
    if(d<d1){d2=d1;i2=i1;d1=d;i1=id;}else if(d<d2){d2=d;i2=id;}}}
  return [i1,i2,d1,d2];}
function warpXZ(x,z){return [x+(vn(x/45,z/45,G.sW)-.5)*16,z+(vn(x/45+7.3,z/45+2.1,G.sW)-.5)*16];}
function baseClass(x,z){
  const w=warpXZ(x,z),r=nearestP(w[0],w[1]),A=G.P[r[0]],B=G.P[r[1]];
  const sep=Math.hypot(A.x-B.x,A.z-B.z)||1,b=(r[3]-r[2])/(2*sep);let t=A.t;const fA=isForest(t),fB=isForest(B.t);
  if(fA){if(fbm(x/85,z/85,2,G.sF)>0.74)t=C.PRE;else if(!fB&&b<vn(x/14,z/14,G.sF+5)*9)t=C.BCL;}
  let hp=-1;
  if(!fA&&!fB){hp=h2(Math.min(r[0],r[1]),Math.max(r[0],r[1]),G.sH);if(hp<0.42&&b<1.7)t=C.HAIE;else if(hp>0.9&&b<0.7)t=C.MUR;}
  return [t,r[0],r[1],b,hp];
}
function borderAngle(x,z){const w=warpXZ(x,z),r=nearestP(w[0],w[1]);if(r[1]<0)return 0;const A=G.P[r[0]],B=G.P[r[1]];let nx=B.x-A.x,nz=B.z-A.z;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
  const a=warpXZ(x+1,z),b=warpXZ(x-1,z),c=warpXZ(x,z+1),d=warpXZ(x,z-1);const J00=(a[0]-b[0])/2,J10=(a[1]-b[1])/2,J01=(c[0]-d[0])/2,J11=(c[1]-d[1])/2;
  const gx=J00*nx+J10*nz,gz=J01*nx+J11*nz;return Math.atan2(gx,gz);}
function lineDist(x,z){if(!G.line)return 1e9;const L=G.line;return Math.abs((x-L.p[0])*L.d[1]-(z-L.p[1])*L.d[0]);}
function classify(){
  const rv=G.river,st=G.stream;TAL.fill(0);DIT.fill(0);FEN.fill(0);LOGM.fill(0);
  for(let j=0;j<GZ;j++){const z=Z0+j*CS;for(let i=0;i<GX;i++){const x=X0+i*CS,q=j*GX+i;
    const bc=baseClass(x,z);let t=bc[0];const sl=SL[q],bb=bc[3],hp=bc[4];
    if(hp>=0&&!(rv&&RD[q]<rv.hw+4)){if(hp<0.3&&bb<3.2)TAL[q]=1.1*(1-(bb/3.2)*(bb/3.2));
      else if(hp>=0.42&&hp<0.56&&bb<0.9)FEN[q]=1;
      else if(hp>=0.56&&hp<0.63&&bb<3)TAL[q]=0.9*(1-(bb/3)*(bb/3));
      else if(hp>=0.63&&hp<0.7&&bb<1.6){TAL[q]=-0.75*(1-(bb/1.6)*(bb/1.6));if(bb<0.8)DIT[q]=hp<0.66?2:1;}}
    if((t===C.BRO||t===C.FRI||t===C.BCL)&&vn(x/18,z/18,G.sK+9)>0.76)t=C.RON;
    if((t===C.PRE||t===C.FRI)&&rv&&RD[q]<rv.hw+45&&sl<0.05&&vn(x/28,z/28,G.sM)>0.42)t=C.MAR;
    if(rv&&RD[q]>=rv.hw&&RD[q]<rv.hw+9&&!isForest(t)&&vn(x/22,z/22,G.sR)>0.33)t=C.RIPI;
    if(st&&SD[q]>=st.hw&&SD[q]<6&&!isForest(t)&&vn(x/18,z/18,G.sR+1)>0.38)t=C.RIPI;
    if(sl>0.9||(sl>0.6&&vn(x/16,z/16,G.sK)>0.72)||(sl>0.4&&vn(x/9,z/9,G.sK+3)>0.9))t=C.ROC;
    if(isForest(t)&&lineDist(x,z)<13)t=C.BRO;
    if(rv&&RD[q]<rv.hw)t=C.EAU;
    if(st&&SD[q]<st.hw)t=C.EAU;
    if(st&&st.pond&&Math.hypot(x-st.pond.x,z-st.pond.z)<st.pond.r)t=C.EAU;
    CL[q]=t;PID[q]=bc[1];}}
  for(let q=0;q<NC;q++){if(TAL[q]&&CL[q]!==C.EAU){Hg[q]+=TAL[q];TALA[q]=TAL[q];}else TALA[q]=0;}
}
/* pistes : chemin de moindre coût sur grille de 10 m */
const TS=10,TNX=MW/TS+1,TNZ=MD/TS+1;
let TH=null,TC=null;
function coarsePath(si,sj,isTarget,onTrack,kind){
  const N=TNX*TNZ,dd=new Float64Array(N).fill(Infinity),pv=new Int32Array(N).fill(-1),hp=new Heap();
  const s0=sj*TNX+si;dd[s0]=0;hp.push(0,s0);let end=-1;
  while(hp.k.length){const a=hp.pop(),ka=hp.lastKey;if(ka>dd[a])continue;if(isTarget(a)){end=a;break;}
    const ai=a%TNX,aj=(a/TNX)|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const bi=ai+di,bj=aj+dj;if(bi<0||bj<0||bi>=TNX||bj>=TNZ)continue;const b=bj*TNX+bi;
      const L=(di&&dj)?14.142:10,g=Math.abs(TH[b]-TH[a])/L;let c=L*(1+28*g*g+(g>0.2?(g-0.2)*80:0));const t=TC[b];
      if(t===C.EAU)c+=kind===3?2500:450;else if(isForest(t))c*=kind===3?1.0:1.25;else if(t===C.MAR)c*=1.6;else if(t===C.ROC)c*=3;
      if(onTrack&&onTrack[b])c*=0.3;
      const nd=dd[a]+c;if(nd<dd[b]){dd[b]=nd;pv[b]=a;hp.push(nd,b);}}}
  if(end<0)return null;const out=[];for(let k=end;k>=0;k=pv[k])out.push([X0+(k%TNX)*TS,Z0+((k/TNX)|0)*TS]);return out.reverse();
}
function makeTrack(raw,type){let p=chaikin(raw,3);p=p.filter(q=>inMap(q[0],q[1],-1));if(p.length<4)return null;const c=cumOf(p);return {pts:p,cum:c,L:c[c.length-1],type,hw:HWT[type]};}
function carveTrack(tr){
  const P=tr.pts,n=P.length,raw=P.map(p=>hAt(p[0],p[1])),th=new Float32Array(n);
  for(let k=0;k<n;k++){let a=0,m=0;for(let t=k;t>=0&&tr.cum[k]-tr.cum[t]<12;t--){a+=raw[t];m++;}for(let t=k+1;t<n&&tr.cum[t]-tr.cum[k]<12;t++){a+=raw[t];m++;}th[k]=a/m;}
  TMPD.fill(999);stamp(P,70,TMPD,TMPI);
  const rv=G.river,st=G.stream;
  for(let q=0;q<NC;q++){const d=TMPD[q];if(d>=70)continue;
    if(d<TD[q]){TD[q]=d;TT[q]=tr.type;TKI[q]=tr.idx;}if(d>=tr.hw+6)continue;
    if(rv&&RD[q]<rv.hw+3)continue;if(st&&SD[q]<2.2)continue;
    const k=TMPI[q],k0=Math.floor(k),k1=Math.min(n-1,k0+1);let ht=lerp(th[k0],th[k1],k-k0);if(tr.creux)ht-=1.6*clamp(1-(d-tr.hw)/3.5,0,1);const b=clamp(1-(d-tr.hw)/6,0,1);Hg[q]=lerp(Hg[q],ht,b*0.92);TALA[q]*=1-b*0.92;DH[q]*=1-b*0.92;
    if(tr.ditch&&!tr.creux&&d>tr.hw+0.4&&d<tr.hw+2.2){const dd=0.75*Math.sin(Math.PI*(d-tr.hw-0.4)/1.8);Hg[q]-=dd;DH[q]+=dd;DIT[q]=tr.wet?2:1;}}
  if(st){let run=null;for(let k=0;k<n;k++){const w=samp(SD,P[k][0],P[k][1])<st.hw+0.5&&!(st.pond&&Math.hypot(P[k][0]-st.pond.x,P[k][1]-st.pond.z)<st.pond.r+3);if(w&&run===null)run=k;if((!w||k===n-1)&&run!==null){const m=(run+k)>>1,a=P[Math.max(0,m-2)],b=P[Math.min(n-1,m+2)],l=dist(a,b)||1;
    if(m>3&&m<n-4&&!G.fords.some(f=>dist(f.p,P[m])<14))G.fords.push({p:P[m],t:[(b[0]-a[0])/l,(b[1]-a[1])/l],tr,lvl:st.lvl[clamp(Math.round(samp(SI,P[m][0],P[m][1])),0,st.lvl.length-1)]});run=null;}}}
  if(rv){let run=null;for(let k=0;k<n;k++){const w=samp(RD,P[k][0],P[k][1])<rv.hw+1.5;if(w&&run===null)run=k;if((!w||k===n-1)&&run!==null){
    const a=P[Math.max(0,run-3)],b=P[Math.min(n-1,k+2)];const y=Math.max(hAt(a[0],a[1]),hAt(b[0],b[1]),rv.lvl[clamp(Math.round(samp(RI,P[run][0],P[run][1])),0,rv.lvl.length-1)]+1.6);
    G.bridges.push({a,b,y,w:tr.type===1?5:3.4});
    for(let i=Math.max(0,run-14);i<=Math.min(n-1,k+13);i++){const p=P[i],d=i<run-3?dist(p,a):i>k+2?dist(p,b):0,w=clamp(1-d/13,0,1);if(w<=0)continue;
      for(let dz=-4;dz<=4;dz+=CS)for(let dx=-4;dx<=4;dx+=CS){const q=cidx(p[0]+dx,p[1]+dz);if(q<0||RD[q]<rv.hw+0.6||Math.hypot(dx,dz)>tr.hw+1.6)continue;const tg=lerp(Hg[q],y-0.12,w);if(tg>Hg[q]){Hg[q]=tg;TALA[q]=0;DH[q]=0;}}}
    run=null;}}}
}
function genTracks(R){
  TD.fill(999);TT.fill(0);TKI.fill(0);DH.fill(0);G.tracks=[];G.bridges=[];G.fords=[];
  TH=new Float32Array(TNX*TNZ);TC=new Uint8Array(TNX*TNZ);
  for(let j=0;j<TNZ;j++)for(let i=0;i<TNX;i++){const x=X0+i*TS,z=Z0+j*TS;TH[j*TNX+i]=hAt(x,z);TC[j*TNX+i]=clAt(x,z);}
  const flip=R()<0.5,ja=15+Math.floor(R()*(TNZ-30)),jb=15+Math.floor(R()*(TNZ-30));
  const si=flip?TNX-1:0,ei=flip?0:TNX-1;
  let main=coarsePath(si,ja,k=>k===jb*TNX+ei,null,1);
  if(!main)main=[[X0,0],[-X0,0]];
  const on=new Uint8Array(TNX*TNZ);main.forEach(p=>{on[Math.round((p[1]-Z0)/TS)*TNX+Math.round((p[0]-X0)/TS)]=1;});
  const tr0=makeTrack(main,1);G.tracks.push(tr0);
  const ia=10+Math.floor(R()*(TNX-20)),ib=10+Math.floor(R()*(TNX-20));
  const sec=coarsePath(ia,0,k=>k===(TNZ-1)*TNX+ib,on,2);
  if(sec){const t=makeTrack(sec,2);if(t)G.tracks.push(t);sec.forEach(p=>{on[Math.round((p[1]-Z0)/TS)*TNX+Math.round((p[0]-X0)/TS)]=1;});}
  if(R()<0.85){const fi=[];for(let k=0;k<TNX*TNZ;k++)if(isForest(TC[k])&&!on[k])fi.push(k);
    if(fi.length){const k=fi[Math.floor(R()*fi.length)];const sen=coarsePath(k%TNX,(k/TNX)|0,b=>on[b]===1,null,3);if(sen&&sen.length>8){const t=makeTrack(sen,3);if(t)G.tracks.push(t);}}}
  G.tracks.forEach((t,k)=>{t.idx=k;t.ditch=t.type<=2&&R()<0.75;t.wet=R()<0.3;t.creux=t.type===2&&R()<0.45;});
  G.tracks.forEach(carveTrack);
}
function applyTrackClass(){for(let q=0;q<NC;q++){if(TT[q]&&TD[q]<HWT[TT[q]]&&CL[q]!==C.EAU)CL[q]=C.PIS;}}
function pickContact(R){
  const M=G.tracks[0],rv=G.river;let best=null;
  const coverFrac=(cx,cz,r)=>{let a=0,m=0;for(let dz=-r;dz<=r;dz+=4)for(let dx=-r;dx<=r;dx+=4){if(dx*dx+dz*dz>r*r)continue;m++;if(CSC[clAt(cx+dx,cz+dz)]>=0.6)a++;}return a/(m||1);};
  /* trois passes, de la plus exigeante à la plus tolérante, pour ne jamais placer le contact au bord de la carte */
  for(const ps of [[130,45,1,0.3,0.66],[95,35,1,0.18,0.82],[60,25,0,0.1,0.9]]){
  for(let s=M.L*ps[3];s<M.L*ps[4];s+=8){
    const sE=s+78+R()*14;if(s-320<0||sE+60>M.L)continue;let ok=true;
    for(let u=s-320;u<=sE+60;u+=10){const p=polyAt(M.pts,M.cum,u).p;if(!inMap(p[0],p[1],u>=s-90?ps[0]:ps[1])){ok=false;break;}
      if(u>=s-90&&((rv&&samp(RD,p[0],p[1])<rv.hw+30)||samp(SD,p[0],p[1])<10)){ok=false;break;}}
    if(!ok)continue;
    const e=polyAt(M.pts,M.cum,sE),f=polyAt(M.pts,M.cum,sE-30),lp=polyAt(M.pts,M.cum,s).p;
    let seen=0;for(const lat of [-8,0,8]){const q=[e.p[0]+e.l[0]*lat,e.p[1]+e.l[1]*lat];if(los(q[0],q[1],0.8,lp[0],lp[1],1.6))seen++;}if(!seen&&ps[2])continue;
    const lf=coverFrac(f.p[0]+f.l[0]*45,f.p[1]+f.l[1]*45,22),rf=coverFrac(f.p[0]-f.l[0]*45,f.p[1]-f.l[1]*45,22);
    const sc=coverFrac(e.p[0],e.p[1],18)*1.2+Math.abs(lf-rf)+seen*0.25+R()*0.35;
    if(!best||sc>best.sc)best={sL:s,sE,sc};
  }
  if(best)break;}
  if(!best){let bm=-1;for(let s=330;s<M.L-160;s+=8){let mn=1e9;for(let u=s-90;u<=s+145;u+=10){const p=polyAt(M.pts,M.cum,u).p;mn=Math.min(mn,p[0]-X0,-X0-p[0],p[1]-Z0,-Z0-p[1]);}if(mn>bm){bm=mn;best={sL:s,sE:s+85};}}}
  if(!best){const s=clamp(M.L*0.5,330,M.L-160);best={sL:s,sE:s+85};}
  G.contact=best;
}
function contactDist(x,z){const M=G.tracks[0],c=G.contact;let d=1e9;for(let u=c.sL-330;u<=c.sE+70;u+=10){const p=polyAt(M.pts,M.cum,u).p;d=Math.min(d,Math.hypot(p[0]-x,p[1]-z));}return d;}
function inRect(x,z,cx,cz,u,v,hu,hv){const dx=x-cx,dz=z-cz,a=dx*u[0]+dz*u[1],b=dx*v[0]+dz*v[1];return Math.abs(a)<=hu&&Math.abs(b)<=hv;}
function rectCells(cx,cz,u,v,hu,hv,fn){const r=Math.hypot(hu,hv)+2;for(let z=cz-r;z<=cz+r;z+=CS)for(let x=cx-r;x<=cx+r;x+=CS){if(!inRect(x,z,cx,cz,u,v,hu,hv))continue;const q=cidx(x,z);if(q>=0)fn(q,x,z);}}
const FDBG={};function genFarms(R){
  G.buildings=[];G.walls=[];G.orchards=[];G.farms=[];
  const want=1+Math.floor(R()*3);
  for(let t=0;t<2000&&G.farms.length<want;t++){
    const x=(R()-.5)*(MW-180),z=(R()-.5)*(MD-180),td=samp(TD,x,z);
    if(td<20||td>60){FDBG["td"]=(FDBG["td"]||0)+1;continue;}if(G.river&&samp(RD,x,z)<G.river.hw+55){FDBG["river"]=(FDBG["river"]||0)+1;continue;}if(samp(SD,x,z)<30){FDBG["stream"]=(FDBG["stream"]||0)+1;continue;}
    const t0=clAt(x,z);if(!(t0===C.PRE||t0===C.BLE||t0===C.LAB||t0===C.MAIS||t0===C.FRI||t0===C.HAIE)){FDBG["cls"]=(FDBG["cls"]||0)+1;continue;}
    let mn=1e9,mx=-1e9;for(let dz=-26;dz<=26;dz+=13)for(let dx=-26;dx<=26;dx+=13){const h=hAt(x+dx,z+dz);mn=Math.min(mn,h);mx=Math.max(mx,h);}if(mx-mn>11){FDBG["flat"]=(FDBG["flat"]||0)+1;continue;}
    if(G.farms.some(f=>Math.hypot(f.x-x,f.z-z)<280)){FDBG["near"]=(FDBG["near"]||0)+1;continue;}
    if(contactDist(x,z)<175){FDBG["contact"]=(FDBG["contact"]||0)+1;continue;}
    const gx=samp(TD,x+3,z)-samp(TD,x-3,z),gz=samp(TD,x,z+3)-samp(TD,x,z-3),gl=Math.hypot(gx,gz)||1;
    const u=[-gx/gl,-gz/gl],v=[-u[1],u[0]];G.farms.push({x,z,u,v});
    const hc=hAt(x,z);
    for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const xx=X0+i*CS,zz=Z0+j*CS,d=Math.hypot(xx-x,zz-z);if(d>52)continue;const q=j*GX+i;
      if(G.river&&RD[q]<G.river.hw+3)continue;{const w=clamp(1-(d-34)/18,0,1);Hg[q]=lerp(Hg[q],hc,w);TALA[q]*=1-w;DH[q]*=1-w;}}
    const P=(a,b)=>[x+u[0]*a+v[0]*b,z+u[1]*a+v[1]*b];
    R();R();
    rectCells(x,z,u,v,22,19,q=>{if(CL[q]!==C.EAU&&CL[q]!==C.PIS)CL[q]=C.COUR;});
    farmCompound(G.farms[G.farms.length-1],G.R2);
    const wseg=[[P(-22,-19),P(-22,19)],[P(-22,19),P(4,19)]];
    wseg.forEach(s=>{G.walls.push(s);const L=dist(s[0],s[1]);for(let k=0;k<=L;k+=1.5){const q=cidx(lerp(s[0][0],s[1][0],k/L),lerp(s[0][1],s[1][1],k/L));if(q>=0&&CL[q]!==C.BAT)CL[q]=C.MURH;}});
    const oc=P(-50,0),ot=[];rectCells(oc[0],oc[1],u,v,22,24,q=>{const t=CL[q];if(t===C.PRE||t===C.BLE||t===C.LAB||t===C.MAIS||t===C.FRI||t===C.HAIE)CL[q]=C.VER;});
    for(let a=-19;a<=19;a+=7)for(let b=-21;b<=21;b+=7){const p=P(-50+a,b);if(clAt(p[0],p[1])===C.VER)ot.push(p);}G.orchards.push(ot);
    const s0=P(22,0),e=[s0[0]+u[0]*(td-21),s0[1]+u[1]*(td-21)];const acc=makeTrack([s0,e],2);
    if(acc){acc.idx=G.tracks.length;acc.acc=true;G.tracks.push(acc);carveTrack(acc);}
  }
}
function genLogs(R){G.logs=[];G.stumps=[];
  for(let t=0;t<6000&&G.logs.length<320;t++){const x=(R()-.5)*MW*.98,z=(R()-.5)*MD*.98,c=clAt(x,z);const edge=(c===C.PRE||c===C.FRI||c===C.BRO)&&R()<0.08;
    if(!(isForest(c)||c===C.RIPI||edge))continue;const a=R()*Math.PI,len=4+R()*8,r=0.26+R()*0.2;G.logs.push([x,z,a,len,r]);
    for(let d=-len/2;d<=len/2;d+=1){const q=cidx(x+Math.cos(a)*d,z+Math.sin(a)*d);if(q>=0&&CL[q]!==C.EAU&&CL[q]!==C.PIS)LOGM[q]=1;}}
  for(let t=0;t<3000&&G.stumps.length<200;t++){const x=(R()-.5)*MW,z=(R()-.5)*MD;if(isForest(clAt(x,z)))G.stumps.push([x,z,0.25+R()*0.2,0.3+R()*0.4]);}}
function finalizeGrids(){for(let q=0;q<NC;q++){const t=CL[q];OP[q]=Math.max(OPM[t],SOP[q]);VH[q]=t===C.BAT?(SVH[q]||8):Math.max(VHT[t],SVH[q]);PROTH[q]=Math.max(t===C.MUR?0.9:t===C.MURH?2.2:t===C.ROC?1.1:t===C.BAT?(SPR[q]||8):LOGM[q]?0.65:0,SPR[q]);}}

/* ligne de vue : sol + végétation + bâti */
function losT(ax,az,ah,bx,bz,bh){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<2)return true;const ya=hAt(ax,az)+ah,yb=hAt(bx,bz)+bh,n=Math.ceil(L/3);
  for(let k=1;k<n;k++){const t=k/n;if(hAt(ax+dx*t,az+dz*t)>ya+(yb-ya)*t-0.15)return false;}return true;}
function los(ax,az,ah,bx,bz,bh){
  const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<2)return true;
  const ya=hAt(ax,az)+ah,yb=hAt(bx,bz)+bh,n=Math.ceil(L/2),st=L/n;let op=0;
  for(let k=1;k<n;k++){const t=k/n,x=ax+dx*t,z=az+dz*t,ly=ya+(yb-ya)*t,g=hAt(x,z);if(g>ly-0.15)return false;
    const dd=t*L;if(dd<6||L-dd<3)continue;const q=cidx(x,z);if(q<0)continue;if(ly-g<VH[q]){op+=OP[q]*st;if(op>9)return false;}}
  return true;
}

/* =================== texture du sol =================== */
const TXW=2048,TXH=1024;
function buildTexture(){
  const data=new Uint8Array(TXW*TXH*4),rv=G.river,st=G.stream,sN=G.sN,P=G.P;
  const STR={1:[3.0,0.16],2:[2.2,0.22],3:[1.7,0.2]};
  for(let r=0;r<TXH;r++){const z=Z0+(r+0.5)/TXH*MD;for(let c=0;c<TXW;c++){const x=X0+(c+0.5)/TXW*MW;
    const rj=(c*7+r*131)&65535,jx=x+(RT[rj]-.5)*1.8,jz=z+(RT[(rj+977)&65535]-.5)*1.8;const q=cidx(jx,jz),qq=q<0?0:q;let t=CL[qq];
    let col=COLS[t];let R0=col[0],G0=col[1],B0=col[2];
    const n1=vn(x/6,z/6,sN+2),n2=vn(x/33,z/33,sN+3);let f=0.86+0.28*(n1*0.55+n2*0.45);
    const pid=PID[qq],pp=P[pid];
    if(t===C.BLE||t===C.LAB||t===C.MAIS){const sp=STR[t],a=pp.ang,u=(x*Math.cos(a)+z*Math.sin(a))/sp[0];f*=(1-sp[1]*(0.5+0.5*Math.sin(u*6.2832)))*pp.tint;}
    else if(t===C.PRE||t===C.FRI)f*=pp.tint;
    else if(isForest(t)||t===C.RIPI)f*=0.8+0.35*vn(x/9,z/9,sN+4);
    else if(t===C.MAR){if(vn(x/5,z/5,sN+5)>0.62){R0=70;G0=88;B0=92;}}
    R0*=f;G0*=f;B0*=f;
    if(DIT[qq]===2){R0=lerp(R0,72,0.75);G0=lerp(G0,90,0.75);B0=lerp(B0,96,0.75);}else if(DIT[qq]===1){R0*=0.82;G0*=0.86;B0*=0.82;}
    if(TAL[qq]>0.3){R0*=0.9;G0*=0.92;B0*=0.88;}
    const td=samp(TD,x,z),tt=TT[qq];
    if(tt&&td<HWT[tt]+0.8){const w=HWT[tt],a=clamp((w+0.8-td)/0.8,0,1);const tc=tt===1?[164,154,132]:tt===2?[150,140,118]:[128,122,98];
      let g=0.94+0.12*n1;if(tt===1&&Math.abs(td-0.95)<0.3)g*=0.86;R0=lerp(R0,tc[0]*g,a);G0=lerp(G0,tc[1]*g,a);B0=lerp(B0,tc[2]*g,a);}
    if(rv){const d=samp(RD,x,z);if(d<rv.hw+1.6&&d>=rv.hw-0.3){const a=clamp((rv.hw+1.6-d)/1.6,0,1)*0.8;R0=lerp(R0,96,a);G0=lerp(G0,90,a);B0=lerp(B0,76,a);}}
    if(st){const d=samp(SD,x,z);if(d<st.hw+1){const a=clamp((st.hw+1-d),0,1)*0.7;R0=lerp(R0,92,a);G0=lerp(G0,88,a);B0=lerp(B0,74,a);}}
    const L=(R0*0.3+G0*0.59+B0*0.11);R0=lerp(R0,L,0.18);G0=lerp(G0,L,0.18);B0=lerp(B0,L,0.18);
    const o=(r*TXW+c)*4;data[o]=clamp(R0,0,255);data[o+1]=clamp(G0,0,255);data[o+2]=clamp(B0,0,255);data[o+3]=255;}}
  return data;
}

/* =================== structures et linéaires =================== */
const SPR=new Float32Array(NC),SBL=new Uint8Array(NC),SOP=new Float32Array(NC),SVH=new Float32Array(NC),SID=new Uint8Array(NC),SCO=new Float32Array(NC),TKI=new Uint8Array(NC),DH=new Float32Array(NC);
const SDEF=Structures.DEFS,SIDX={};SDEF.forEach((d,k)=>{SIDX[d.id]=k+1;});
const axesOf=ry=>({ex:[Math.cos(ry),-Math.sin(ry)],ez:[Math.sin(ry),Math.cos(ry)]});
/* angle tel que la longueur de la structure suive la direction t */
const ryAlong=t=>Math.atan2(-t[1],t[0]);
/* angle tel que la façade regarde dans la direction f */
const ryFacing=f=>Math.atan2(f[0],f[1]);
function footCells(x,z,ry,rc,fn){const a=axesOf(ry),cx=x+rc[1]*a.ex[0]+rc[2]*a.ez[0],cz=z+rc[1]*a.ex[1]+rc[2]*a.ez[1];rectCells(cx,cz,a.ex,a.ez,Math.max(rc[3]/2+0.3,1.45),Math.max(rc[4]/2+0.3,1.45),fn);}
function canPlace(x,z,ry,def,o){o=o||{};const a=axesOf(ry);let ok=inMap(x,z,14),mn=1e9,mx=-1e9;if(!ok)return false;
  rectCells(x,z,a.ex,a.ez,Math.max(def.size[0]/2+1.2,1.6),Math.max(def.size[1]/2+1.2,1.6),q=>{const t=CL[q];
    if(t===C.EAU||t===C.PIS||t===C.BAT||t===C.MURH||t===C.MUR||t===C.HAIE||FEN[q]||SID[q]||(t===C.COUR&&!o.cour)||(t===C.MAR&&!o.wet))ok=false;if(Hg[q]<mn)mn=Hg[q];if(Hg[q]>mx)mx=Hg[q];});
  return ok&&(mx-mn)<(o.maxDh||2.4);}
function placeStruct(id,x,z,ry,o){const def=Structures.BY[id],k=SIDX[id];o=o||{};
  if(o.flat){const hc=hAt(x,z),r=Math.hypot(def.size[0],def.size[1])/2+1.5;for(let dz=-r-6;dz<=r+6;dz+=CS)for(let dx=-r-6;dx<=r+6;dx+=CS){const q=cidx(x+dx,z+dz);if(q<0||CL[q]===C.EAU||CL[q]===C.PIS)continue;{const w=clamp(1-(Math.hypot(dx,dz)-r)/6,0,1);Hg[q]=lerp(Hg[q],hc,w);TALA[q]*=1-w;DH[q]*=1-w;}}}
  if(!o.noFoot)def.foot.forEach(rc=>footCells(x,z,ry,rc,q=>{const kd=rc[0],h=rc[5];if(CL[q]===C.EAU)return;
    if(kd==='B'){CL[q]=C.BAT;SPR[q]=Math.max(SPR[q],h);SVH[q]=Math.max(SVH[q],h);SID[q]=k;SBL[q]=1;}
    else if(kd==='M'){if(h>1.5){if(CL[q]!==C.PIS)CL[q]=C.MURH;SVH[q]=Math.max(SVH[q],h);SOP[q]=99;}SPR[q]=Math.max(SPR[q],h);SID[q]=k;SBL[q]=1;}
    else if(kd==='C'){SPR[q]=Math.max(SPR[q],h);SID[q]=k;SBL[q]=1;}
    else if(kd==='P'){SPR[q]=Math.max(SPR[q],h);SID[q]=k;}
    else if(kd==='V'){SOP[q]=Math.max(SOP[q],2.5);SVH[q]=Math.max(SVH[q],h);if(!SID[q])SID[q]=k;}
    else if(kd==='O'){SCO[q]+=25;}}));
  const s={id,x,z,ry,o};G.structs.push(s);return s;}
/* fermes : implantations types, en repère de la cour (a vers l'accès, b en travers) */
const FARMS=[
  [['maison',-13,0,'+u'],['grange',2,-13,'+v'],['hangar',4,13,'-v'],['puits',-3,1,'+u'],['tasbois',-18,10,'+v'],['tracteur',12,3,'-v'],['remorque',14,-4,'+u'],['abreuvoir',-6,-6,'+v']],
  [['maison',-12,-8,'+u'],['etable',2,12.5,'-v'],['silo',-13,6,'+u'],['remise',7,-15,'+v'],['citerne',15,-8,'+u'],['abreuvoir',10,2,'+u'],['tasbois',-4,-16,'+v'],['balles',-17,-1,'+u'],['tracteur',-3,2,'-u']],
  [['grange',-8,-12.5,'+v'],['hangar',-8,13,'-v'],['maison',11,-12,'+v'],['silo',14,10,'+u'],['ballesCarrees',5,15,'+u'],['remorque',3,2,'+v'],['puits',-16,0,'+u'],['tasbois',-18,-4,'+u']]];
function farmCompound(f,r){const lay=FARMS[Math.floor(r()*FARMS.length)],u=f.u,v=f.v,D={'+u':u,'-u':[-u[0],-u[1]],'+v':v,'-v':[-v[0],-v[1]]};
  lay.forEach(it=>{const x=f.x+u[0]*it[1]+v[0]*it[2],z=f.z+u[1]*it[1]+v[1]*it[2];let ry=ryFacing(D[it[3]]);const def=Structures.BY[it[0]];if(def.cat!=='bati')ry+=(r()-.5)*0.5;
    if(def.cat==='bati'||canPlace(x,z,ry,def,{cour:1}))placeStruct(it[0],x,z,ry);});}
/* tracé des linéaires : une ligne brisée par limite de parcelle */
function traceLines(test){const groups=new Map();
  for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const q=j*GX+i;if(!test(q))continue;const x=X0+i*CS,z=Z0+j*CS,bc=baseClass(x,z),a=Math.min(bc[1],bc[2]),b=Math.max(bc[1],bc[2]);if(a<0)continue;const key=a*4096+b;let g=groups.get(key);if(!g)groups.set(key,g={a,b,pts:[]});g.pts.push([x,z]);}
  const out=[];groups.forEach(g=>{const A=G.P[g.a],B=G.P[g.b];let nx=B.x-A.x,nz=B.z-A.z;const l=Math.hypot(nx,nz)||1,tx=-nz/l,tz=nx/l,bins=new Map();
    g.pts.forEach(p=>{const s=Math.floor((p[0]*tx+p[1]*tz)/3);let b=bins.get(s);if(!b)bins.set(s,b=[0,0,0]);b[0]+=p[0];b[1]+=p[1];b[2]++;});
    const ks=[...bins.keys()].sort((m,n)=>m-n);let run=[];const flush=()=>{if(run.length>=3)out.push(chaikin(run,1));run=[];};
    ks.forEach((k,n)=>{if(n&&k-ks[n-1]>2)flush();const b=bins.get(k);run.push([b[0]/b[2],b[1]/b[2]]);});flush();});
  return out;}
/* découpe une ligne en tronçons réguliers */
function segsOf(pts,step){const c=cumOf(pts),L=c[c.length-1],n=Math.max(1,Math.round(L/step)),o=[];for(let k=0;k<=n;k++)o.push(polyAt(pts,c,k*L/n).p);return o;}
function genBorders(r){
  const walls=traceLines(q=>CL[q]===C.MUR),W=[];
  walls.forEach(pl=>{const p=segsOf(pl,1.25),n=p.length-1;let gap=Math.floor(14+r()*30),left=0;
    for(let k=0;k<n;k++){if(left>0){left--;const mx=(p[k][0]+p[k+1][0])/2,mz=(p[k][1]+p[k+1][1])/2;for(let dz=-2;dz<=2;dz+=2)for(let dx=-2;dx<=2;dx+=2){const q=cidx(mx+dx,mz+dz);if(q>=0&&CL[q]===C.MUR)CL[q]=G.P[PID[q]].t===C.MUR?C.PRE:(isForest(G.P[PID[q]].t)?C.PRE:G.P[PID[q]].t);}
        if(left===2||left===0)W.push({a:p[k],b:p[k+1],h:0.35+r()*0.2,rub:1});continue;}
      if(--gap<=0&&k<n-4){gap=Math.floor(36+r()*30);left=3;k--;continue;}
      W.push({a:p[k],b:p[k+1],h:0.82+r()*0.22});}});
  G.walls.forEach(s=>{const p=segsOf(s,1.5);for(let k=0;k<p.length-1;k++)W.push({a:p[k],b:p[k+1],h:2.2,farm:1});});
  G.lin={walls:W,hedges:traceLines(q=>CL[q]===C.HAIE),fences:traceLines(q=>FEN[q]&&CL[q]!==C.PIS&&CL[q]!==C.EAU&&CL[q]!==C.BAT&&CL[q]!==C.COUR&&CL[q]!==C.MURH)};
}
/* mobilier isolé, placé selon le terrain */
function genProps(r){
  const far=(x,z,d,df)=>G.structs.every(s=>Math.hypot(s.x-x,s.z-z)>d)&&G.farms.every(f=>Math.hypot(f.x-x,f.z-z)>(df||60));
  const tryP=(n,fn)=>{for(let t=0;t<n;t++)if(fn())return true;return false;};
  const rxz=()=>[(r()-.5)*(MW-70),(r()-.5)*(MD-70)],open=t=>t===C.PRE||t===C.FRI||t===C.BLE||t===C.LAB;
  /* franchissements du ruisseau */
  G.fords.forEach(f=>{const ry=ryAlong(f.t),tr=f.tr;
    if(tr.type===1){const lv=Math.max(hAt(f.p[0]-f.t[0]*6,f.p[1]-f.t[1]*6),hAt(f.p[0]+f.t[0]*6,f.p[1]+f.t[1]*6));
      for(let dz=-8;dz<=8;dz+=CS)for(let dx=-8;dx<=8;dx+=CS){const x=f.p[0]+dx,z=f.p[1]+dz,q=cidx(x,z);if(q<0)continue;const al=Math.abs(dx*f.t[0]+dz*f.t[1]),la=Math.abs(dx*f.t[1]-dz*f.t[0]);if(al<5.5&&la<tr.hw+0.9){Hg[q]=Math.max(Hg[q],lv);TALA[q]=0;DH[q]=0;if(la<tr.hw)CL[q]=C.PIS;}}
      placeStruct('buse',f.p[0],f.p[1],ry,{w:tr.hw*2+0.8,y:lv,noFoot:1});}
    else if(tr.type===2)placeStruct('gue',f.p[0],f.p[1],ry,{L:5,y:f.lvl+0.06,noFoot:1});
    else placeStruct('passerelle',f.p[0],f.p[1],ry,{L:6.5,y:Math.max(hAt(f.p[0]-f.t[0]*3,f.p[1]-f.t[1]*3),hAt(f.p[0]+f.t[0]*3,f.p[1]+f.t[1]*3))+0.3,noFoot:1});});
  /* tas de bois le long des pistes sous bois */
  let nb=0;G.tracks.forEach(tr=>{for(let s=25+r()*60;s<tr.L-25&&nb<10;s+=60+r()*90){const f=polyAt(tr.pts,tr.cum,s),sd=r()<.5?1:-1,x=f.p[0]+f.l[0]*sd*(tr.hw+2.8),z=f.p[1]+f.l[1]*sd*(tr.hw+2.8),t=clAt(x,z);
      if(!(isForest(t)||t===C.BRO))continue;const ry=ryAlong(f.t);if(canPlace(x,z,ry,Structures.BY.tasbois,{maxDh:1.6})&&far(x,z,22)){placeStruct('tasbois',x,z,ry);nb++;}}});
  /* cabanes, miradors de chasse, ruine */
  for(let n=0,m=1+(r()<0.45?1:0);n<m;n++)tryP(400,()=>{const p=rxz(),t=clAt(p[0],p[1]);if(!(t===C.BCL||t===C.BRO||isForest(t))||contactDist(p[0],p[1])<70)return false;const ry=r()*6.28;
    if(!canPlace(p[0],p[1],ry,Structures.BY.cabane,{maxDh:1.8})||!far(p[0],p[1],110,110))return false;placeStruct('cabane',p[0],p[1],ry,{flat:1});return true;});
  for(let n=0,m=1+Math.floor(r()*2.5);n<m;n++)tryP(900,()=>{const p=rxz(),a=r()*6.28,ca=Math.cos(a),sa=Math.sin(a);if(!open(clAt(p[0],p[1]))||!isForest(clAt(p[0]+ca*7,p[1]+sa*7))||!open(clAt(p[0]-ca*12,p[1]-sa*12)))return false;
    const ry=ryFacing([-ca,-sa]);if(!canPlace(p[0],p[1],ry,Structures.BY.affut)||!far(p[0],p[1],90))return false;placeStruct('affut',p[0],p[1],ry);return true;});
  if(r()<0.7)tryP(600,()=>{const p=rxz(),t=clAt(p[0],p[1]),td=samp(TD,p[0],p[1]);if(!(t===C.FRI||t===C.BRO||t===C.BCL||t===C.PRE)||td<9||td>48||contactDist(p[0],p[1])<95)return false;const ry=r()*6.28;
    if(!canPlace(p[0],p[1],ry,Structures.BY.ruine,{maxDh:1.8})||!far(p[0],p[1],140,140))return false;placeStruct('ruine',p[0],p[1],ry,{flat:1});return true;});
  /* carrefour : calvaire et panneau */
  if(G.tracks.length>1){const A=G.tracks[0],B=G.tracks[1];let J=null,bd=1e9;B.pts.forEach(p=>{const d=samp(TD,p[0],p[1]);if(TT[cidx(p[0],p[1])]===1&&d<bd){bd=d;J=p;}});
    if(!J)B.pts.forEach(p=>{let d=1e9;for(let s=0;s<A.L;s+=12){const a=polyAt(A.pts,A.cum,s).p;d=Math.min(d,dist(a,p));}if(d<bd){bd=d;J=p;}});
    if(J&&bd<6){G.junction=J;let done=0;for(let k=0;k<16&&done<2;k++){const a=k*0.39+r(),x=J[0]+Math.cos(a)*6.5,z=J[1]+Math.sin(a)*6.5,id=done?'panneau':'calvaire',ry=ryFacing([J[0]-x,J[1]-z]);
        if(canPlace(x,z,ry,Structures.BY[id])&&far(x,z,5,40)){placeStruct(id,x,z,ry);done++;}}}}
  /* le long de la piste principale : chapelle, poste électrique, épave */
  const along=(id,tr,off,minC,o)=>tryP(120,()=>{const s=30+r()*(tr.L-60),f=polyAt(tr.pts,tr.cum,s),sd=r()<.5?1:-1,x=f.p[0]+f.l[0]*sd*(tr.hw+off),z=f.p[1]+f.l[1]*sd*(tr.hw+off);
    if(contactDist(x,z)<minC)return false;const ry=o&&o.along?ryAlong(f.t)+(r()-.5)*0.5:ryFacing([-f.l[0]*sd,-f.l[1]*sd]);if(!canPlace(x,z,ry,Structures.BY[id],o)||!far(x,z,(o&&o.far)||60,(o&&o.far)||60))return false;placeStruct(id,x,z,ry,o);return true;});
  if(r()<0.35)along('chapelle',G.tracks[0],8,130,{flat:1,maxDh:1.8,far:150});
  if(G.line&&r()<0.5)along('transfo',G.tracks[0],4,80,{maxDh:1.5});
  if(r()<0.4)along('epave',G.tracks[r()<0.5||G.tracks.length<2?0:1],2.6,45,{along:1,maxDh:1.5,far:40});
  /* tas de pierres en limite de parcelle, abreuvoirs près des clôtures, balles en bord de champ */
  for(let n=0,m=3+Math.floor(r()*4);n<m;n++)tryP(300,()=>{const p=rxz(),t=clAt(p[0],p[1]);if(!open(t)||baseClass(p[0],p[1])[3]>3.5)return false;const ry=r()*6.28;if(!canPlace(p[0],p[1],ry,Structures.BY.pierrier)||!far(p[0],p[1],35))return false;placeStruct('pierrier',p[0],p[1],ry);return true;});
  for(let n=0,m=1+Math.floor(r()*3);n<m;n++)tryP(500,()=>{const p=rxz();if(clAt(p[0],p[1])!==C.PRE)return false;let nf=false;for(let a=0;a<6.28;a+=0.8){const q=cidx(p[0]+Math.cos(a)*4,p[1]+Math.sin(a)*4);if(q>=0&&FEN[q])nf=true;}if(!nf)return false;
    const ry=r()*6.28;if(!canPlace(p[0],p[1],ry,Structures.BY.abreuvoir)||!far(p[0],p[1],40))return false;placeStruct('abreuvoir',p[0],p[1],ry);return true;});
  for(let n=0,m=2+Math.floor(r()*3);n<m;n++)tryP(400,()=>{const p=rxz(),t=clAt(p[0],p[1]),td=samp(TD,p[0],p[1]);if(!(t===C.BLE||t===C.PRE)||td<6||td>16||contactDist(p[0],p[1])<55)return false;const id=r()<0.6?'balles':'ballesCarrees',ry=r()*6.28;
    if(!canPlace(p[0],p[1],ry,Structures.BY[id])||!far(p[0],p[1],60))return false;placeStruct(id,p[0],p[1],ry);return true;});
  /* ruches près d'un verger, lavoir au bord du ruisseau */
  if(r()<0.6)tryP(300,()=>{const p=rxz(),t=clAt(p[0],p[1]);if(!(t===C.FRI||t===C.PRE))return false;let ok=false;for(let a=0;a<6.28;a+=0.7){const tt=clAt(p[0]+Math.cos(a)*9,p[1]+Math.sin(a)*9);if(tt===C.VER||isForest(tt))ok=true;}if(!ok)return false;
    const ry=r()*6.28;if(!canPlace(p[0],p[1],ry,Structures.BY.ruches)||!far(p[0],p[1],40,30))return false;placeStruct('ruches',p[0],p[1],ry);return true;});
  if(G.stream&&r()<0.6){const S=G.stream;tryP(200,()=>{const k=4+Math.floor(r()*(S.pts.length-8)),p=S.pts[k],n=S.pts[k+1],tx=n[0]-p[0],tz=n[1]-p[1],l=Math.hypot(tx,tz)||1,sd=r()<.5?1:-1,x=p[0]-tz/l*sd*4.6,z=p[1]+tx/l*sd*4.6;
      if(samp(TD,x,z)>70||contactDist(x,z)<60)return false;const ry=ryFacing([tz/l*sd,-tx/l*sd]);if(!canPlace(x,z,ry,Structures.BY.lavoir,{maxDh:2.4})||!far(x,z,60))return false;placeStruct('lavoir',x,z,ry,{flat:1});return true;});}
  /* poteaux le long de l'accès aux fermes */
  G.poles=[];G.tracks.forEach(tr=>{if(!tr.acc)return;const run=[];for(let s=6;s<tr.L;s+=38){const f=polyAt(tr.pts,tr.cum,s),x=f.p[0]+f.l[0]*(tr.hw+2.4),z=f.p[1]+f.l[1]*(tr.hw+2.4),ry=ryFacing(f.t);
      if(canPlace(x,z,ry,Structures.BY.poteau,{cour:1})){placeStruct('poteau',x,z,ry);run.push([x,z,ry]);}}if(run.length>1)G.poles.push(run);});
  /* portails au bout des clôtures qui touchent une piste */
  G.lin.fences.forEach(pl=>{[[pl[0],pl[1]],[pl[pl.length-1],pl[pl.length-2]]].forEach(e=>{const p=e[0],o=e[1];if(samp(TD,p[0],p[1])>7||r()<0.4)return;const t=[p[0]-o[0],p[1]-o[1]],l=Math.hypot(t[0],t[1])||1,x=p[0]+t[0]/l*2.2,z=p[1]+t[1]/l*2.2;
      if(clAt(x,z)===C.PIS||clAt(x,z)===C.EAU)return;G.structs.push({id:'portail',x,z,ry:ryAlong([t[0]/l,t[1]/l]),o:{}});});});
}

/* =================== micro-relief de la zone de contact =================== */
/* maillage à 50 cm : fossés et talus y sont recalculés avec leur vrai profil, au lieu d'être échantillonnés tous les 2 m */
const TALA=new Float32Array(NC);
function buildFine(){FINE=null;const ct=G.contact,M=G.tracks[0],a=polyAt(M.pts,M.cum,ct.sL-70).p,b=polyAt(M.pts,M.cum,ct.sE+10).p,cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,FS=0.5;
  const hx=Math.min(145,Math.abs(a[0]-b[0])/2+95),hz=Math.min(125,Math.abs(a[1]-b[1])/2+95);
  const x0=Math.max(X0+6,Math.round((cx-hx)/2)*2),x1=Math.min(-X0-6,Math.round((cx+hx)/2)*2),z0=Math.max(Z0+6,Math.round((cz-hz)/2)*2),z1=Math.min(-Z0-6,Math.round((cz+hz)/2)*2);
  const nx=Math.round((x1-x0)/FS)+1,nz=Math.round((z1-z0)/FS)+1,H=new Float32Array(nx*nz),rv=G.river;
  const B=q=>Hg[q]-TALA[q]+DH[q],ci=i=>i<0?0:i>GX-1?GX-1:i,cj=j=>j<0?0:j>GZ-1?GZ-1:j;
  const cub=(p0,p1,p2,p3,t)=>p1+0.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
  const baseAt=(x,z)=>{const fx=(x-X0)/CS,fz=(z-Z0)/CS,i=Math.floor(fx),j=Math.floor(fz),tx=fx-i,tz=fz-j,i0=ci(i-1),i1=ci(i),i2=ci(i+1),i3=ci(i+2);
    const row=jj=>{const r=cj(jj)*GX;return cub(B(r+i0),B(r+i1),B(r+i2),B(r+i3),tx);};return cub(row(j-1),row(j),row(j+1),row(j+2),tz);};
  const talAt=(x,z)=>{const bc=baseClass(x,z),hp=bc[4],bb=bc[3];if(hp<0)return 0;if(rv&&samp(RD,x,z)<rv.hw+4)return 0;
    if(hp<0.3&&bb<3.2)return 1.1*(1-(bb/3.2)*(bb/3.2));if(hp>=0.56&&hp<0.63&&bb<3)return 0.9*(1-(bb/3)*(bb/3));if(hp>=0.63&&hp<0.7&&bb<1.6)return -0.75*(1-(bb/1.6)*(bb/1.6));return 0;};
  /* tronçons de piste présents dans la zone */
  const segs=G.tracks.map(tr=>{const L=[];if(!tr.ditch||tr.creux)return L;for(let k=0;k<tr.pts.length-1;k++){const p=tr.pts[k];if(p[0]>x0-12&&p[0]<x1+12&&p[1]>z0-12&&p[1]<z1+12)L.push(k);}return L;});
  const dTrack=(tr,L,x,z)=>{let best=1e9;for(let n=0;n<L.length;n++){const p=tr.pts[L[n]],q=tr.pts[L[n]+1],dx=q[0]-p[0],dz=q[1]-p[1],l2=dx*dx+dz*dz||1e-6;let t=((x-p[0])*dx+(z-p[1])*dz)/l2;t=t<0?0:t>1?1:t;const ex=p[0]+dx*t-x,ez=p[1]+dz*t-z,d=ex*ex+ez*ez;if(d<best)best=d;}return Math.sqrt(best);};
  for(let j=0;j<nz;j++){const z=z0+j*FS;for(let i=0;i<nx;i++){const x=x0+i*FS,q=cidx(x,z);let h=baseAt(x,z);
      if(CL[q]!==C.EAU){let sa=0,sn=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const qq=cj(((q/GX)|0)+dj)*GX+ci(q%GX+di);sa+=Math.abs(TALA[qq]);sn+=Math.abs(TAL[qq]);}
        if(sn>0.01&&sa>0.01)h+=talAt(x,z)*Math.min(1,sa/sn);
        if(samp(DH,x,z)>0.03){const tr=G.tracks[TKI[q]],L=tr?segs[TKI[q]]:null;if(L&&L.length){const d=dTrack(tr,L,x,z);if(d>tr.hw+0.4&&d<tr.hw+2.2)h-=0.75*Math.sin(Math.PI*(d-tr.hw-0.4)/1.8);}}}
      const w=clamp(Math.min(x-x0,x1-x,z-z0,z1-z)/8,0,1);H[j*nx+i]=lerp(hAt(x,z),h,w*w*(3-2*w));}}
  FINE={x0,x1,z0,z1,nx,nz,FS,H,h(x,z){let fx=(x-x0)/FS,fz=(z-z0)/FS;fx=fx<0?0:fx>nx-1.001?nx-1.001:fx;fz=fz<0?0:fz>nz-1.001?nz-1.001:fz;const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i;return (H[k]*(1-tx)+H[k+1]*tx)*(1-tz)+(H[k+nx]*(1-tx)+H[k+nx+1]*tx)*tz;}};
}

/* positions préparées de l'ennemi, au bout de la zone de contact */
function genEnemyWorks(r){
  const M=G.tracks[0],ct=G.contact,f=polyAt(M.pts,M.cum,ct.sE),front=[-f.t[0],-f.t[1]];
  const ry=ryFacing(front),slots=[[-2,-14],[0,-4],[2,6],[-1,15]],kinds=['emplacement','sacs','emplacement','poste'];
  let placed=0;
  slots.forEach((s,k)=>{if(placed>=3)return;const id=kinds[(k+Math.floor(r()*4))%kinds.length],def=Structures.BY[id];
    for(let t=0;t<14;t++){const ds=s[0]+(r()-.5)*10,lat=s[1]+(r()-.5)*9,p=polyAt(M.pts,M.cum,ct.sE+ds),x=p.p[0]+p.l[0]*lat,z=p.p[1]+p.l[1]*lat;
      const c=clAt(x,z);if(c===C.EAU||c===C.PIS||c===C.BAT||c===C.MURH||c===C.RON||c===C.MAR)continue;
      if(!canPlace(x,z,ry,def,{maxDh:1.3}))continue;
      placeStruct(id,x,z,ry+(r()-.5)*0.5);placed++;break;}});
  if(placed&&r()<0.5){const lat=(r()-.5)*26,p=polyAt(M.pts,M.cum,ct.sE-14-r()*8),x=p.p[0]+p.l[0]*lat,z=p.p[1]+p.l[1]*lat;
    if(canPlace(x,z,ry,Structures.BY.barbeles,{maxDh:1.6})&&clAt(x,z)!==C.PIS)placeStruct('barbeles',x,z,ryAlong(f.t));}
  G.works=placed;
}
/* engins posés sur le terrain : emprise tactique puis instanciation à la construction du monde */
function markVeh(x,z,ry,L,W,h){const a=axesOf(ry);rectCells(x,z,a.ex,a.ez,L/2,W/2,q=>{if(CL[q]===C.EAU)return;SPR[q]=Math.max(SPR[q],h);SBL[q]=1;SOP[q]=Math.max(SOP[q],2.5);SVH[q]=Math.max(SVH[q],h+0.4);if(!SID[q])SID[q]=255;});}
function genVehicles(r){
  G.vehicles=[];
  const M=G.tracks[0],ct=G.contact;
  /* pick-up ennemi, posé en arrière de la position, le long de la piste */
  const lp=polyAt(M.pts,M.cum,ct.sL).p;let best=null;
  for(let t=0;t<220;t++){const ds=16+r()*44,lat=(r()<0.5?1:-1)*(2.5+r()*9),f=polyAt(M.pts,M.cum,ct.sE+ds),x=f.p[0]+f.l[0]*lat,z=f.p[1]+f.l[1]*lat;
    if(!inMap(x,z,22))continue;const c=clAt(x,z);if(c===C.EAU||c===C.BAT||c===C.MURH||c===C.MAR||c===C.RON||isForest(c))continue;
    let mn=1e9,mx=-1e9;for(let dz=-3;dz<=3;dz+=1.5)for(let dx=-3;dx<=3;dx+=1.5){const h=hAt(x+dx,z+dz);mn=Math.min(mn,h);mx=Math.max(mx,h);}if(mx-mn>2.2)continue;
    if(G.structs.some(s=>Math.hypot(s.x-x,s.z-z)<9))continue;
    /* on préfère un engin visible depuis l'axe d'arrivée et proche de la position */
    const seen=losT(lp[0],lp[1],1.6,x,z,1.4)?1:0,sc=seen*100-ds-Math.abs(lat)*0.5-(mx-mn)*6;
    if(!best||sc>best.sc){best={x,z,ry:ryAlong(f.t)+(r()-.5)*0.6,sc,seen};if(seen&&ds<34)break;}}
  if(best){G.vehicles.push({id:'pickup',x:best.x,z:best.z,ry:best.ry,side:'enemy',seen:best.seen});markVeh(best.x,best.z,best.ry,5.2,2.4,1.1);}
  /* véhicule civil dans une cour de ferme */
  if(G.farms.length&&r()<0.85){const fm=G.farms[Math.floor(r()*G.farms.length)],id=r()<0.5?'berline':'van',tint=Math.floor(r()*6);
    for(let t=0;t<30;t++){const a=(r()-.5)*26,b=(r()-.5)*26,x=fm.x+fm.u[0]*a+fm.v[0]*b,z=fm.z+fm.u[1]*a+fm.v[1]*b;
      if(clAt(x,z)!==C.COUR)continue;if(G.structs.some(s=>Math.hypot(s.x-x,s.z-z)<8))continue;
      const ry=ryFacing(fm.u)+(r()-.5)*0.7;G.vehicles.push({id,x,z,ry,tint});markVeh(x,z,ry,4.4,2,1);break;}}
}

function generate(seed){
  const R=mulberry32(seed*2654435761>>>0||1);const s=(seed*7919)%1000003;
  G={seed,sW:s+11,sF:s+12,sH:s+13,sM:s+14,sR:s+15,sK:s+16,sN:s+17,structs:[],fords:[]};G.R2=mulberry32((seed*40503+977)>>>0||7);
  SPR.fill(0);SBL.fill(0);SOP.fill(0);SVH.fill(0);SID.fill(0);SCO.fill(0);
  seedTable(R);genHeights(R,s);
  G.river=genRiver(R,s+500);
  G.stream=genStream(R,s+600,G.river);
  calcSlope();
  genParcels(R,s+700);
  G.line=R()<0.7?{p:[(R()-.5)*500,(R()-.5)*300],d:(a=>[Math.cos(a),Math.sin(a)])(R()*Math.PI)}:null;
  classify();
  genTracks(R);
  applyTrackClass();finalizeGrids();
  pickContact(R);
  genFarms(R);
  applyTrackClass();genLogs(R);
  genBorders(G.R2);genProps(G.R2);genEnemyWorks(G.R2);genVehicles(G.R2);
  G.bridges.forEach(b=>{const dx=b.b[0]-b.a[0],dz=b.b[1]-b.a[1],l=Math.hypot(dx,dz)||1;G.structs.push({id:'pont',x:(b.a[0]+b.b[0])/2,z:(b.a[1]+b.b[1])/2,ry:ryAlong([dx/l,dz/l]),o:{L:l+4,w:b.w,y:b.y}});});
  calcSlope();finalizeGrids();
  let hmin=1e9,hmax=-1e9,fc=0;for(let q=0;q<NC;q++){if(Hg[q]<hmin)hmin=Hg[q];if(Hg[q]>hmax)hmax=Hg[q];if(isForest(CL[q]))fc++;}
  G.hmin=hmin;G.hmax=hmax;G.forestPct=Math.round(fc/NC*100);
  G.R=R;buildFine();
}

/* =================== scène 3D =================== */
const canvas=$('view');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(e){fail("La 3D (WebGL) n'est pas disponible sur cet appareil.");throw new Error("webgl");}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;let SHF=0;
const SKY=new THREE.Color('#b9c6cf');
const scene=new THREE.Scene();scene.background=SKY;scene.fog=new THREE.Fog(SKY,700,2600);
const camera=new THREE.PerspectiveCamera(40,1,0.5,8000);
const hemi=new THREE.HemisphereLight(0xe6edf2,0x5a5747,0.82);scene.add(hemi);
const SUN=new THREE.Vector3(-0.52,0.7,-0.44).normalize();
const sun=new THREE.DirectionalLight(0xfff3dd,0.7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.08;scene.add(sun);scene.add(sun.target);
let SHR=0;
/* le cadre des ombres suit la zone regardée */
function aimSun(tx,ty,tz,r){const s=Math.round(tx/4)*4,u=Math.round(tz/4)*4;sun.target.position.set(s,ty,u);sun.position.set(s+SUN.x*500,ty+SUN.y*500,u+SUN.z*500);
  if(Math.abs(r-SHR)>SHR*0.12){SHR=r;Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:50,far:1100});sun.shadow.camera.updateProjectionMatrix();}}
let world=null;
let FINE=null;
const Y=(x,z)=>(FINE&&x>FINE.x0&&x<FINE.x1&&z>FINE.z0&&z<FINE.z1?FINE.h(x,z):hAt(x,z))-G.hmin;

const visData=new Uint8Array(GX4*GZ4*4);
const visTex=new THREE.DataTexture(visData,GX4,GZ4,THREE.RGBAFormat);visTex.magFilter=THREE.LinearFilter;visTex.minFilter=THREE.LinearFilter;visTex.needsUpdate=true;
const tUni={uMap:{value:null},uMapC:{value:null},uCls:{value:null},uVis:{value:visTex},uVisOn:{value:0},uCont:{value:1},uBase:{value:0},uSun:{value:SUN},
  uAmb:{value:new THREE.Vector3(0.56,0.58,0.61)},uSunCol:{value:new THREE.Vector3(0.62,0.58,0.5)},uFog:{value:SKY},uNear:{value:700},uFar:{value:2600},uSnow:{value:0},uMode:{value:0},
  uFine:{value:new THREE.Vector4(1e9,1e9,1e9,1e9)}};
const TVS=`#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW;varying vec3 vN;
void main(){vN=normal;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vW=(modelMatrix*vec4(position,1.0)).xyz;}`;
const TFS=`uniform sampler2D uMap;uniform sampler2D uMapC;uniform sampler2D uCls;uniform sampler2D uVis;
uniform float uVisOn;uniform float uCont;uniform float uBase;uniform float uNear;uniform float uFar;uniform float uSnow;uniform float uMode;uniform float uIsFine;
uniform vec3 uSun;uniform vec3 uAmb;uniform vec3 uSunCol;uniform vec3 uFog;uniform vec4 uFine;
varying vec3 vW;varying vec3 vN;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float iso(float v,float k){float f=abs(fract(v-0.5)-0.5);float w=fwidth(v);return (1.0-smoothstep(0.0,w*k,f))*(1.0-smoothstep(0.12,0.35,w));}
bool is(float c,float v){return abs(c-v)<0.5;}
void main(){
  if(uIsFine<0.5&&vW.x>uFine.x&&vW.x<uFine.z&&vW.z>uFine.y&&vW.z<uFine.w)discard;
  vec2 uv=vec2((vW.x+${MW/2}.0)/${MW}.0,(vW.z+${MD/2}.0)/${MD}.0);
  vec3 N=normalize(vN);float d=max(dot(N,uSun),0.0);float hh=vW.y+uBase;float dist=length(vW-cameraPosition);
  float vis=texture2D(uVis,uv).a;vec3 c;
  if(uMode>0.5){
    c=texture2D(uMapC,uv).rgb;c*=0.84+0.3*clamp(dot(N,normalize(vec3(-0.62,0.5,-0.6)))*1.7-0.55,0.0,1.0);
    c=mix(c,vec3(0.56,0.37,0.2),iso(hh/5.0,1.0)*0.5*uCont);c=mix(c,vec3(0.5,0.3,0.15),iso(hh/25.0,1.7)*0.85*uCont);
    float gw=(fwidth(vW.x)+fwidth(vW.z))*0.5;float gd=min(abs(fract(vW.x/100.0+0.5)-0.5),abs(fract(vW.z/100.0+0.5)-0.5))*100.0;
    c=mix(c,vec3(0.16,0.28,0.5),(1.0-smoothstep(gw*0.6,gw*1.5,gd))*0.5);
    c=mix(c,vec3(0.86,0.2,0.14),vis*0.36*uVisOn);gl_FragColor=vec4(c,1.0);return;}
  c=texture2D(uMap,uv).rgb;
  vec2 jp=vW.xz+(vec2(vnz(vW.xz*0.8),vnz(vW.xz*0.8+17.3))-0.5)*2.4;
  vec4 k=texture2D(uCls,vec2((jp.x+${MW/2+1}.0)/${MW+2}.0,(jp.y+${MD/2+1}.0)/${MD+2}.0));
  float cls=floor(k.r*255.0/12.0+0.5);float ang=k.g*3.14159265;
  float fade=1.0-smoothstep(70.0,340.0,dist);
  float n1=vnz(vW.xz*2.3),n2=vnz(vW.xz*7.1),n3=vnz(vW.xz*0.42);float m=0.9+0.2*n1;
  if(is(cls,0.0)||is(cls,4.0)||is(cls,14.0)||is(cls,9.0)){m=0.82+0.24*n1+0.16*n2;c=mix(c,c*vec3(1.08,1.03,0.86),n3*0.55*fade);}
  else if(is(cls,1.0)||is(cls,2.0)||is(cls,3.0)){vec2 dr=vec2(cos(ang),sin(ang));float per=is(cls,1.0)?0.4:0.78;float u=dot(vW.xz,dr)/per;float w=fwidth(u);
    float row=mix(0.5,0.5+0.5*sin(u*6.2832),1.0-smoothstep(0.2,0.65,w));float amp=is(cls,1.0)?0.2:(is(cls,2.0)?0.36:0.32);m=(1.0-amp*row)*(0.9+0.2*n1);}
  else if((cls>4.5&&cls<8.5)||is(cls,18.0)||is(cls,19.0)||is(cls,16.0)){m=0.76+0.32*n1+0.2*n2;}
  else if(is(cls,11.0)||is(cls,13.0)){m=0.88+0.14*n2+0.14*h21(floor(vW.xz*8.0));}
  else if(is(cls,15.0)){m=0.78+0.3*n1+0.18*n2;}
  c*=mix(1.0,m,fade);
  c*=1.0-0.22*step(0.3,k.a)*fade;
  float cov=is(cls,10.0)?0.0:(is(cls,11.0)?0.6:((cls>4.5&&cls<6.5)?0.82:1.0));
  float sn=uSnow*cov*smoothstep(0.45,0.8,N.y)*(0.82+0.18*vnz(vW.xz*0.07));
  c=mix(c,vec3(0.91,0.93,0.96)*(0.93+0.07*n1),sn);
  c*=uAmb+uSunCol*d*getShadowMask();
  c=mix(c,vec3(0.12,0.11,0.09),iso(hh/5.0,1.0)*0.10*uCont);c=mix(c,vec3(0.12,0.11,0.09),iso(hh/25.0,1.5)*0.28*uCont);
  c=mix(c,vec3(0.86,0.2,0.14),vis*0.32*uVisOn);
  c=mix(c,uFog,smoothstep(uNear,uFar,dist));gl_FragColor=vec4(c,1.0);}`;
function terrainMat(isFine){return new THREE.ShaderMaterial({extensions:{derivatives:true},lights:true,uniforms:Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights),tUni,{uIsFine:{value:isFine}}),vertexShader:TVS,fragmentShader:TFS});}
const TMATS=[terrainMat(0),terrainMat(1)];
/* neige sur les volumes : blanchit les faces tournées vers le haut */
const SNOWU={value:0};
function snowy(mat,amt){mat.onBeforeCompile=sh=>{sh.uniforms.uSnowAmt=SNOWU;
    sh.vertexShader='varying float vSnowK;\n'+sh.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvSnowK=clamp(inverseTransformDirection(transformedNormal,viewMatrix).y,0.0,1.0);');
    sh.fragmentShader='uniform float uSnowAmt;varying float vSnowK;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.93,0.95,0.97),uSnowAmt*smoothstep(0.2,0.75,vSnowK)*'+(amt||0.9).toFixed(2)+');');};
  mat.customProgramCacheKey=()=>'snow'+(amt||0.9);return mat;}
/* ambiances */
const AMB={jour:{sky:'#b9c6cf',fogN:700,fogF:2600,hemi:[0xe6edf2,0x5a5747,0.82],sun:[0xfff3dd,0.7],amb:[0.56,0.58,0.61],sc:[0.62,0.58,0.5],snow:0},
  neige:{sky:'#d5dade',fogN:300,fogF:1500,hemi:[0xf2f5f7,0x9a9ea2,0.98],sun:[0xffffff,0.3],amb:[0.76,0.78,0.81],sc:[0.28,0.28,0.29],snow:1},
  nuit:{sky:'#0d1219',fogN:450,fogF:1900,hemi:[0x5d6f8c,0x10141a,0.3],sun:[0x9fb4d8,0.2],amb:[0.13,0.16,0.22],sc:[0.15,0.18,0.25],snow:0}};
let AMBK='jour';
function applyFog(){const a=AMB[AMBK],map=typeof VIEW!=='undefined'&&VIEW==='carte';scene.fog.near=map?1e5:a.fogN;scene.fog.far=map?1e6:a.fogF;}
function setAmb(k){AMBK=k;const a=AMB[k];SKY.set(a.sky);applyFog();hemi.color.setHex(a.hemi[0]);hemi.groundColor.setHex(a.hemi[1]);hemi.intensity=a.hemi[2];sun.color.setHex(a.sun[0]);sun.intensity=a.sun[1];
  tUni.uAmb.value.set(a.amb[0],a.amb[1],a.amb[2]);tUni.uSunCol.value.set(a.sc[0],a.sc[1],a.sc[2]);tUni.uSnow.value=a.snow;tUni.uNear.value=a.fogN;tUni.uFar.value=a.fogF;SNOWU.value=a.snow;
  try{$('stage').dataset.amb=k;}catch(e){}if(typeof applyVisibility==='function')applyVisibility();}

function prismGeo(){const g=new THREE.BufferGeometry();const v=[
  -.5,0,-.5, .5,0,-.5, .5,1,0,  -.5,0,-.5, .5,1,0, -.5,1,0,
  .5,0,.5, -.5,0,.5, -.5,1,0,  .5,0,.5, -.5,1,0, .5,1,0,
  -.5,0,.5, -.5,0,-.5, -.5,1,0,  .5,0,-.5, .5,0,.5, .5,1,0];
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;}
function ribbon(pts,hw,yf,mat){const n=pts.length,pos=new Float32Array(n*6),ix=[];
  for(let k=0;k<n;k++){const a=pts[Math.max(0,k-1)],b=pts[Math.min(n-1,k+1)],tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1,nx=tz/l,nz=-tx/l,y=yf(k);
    pos.set([pts[k][0]+nx*hw,y,pts[k][1]+nz*hw,pts[k][0]-nx*hw,y,pts[k][1]-nz*hw],k*6);if(k<n-1){const a2=2*k;ix.push(a2,a2+2,a2+1,a2+1,a2+2,a2+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return new THREE.Mesh(g,mat);}

const VEG={meshes:[],frac:1};
function buildWorld(){
  if(world){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&TMATS.indexOf(o.material)<0)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map&&m.map!==visTex)m.map.dispose();m.dispose();});});}
  if(tUni.uMap.value)tUni.uMap.value.dispose();if(tUni.uCls.value)tUni.uCls.value.dispose();if(tUni.uMapC.value){tUni.uMapC.value.dispose();tUni.uMapC.value=null;}
  world=new THREE.Group();scene.add(world);const R=G.R;
  /* terrain */
  const tg=new THREE.PlaneGeometry(MW,MD,GX-1,GZ-1);tg.rotateX(-Math.PI/2);const tp=tg.attributes.position;
  for(let q=0;q<NC;q++)tp.setY(q,Hg[q]-G.hmin);tg.computeVertexNormals();
  const tex=new THREE.DataTexture(buildTexture(),TXW,TXH,THREE.RGBAFormat);tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
  try{tex.anisotropy=renderer.capabilities.getMaxAnisotropy();}catch(e){}tex.needsUpdate=true;
  tUni.uMap.value=tex;tUni.uBase.value=G.hmin;{const tm=new THREE.Mesh(tg,TMATS[0]);tm.receiveShadow=true;tm.userData.keepMap=true;world.add(tm);}
  if(FINE){const F=FINE,fg=new THREE.PlaneGeometry(F.x1-F.x0,F.z1-F.z0,F.nx-1,F.nz-1);fg.rotateX(-Math.PI/2);fg.translate((F.x0+F.x1)/2,0,(F.z0+F.z1)/2);const fp=fg.attributes.position;for(let k=0;k<F.H.length;k++)fp.setY(k,F.H[k]-G.hmin);fg.computeVertexNormals();
    const fm=new THREE.Mesh(fg,TMATS[1]);fm.receiveShadow=true;fm.userData.keepMap=true;world.add(fm);tUni.uFine.value.set(F.x0+0.02,F.z0+0.02,F.x1-0.02,F.z1-0.02);}else tUni.uFine.value.set(1e9,1e9,1e9,1e9);
  {const cd=new Uint8Array(NC*4);for(let q=0;q<NC;q++){cd[q*4]=CL[q]*12;cd[q*4+1]=Math.round((G.P[PID[q]].ang%Math.PI)/Math.PI*255);cd[q*4+2]=clamp(128+TAL[q]*80,0,255);cd[q*4+3]=DIT[q]?(DIT[q]===2?255:160):0;}
    const ct=new THREE.DataTexture(cd,GX,GZ,THREE.RGBAFormat);ct.magFilter=THREE.NearestFilter;ct.minFilter=THREE.NearestFilter;ct.generateMipmaps=false;ct.needsUpdate=true;tUni.uCls.value=ct;}
  /* eau */
  const wMat=new THREE.MeshPhongMaterial({color:0x55707a,specular:0x3a4a55,shininess:70,transparent:true,opacity:0.92});
  if(G.river){const rv=G.river;world.add(ribbon(rv.pts,rv.hw+0.6,k=>rv.lvl[k]-G.hmin,wMat));}
  if(G.stream){const st=G.stream;world.add(ribbon(st.pts,st.hw+0.3,k=>st.lvl[k]-G.hmin+0.05,wMat));
    if(st.pond){const m=new THREE.Mesh(new THREE.CircleGeometry(st.pond.r+1.5,40),wMat);m.rotation.x=-Math.PI/2;m.position.set(st.pond.x,st.pond.lvl-G.hmin,st.pond.z);world.add(m);}}
  const R2=mulberry32((G.seed*9176+31)>>>0||3);
  const LM=(hex,sn,o)=>{const mt=new THREE.MeshLambertMaterial(Object.assign({color:hex},o||{}));return sn===0?mt:snowy(mt,sn||0.9);};
  const m=new THREE.Matrix4(),qu=new THREE.Quaternion(),eu=new THREE.Euler(),v3=new THREE.Vector3(),sc=new THREE.Vector3(),col=new THREE.Color();
  const inst=(geo,mat,n,o)=>{const im=new THREE.InstancedMesh(geo,mat,Math.max(1,n));im.count=n;im.castShadow=!(o&&o.noCast);im.receiveShadow=!!(o&&o.recv);world.add(im);return im;};
  const mergeG=list=>{const L=list.map(g=>g.index?g.toNonIndexed():g);let n=0;L.forEach(g=>{n+=g.attributes.position.array.length;});const P=new Float32Array(n),N=new Float32Array(n);let o=0;
    L.forEach(g=>{P.set(g.attributes.position.array,o);N.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g;};
  /* structures du répertoire */
  {const B=new Structures.Builder();G.structs.forEach((s,k)=>{const def=Structures.BY[s.id];let y;if(s.o&&s.o.y!=null)y=s.o.y-G.hmin;else{const a=axesOf(s.ry),hx=def.size[0]/2,hz=def.size[1]/2;y=1e9;
        [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].forEach(c=>{y=Math.min(y,Y(s.x+a.ex[0]*hx*c[0]+a.ez[0]*hz*c[1],s.z+a.ex[1]*hx*c[0]+a.ez[1]*hz*c[1]));});y+=def.cat==='bati'?0.12:0.02;}
      B.M.makeRotationY(s.ry).setPosition(s.x,y,s.z);def.build(B,Structures.rng(G.seed*131+k*17+5),s.o);});
    const NOSN={eau:1,vitre:1,sombre:1,fil:1,pneu:1},ROOF={tuile:1,ardoise:1,tole:1,tole2:1,bache:1,paille:1};
    Structures.meshes(B,{mat:k=>LM(Structures.PAL[k],NOSN[k]?0:(ROOF[k]?0.95:0.7))}).forEach(me=>world.add(me));}
  /* murets de pierre sèche et murs de ferme : continus, sommet irrégulier */
  {const W=G.lin.walls,n=W.length;if(n){const im=inst(new THREE.BoxGeometry(1,1,1).translate(0,0.5,0),LM(0xffffff,0.8),n*2,{recv:1});let c=0;
    W.forEach(w=>{const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],L=Math.hypot(dx,dz),ya=Y(w.a[0],w.a[1]),yb=Y(w.b[0],w.b[1]);eu.set(0,Math.atan2(-dz,dx),Math.atan2(yb-ya,L),'YXZ');qu.setFromEuler(eu);
      const th=w.farm?0.45:0.52+R2()*0.14,mx=(w.a[0]+w.b[0])/2,mz=(w.a[1]+w.b[1])/2,my=(ya+yb)/2;
      m.compose(v3.set(mx,my-0.3,mz),qu,sc.set(L+0.14,w.h+0.3,th));im.setMatrixAt(c,m);if(w.farm)col.setRGB(0.68,0.65,0.58);else{const g=0.5+R2()*0.13;col.setRGB(g*1.02,g,g*0.93);}im.setColorAt(c++,col);
      if(w.farm||(!w.rub&&R2()<0.55)){m.compose(v3.set(mx,my+w.h-0.02,mz),qu,sc.set(w.farm?L+0.16:L*(0.45+R2()*0.4),w.farm?0.12:0.13+R2()*0.1,w.farm?0.62:th*0.8));im.setMatrixAt(c,m);
        if(w.farm)col.setRGB(0.52,0.31,0.24);else{const g=0.44+R2()*0.14;col.setRGB(g,g*0.98,g*0.92);}im.setColorAt(c++,col);}});
    im.count=c;im.instanceColor.needsUpdate=true;}}
  /* clôtures : piquets et trois fils */
  {const posts=[],wires=[];G.lin.fences.forEach(pl=>{const p=segsOf(pl,3);p.forEach((q,k)=>{posts.push(q);if(k)wires.push([p[k-1],q]);});});
    if(posts.length){const pm=inst(new THREE.CylinderGeometry(0.05,0.06,1.3,5).translate(0,0.6,0),LM(0x6e6252,0.6),posts.length);posts.forEach((p,k)=>{m.makeRotationY(R2()*3).setPosition(p[0],Y(p[0],p[1]),p[1]);pm.setMatrixAt(k,m);});
      const wm=inst(new THREE.BoxGeometry(1,0.022,0.022),LM(0x9a9ea1,0),Math.max(1,wires.length*3),{noCast:1});let c=0;
      wires.forEach(w=>{const dx=w[1][0]-w[0][0],dz=w[1][1]-w[0][1],L=Math.hypot(dx,dz),ya=Y(w[0][0],w[0][1]),yb=Y(w[1][0],w[1][1]);eu.set(0,Math.atan2(-dz,dx),Math.atan2(yb-ya,L),'YXZ');qu.setFromEuler(eu);
        [0.45,0.8,1.15].forEach(h=>{m.compose(v3.set((w[0][0]+w[1][0])/2,(ya+yb)/2+h,(w[0][1]+w[1][1])/2),qu,sc.set(Math.hypot(L,yb-ya),1,1));wm.setMatrixAt(c++,m);});});wm.count=c;}}
  /* fils entre les poteaux */
  if(G.poles&&G.poles.length){const seg=[];G.poles.forEach(run=>{for(let k=0;k<run.length-1;k++){const a=run[k],b=run[k+1];[-0.8,0,0.8].forEach(o=>{const A=[a[0]+Math.cos(a[2])*o,Y(a[0],a[1])+7.7,a[1]-Math.sin(a[2])*o],Bp=[b[0]+Math.cos(b[2])*o,Y(b[0],b[1])+7.7,b[1]-Math.sin(b[2])*o];
        let prev=null;for(let s=0;s<=8;s++){const t=s/8,p=[lerp(A[0],Bp[0],t),lerp(A[1],Bp[1],t)-1.1*Math.sin(Math.PI*t),lerp(A[2],Bp[2],t)];if(prev)seg.push(prev,p);prev=p;}});}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(seg.flat(),3));world.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x4a4e52})));}
  /* troncs couchés et souches */
  if(G.logs.length){const lm=inst(new THREE.CylinderGeometry(1,1,1,7).rotateZ(Math.PI/2),LM(0x6b5d4c,0.7),G.logs.length,{recv:1});
    G.logs.forEach((l,k)=>{eu.set(0,-l[2],0.03,'XYZ');qu.setFromEuler(eu);m.compose(v3.set(l[0],Y(l[0],l[1])+l[4]*0.7,l[1]),qu,sc.set(l[3],l[4],l[4]));lm.setMatrixAt(k,m);});}
  if(G.stumps.length){const sm=inst(new THREE.CylinderGeometry(1,1.15,1,7).translate(0,0.5,0),LM(0x6b5d4c,0.9),G.stumps.length);
    G.stumps.forEach((st,k)=>{m.makeScale(st[2],st[3],st[2]);m.setPosition(st[0],Y(st[0],st[1])-0.05,st[1]);sm.setMatrixAt(k,m);});}
  /* végétation */
  const con=[],dec=[],bus=[],ree=[],rocks=[],bales=[],hed=[];
  const jit=(a)=>(R()-.5)*a;
  for(let z=Z0+2;z<-Z0-2;z+=4.2)for(let x=X0+2;x<-X0-2;x+=4.2){const px=x+jit(3.6),pz=z+jit(3.6),t=clAt(px,pz),r=R();
    if(t===C.FC){if(r<0.8)con.push([px,pz,16+R()*10,2.4+R()*1.3]);else if(r<0.86)dec.push([px,pz,13+R()*6,3.2+R()*1.5]);}
    else if(t===C.FF){if(r<0.66)dec.push([px,pz,12+R()*8,3.2+R()*1.8]);else if(r<0.78)con.push([px,pz,15+R()*8,2.3+R()*1.2]);else if(r<0.88)bus.push([px,pz,1.4+R()*1.2]);}
    else if(t===C.BCL){if(r<0.14)dec.push([px,pz,10+R()*7,3+R()*1.6]);else if(r<0.24)con.push([px,pz,12+R()*8,2.2+R()*1]);else if(r<0.5)bus.push([px,pz,1.2+R()*1.2]);}
    else if(t===C.BRO){if(r<0.55)bus.push([px,pz,1+R()*1.3]);else if(r<0.6)dec.push([px,pz,6+R()*5,2.2+R()]);}
    else if(t===C.RIPI){if(r<0.6)dec.push([px,pz,10+R()*7,3+R()*1.5]);else if(r<0.8)bus.push([px,pz,1.2+R()]);}
    else if(t===C.PRE||t===C.FRI){if(r<0.0035)dec.push([px,pz,12+R()*6,4+R()*1.5]);else if(t===C.FRI&&r<0.09)bus.push([px,pz,0.8+R()]);}
    else if(t===C.RON){bus.push([px,pz,1.3+R()*0.6,1]);bus.push([px+2,pz+1.5,1.2+R()*0.6,1]);if(r<0.6)bus.push([px-1.5,pz+2,1.1+R()*0.5,1]);}
    else if(t===C.MAR){if(r<0.5)ree.push([px,pz]);if(R()<0.4)ree.push([px+1.8,pz+1.2]);}
    else if(t===C.ROC){if(r<0.5)rocks.push([px,pz,0.8+R()*1.9]);}
    if((t===C.PRE||t===C.FRI||t===C.BRO)&&samp(SL,px,pz)>0.25&&R()<0.03)rocks.push([px,pz,0.5+R()*1.2]);}
  /* haies : volume continu le long de la limite, avec quelques arbres */
  G.lin.hedges.forEach(pl=>{const p=segsOf(pl,1.3);let nt=4+Math.floor(R2()*10);p.forEach(q=>{const c=clAt(q[0],q[1]);if(c===C.PIS||c===C.EAU||c===C.BAT||c===C.COUR)return;hed.push([q[0]+(R2()-.5)*0.7,q[1]+(R2()-.5)*0.7,1.0+R2()*0.45]);
      if(--nt<=0){nt=7+Math.floor(R2()*16);dec.push([q[0],q[1],8+R2()*7,2.6+R2()*1.4]);}});});
  G.orchards.forEach(o=>o.forEach(p=>dec.push([p[0]+jit(0.8),p[1]+jit(0.8),4.2+R()*1.2,2+R()*0.6,9])));
  const balePar=G.P.map((p,k)=>k).filter(k=>(G.P[k].t===C.BLE||G.P[k].t===C.PRE)&&contactDist(clamp(G.P[k].x,X0,-X0),clamp(G.P[k].z,Z0,-Z0))>180);
  for(let b=0;b<2&&balePar.length;b++){const id=balePar[Math.floor(R()*balePar.length)],p=G.P[id];
    for(let k=0;k<40&&bales.length<(b+1)*18;k++){const x=p.x+jit(90),z=p.z+jit(90);if(!inMap(x,z,5))continue;const q=cidx(x,z);if(q<0||PID[q]!==id||CL[q]!==p.t||SID[q])continue;bales.push([x,z,R()*Math.PI]);}}
  const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=Math.floor(R()*(k+1));const t=a[k];a[k]=a[j];a[j]=t;}return a;};
  [con,dec,bus].forEach(shuffle);
  /* essences : la silhouette varie, pas seulement la taille */
  const spruce=[],pine=[],round=[],tall=[],birch=[],dead=[];
  con.forEach(t=>{(R2()<0.24?pine:spruce).push(t);});
  dec.forEach(t=>{const r=R2();if(t[4]===9)round.push(t);else if(r<0.03)dead.push(t);else if(r<0.17)birch.push(t);else if(r<0.36)tall.push(t);else round.push(t);});
  const ico=(r,d,x,y,z)=>new THREE.IcosahedronGeometry(r,d).translate(x||0,y||0,z||0);
  const lumpG=mergeG([ico(1,0).rotateY(0.4),ico(0.6,0,0.58,0.18,0.25),ico(0.58,0,-0.5,0.26,-0.32),ico(0.56,0,0.05,0.6,-0.08)]);
  const spruceG=mergeG([new THREE.ConeGeometry(1,0.5,6).translate(0,0.25,0),new THREE.ConeGeometry(0.76,0.45,6,1,true).translate(0,0.5,0),new THREE.ConeGeometry(0.5,0.42,6,1,true).translate(0,0.77,0)]);
  const deadG=mergeG([new THREE.CylinderGeometry(0.1,0.26,1,5).translate(0,0.5,0),new THREE.CylinderGeometry(0.03,0.08,0.45,4).translate(0,0.22,0).rotateZ(-0.9).translate(0.02,0.6,0),new THREE.CylinderGeometry(0.03,0.07,0.4,4).translate(0,0.2,0).rotateZ(1.0).translate(-0.02,0.74,0),new THREE.CylinderGeometry(0.02,0.06,0.3,4).translate(0,0.15,0).rotateX(0.9).translate(0,0.5,0.02)]);
  const bushG=mergeG([ico(1,0),ico(0.7,0,0.6,0.05,-0.25)]);
  const trunkG=new THREE.CylinderGeometry(0.16,0.26,1,5,1,true).translate(0,0.5,0),trunkM=LM(0x5a4a3a,0.5),leafM=LM(0xffffff,0.85);
  VEG.meshes=[];const reg=(im,n)=>{VEG.meshes.push([im,n]);return im;};
  const forest=(list,crownG,place,color,trunkMat,tw)=>{if(!list.length)return;const cM=reg(inst(crownG,leafM,list.length),list.length),tM=reg(inst(trunkG,trunkMat||trunkM,list.length,{noCast:1}),list.length);
    list.forEach((t,k)=>{const y=Y(t[0],t[1]),p=place(t);m.makeRotationY(R2()*6.28);m.scale(sc.set(p[0],p[1],p[0]));m.setPosition(t[0],y+p[2],t[1]);cM.setMatrixAt(k,m);m.makeScale(tw||1,p[3],tw||1);m.setPosition(t[0],y-0.3,t[1]);tM.setMatrixAt(k,m);color(col);cM.setColorAt(k,col);});cM.instanceColor.needsUpdate=true;};
  forest(spruce,spruceG,t=>[t[3],t[2]*0.84,t[2]*0.17,t[2]*0.3],c=>c.setRGB(0.18+R2()*0.05,0.25+R2()*0.06,0.2+R2()*0.04));
  forest(pine,lumpG,t=>[t[3]*0.95,t[3]*0.62,t[2]*0.84,t[2]*0.8],c=>c.setRGB(0.2+R2()*0.05,0.29+R2()*0.06,0.22+R2()*0.04),LM(0x76533f,0.5),0.8);
  forest(round,lumpG,t=>[t[3],t[3]*1.08,t[2]-t[3]*1.0,t[2]-t[3]*1.2],c=>c.setRGB(0.26+R2()*0.09,0.33+R2()*0.09,0.19+R2()*0.05));
  forest(tall,lumpG,t=>[t[3]*0.66,t[3]*1.55,t[2]-t[3]*1.3,t[2]-t[3]*2.0],c=>c.setRGB(0.25+R2()*0.07,0.35+R2()*0.08,0.2+R2()*0.05));
  forest(birch,lumpG,t=>[t[3]*0.62,t[3]*1.15,t[2]-t[3]*1.0,t[2]-t[3]*1.5],c=>c.setRGB(0.38+R2()*0.08,0.45+R2()*0.08,0.22+R2()*0.05),LM(0xd9d6cb,0.3),0.62);
  if(dead.length){const dM=reg(inst(deadG,LM(0x6f665b,0.5),dead.length),dead.length);dead.forEach((t,k)=>{m.makeRotationY(R2()*6.28);m.scale(sc.set(t[2]*0.7,t[2]*0.75,t[2]*0.7));m.setPosition(t[0],Y(t[0],t[1])-0.2,t[1]);dM.setMatrixAt(k,m);});}
  /* buissons et haies */
  {const bC=reg(inst(bushG,leafM,bus.length,{noCast:1}),bus.length);bus.forEach((t,k)=>{const b=t[2]*0.6;m.makeRotationY(R2()*6.28);m.scale(sc.set(b*1.15,b,b*1.15));m.setPosition(t[0],Y(t[0],t[1])+b*0.55,t[1]);bC.setMatrixAt(k,m);
      if(t[3])col.setRGB(0.19+R2()*0.03,0.2+R2()*0.03,0.15+R2()*0.03);else col.setRGB(0.27+R2()*0.07,0.32+R2()*0.07,0.21+R2()*0.05);bC.setColorAt(k,col);});if(bus.length)bC.instanceColor.needsUpdate=true;
    if(hed.length){const hC=reg(inst(bushG,leafM,hed.length),hed.length);hed.forEach((t,k)=>{m.makeRotationY(R2()*6.28);m.scale(sc.set(t[2]*1.05,t[2]*1.25,t[2]*1.05));m.setPosition(t[0],Y(t[0],t[1])+t[2]*0.8,t[1]);hC.setMatrixAt(k,m);col.setRGB(0.2+R2()*0.05,0.27+R2()*0.06,0.16+R2()*0.04);hC.setColorAt(k,col);});hC.instanceColor.needsUpdate=true;}}
  /* autour de la zone de contact : herbes hautes, fougères et pieds de maïs */
  {const ct=G.contact,M0=G.tracks[0],cen=polyAt(M0.pts,M0.cum,(ct.sL+ct.sE)/2-20).p,tufts=[],maize=[],RAD=175;
    for(let z=cen[1]-RAD;z<=cen[1]+RAD;z+=1.15)for(let x=cen[0]-RAD;x<=cen[0]+RAD;x+=1.15){const d=Math.hypot(x-cen[0],z-cen[1]);if(d>RAD)continue;const px=x+(R2()-.5),pz=z+(R2()-.5),q=cidx(px,pz),r=R2();if(q<0)continue;const t=CL[q];
      const p=t===C.FRI?0.5:(t===C.BRO||t===C.BCL)?0.4:t===C.MAR?0.5:t===C.PRE?0.06:isForest(t)?0.2:t===C.RON?0.3:t===C.HAIE?0.5:(DIT[q]?0.6:0);if(r<p*(d<110?0.7:0.3)&&tufts.length<14000)tufts.push([px,pz,0.3+R2()*0.4,t]);}
    if(tufts.length){const tm=reg(inst(new THREE.ConeGeometry(0.5,1,4).translate(0,0.5,0),LM(0xffffff,0.6),tufts.length,{noCast:1}),tufts.length);tm.userData.summer=true;tufts.forEach((t,k)=>{m.makeRotationY(R2()*3);m.scale(sc.set(t[2]*0.7,t[2]*1.5,t[2]*0.7));m.setPosition(t[0],Y(t[0],t[1])-0.05,t[1]);tm.setMatrixAt(k,m);
        const f=isForest(t[3])||t[3]===C.BCL;if(f)col.setRGB(0.24+R2()*0.05,0.34+R2()*0.06,0.18);else if(t[3]===C.MAR)col.setRGB(0.5,0.5,0.32);else col.setRGB(0.47+R2()*0.1,0.5+R2()*0.08,0.3+R2()*0.05);tm.setColorAt(k,col);});tm.instanceColor.needsUpdate=true;}
    const i0=Math.max(0,Math.floor((cen[0]-RAD-X0)/CS)),i1=Math.min(GX-1,Math.ceil((cen[0]+RAD-X0)/CS)),j0=Math.max(0,Math.floor((cen[1]-RAD-Z0)/CS)),j1=Math.min(GZ-1,Math.ceil((cen[1]+RAD-Z0)/CS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*GX+i;if(CL[q]!==C.MAIS)continue;const x=X0+i*CS,z=Z0+j*CS;if(Math.hypot(x-cen[0],z-cen[1])>RAD)continue;const a=G.P[PID[q]].ang,dx=Math.cos(a),dz=Math.sin(a),u0=x*dx+z*dz,w0=-x*dz+z*dx;
      for(let ku=Math.ceil((u0-1.5)/1.56);ku*1.56<=u0+1.5;ku++)for(let kw=Math.ceil((w0-1.5)/0.8);kw*0.8<=w0+1.5;kw++){const u=ku*1.56+0.195,w=kw*0.8+(h2(ku,kw,7)-.5)*0.4,px=u*dx-w*dz,pz=u*dz+w*dx;if(cidx(px,pz)!==q||maize.length>=24000)continue;maize.push([px,pz,1.8+h2(ku,kw,9)*0.7]);}}
    if(maize.length){const mg=mergeG([new THREE.ConeGeometry(0.3,1,4,1,true).translate(0,0.5,0),new THREE.ConeGeometry(0.42,0.5,3,1,true).translate(0,0.25,0).rotateY(0.6)]);
      const mm=reg(inst(mg,LM(0xffffff,0.5,{side:THREE.DoubleSide}),maize.length,{noCast:1}),maize.length);mm.userData.summer=true;maize.forEach((t,k)=>{m.makeRotationY(h2(k,3,1)*3);m.scale(sc.set(1,t[2],1));m.setPosition(t[0],Y(t[0],t[1]),t[1]);mm.setMatrixAt(k,m);col.setRGB(0.36+h2(k,1,2)*0.08,0.46+h2(k,2,2)*0.08,0.22);mm.setColorAt(k,col);});mm.instanceColor.needsUpdate=true;}}
  applyVeg();
  /* roseaux, rochers, bottes */
  if(ree.length){const im=inst(new THREE.ConeGeometry(0.4,1,5).translate(0,0.5,0),LM(0x8c875e,0.5),ree.length,{noCast:1});ree.forEach((t,k)=>{m.makeScale(1,1.2+R()*0.8,1);m.setPosition(t[0],Y(t[0],t[1]),t[1]);im.setMatrixAt(k,m);});}
  if(rocks.length){const im=inst(new THREE.DodecahedronGeometry(1,0),LM(0x8a877f,0.85),rocks.length,{recv:1});
    rocks.forEach((t,k)=>{eu.set(R()*3,R()*3,R()*3,'XYZ');qu.setFromEuler(eu);m.compose(v3.set(t[0],Y(t[0],t[1])+t[2]*0.25,t[1]),qu,sc.set(t[2],t[2]*0.7,t[2]*0.9));im.setMatrixAt(k,m);});}
  if(bales.length){const im=inst(new THREE.CylinderGeometry(0.75,0.75,1.2,12).rotateZ(Math.PI/2),LM(0xb9a46c,0.8),bales.length);
    bales.forEach((t,k)=>{eu.set(0,t[2],0,'XYZ');qu.setFromEuler(eu);m.compose(v3.set(t[0],Y(t[0],t[1])+0.7,t[1]),qu,sc.set(1,1,1));im.setMatrixAt(k,m);});}
  /* engins posés : à l'arrêt, on fond les pièces par matériau pour alléger l'affichage */
  function freezeVeh(v){v.root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(v.body.matrixWorld).invert(),by=new Map(),kill=[];
    v.body.traverse(o=>{if(!o.isMesh||o.userData.fx||Array.isArray(o.material))return;let p=o,fx=false;while(p&&p!==v.body){if(p.userData.fx)fx=true;p=p.parent;}if(fx)return;
      const g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
      const k=o.material.uuid;if(!by.has(k))by.set(k,{m:o.material,g:[]});by.get(k).g.push(g);kill.push(o);});
    kill.forEach(o=>{if(o.parent)o.parent.remove(o);});
    by.forEach(e=>{const me=new THREE.Mesh(mergeG(e.g),e.m);e.g.forEach(g=>g.dispose());me.castShadow=true;me.receiveShadow=true;v.body.add(me);
      if(!e.m.transparent&&!e.m.userData.snowed){e.m.userData.snowed=1;snowy(e.m,0.8);e.m.needsUpdate=true;}});}
  G.vehInst=[];
  (G.vehicles||[]).forEach(sp=>{if(!Vehicules.pret(sp.id))return;let kit=null;
    Vehicules.charger(sp.id,{palette:PALKEY,teinte:sp.tint!=null?Vehicules.TEINTES[sp.tint%Vehicules.TEINTES.length][1]:null},k=>{kit=k;});if(!kit)return;
    const v={kit,root:new THREE.Group(),size:kit.taille,st:'stop',update(dt,st){kit.epave(st==='dead');kit.maj(dt,{});}};v.root.add(kit.racine);
    const a=axesOf(sp.ry),L=v.size[0]/2,W=v.size[1]/2;let y=1e9;
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(k=>{y=Math.min(y,Y(sp.x+a.ez[0]*L*k[0]+a.ex[0]*W*k[1],sp.z+a.ez[1]*L*k[0]+a.ex[1]*W*k[1]));});
    v.root.position.set(sp.x,y,sp.z);v.root.rotation.y=sp.ry;v.st='stop';
    world.add(v.root);G.vehInst.push(v);sp.v=v;});
  /* ligne électrique */
  if(G.line){const L=G.line,pyl=[];for(let t=-1100;t<=1100;t+=115){let x=L.p[0]+L.d[0]*t,z=L.p[1]+L.d[1]*t;if(!inMap(x,z,8))continue;
      for(let k=0;k<6&&(clAt(x,z)===C.EAU||clAt(x,z)===C.PIS||clAt(x,z)===C.BAT);k++){x+=L.d[0]*8;z+=L.d[1]*8;}pyl.push([x,z,Y(x,z)]);}
    const seg=[],nx=-L.d[1],nz=L.d[0],H=27;
    pyl.forEach(p=>{const [x,z,y]=p;const b=3,tb=0.8;const corners=(s,h)=>[[x+L.d[0]*s+nx*s,y+h,z+L.d[1]*s+nz*s],[x+L.d[0]*s-nx*s,y+h,z+L.d[1]*s-nz*s],[x-L.d[0]*s-nx*s,y+h,z-L.d[1]*s-nz*s],[x-L.d[0]*s+nx*s,y+h,z-L.d[1]*s+nz*s]];
      const lo=corners(b,0),hi=corners(tb,H),mid=corners((b+tb)/2,H/2);for(let k=0;k<4;k++){seg.push(lo[k],mid[k],mid[k],hi[k],hi[k],hi[(k+1)%4],mid[k],mid[(k+1)%4],lo[k],mid[(k+1)%4]);}
      [[H-6,6],[H-2,4.5]].forEach(a=>{seg.push([x+nx*a[1],y+a[0],z+nz*a[1]],[x-nx*a[1],y+a[0],z-nz*a[1]]);});});
    for(let k=0;k<pyl.length-1;k++){const a=pyl[k],b=pyl[k+1];[[H-6,6],[H-6,-6],[H-2,0]].forEach(w=>{let prev=null;for(let s=0;s<=12;s++){const t=s/12,x=lerp(a[0],b[0],t)+nx*w[1],z=lerp(a[1],b[1],t)+nz*w[1],y=lerp(a[2],b[2],t)+w[0]-4*Math.sin(Math.PI*t);const p=[x,y,z];if(prev)seg.push(prev,p);prev=p;}});}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(seg.flat(),3));{const ln=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x6d7275}));ln.userData.keepMap=true;world.add(ln);}}
  if(VIEW==='carte')setView('carte');else applyVisibility();
}
function applyVeg(){VEG.meshes.forEach(([im,n])=>{im.count=Math.round(n*VEG.frac);});}

/* =================== unités =================== */
const COLB={f:0xf2f2ef,e:0xd8352a,dead:0x4c4f51};
let USCALE=1.8;
function canvasTex(draw,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(x&&x.beginPath)draw(x,w,h);const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;return t;}
function drawGlyph(x,w,role){const c=w/2;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#16181a';x.fillStyle='#16181a';x.lineWidth=w*0.08;
  if(role==='CE'||role==='CDG'){const dy=role==='CDG'?-0.09*w:0.02*w;x.beginPath();x.moveTo(c-0.19*w,c+0.1*w+dy);x.lineTo(c,c-0.08*w+dy);x.lineTo(c+0.19*w,c+0.1*w+dy);x.stroke();
    if(role==='CDG'){x.beginPath();x.moveTo(c-0.19*w,c+0.24*w);x.lineTo(c,c+0.06*w);x.lineTo(c+0.19*w,c+0.24*w);x.stroke();}}
  else if(role==='RAD'){x.lineWidth=w*0.07;x.beginPath();x.moveTo(c+0.07*w,c-0.25*w);x.lineTo(c-0.1*w,c+0.02*w);x.lineTo(c+0.1*w,c-0.02*w);x.lineTo(c-0.07*w,c+0.25*w);x.stroke();}
  else if(role==='MED'){x.fillStyle='#c62828';x.fillRect(c-0.07*w,c-0.22*w,0.14*w,0.44*w);x.fillRect(c-0.22*w,c-0.07*w,0.44*w,0.14*w);}
  else if(role==='AT'){x.lineWidth=w*0.11;x.beginPath();x.moveTo(c-0.24*w,c+0.1*w);x.lineTo(c+0.1*w,c-0.06*w);x.stroke();x.beginPath();x.moveTo(c+0.08*w,c-0.17*w);x.lineTo(c+0.27*w,c-0.11*w);x.lineTo(c+0.15*w,c+0.04*w);x.closePath();x.fill();}
  else if(role==='DRO'){x.lineWidth=w*0.06;x.beginPath();x.moveTo(c-0.15*w,c-0.15*w);x.lineTo(c+0.15*w,c+0.15*w);x.moveTo(c+0.15*w,c-0.15*w);x.lineTo(c-0.15*w,c+0.15*w);x.stroke();
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(a=>{x.beginPath();x.arc(c+a[0]*0.17*w,c+a[1]*0.17*w,0.075*w,0,6.283);x.stroke();});}
  else if(role==='MG'){x.fillStyle='#16181a';x.fillRect(c-0.2*w,c-0.04*w,0.4*w,0.08*w);}
}
function drawMarker(x,w,h,kind,role){x.lineWidth=w*0.07;x.strokeStyle='rgba(20,22,24,0.92)';
  if(kind==='e'){x.beginPath();x.moveTo(w/2,w*0.06);x.lineTo(w*0.94,h/2);x.lineTo(w/2,h*0.94);x.lineTo(w*0.06,h/2);x.closePath();x.fillStyle='#d8352a';x.fill();x.stroke();if(role==='MG')drawGlyph(x,w,'MG');}
  else{x.beginPath();x.arc(w/2,h/2,w/2-w*0.13,0,6.283);x.fillStyle='#f2f2ef';x.fill();x.stroke();
    if(role==='CDG'){x.lineWidth=w*0.09;x.strokeStyle='#e3b23c';x.beginPath();x.arc(w/2,h/2,w/2-w*0.05,0,6.283);x.stroke();}drawGlyph(x,w,role);}}
const MKT={};function markerTexFor(kind,role){const k=kind+role;if(!MKT[k])MKT[k]=canvasTex((x,w,h)=>drawMarker(x,w,h,kind,role),96,96);return MKT[k];}
function labelSprite(text,fg){const tex=canvasTex((x,w,h)=>{x.font='600 34px "IBM Plex Mono",monospace';x.fillStyle='rgba(22,24,26,0.6)';x.fillRect(0,0,w,h);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h/2+2);},150,48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true,opacity:0.88,sizeAttenuation:false}));sp.scale.set(0.05,0.016,1);sp.renderOrder=11;return sp;}
const SG={leg:new THREE.BoxGeometry(0.17,0.82,0.2).translate(0,0.41,0),torso:new THREE.BoxGeometry(0.46,0.6,0.28).translate(0,1.12,0),head:new THREE.SphereGeometry(0.12,10,8).translate(0,1.56,0),
  helm:new THREE.SphereGeometry(0.165,12,6,0,Math.PI*2,0,Math.PI/2).translate(0,1.58,0),rifle:new THREE.BoxGeometry(0.05,0.07,0.85),mg:new THREE.BoxGeometry(0.09,0.13,1.1),
  pack:new THREE.BoxGeometry(0.38,0.46,0.22),ant:new THREE.CylinderGeometry(0.014,0.014,1.4,4).translate(0,0.7,0),tube:new THREE.CylinderGeometry(0.075,0.075,1.15,8).rotateX(Math.PI/2),
  tablet:new THREE.BoxGeometry(0.32,0.22,0.03),band:new THREE.TorusGeometry(0.163,0.028,5,16).rotateX(Math.PI/2),crossV:new THREE.BoxGeometry(0.07,0.26,0.02),crossH:new THREE.BoxGeometry(0.26,0.07,0.02)};
const MAT={gear:new THREE.MeshLambertMaterial({color:0x8b9093}),dark:new THREE.MeshLambertMaterial({color:0x34373a}),yel:new THREE.MeshLambertMaterial({color:0xe3b23c}),
  red:new THREE.MeshLambertMaterial({color:0xc62828}),white:new THREE.MeshLambertMaterial({color:0xffffff}),egear:new THREE.MeshLambertMaterial({color:0x6e2620})};
const UNITS={};
const ROLE={aCE:'CE',aFUS1:'FUS',aAT:'AT',aFUS2:'FUS',CDG:'CDG',RAD:'RAD',DRO:'DRO',bCE:'CE',bFUS1:'FUS',bFUS2:'FUS',bMED:'MED'};
const ROLENAME={FUS:'Fusilier',CE:"Chef d'équipe",CDG:'Chef de groupe',RAD:'Radio',MED:'Auxiliaire sanitaire',AT:'Tireur LRAC',DRO:'Droniste'};
const TEAM=Object.keys(ROLE),ENE=DRILL.enemies||['e1','e2','e3','e4'];
function mkUnit(id,label,kind,role){
  const g=new THREE.Group(),fig=new THREE.Group(),body=new THREE.MeshLambertMaterial({color:COLB[kind]});
  const add=(geo,mat,pos,rot)=>{const m=new THREE.Mesh(geo,mat);if(pos)m.position.set(pos[0],pos[1],pos[2]);if(rot)m.rotation.set(rot[0],rot[1],rot[2]);fig.add(m);return m;};
  add(SG.leg,body,[-0.11,0,0]);add(SG.leg,body,[0.11,0,0]);add(SG.torso,body);add(SG.head,body);add(SG.helm,kind==='e'?MAT.egear:MAT.gear);
  const wp=[],pose=(m,st,pr)=>wp.push({m,st,pr}),gm=kind==='e'?MAT.egear:MAT.dark;
  if(role==='AT'){const t=add(SG.tube,MAT.gear);pose(t,[[0.22,1.5,0.05],[0,0,0]],[[0.24,1.68,-0.12],[-Math.PI/2,0,0]]);}
  else{const r=add(role==='MG'?SG.mg:SG.rifle,gm);pose(r,[[0.16,1.1,0.3],[0.35,0,0]],[[0.12,1.85,0.06],[-Math.PI/2,0,0]]);}
  if(role==='RAD'){add(SG.pack,MAT.gear,[0,1.15,-0.27]);add(SG.ant,MAT.dark,[0.12,1.36,-0.3]);}
  if(role==='MED'){add(SG.pack,MAT.white,[0,1.15,-0.27]);add(SG.crossV,MAT.red,[0,1.15,-0.385]);add(SG.crossH,MAT.red,[0,1.15,-0.385]);}
  if(role==='DRO'){const t=add(SG.tablet,MAT.dark);pose(t,[[0,1.22,0.32],[-0.7,0,0]],[[0,1.75,-0.05],[-1.3,0,0]]);add(SG.pack,MAT.gear,[0,1.12,-0.25]);}
  if(role==='CE'||role==='CDG')add(SG.band,MAT.yel,[0,1.64,0]);
  if(role==='CDG')add(SG.band,MAT.yel,[0,1.71,0]).scale.set(0.78,1,0.78);
  g.add(fig);
  const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexFor(kind,role),depthTest:false,transparent:true,sizeAttenuation:false}));mk.scale.set(0.0135,0.0135,1);mk.position.y=2.7;mk.renderOrder=10;g.add(mk);
  let sp=null;if(label){sp=labelSprite(label,role==='CDG'?'#e3b23c':'#e6e6e2');sp.position.y=2.7;sp.center.set(0.5,role==='CDG'?2.5:-1.45);g.add(sp);}
  g.scale.setScalar(USCALE);scene.add(g);
  UNITS[id]={id,g,fig,body,wp,mk,sp,kind,role,x:0,z:0,post:'up',face:0,dead:false,vis:true};
}
/* ----- personnages animés : le même module que la page de validation ----- */
let MODEL=null,UVAR='std';
/* postures du moteur → clips du personnage modelé. base : posture de référence ; once : joué une fois ; start : départ en cours de clip */
const PT={idle:{clip:'Rifle_Idle_Loop'},walk:{clip:'Rifle_Walk_Loop'},jog:{clip:'Rifle_Jog_Fwd_Loop'},sprint:{clip:'Rifle_Sprint_Loop'},crouchWalk:{clip:'Rifle_Crouch_Fwd_Loop'},
  kneel:{clip:'Rifle_Crouch_Idle_Loop'},aim:{clip:'Rifle_Aim_Idle_Loop'},prone:{clip:'Rifle_Prone_Idle_Loop'},dead:{clip:'Death01',once:true},
  fAim:{clip:'Rifle_Fire_Loop',base:'aim'},fKneel:{clip:'Rifle_Crouch_Fire_Loop',base:'kneel'},fProne:{clip:'Rifle_Prone_Fire_Loop',base:'prone'},
  lAim:{clip:'Rifle_Launch_Loop',base:'aim',once:true,start:0.3},lKneel:{clip:'Rifle_Crouch_Launch_Loop',base:'kneel',once:true,start:0.3}};
const FIREK={idle:'fAim',aim:'fAim',kneel:'fKneel',prone:'fProne'};
const ULAB=id=>id==='aCE'?'CE A':id==='bCE'?'CE B':id==='CDG'?'CDG':'';
function prepModel(gl){const clips={};gl.animations.forEach(a=>clips[a.name]=a);
  for(const k in PT)if(!clips[PT[k].clip])throw new Error('animation manquante '+PT[k].clip);
  MODEL={tpl:gl.scene,clips};}
const GAITNAT={walk:1.35,jog:3.6,sprint:6.5,crouchWalk:1.2};
function playA(u,k,ts,instant){const P=PT[k],a=u.act[k];if(u.cur===k){if(!P.once)a.timeScale=(ts||1)*(P.rate||1);return;}
  const prev=u.cur?u.act[u.cur]:null,same=prev===a;if(!same){a.reset();a.enabled=true;a.setEffectiveWeight(1);}
  a.setLoop(P.once?THREE.LoopOnce:THREE.LoopRepeat,P.once?1:Infinity);a.clampWhenFinished=!!P.once;
  a.timeScale=(ts||1)*(P.rate||1);if(P.start)a.time=P.start*a.getClip().duration;else if(!P.once&&!same)a.time=Math.random()*a.getClip().duration;
  if(!same){a.play();if(prev&&!instant)prev.crossFadeTo(a,P.start?0.08:0.25,false);else if(prev)prev.stop();}
  u.cur=k;u.base=P.base||k;u.yT=0;u.eq.show(k);if(instant){u.yOff=u.yT;u.hold.position.y=u.yT;}}
function mkModelUnit(id,label,kind,role){
  const g=new THREE.Group(),o=THREE.SkeletonUtils.clone(MODEL.tpl),camp=kind==='e'?'enemy':'ally';
  const kit=SoldierKit.habiller(o,{role,camp,palette:PALKEY,variante:camp==='ally'?UVAR:'std',brassard:DRILL.brassard?DRILL.brassard(id,kind,role):null});
  /* le lanceur est épaulé à genou et debout ; ailleurs l'arme individuelle reste en mains */
  const eq={kit,show(k){const b=PT[k].base||k;kit.pose(kit.tube&&k!=='dead'&&(b==='kneel'||b==='aim')?'lanceur':'mains');}};
  if(kit.osArme){const pt=p=>{const n=new THREE.Object3D();n.position.set(p[0],p[1],p[2]);kit.osArme.add(n);return n;};
    if(kit.bouche)eq.muzzle=pt(kit.bouche);if(kit.tube){eq.tubeFront=pt([kit.tube.x,kit.tube.av,kit.tube.z]);eq.tubeRear=pt([kit.tube.x,kit.tube.ar,kit.tube.z]);}}
  if(kit.flamme)kit.flamme.visible=false;
  const hold=new THREE.Group();hold.add(o);g.add(hold);
  const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexFor(kind,role),depthTest:false,transparent:true,sizeAttenuation:false}));mk.scale.set(0.0135,0.0135,1);mk.position.y=2.7;mk.renderOrder=10;g.add(mk);
  let sp=null;if(label){sp=labelSprite(label,role==='CDG'?'#e3b23c':'#e6e6e2');sp.position.y=2.7;sp.center.set(0.5,role==='CDG'?2.5:-1.45);g.add(sp);}
  g.scale.setScalar(USCALE);scene.add(g);
  const mixer=new THREE.AnimationMixer(o),act={};for(const k in PT)act[k]=mixer.clipAction(MODEL.clips[PT[k].clip]);
  const u={id,g,hold,o,eq,mixer,act,cur:null,base:'idle',mk,sp,kind,role,model:true,x:0,z:0,post:'up',face:0,dead:false,vis:true,yOff:0,yT:0,flash:0};
  UNITS[id]=u;playA(u,'idle',1,true);
}
/* reconstruit des personnages (changement de tenue ou de couleurs) en gardant le déroulé en cours */
function rebuildUnits(ids){if(!MODEL)return;ids.forEach(id=>{const u=UNITS[id];if(u){scene.remove(u.g);delete UNITS[id];}});
  ids.forEach(id=>{const e=ENE.indexOf(id);if(e>=0)mkAny(id,'','e',DRILL.enemyRole?DRILL.enemyRole(e):(e===0?'MG':'FUS'));else mkAny(id,ULAB(id),'f',ROLE[id]);});
  if(PLAN){applyVisibility();goTo(i);}}
/* changement de tenue : les alliés sont reconstruits dans la variante choisie */
function setVariant(v){if(!MODEL||v===UVAR||!SoldierKit.VARIANTES[v])return;UVAR=v;
  try{const b=$('varSel');if(b)b.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===v));}catch(e){}
  rebuildUnits(TEAM);}
function mkAny(id,label,kind,role){if(MODEL)mkModelUnit(id,label,kind,role);else mkUnit(id,label,kind,role);}
function createUnits(){TEAM.forEach(id=>mkAny(id,ULAB(id),'f',ROLE[id]));ENE.forEach((id,k)=>mkAny(id,'','e',DRILL.enemyRole?DRILL.enemyRole(k):(k===0?'MG':'FUS')));}
function setPost(u,p){u.post=p;
  if(u.model){if(u.dead)return;playA(u,p==='prone'?'prone':p==='kneel'?'kneel':p==='aim'?'aim':'idle',1);return;}
  const pr=p==='prone'||u.dead;u.fig.rotation.x=pr?Math.PI/2:0;u.fig.position.y=pr?0.32:0;
  u.wp.forEach(w=>{const s=pr?w.pr:w.st;w.m.position.set(s[0][0],s[0][1],s[0][2]);w.m.rotation.set(s[1][0],s[1][1],s[1][2]);});}
function setMoving(u,gait,spd){if(u.dead)return;if(u.model){const k=gait||'jog';playA(u,k,clamp(spd/(GAITNAT[k]||3),0.6,2.4));}else if(u.post!=='up'){u.post='up';setPost(u,'up');}}
function setDead(u,on,instant){u.dead=on;u.mk.material.opacity=on?0.35:1;if(u.sp)u.sp.material.opacity=on?0.35:0.88;
  if(u.model){if(!on){u.hold.rotation.z=0;return;}
    if(u.base==='prone'&&u.cur!=='dead'&&!instant){u.hold.rotation.z=0.35;return;}
    if(u.cur!=='dead'){u.hold.rotation.z=0;playA(u,'dead',1,instant);if(instant){const a=u.act.dead;a.time=Math.max(0,a.getClip().duration-0.03);}}return;}
  u.body.color.setHex(on?COLB.dead:COLB[u.kind]);setPost(u,u.post);u.fig.rotation.z=on?0.5:0;}
function placeUnit(u){u.g.position.set(u.x,Y(u.x,u.z),u.z);u.g.rotation.y=u.face;}
function updateUnit(u,dt){if(!u.model)return;u.mixer.update(dt);if(u.eq.kit.flamme){u.flash-=dt;u.eq.kit.flamme.visible=u.flash>0&&!u.dead;}u.yOff+=(u.yT-u.yOff)*Math.min(1,dt*6);u.hold.position.y=u.yOff;}
function setScale(v){USCALE=v;for(const id in UNITS)UNITS[id].g.scale.setScalar(v);drone.scale.setScalar(Math.max(2.5,v*1.6));}
/* drone */
const drone=new THREE.Group();const droneRot=[];
{const b=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.12,0.34),MAT.dark);drone.add(b);const arm=new THREE.BoxGeometry(0.95,0.04,0.05);
 [Math.PI/4,-Math.PI/4].forEach(a=>{const x=new THREE.Mesh(arm,MAT.dark);x.rotation.y=a;drone.add(x);});
 [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(a=>{const r=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.01,0.04),new THREE.MeshBasicMaterial({color:0xdfe2e4}));r.position.set(a[0]*0.34,0.08,a[1]*0.34);drone.add(r);droneRot.push(r);});
 const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:markerTexFor('f','DRO'),depthTest:false,transparent:true,sizeAttenuation:false}));mk.scale.set(0.017,0.017,1);mk.position.y=0.8;mk.renderOrder=10;drone.add(mk);}
drone.visible=false;drone.scale.setScalar(2.9);scene.add(drone);

/* =================== planification : outils communs aux drills =================== */
const NAMEI={0:'une prairie',1:'un champ de céréales',2:'un labour',3:'un champ de maïs',4:'une friche',5:'un bois de feuillus',6:'un bois de résineux',7:'un bois clairsemé',8:'des broussailles',9:'une zone marécageuse',10:"un cours d'eau",11:'la piste',12:'des bâtiments',13:'une cour de ferme',14:'un verger',15:'des rochers',16:'une haie',17:'un muret',18:'une ripisylve',19:'un roncier',20:'un mur'};
const NAMEC={5:'la lisière du bois',6:'la lisière du bois',7:'le bois clairsemé',8:'les broussailles',16:'une haie',17:'un muret',15:'des rochers',18:'la ripisylve',3:'le maïs',14:'le verger',19:'un roncier',20:'un mur'};
function dominant(cells,excl){const cnt={};cells.forEach(t=>{if(excl&&excl.indexOf(t)>=0)return;const k=(t===C.FC)?C.FF:t;cnt[k]=(cnt[k]||0)+1;});let b=-1,bn=0;for(const k in cnt)if(cnt[k]>bn){bn=cnt[k];b=+k;}return b;}
function searchSpot(c,r,score){let best=null,bs=-1e9;for(let dz=-r;dz<=r;dz+=2)for(let dx=-r;dx<=r;dx+=2){const d=Math.hypot(dx,dz);if(d>r)continue;const x=c[0]+dx,z=c[1]+dz;if(!inMap(x,z,2))continue;const t=clAt(x,z);if(t===C.EAU||t===C.BAT||t===C.MURH||t===C.RON)continue;{const q=cidx(x,z);if(q>=0&&SBL[q])continue;}
  const s=score([x,z],t)-d/r;if(s>bs){bs=s;best=[x,z];}}return best||c;}
/* abri (protection balistique) ou simple masque, vis-à-vis d'une menace E */
function shelter(p,E){
  const dx=E[0]-p[0],dz=E[1]-p[1],L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;
  if(!losT(E[0],E[1],0.8,p[0],p[1],0.45)){let dit=0,tal=0;
    for(let d=0;d<=5;d+=1){const q=cidx(p[0]+ux*d,p[1]+uz*d);if(q<0)continue;if(DIT[q]||TAL[q]<-0.3)dit++;if(TAL[q]>0.35)tal++;}
    return {prot:true,how:dit?'ditch':tal?'talus':'fold'};}
  const y0=hAt(p[0],p[1])+0.45,ye=hAt(E[0],E[1])+0.8;
  for(let d=0.6;d<=5;d+=0.5){const x=p[0]+ux*d,z=p[1]+uz*d,q=cidx(x,z);if(q<0||!PROTH[q])continue;if(PROTH[q]>=y0+(ye-y0)*(d/L)-hAt(x,z))return {prot:true,how:SID[q]&&SPR[q]>=PROTH[q]-0.01?'s'+SID[q]:(CL[q]===C.MUR||CL[q]===C.MURH||CL[q]===C.ROC||CL[q]===C.BAT)?CL[q]:'log'};}
  return {prot:false,how:los(E[0],E[1],0.8,p[0],p[1],0.45)?null:'mask'};
}
const howTxt=h=>(typeof h==='string'&&h[0]==='s'&&SDEF[+h.slice(1)-1])?SDEF[+h.slice(1)-1].cov:HOW[h];
const HOW={ditch:'dans le fossé',talus:'derrière le talus',fold:'derrière un repli de terrain',log:'derrière un tronc couché',[C.MUR]:'derrière un muret',[C.MURH]:'derrière un mur',[C.ROC]:'derrière des rochers',[C.BAT]:'derrière un bâtiment'};
function computeVis(eyes,ec,rad){
  VIS4.fill(0);
  for(let j=0;j<GZ4;j++){const z=Z0+j*C4;for(let i=0;i<GX4;i++){const x=X0+i*C4;if(Math.hypot(x-ec[0],z-ec[1])>rad)continue;
    for(const e of eyes){if(los(e[0],e[1],0.7,x,z,1.6)){VIS4[j*GX4+i]=1;break;}}}}
  for(let k=0;k<GX4*GZ4;k++){visData[k*4]=220;visData[k*4+1]=50;visData[k*4+2]=40;visData[k*4+3]=VIS4[k]?255:0;}visTex.needsUpdate=true;
}
const visAt=(x,z)=>{const i=Math.round((x-X0)/C4),j=Math.round((z-Z0)/C4);if(i<0||j<0||i>=GX4||j>=GZ4)return 0;return VIS4[j*GX4+i];};
function joinFr(a){a=a.filter((v,k)=>v&&a.indexOf(v)===k);if(!a.length)return '';if(a.length===1)return a[0];return a.slice(0,-1).join(', ')+' et '+a[a.length-1];}

let PLAN=null;

/* =================== étapes =================== */
let STEPS=[],STATE=[];
/* le scénario (objet DRILL) fournit plan() et steps() ; il est chargé avant ce fichier */
function face(from,to){return Math.atan2(to[0]-from[0],to[1]-from[1]);}

/* =================== vue carte =================== */
const MAPC=[[223,232,200],[244,239,216],[236,226,204],[238,240,207],[226,228,194],[168,207,154],[143,192,141],[199,223,180],[207,224,182],[207,230,230],[143,195,230],[255,255,255],[42,42,42],[233,228,218],[223,232,200],[201,197,189],[95,154,88],[85,85,85],[168,207,154],[185,207,159],[51,51,51]];
function buildMapTexture(){const data=new Uint8Array(TXW*TXH*4),rv=G.river,st=G.stream;
  for(let r=0;r<TXH;r++){const z=Z0+(r+0.5)/TXH*MD;for(let c=0;c<TXW;c++){const x=X0+(c+0.5)/TXW*MW,rj=(c*7+r*131)&65535,q0=cidx(x+(RT[rj]-.5)*1.2,z+(RT[(rj+977)&65535]-.5)*1.2),q=q0<0?0:q0,t=CL[q];
      let col=MAPC[t],R0=col[0],G0=col[1],B0=col[2];
      if(t===C.MAR&&(Math.floor(z/3)&1)===0&&(Math.floor(x/5)&1)===0){R0=120;G0=170;B0=210;}
      else if(t===C.VER){const gx=((x%7)+7)%7-3.5,gz=((z%7)+7)%7-3.5;if(gx*gx+gz*gz<1.7){R0=95;G0=154;B0=88;}}
      else if(t===C.FC){const gx=((x%9)+9)%9-4.5,gz=((z%9)+9)%9-4.5;if(Math.abs(gx)+Math.abs(gz)<1.3){R0=96;G0=150;B0=98;}}
      if(SID[q]&&SPR[q]>0.8&&t!==C.BAT&&t!==C.PIS){R0=120;G0=112;B0=104;}
      const tt=TT[q];if(tt&&t!==C.EAU&&t!==C.BAT){const td=samp(TD,x,z);
        if(tt===1){if(td<HWT[1])R0=G0=B0=255;else if(td<HWT[1]+0.9){R0=G0=B0=40;}}
        else if(tt===2){if(td<1.1){R0=G0=B0=50;}}
        else if(td<0.9&&(Math.floor((x+z)/4)&1)){R0=G0=B0=60;}}
      if(st&&t!==C.PIS&&samp(SD,x,z)<st.hw+0.7){R0=110;G0=175;B0=225;}
      const o=(r*TXW+c)*4;data[o]=R0;data[o+1]=G0;data[o+2]=B0;data[o+3]=255;}}
  return data;}
let VIEW='3d';const ocam=new THREE.OrthographicCamera(-1,1,1,-1,10,4000),mapv={span:520,px:0,pz:0},MAPBG=new THREE.Color('#e9e6dc');
function applyVisibility(){const map=VIEW==='carte';if(world)world.children.forEach(o=>{o.visible=(!map||!!o.userData.keepMap)&&!(o.userData.summer&&AMBK==='neige');});
  for(const id in UNITS){const u=UNITS[id];if(u.hold)u.hold.visible=!map;else if(u.fig)u.fig.visible=!map;
    if(!map){u.mk.scale.set(0.0135,0.0135,1);if(u.sp)u.sp.scale.set(0.05,0.016,1);}}}
const HINT3D='Glisser pour tourner · molette pour zoomer · double-clic pour recadrer';
function setView(v){VIEW=v;const map=v==='carte';
  if(map&&!tUni.uMapC.value){const tex=new THREE.DataTexture(buildMapTexture(),TXW,TXH,THREE.RGBAFormat);tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;tUni.uMapC.value=tex;}
  tUni.uMode.value=map?1:0;fxShow(!map);scene.background=map?MAPBG:SKY;sun.castShadow=!map;applyFog();applyVisibility();mapv.px=mapv.pz=0;
  try{$('stage').dataset.view=v;$('mapHud').hidden=!map;$('hint').textContent=map?'Glisser pour déplacer la carte · molette pour zoomer · double-clic pour recentrer':(camMode==='vol'?FLYHINT:HINT3D);}catch(e){}}
function mapFrame(c){const cx=c.t[0]+mapv.px,cz=c.t[1]+mapv.pz,hw=mapv.span/2,hh=hw/Math.max(camera.aspect,0.1);
  ocam.left=-hw;ocam.right=hw;ocam.top=hh;ocam.bottom=-hh;ocam.updateProjectionMatrix();ocam.position.set(cx,1800,cz);ocam.up.set(0,0,-1);ocam.lookAt(cx,0,cz);
  const s=mapv.span*0.03/USCALE;for(const id in UNITS){const u=UNITS[id];u.mk.scale.set(s,s,1);if(u.sp)u.sp.scale.set(s*3.4,s*1.1,1);}
  const el=$('mapBar');if(el&&el._s!==mapv.span){el._s=mapv.span;const W=canvas.clientWidth||1,m=mapv.span>900?200:mapv.span>350?100:50;el.style.width=Math.round(m*W/mapv.span)+'px';$('mapBarTxt').textContent=m+' m';}}

/* =================== interface =================== */
const PH=DRILL.phases;
const phWrap=$('phases'),cap=$('caption'),playBtn=$('play');let segs=[],phEls=[];
function buildPhaseBar(){phWrap.innerHTML='';segs=[];phEls=[];
  phWrap.style.gridTemplateColumns=PH.map((_,pi)=>Math.max(STEPS.filter(s=>s.ph===pi).length,PH[pi].length*0.33)+'fr').join(' ');
  PH.forEach((name,pi)=>{const d=document.createElement('div');d.className='ph';const nm=document.createElement('div');nm.className='nm';nm.textContent=name;d.appendChild(nm);
    const bars=document.createElement('div');bars.className='bars';d.appendChild(bars);
    STEPS.forEach((s,n)=>{if(s.ph!==pi)return;const b=document.createElement('button');b.className='seg';b.setAttribute('aria-label','Étape '+(n+1)+' : '+s.title);const f=document.createElement('i');b.appendChild(f);b.onclick=()=>{playBtn.dataset.ended='';goTo(n);};bars.appendChild(b);segs[n]=f;});
    phWrap.appendChild(d);phEls.push(d);});}

/* =================== effets : traçantes, impacts, fumées, explosions =================== */
const FXS=Fx.create(scene),FXL=Fx.lin;FXS.wind.set(1.3,0,0.4);
[FXS.trMat,FXS.trMatE,FXS.trMatD].forEach(m=>{m.depthTest=false;m.fog=false;});
const FXMESH=[FXS.soft.mesh,FXS.fire.mesh,FXS.deb];FXMESH.forEach(m=>{m.renderOrder=7;});
const fxGrey=()=>FXL(Math.random()<0.5?0xd0d2cf:0xbcbebb),fxSand=()=>FXL(Math.random()<0.5?0xb3a17e:0xa39070);
const rnd=(a,b)=>a+Math.random()*(b-a);
function fxShow(on){FXMESH.forEach(m=>{m.visible=on;});}
/* impact : gerbe de terre, éclats sur le dur */
function fxImpact(x,y,z,hard){
  if(hard){for(let i=0;i<3;i++)FXS.puff('soft',{p:[x,y,z],v:[rnd(-1.2,1.2),rnd(0.4,1.6),rnd(-1.2,1.2)],size:0.1,grow:0.5,life:rnd(0.9,1.5),alpha:0.6,fin:0.02,c:FXL(0xb9b4a6),drag:2,wind:0.5});FXS.debris([x,y,z],2,2.4,0.04);}
  else for(let i=0;i<4;i++)FXS.puff('soft',{p:[x,Y(x,z)+0.05,z],v:[rnd(-1,1),rnd(2,4.2),rnd(-1,1)],size:0.09,grow:0.5,life:rnd(0.9,1.5),alpha:0.8,fin:0.02,c:fxSand(),drag:1.6,g:0.35,wind:0.5,floor:Y(x,z)+0.05});
}
/* un coup : lueur à la bouche, traçante, impact à l'arrivée */
function spawnTracer(a,b,enemy){
  FXS.puff('fire',{p:a,size:0.07,grow:1.0,life:0.06,alpha:1,fin:0.004,c:FXL(0xffe9a8),drag:0,wind:0});
  if(Math.random()<0.5)FXS.puff('soft',{p:a,v:[rnd(-0.3,0.3),rnd(0.2,0.6),rnd(-0.3,0.3)],size:0.08,grow:0.22,life:rnd(0.7,1.2),alpha:0.26,fin:0.03,c:fxGrey(),drag:1.5,rise:0.3});
  const T=FXS.tracer(a,b,300,enemy),q=cidx(b[0],b[2]),hard=q>=0&&(CL[q]===C.BAT||CL[q]===C.MURH||CL[q]===C.MUR||CL[q]===C.ROC||SPR[q]>0.4);
  FXS.after(T,()=>fxImpact(b[0],b[1],b[2],hard));
}
/* pot fumigène : panache dense qui dérive, posé au sol */
function smokePot(x,z){const y=Y(x,z);
  FXS.puff('fire',{p:[x,y+0.3,z],size:0.5,grow:1.2,life:0.25,alpha:0.7,fin:0.02,c:FXL(0xfff0cf),drag:2,wind:0});
  FXS.emit(30,9,()=>FXS.puff('soft',{p:[x+rnd(-0.4,0.4),y+0.35,z+rnd(-0.4,0.4)],v:[rnd(-0.6,0.6),rnd(0.6,1.4),rnd(-0.6,0.6)],
    size:0.5,grow:0.85,life:rnd(11,15),alpha:0.6,fin:0.5,c:fxGrey(),drag:0.9,rise:rnd(0.05,0.3),turb:0.6,floor:y+0.4}));}
/* roquette : souffle arrière, sillage, explosion au but */
const ROCK=[];const rocketM=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,0.9),new THREE.MeshBasicMaterial({color:0x6a6256,fog:false}));
function fxBackblast(r,dx,dz){const rot=a=>[dx*Math.cos(a)-dz*Math.sin(a),dz*Math.cos(a)+dx*Math.sin(a)];
  for(let i=0;i<16;i++){const sp=rnd(12,30),d=rot(rnd(-0.38,0.38));FXS.puff('soft',{p:[r.x,r.y,r.z],v:[d[0]*sp,rnd(-0.05,0.18)*sp,d[1]*sp],size:0.32,grow:1.3,life:rnd(1.4,2.6),alpha:0.5,fin:0.03,c:fxGrey(),drag:3,rise:1.2,wind:0.3});}
  for(let i=0;i<6;i++){const sp=rnd(18,34);FXS.puff('fire',{p:[r.x,r.y,r.z],v:[dx*sp,rnd(-1,2),dz*sp],size:0.22,grow:1,life:rnd(0.08,0.16),alpha:0.95,fin:0.005,c:FXL(0xffb14a),drag:2,wind:0});}
  for(let i=0;i<12;i++){const d=rot(rnd(-0.35,0.35)),l=rnd(1.5,11),px=r.x+d[0]*l,pz=r.z+d[1]*l;
    FXS.puff('soft',{p:[px,Y(px,pz)+0.2,pz],v:[dx*rnd(1,5),rnd(0.5,1.4),dz*rnd(1,5)],size:0.42,grow:0.9,life:rnd(1.8,3),alpha:0.4,fin:0.12,c:fxSand(),drag:1.5,rise:0.5,wind:0.5,floor:Y(px,pz)+0.2,flat:0.7});}}
function fireRocket(fromId,toId,now){const a=UNITS[fromId],tgt=PLAN.vTarget&&toId==='veh'?PLAN.vTarget:null;
  const b=tgt?null:UNITS[toId];let A=[a.x,Y(a.x,a.z)+0.6*USCALE,a.z];
  const B=tgt?[tgt.x,Y(tgt.x,tgt.z)+1.1,tgt.z]:[b.x,Y(b.x,b.z)+0.6,b.z];
  if(a.model&&a.eq.tubeFront&&(a.base==='kneel'||a.base==='aim')){playA(a,a.base==='kneel'?'lKneel':'lAim',1);a.g.updateMatrixWorld(true);const p=a.eq.tubeFront.getWorldPosition(new THREE.Vector3()),r=a.eq.tubeRear.getWorldPosition(new THREE.Vector3());
    A=[p.x,p.y,p.z];FXS.puff('fire',{p:A,size:0.22,grow:1.9,life:0.1,alpha:1,fin:0.004,c:FXL(0xffdf96),drag:0,wind:0});fxBackblast(r,-Math.sin(a.face),-Math.cos(a.face));}
  const m=rocketM.clone();scene.add(m);
  ROCK.push({A,B,t0:now,dur:Math.hypot(B[0]-A[0],B[2]-A[2])/170*1000,m,last:null,veh:tgt});}
function rocketHit(r){const B=r.B;FXS.explosion(B,r.veh?1.15:0.95,{dirt:!r.veh});
  if(r.veh&&r.veh.v){r.veh.v.st='dead';for(let i=0;i<12;i++)FXS.puff('fire',{p:B,v:[rnd(-6,6),rnd(1,8),rnd(-6,6)],size:0.05,grow:0,life:rnd(0.3,0.8),alpha:1,fin:0.004,c:FXL(0xffd07a),drag:0.4,g:1,wind:0});}}
function clearFx(){FXS.clear();ROCK.forEach(r=>scene.remove(r.m));ROCK.length=0;}
const _rv=new THREE.Vector3();
function fxFrame(dt,camDist){
  for(let k=ROCK.length-1;k>=0;k--){const r=ROCK[k];r.t=(r.t||0)+dt*1000;const p=r.t/r.dur;
    if(p>=1){scene.remove(r.m);ROCK.splice(k,1);rocketHit(r);continue;}
    const x=lerp(r.A[0],r.B[0],p),z=lerp(r.A[2],r.B[2],p),y=lerp(r.A[1],r.B[1],p)+Math.sin(Math.PI*p)*1.2;
    r.m.position.set(x,y,z);r.m.lookAt(r.B[0],r.B[1],r.B[2]);
    const o=r.last||r.A,n=Math.max(1,Math.ceil(Math.hypot(x-o[0],y-o[1],z-o[2])/1.1));
    for(let i=1;i<=n;i++){const f=i/n;FXS.puff('soft',{p:[lerp(o[0],x,f),lerp(o[1],y,f),lerp(o[2],z,f)],size:0.14,grow:0.5,life:rnd(1.6,2.6),alpha:0.45,fin:0.03,c:fxGrey(),drag:1,rise:0.15,wind:0.6,turb:0.15});}
    r.last=[x,y,z];}
  FXS.update(dt);
  /* les traçantes gardent une épaisseur lisible quelle que soit la distance */
  const w=(0.1+0.0011*camDist)/0.06;for(let k=0;k<FXS.tr.length;k++)FXS.tr[k].m.scale.set(w,w,1.6);
}
/* =================== caméra de vol libre =================== */
const fly={x:0,y:0,z:0,yaw:0,pitch:0,spd:26,keys:{},on:false};
const FLYHINT='Glisser pour regarder · ZQSD ou WASD · Espace et C pour l\'altitude · Maj pour accélérer';
function flyFrom(){const p=camera.position;fly.x=p.x;fly.y=p.y;fly.z=p.z;
  const d=_rv.set(0,0,-1).applyQuaternion(camera.quaternion);fly.yaw=Math.atan2(-d.x,-d.z);fly.pitch=clamp(Math.asin(clamp(d.y,-1,1)),-1.45,1.45);fly.on=true;}
function flyStep(dt){const k=fly.keys,f=(k.z||k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0),rgt=(k.d||k.arrowright?1:0)-(k.q||k.a||k.arrowleft?1:0),up=(k[' ']?1:0)-(k.c?1:0);
  const v=fly.spd*(k.shift?3.2:1)*dt,cy=Math.cos(fly.yaw),sy=Math.sin(fly.yaw),cp=Math.cos(fly.pitch),sp=Math.sin(fly.pitch);
  fly.x+=(-sy*cp*f+cy*rgt)*v;fly.z+=(-cy*cp*f-sy*rgt)*v;fly.y+=(sp*f+up)*v;
  fly.x=clamp(fly.x,X0,-X0);fly.z=clamp(fly.z,Z0,-Z0);fly.y=clamp(fly.y,Y(fly.x,fly.z)+1.2,900);
  camera.position.set(fly.x,fly.y,fly.z);camera.lookAt(fly.x-sy*cp,fly.y+sp,fly.z-cy*cp);camera.updateMatrixWorld();}
let routeLine=null;
function setRoute(){if(routeLine){scene.remove(routeLine);routeLine.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
  routeLine=new THREE.Group();const mat=new THREE.MeshBasicMaterial({color:0xe3b23c,depthTest:false,transparent:true,opacity:0.85,fog:false});
  const pts=PLAN.route,c=cumOf(pts),L=c[c.length-1],box=new THREE.BoxGeometry(1,1,1),q=new THREE.Quaternion(),z=new THREE.Vector3(0,0,1);
  const n=Math.floor(L/7);const im=new THREE.InstancedMesh(box,mat,Math.max(1,n));const m=new THREE.Matrix4();
  for(let k=0;k<n;k++){const a=polyAt(pts,c,k*7+1),b=polyAt(pts,c,k*7+5);const A=new THREE.Vector3(a.p[0],Y(a.p[0],a.p[1])+0.8,a.p[1]),B=new THREE.Vector3(b.p[0],Y(b.p[0],b.p[1])+0.8,b.p[1]);
    const d=B.clone().sub(A),l=d.length();q.setFromUnitVectors(z,d.normalize());m.compose(A.add(B).multiplyScalar(0.5),q,new THREE.Vector3(1.1,0.5,l));im.setMatrixAt(k,m);}
  im.renderOrder=8;routeLine.add(im);routeLine.visible=false;scene.add(routeLine);}

let i=0,playing=true,timer=null,laterT=[],speed=1,anim={},fireL=[],lastFire={},stepT0=0;
let visMode='auto',contOn=1,camMode='auto';
const user={az:0,el:0,zoom:1};
let camA=null,camB=null,camT0=0,camDur=1,camCur=null;
function holdTime(){const s=STEPS[i];let m=0;for(const id in s.moves){const v=s.moves[id];m=Math.max(m,v.delay+v.dur);}return Math.max(7500,m+2600)/speed;}
function updateProgress(){segs.forEach((f,n)=>{f.style.transition='none';f.style.width=n<i?'100%':(n>i?'0%':(playing?'0%':'100%'));});
  if(playing&&segs[i]){const f=segs[i];void f.offsetWidth;f.style.transition='width '+holdTime()+'ms linear';f.style.width='100%';}}
function schedule(){clearTimeout(timer);if(!playing)return;timer=setTimeout(()=>{if(i<STEPS.length-1)goTo(i+1);else setPlaying(false,true);},holdTime());}
function applyVis(){const s=STEPS[i];tUni.uVisOn.value=visMode==='on'?1:visMode==='off'?0:(s&&s.showVis?1:0);}
function camSpec(c){if(c.follow){const u=UNITS[c.follow];return {t:[u.x+PLAN.T0[0]*25,u.z+PLAN.T0[1]*25],az:c.az,el:c.el,dist:c.dist};}return c;}
function lerpCam(a,b,k){const o={t:[lerp(a.t[0],b.t[0],k),lerp(a.t[1],b.t[1],k)],el:lerp(a.el,b.el,k),dist:lerp(a.dist,b.dist,k)};const da=((b.az-a.az+540)%360)-180;o.az=a.az+da*k;return o;}
function camPose(c){const T=PLAN.T0,L=PLAN.L0,az=(c.az+user.az)*Math.PI/180,el=clamp(c.el+user.el,5,88)*Math.PI/180,R=c.dist*user.zoom;
  const dx=(Math.cos(az)*T[0]+Math.sin(az)*L[0])*Math.cos(el)*R,dz=(Math.cos(az)*T[1]+Math.sin(az)*L[1])*Math.cos(el)*R;
  const ty=Y(c.t[0],c.t[1])+2;let cx=c.t[0]+dx,cz=c.t[1]+dz,cy=ty+Math.sin(el)*R;cy=Math.max(cy,Y(cx,cz)+Math.max(2.5,Math.min(32,0.3*R)));return {p:[cx,cy,cz],t:[c.t[0],ty,c.t[1]]};}

function goTo(n){
  i=n;const s=STEPS[n],st=STATE[n],now=performance.now();stepT0=now;
  laterT.forEach(clearTimeout);laterT=[];anim={};
  for(const id in UNITS){const u=UNITS[id],v=st[id];u.x=v.pos[0];u.z=v.pos[1];u.face=v.face;setDead(u,v.dead,true);setPost(u,v.post);u.vis=v.vis;u.g.visible=v.vis;placeUnit(u);}
  for(const id in s.moves){const m=s.moves[id],u=UNITS[id];const pts=[[u.x,u.z]].concat(m.pts);const c=cumOf(pts);anim[id]={p:pts,c,t0:now+m.delay/speed,dur:m.dur/speed,post:m.post,face:m.face,lin:n===0,gait:m.gait};}
  if(s.showE)laterT.push(setTimeout(()=>ENE.forEach(id=>{UNITS[id].g.visible=true;UNITS[id].vis=true;}),0));
  fireL=(s.fires||[]).slice();lastFire={};
  if(s.cease)laterT.push(setTimeout(()=>{fireL=fireL.filter(f=>s.cease.ids.indexOf(f[0])<0);$('phase').textContent=PH[s.ph]+' · '+(s.cease.label||'cessez-le-feu');},s.cease.t/speed));
  if(s.rocket){const at=UNITS[s.rocket.from],tr=s.rocket.t/speed;
    const rt=s.rocket.to==='veh'?[PLAN.vTarget.x,PLAN.vTarget.z]:[UNITS[s.rocket.to].x,UNITS[s.rocket.to].z];
    laterT.push(setTimeout(()=>{if(!at.dead&&!anim[at.id]){at.back=at.post;at.face=face([at.x,at.z],rt);setPost(at,'kneel');placeUnit(at);}},Math.max(0,tr-750/speed)));
    laterT.push(setTimeout(()=>fireRocket(s.rocket.from,s.rocket.to,performance.now()),tr));
    laterT.push(setTimeout(()=>{if(!at.dead&&at.back){setPost(at,at.back);at.back=null;}},tr+1600/speed));}
  if(s.kill)laterT.push(setTimeout(()=>{s.kill.ids.forEach(id=>{const u=UNITS[id];if(u&&!u.dead)fxImpact(u.x,Y(u.x,u.z)+0.4,u.z,false);setDead(u,true);});fireL=fireL.filter(f=>s.kill.ids.indexOf(f[0])<0&&s.kill.ids.indexOf(f[1])<0);},s.kill.t/speed));
  if(G.vehInst)G.vehInst.forEach(v=>{v.st=(n>2&&PLAN.vTarget&&PLAN.vTarget.v===v)?'dead':'stop';});
  if(!s.smokeKeep)clearFx();else{ROCK.forEach(r=>scene.remove(r.m));ROCK.length=0;}
  if(s.smoke)s.smoke.forEach((p,k)=>laterT.push(setTimeout(()=>smokePot(p[0],p[1]),(300+k*350)/speed)));
  if(s.smokeKeep&&!FXS.em.length&&STEPS[n-1]&&STEPS[n-1].smoke){STEPS[n-1].smoke.forEach(p=>smokePot(p[0],p[1]));for(let k=0;k<44;k++)FXS.update(0.15);}
  if(routeLine)routeLine.visible=!!s.showRoute;applyVis();
  camA=camCur?camCur:camSpec(s.cam);if(camMode==='auto'){camA={t:camA.t.slice(),az:camA.az+user.az,el:clamp(camA.el+user.el,5,88),dist:camA.dist*user.zoom};user.az=0;user.el=0;user.zoom=1;}
  camB=s.cam;camT0=now;camDur=(n===0&&!camCur?1:2200)/speed;
  phEls.forEach((e,pi)=>e.classList.toggle('cur',pi===s.ph));$('clock').textContent=s.clock;$('phase').textContent=PH[s.ph];
  cap.classList.add('fade');setTimeout(()=>{$('stepno').textContent='Étape '+(n+1)+' sur '+STEPS.length;$('steptitle').textContent=s.title;$('steptext').textContent=s.text;cap.classList.remove('fade');},180);
  updateProgress();schedule();
}
function setPlaying(v,ended){playing=v;playBtn.textContent=v?'Pause':(ended?'Rejouer':'Lecture');
  if(v&&playBtn.dataset.ended==='1'){playBtn.dataset.ended='';goTo(0);return;}playBtn.dataset.ended=ended?'1':'';updateProgress();schedule();}
playBtn.onclick=()=>setPlaying(!playing);
$('prev').onclick=()=>{playBtn.dataset.ended='';goTo(Math.max(0,i-1));};
$('next').onclick=()=>{playBtn.dataset.ended='';goTo(Math.min(STEPS.length-1,i+1));};
const speeds=[1,1.5,2,0.5];
$('speed').onclick=()=>{speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];$('speed').textContent=String(speed).replace('.',',')+'×';goTo(i);};
const FLYK={'z':1,'w':1,'s':1,'q':1,'a':1,'d':1,'c':1,' ':1,'shift':1,'arrowup':1,'arrowdown':1,'arrowleft':1,'arrowright':1};
document.addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();
  if(camMode==='vol'&&FLYK[k]){e.preventDefault();fly.keys[k]=1;return;}
  if(e.key==='ArrowRight')$('next').click();else if(e.key==='ArrowLeft')$('prev').click();else if(e.key===' '){e.preventDefault();playBtn.click();}});
document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(fly.keys[k])delete fly.keys[k];});
window.addEventListener('blur',()=>{fly.keys={};});
function seg3(id,cb){const box=$(id);box.querySelectorAll('button').forEach(b=>b.onclick=()=>{box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));cb(b.dataset.v);});}
seg3('vegSel',v=>{VEG.frac=+v;applyVeg();});
seg3('visSel',v=>{visMode=v;applyVis();});
seg3('contSel',v=>{tUni.uCont.value=+v;});
seg3('camSel',setCamMode);
function setCamMode(v){camMode=v;const vol=v==='vol';if(vol)flyFrom();else{fly.on=false;fly.keys={};}
  if(VIEW!=='carte')$('hint').textContent=vol?FLYHINT:HINT3D;}
seg3('sizeSel',v=>setScale(+v));
seg3('ambSel',v=>{setAmb(v);if(v==='neige')setVariant('neige');else if(UVAR==='neige')setVariant('std');});
seg3('varSel',v=>setVariant(v));
let PALKEY='lisible';
seg3('palSel',v=>{PALKEY=v;rebuildUnits(TEAM.concat(ENE));(G&&G.vehInst||[]).forEach(v=>v.kit.teindre(PALKEY,v.kit.ton));});
seg3('shSel',v=>{renderer.shadowMap.enabled=v==='1';scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.needsUpdate=true;});});});
seg3('viewSel',v=>setView(v));
(function(){const box=$('roles');if(!box)return;['FUS','CE','CDG','RAD','MED','AT','DRO'].forEach(r=>{const d=document.createElement('span');const c=document.createElement('canvas');c.width=c.height=48;c.setAttribute('aria-hidden','true');
  const x=c.getContext('2d');if(x&&x.beginPath)drawMarker(x,48,48,'f',r);d.appendChild(c);d.appendChild(document.createTextNode(ROLENAME[r]));box.appendChild(d);});})();

/* caméra manuelle */
let drag=null;const ptrs=new Map();
canvas.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId);}catch(_){}drag={x:e.clientX,y:e.clientY,az:user.az,el:user.el,pd:null,z:user.zoom,px:mapv.px,pz:mapv.pz,fy:fly.yaw,fp:fly.pitch};});
canvas.addEventListener('pointermove',e=>{if(!drag)return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size>=2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.pd===null){drag.pd=d;drag.z=user.zoom;}user.zoom=clamp(drag.z*drag.pd/d,0.2,5);return;}
  if(VIEW==='carte'){const k=mapv.span/(canvas.clientWidth||1);mapv.px=drag.px-(e.clientX-drag.x)*k;mapv.pz=drag.pz-(e.clientY-drag.y)*k;return;}
  if(camMode==='vol'){fly.yaw=drag.fy-(e.clientX-drag.x)*0.004;fly.pitch=clamp(drag.fp-(e.clientY-drag.y)*0.003,-1.45,1.45);return;}
  user.az=drag.az-(e.clientX-drag.x)*0.3;user.el=clamp(drag.el+(e.clientY-drag.y)*0.2,-70,70);});
const up=e=>{ptrs.delete(e.pointerId);if(!ptrs.size)drag=null;};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(VIEW==='carte'){mapv.span=clamp(mapv.span*Math.exp(e.deltaY*0.0012),110,1500);return;}if(camMode==='vol'){fly.spd=clamp(fly.spd*Math.exp(-e.deltaY*0.0012),3,400);return;}user.zoom=clamp(user.zoom*Math.exp(e.deltaY*0.0012),0.2,5);},{passive:false});
canvas.addEventListener('dblclick',()=>{user.az=0;user.el=0;user.zoom=1;mapv.px=mapv.pz=0;mapv.span=520;});
function resize(){const st=$('stage'),w=st.clientWidth,h=st.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();

/* boucle */
function ease(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;}
const _mz=new THREE.Vector3();
function muzzle(u){if(u.model&&u.eq.muzzle){const p=u.eq.muzzle.getWorldPosition(_mz);return [p.x,p.y,p.z];}const h=u.model?(u.base==='prone'?0.35:u.base==='kneel'?1.0:1.35):(u.post==='prone'?0.4:1.3);return [u.x+Math.sin(u.face)*0.5*USCALE,Y(u.x,u.z)+h*USCALE,u.z+Math.cos(u.face)*0.5*USCALE];}
let lastNow=0;
function frame(now){const dt=lastNow?Math.min(0.1,(now-lastNow)/1000):0;lastNow=now;
  if(!PLAN){requestAnimationFrame(frame);return;}
  for(const id in anim){const a=anim[id],u=UNITS[id];const p=clamp((now-a.t0)/a.dur,0,1),k=a.lin?p:ease(p),L=a.c[a.c.length-1];
    if(L>0.3){const s=k*L;const r=polyAt(a.p,a.c,s);u.x=r.p[0];u.z=r.p[1];if(p>0&&p<1){setMoving(u,a.gait,L/(a.dur/1000));u.face=Math.atan2(r.t[0],r.t[1]);}}
    if(p>=1){setPost(u,a.post);u.face=a.face;delete anim[id];}
    placeUnit(u);}
  {const tire={};fireL.forEach(f=>{tire[f[0]]=1;});
    for(const id in UNITS){const u=UNITS[id];if(!u.model||u.dead||anim[id])continue;if(PT[u.cur].once&&u.act[u.cur].isRunning())continue;
      const b=u.post==='prone'?'prone':u.post==='kneel'?'kneel':u.post==='aim'?'aim':'idle',lance=u.eq.tubeFront&&(b==='kneel'||b==='aim');
      playA(u,tire[id]&&u.vis&&!lance?FIREK[b]:b,1);}}
  for(const id in UNITS)updateUnit(UNITS[id],dt);
  fireL.forEach(f=>{const sh=UNITS[f[0]];if(!sh||sh.dead||!sh.vis)return;if(sh.model&&sh.eq.tubeFront&&(sh.base==='kneel'||sh.base==='aim'))return;const key=f[0]+'>'+f[1];const rate=f[0]==='e1'?80:190;
    if(!lastFire[key]||now-lastFire[key]>rate*(0.7+Math.random()*0.6)/Math.max(speed,0.5)){lastFire[key]=now;const tg=UNITS[f[1]];if(!tg)return;
      const j=()=>(Math.random()-.5)*2.4;sh.flash=0.05;spawnTracer(muzzle(sh),[tg.x+j(),Y(tg.x,tg.z)+0.5*USCALE+j()*0.3,tg.z+j()],f[0][0]==='e');}});
  const cd=camera.position.distanceTo(_rv.set(camCur?camCur.t[0]:0,0,camCur?camCur.t[1]:0));
  fxFrame(Math.min(0.08,dt*speed),VIEW==='carte'?mapv.span*0.9:cd);
  if(G.vehInst)G.vehInst.forEach(v=>v.update(dt*speed,v.st||'stop'));
  /* drone */
  const sd=STEPS[i];if(!sd||!sd.drone)drone.visible=false;else{drone.visible=true;const D=PLAN.dorb,ang=now/1000*0.3,op=[D.c[0]+Math.cos(ang)*D.r,Y(D.c[0],D.c[1])+D.alt,D.c[1]+Math.sin(ang)*D.r];let pos=op;
    if(sd.drone==='launch'){const k=clamp((now-stepT0)/(5000/speed),0,1),u=UNITS.DRO,a=[u.x,Y(u.x,u.z)+1.5,u.z],up=[a[0],a[1]+35,a[2]];
      if(k<0.35){const q=ease(k/0.35);pos=[a[0],lerp(a[1],up[1],q),a[2]];}else{const q=ease((k-0.35)/0.65);pos=[lerp(up[0],op[0],q),lerp(up[1],op[1],q),lerp(up[2],op[2],q)];}}
    drone.position.set(pos[0],pos[1],pos[2]);drone.rotation.y=-ang;droneRot.forEach((r,k)=>{r.rotation.y=now/30*(k%2?1:-1);});}
  const kc=ease(clamp((now-camT0)/camDur,0,1));let c=lerpCam(camSpec(camA),camSpec(camB),kc);
  if(camMode==='auto'&&playing)user.az+=0.015;
  camCur=c;const pose=camPose(c);camera.position.set(pose.p[0],pose.p[1],pose.p[2]);camera.lookAt(pose.t[0],pose.t[1],pose.t[2]);
  if(VIEW==='carte'){mapFrame(c);renderer.render(scene,ocam);requestAnimationFrame(frame);return;}
  if(camMode==='vol'){flyStep(dt);const f=_rv.set(0,0,-1).applyQuaternion(camera.quaternion);aimSun(fly.x+f.x*55,Y(fly.x,fly.z),fly.z+f.z*55,clamp(60+fly.y*1.4,70,420));}
  else aimSun(pose.t[0],pose.t[1],pose.t[2],clamp(c.dist*user.zoom*0.6,70,420));renderer.shadowMap.needsUpdate=((SHF++)&1)===0;
  renderer.render(scene,camera);requestAnimationFrame(frame);
}

/* =================== nouveau terrain =================== */
function readSeed(){try{const m=(location.hash||'').match(/t=(\d+)/);if(m)return +m[1];}catch(e){}return 1+Math.floor(Math.random()*99999);}
function load(seed){
  const l=$('loading');l.hidden=false;l.textContent='Génération du terrain n° '+seed+'…';
  setTimeout(()=>{
    try{generate(seed);buildWorld();PLAN=DRILL.plan();DRILL.steps();setRoute();buildPhaseBar();}
    catch(e){fail('Erreur de génération : '+e.message);console.error(e);return;}
    try{history.replaceState(null,'','#t='+seed);}catch(e){}
    $('seedInput').value=seed;
    $('terrainInfo').innerHTML='Terrain n° <b>'+seed+'</b><br>Dénivelé <b>'+Math.round(G.hmax-G.hmin)+' m</b> · forêt <b>'+G.forestPct+' %</b>'+(PLAN.hud?'<br>'+PLAN.hud:'');
    camCur=null;clearFx();l.hidden=true;goTo(0);
  },40);
}
$('newSeed').onclick=()=>load(1+Math.floor(Math.random()*99999));
$('loadSeed').onclick=()=>{const v=parseInt($('seedInput').value,10);if(v>0)load(v);};
$('seedInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('loadSeed').click();});
try{if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){playing=false;playBtn.textContent='Lecture';}}catch(e){}
function boot(){createUnits();requestAnimationFrame(frame);load(readSeed());}
if(THREE.GLTFLoader&&THREE.SkeletonUtils){const L=$('loading');L.textContent='Chargement des personnages et des véhicules…';let reste=2,done=false;
  const fin=()=>{if(done)return;done=true;clearTimeout(to);boot();},un=()=>{if(--reste<=0)fin();},to=setTimeout(fin,90000);
  Vehicules.precharger(['pickup','berline','van'],un);
  new THREE.GLTFLoader().load('lib/soldat_kit.glb',gl=>{try{prepModel(gl);}catch(e){console.error(e);MODEL=null;}un();},
    ev=>{if(ev&&ev.total)L.textContent='Chargement des personnages… '+Math.round(100*ev.loaded/ev.total)+' %';},e=>{console.warn('modèle indisponible',e);un();});}
else boot();
window.__tr={look(id,az,el,d){const u=UNITS[id];camA=camB={t:[u.x,u.z],az,el,dist:d};camT0=0;camDur=1;},mapv,setView,FINE:()=>FINE,fxs:FXS,fly,setVariant,lookAt(p,az,el,d){camA=camB={t:[p[0],p[1]],az,el,dist:d};camT0=0;camDur=1;user.az=0;user.el=0;user.zoom=1;},scene,renderer,user,get cam(){return camCur;},FDBG,get G(){return G;},get PLAN(){return PLAN;},get STEPS(){return STEPS;},CL,Hg,TD,VIS4,buildTexture,TXW,TXH,GX,GZ,GX4,GZ4,X0,Z0,load,UNITS,los,C};
