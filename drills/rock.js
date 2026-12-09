/* =========================================================
   Scénario : rock à droite — déplacement latéral par bonds, feu constant.
   Le moteur (engine.js) fournit le terrain, les personnages, les effets et l'interface ;
   ce fichier ne décrit que la manœuvre.
   Principe : le groupe fixé de face se décale sur le côté par bonds successifs.
   Une équipe tire pendant que l'autre se décale, puis les rôles s'inversent :
   le feu vers l'ennemi ne tombe jamais, et le groupe sort de la zone battue
   en gagnant un angle d'écharpe sur la position ennemie.
   ========================================================= */
const DRILL={
id:'rock',
phases:['Progression','Contact','Rock','En place'],
enemies:['e1','e2','e3','e4','e5'],
enemyRole:k=>k===0?'MG':'FUS',

plan(){
  const M=G.tracks[0],ct=G.contact;
  const fr=s=>polyAt(M.pts,M.cum,s),at=(s,lat)=>{const f=fr(s);return [f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat];};
  const sL=ct.sL,sE=ct.sE,F0=fr(sL),T0=F0.t,L0=F0.l;
  /* lat > 0 = gauche du groupe face à l'ennemi ; le rock se fait donc vers les lat négatifs */
  const OFF=[0,-8,-16,-24,-34,-38,-42,-52,-60,-68,-76],LAT=[0,1,-1,0.8,0,-1.4,1.4,-0.8,1,-1,0];
  const col={};TEAM.forEach((id,k)=>col[id]={s:sL+OFF[k],lat:LAT[k],p:at(sL+OFF[k],LAT[k])});
  const lead=col.aCE.p;
  /* ennemi : cinq hommes dont une arme automatique, en position face à la piste */
  const nomE=[[-2,-18],[0,-9],[1,0],[0,9],[-1,18]];let usedE=[];
  /* une embuscade qui ne voit pas la piste n'existe pas : la vue sur la tête de colonne prime */
  const eScore=(p,t)=>{let s=CSC[t]*2+(shelter(p,lead).prot?2:0);
    if(los(p[0],p[1],0.7,lead[0],lead[1],1.6))s+=24;
    usedE.forEach(u=>{if(dist(u,p)<5)s-=6;});return s;};
  const mkEN=s0=>{usedE=[];const o={};ENE.forEach((id,k)=>{const c=at(s0+nomE[k][0],nomE[k][1]);
    let p=searchSpot(c,14,eScore);
    if(!los(p[0],p[1],0.7,lead[0],lead[1],1.6))p=searchSpot(c,26,eScore);
    o[id]=p;usedE.push(p);});return o;};
  /* en terrain fermé, une embuscade ne se déclenche pas à 80 m : on rapproche la position
     jusqu'à ce qu'elle voie réellement la tête de colonne. */
  let sEu=sE,EN=mkEN(sEu);
  const nSeeL=o=>ENE.filter(id=>los(o[id][0],o[id][1],0.7,lead[0],lead[1],1.6)).length;
  for(let k=0;k<4&&nSeeL(EN)<2;k++){sEu=sL+(sEu-sL)*0.72;EN=mkEN(sEu);}
  const EC=[0,1].map(a=>ENE.reduce((s,id)=>s+EN[id][a],0)/ENE.length);
  const dContact=Math.round(dist(lead,EC)/5)*5;
  const enemyCov=dominant(ENE.map(id=>clAt(EN[id][0],EN[id][1])),[C.PIS]);
  let used=[];const crowd=p=>used.reduce((s,u)=>s+(dist(u,p)<4?5:0),0);
  const seesWho=p=>ENE.filter(id=>los(p[0],p[1],1.05,EN[id][0],EN[id][1],0.8));
  const fireSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);
    /* une position de tir qui ne voit pas l'objectif ne sert à rien : la vue passe avant l'abri */
    return Math.min(2,seesWho(p).length)*3.2+(sh.prot?2.4:sh.how==='mask'?0.6:0)-(t===C.PIS?0.4:0)-crowd(p);});used.push(p);return p;};
  const coverSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);return (sh.prot?3:sh.how==='mask'?1:0)+CSC[t]*0.5-crowd(p);});used.push(p);return p;};
  /* riposte immédiate, puis ligne de l'équipe A au contact */
  const S1={aCE:fireSpot(at(sL+2,-3),9),aFUS1:fireSpot(at(sL-5,4),9)};used=[];
  const Aline={aCE:fireSpot(at(sL+3,-4),7),aFUS1:fireSpot(at(sL+3,5),7),aAT:fireSpot(at(sL+2,12),8),aFUS2:fireSpot(at(sL+2,-11),8)};
  const cmd={CDG:coverSpot(at(sL-8,0),7)};
  cmd.RAD=coverSpot([cmd.CDG[0]-T0[0]*3+L0[0]*2.5,cmd.CDG[1]-T0[1]*3+L0[1]*2.5],4);
  cmd.DRO=coverSpot([cmd.CDG[0]-T0[0]*3-L0[0]*2.5,cmd.CDG[1]-T0[1]*3-L0[1]*2.5],4);
  const BID=['bCE','bFUS1','bFUS2','bMED'],Bwait={};BID.forEach(id=>Bwait[id]=coverSpot(col[id].p,6));
  const sh1=shelter(S1.aCE,EC),shA={};['aCE','aFUS1','aAT','aFUS2'].forEach(id=>shA[id]=shelter(Aline[id],EC));
  computeVis(ENE.map(id=>EN[id]),EC,520);
  /* de combien se décaler ? on compare des lignes de plus en plus à droite :
     couvert, vue sur l'ennemi, angle d'écharpe gagné, et praticabilité du cheminement */
  const angAt=p=>{const u=[lead[0]-EC[0],lead[1]-EC[1]],v=[p[0]-EC[0],p[1]-EC[1]];
    const d=(u[0]*v[0]+u[1]*v[1])/((Math.hypot(u[0],u[1])||1)*(Math.hypot(v[0],v[1])||1));
    return Math.acos(clamp(d,-1,1))*180/Math.PI;};
  /* un rock reste au contact : la nouvelle ligne doit voir l'ennemi, sinon ce n'est plus un rock mais un décrochage */
  const dIni=dist(lead,EC),HALF=14;
  /* Le rock se fait sur un arc centré sur la position ennemie : le groupe change d'angle
     sans se rapprocher ni s'éloigner. C'est la seule façon de garder la vue — et donc le feu —
     sur l'objectif : un décalage perpendiculaire à l'axe allonge la distance et ferme les vues. */
  const U0=[(lead[0]-EC[0])/(dIni||1),(lead[1]-EC[1])/(dIni||1)],PERP=[-U0[1],U0[0]];
  const sgn=(PERP[0]*(-L0[0])+PERP[1]*(-L0[1]))>=0?1:-1;
  const arc=(R,D)=>{const th=sgn*D/(R||1),c=Math.cos(th),s=Math.sin(th);
    const u=[U0[0]*c-U0[1]*s,U0[0]*s+U0[1]*c];
    return {p:[EC[0]+u[0]*R,EC[1]+u[1]*R],u:u,tg:[-u[1]*sgn,u[0]*sgn]};};
  const RA=Math.max(45,dIni),RB=RA,RP=RA+12,RC=RA+26;
  const aPt=(a,lo,ra)=>[a.p[0]+a.tg[0]*lo+a.u[0]*ra,a.p[1]+a.tg[1]*lo+a.u[1]*ra];
  const lanePts=a=>{const o=[];for(let lo=-12;lo<=12;lo+=12)for(let ra=-6;ra<=6;ra+=6)o.push(aPt(a,lo,ra));return o;};
  const cands=[];
  for(let D=28;D<=120;D+=8){
    if(D/RA>1.15)break;                       /* au-delà de ~65° on déborde, on ne rocke plus */
    const aA=arc(RA,D-HALF),aB=arc(RB,D+HALF);
    if(!inMap(aA.p[0],aA.p[1],25)||!inMap(aB.p[0],aB.p[1],25))break;
    let cov=0,n=0,bad=0,sA=0,sB=0;
    /* on échantillonne chaque emplacement de ligne comme le fera la recherche de poste :
       neuf points, sur la largeur de l'équipe et sur 12 m de profondeur */
    const PA=lanePts(aA),PB=lanePts(aB);
    PA.concat(PB).forEach((p,i)=>{const q=cidx(p[0],p[1]);if(q<0)return;n++;
      const t=CL[q];if(t===C.EAU||t===C.BAT||t===C.MURH||t===C.RON)bad++;
      if(shelter(p,EC).prot)cov++;
      if(seesWho(p).length){if(i<PA.length)sA++;else sB++;}});
    if(!n)continue;const see=sA+sB;
    let cost=0,m=0;for(let d=8;d<=D+HALF;d+=8){const p=arc(RP,d).p,q=cidx(p[0],p[1]);if(q<0)continue;m++;
      const t=CL[q];cost+=MCOST[t]+(t===C.EAU||t===C.MAR?8:0)+(t===C.BAT||t===C.MURH||t===C.RON?6:0)+(SBL[q]?2:0)+(SL[q]>0.45?3:0);}
    const ang=D/RA*180/Math.PI;
    const sc=(see/n)*4.5+(cov/n)*3+Math.min(ang,45)/12-(bad/n)*3-(m?cost/m:9)*0.08;
    cands.push({D,sc,cov:cov/n,see:see/n,sA,sB,ang});}
  /* chaque équipe doit pouvoir tirer depuis la nouvelle ligne, et l'écharpe doit être réelle */
  const ok=cands.filter(c=>c.D>=40&&c.sA>=2&&c.sB>=2&&c.ang>=22);
  let best;
  if(ok.length)best=ok.reduce((a,b)=>b.sc>a.sc?b:a);
  else if(cands.length){
    /* terrain fermé : aucun décalage ne donne la vue aux deux équipes. On prend alors
       celui qui en donne le plus, et les textes diront que l'appui reste aveugle. */
    const key=c=>Math.min(c.sA,c.sB)*100+c.see*40+c.sc;
    best=cands.reduce((a,b)=>key(b)>key(a)?b:a);}
  else best={D:Math.min(60,RA*0.6),cov:0,see:0,sA:0,sB:0,ang:Math.min(60,RA*0.6)/RA*180/Math.PI};
  const D3=Math.round(best.D),D1=Math.round(D3*0.5/5)*5,D2=D3-HALF;
  /* un tireur ne doit pas tirer par-dessus ses camarades */
  const crossFire=(p,others)=>{let bad=0;const dx=EC[0]-p[0],dz=EC[1]-p[1],L2d=dx*dx+dz*dz||1;
    others.forEach(o=>{let t=((o[0]-p[0])*dx+(o[1]-p[1])*dz)/L2d;if(t<0.03||t>1)return;const ex=p[0]+dx*t-o[0],ez=p[1]+dz*t-o[1];if(ex*ex+ez*ez<15*15)bad++;});return bad;};
  const laneOf=(a,ids,gap,avoid,fire)=>{used=[];const o={};
    ids.forEach((id,k)=>{const off=(k-(ids.length-1)/2)*gap,c=aPt(a,off,0);
      o[id]=searchSpot(c,fire?16:12,(p,t)=>{const sh=shelter(p,EC),nv=seesWho(p).length;
        /* sur une ligne de feu, voir l'ennemi passe avant le couvert : sinon la ligne est inutile */
        return (fire?Math.min(2,nv)*3.4+(sh.prot?2.4:sh.how==='mask'?0.3:0)
                   :Math.min(3,nv)*2.4+(sh.prot?3.4:sh.how==='mask'?1:0))
               +CSC[t]*0.6-crowd(p)-crossFire(p,avoid)*4;});
      used.push(o[id]);});return o;};
  const BF=['bCE','bFUS1','bFUS2'],AF=['aCE','aFUS1','aAT','aFUS2'];
  const a1=arc(RB,D1),a2=arc(RA,D2),a3=arc(RB,D3+HALF);
  const B1=laneOf(a1,BF,8,Object.values(Aline),1);
  B1.bMED=coverSpot(aPt(a1,-13,9),7);
  const A2=laneOf(a2,AF,8,Object.values(B1),1);
  const B3=laneOf(a3,BF,8,Object.values(A2),1);
  B3.bMED=coverSpot(aPt(a3,-13,9),7);
  used=[];
  const aC=arc(RC,D3);
  const cmd2={CDG:coverSpot(aC.p,9)};
  cmd2.RAD=coverSpot(aPt(aC,-3.5,3),4);
  cmd2.DRO=coverSpot(aPt(aC,3.5,3),4);
  /* qui voit quoi, ligne par ligne — dans les deux sens */
  const pairs=(o,ids)=>{const out=[];ids.forEach(id=>{const w=seesWho(o[id]);if(w.length)out.push([id,w[Math.floor(w.length/2)]]);});return out;};
  const epairs=(o,ids)=>{const out=[];ENE.forEach(e=>{const c=ids.filter(id=>los(EN[e][0],EN[e][1],0.8,o[id][0],o[id][1],1.05));
    if(c.length)out.push([e,c[Math.floor(c.length/2)]]);});return out;};
  const fA0=pairs(Aline,AF),fB1=pairs(B1,BF),fA2=pairs(A2,AF),fB3=pairs(B3,BF);
  const fin={};AF.forEach(id=>fin[id]=A2[id]);BF.forEach(id=>fin[id]=B3[id]);
  const eA0=epairs(Aline,AF),eB1=epairs(B1,BF),eA2=epairs(A2,AF),eFin=epairs(fin,AF.concat(BF));
  const rp=[at(sL+1,0)];for(let d=0;d<=D3+HALF;d+=8)rp.push(arc(RP,d).p);
  const route=chaikin(rp,1);
  /* fumigènes : seulement si le cheminement latéral est largement vu */
  const pathSeen=(()=>{let v=0,n=0;for(let d=10;d<=D3+HALF;d+=10){const p=arc(RP,d).p;n++;if(visAt(p[0],p[1]))v++;}return n?v/n:0;})();
  const smoke=[];if(pathSeen>0.3){const b=Aline.aCE,d=[EC[0]-b[0],EC[1]-b[1]],l=Math.hypot(d[0],d[1])||1,u=[d[0]/l,d[1]/l],TG0=arc(RA,0).tg,adv=Math.min(32,dIni*0.4);
    [0,D1*0.6].forEach(o=>{const p=[b[0]+u[0]*adv+TG0[0]*o,b[1]+u[1]*adv+TG0[1]*o];if(inMap(p[0],p[1],6)&&clAt(p[0],p[1])!==C.EAU&&clAt(p[0],p[1])!==C.BAT)smoke.push(p);});}
  /* textes */
  const L1c=[],R1c=[];for(let s=sL-40;s<=sL+40;s+=6)for(let l=12;l<=45;l+=6){const a=at(s,l),b=at(s,-l);L1c.push(clAt(a[0],a[1]));R1c.push(clAt(b[0],b[1]));}
  const dl1=dominant(L1c,[C.PIS]),dr1=dominant(R1c,[C.PIS]);
  const progTxt=dl1===dr1?` à travers ${NAMEI[dl1]}`:` entre ${NAMEI[dl1]} à gauche et ${NAMEI[dr1]} à droite`;
  const aCover=joinFr(AF.map(id=>shA[id].prot?howTxt(shA[id].how):null));
  const unprot=AF.filter(id=>!shA[id].prot).length;
  const rkCls=[];for(let d=10;d<=D3+HALF;d+=8){const p=arc(RA+6,d).p;rkCls.push(clAt(p[0],p[1]));}
  const rkName=NAMEI[dominant(rkCls,[C.PIS])]||'le terrain';
  const covFin=joinFr(AF.concat(BF).map(id=>{const o=AF.indexOf(id)>=0?A2:B3,s=shelter(o[id],EC);return s.prot?howTxt(s.how):null;}));
  const seenStart=AF.filter(id=>visAt(Aline[id][0],Aline[id][1])).length;
  const seenFin=AF.filter(id=>visAt(A2[id][0],A2[id][1])).length+BF.filter(id=>visAt(B3[id][0],B3[id][1])).length;
  const blind=ENE.length-new Set(eFin.map(x=>x[0])).size;
  PLAN={M,sL,sE,T0,L0,EC,EN,col,S1,Aline,cmd,cmd2,Bwait,B1,A2,B3,route,smoke,D1,D2,D3,
    fA0,fB1,fA2,fB3,eA0,eB1,eA2,eFin,
    hud:'Rock à droite sur <b>'+Math.round(D3/5)*5+' m</b>',
    dorb:{c:EC,r:34,alt:50},
    txt:{progTxt,dContact,enemyAt:NAMEC[enemyCov]||'le bord de la piste',aCover,unprot,rkName,covFin,
      d1:D1,d2:D2,d3:Math.round(D3/5)*5,ang:Math.round(best.ang),short:D3<45,
      n0:fA0.length,n1:fB1.length,n2:fA2.length,n3:fB3.length,
      seenStart,seenFin,blind,nEn:ENE.length,
      why:best.cov>0.55?`un meilleur couvert`:best.see>0.6?`un meilleur angle de tir`:`un terrain moins battu`,
      lead:sh1.prot?howTxt(sh1.how):sh1.how==='mask'?'à plat ventre, masqué par la végétation mais sans protection':"à plat ventre, faute d'abri à portée"}};
  PLAN.dbg={cands:cands.map(c=>[c.D,c.sA,c.sB,Math.round(c.sc*10)/10]),pick:[Math.round(best.D),best.sA,best.sB],ok:ok.length,RA:Math.round(RA),D1,D2,D3};
  return PLAN;
},

steps(){
  const p=PLAN,M=p.M,EC=p.EC,t=p.txt;STEPS=[];
  const trackLine=(s0,s1,lat)=>{const o=[];for(let s=s0;s<s1;s+=6){const f=polyAt(M.pts,M.cum,s);o.push([f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat]);}
    const f=polyAt(M.pts,M.cum,s1);o.push([f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat]);return o;};
  const fwd=Math.atan2(p.T0[0],p.T0[1]);
  const start={};TEAM.forEach(id=>{const c=p.col[id];start[id]={pos:trackLine(c.s-70,c.s,c.lat)[0],post:'up',face:fwd,vis:true,dead:false};});
  ENE.forEach(id=>start[id]={pos:p.EN[id],post:'prone',face:face(p.EN[id],p.col.aCE.p),vis:false,dead:false});
  const mv=(pts,dur,post,fc,delay,gait)=>({pts,dur,post,face:fc,delay:delay||0,gait:gait||'jog'});
  const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const toE=pos=>face(pos,EC);
  const AF=['aCE','aFUS1','aAT','aFUS2'],BF=['bCE','bFUS1','bFUS2'],CM=['CDG','RAD','DRO'];
  /* un bond latéral passe en arrière de l'équipe qui tire, jamais devant elle */
  const back=(from,to,d)=>{const mid=[(from[0]+to[0])/2,(from[1]+to[1])/2];
    const dx=mid[0]-EC[0],dz=mid[1]-EC[1],l=Math.hypot(dx,dz)||1;
    return [[mid[0]+dx/l*d,mid[1]+dz/l*d],to];};
  const spd=(from,to,v,min)=>Math.max(min||3800,dd(from,to)/v);
  /* 0 — progression */
  const m0={};TEAM.forEach(id=>{const c=p.col[id];m0[id]=mv(trackLine(c.s-70,c.s,c.lat),11000,'up',fwd,0,'walk');});
  STEPS.push({ph:0,title:'Progression',clock:'H-00:02',moves:m0,cam:{follow:'CDG',az:160,el:28,dist:150},
    text:`Le groupe progresse en colonne sur la piste${t.progTxt}. L'équipe A est en tête avec le tireur LRAC, l'élément de commandement au centre, l'équipe B en queue avec l'auxiliaire sanitaire.`});
  /* 1 — contact */
  const m1={aCE:mv([p.S1.aCE],900,'prone',toE(p.S1.aCE)),aFUS1:mv([p.S1.aFUS1],900,'prone',toE(p.S1.aFUS1))};
  TEAM.filter(id=>!m1[id]).forEach((id,k)=>m1[id]=mv([],400,'prone',fwd,250+k*70));
  const mid=[(p.col.aCE.p[0]+EC[0])/2,(p.col.aCE.p[1]+EC[1])/2];
  STEPS.push({ph:1,title:'Contact frontal',clock:'H',moves:m1,showE:true,cam:{t:mid,az:205,el:22,dist:125},
    fires:[['e1','aCE'],['e2','aCE'],['e3','aFUS1'],['aCE','e2'],['aFUS1','e3']],
    text:`Feu de face à environ ${t.dContact} m, depuis ${t.enemyAt}. Le chef d'équipe A riposte aussitôt et se jette ${t.lead}. Le reste de la colonne se met au sol et cherche le premier abri.`});
  /* 2 — riposte et décision */
  const m2={};AF.forEach(id=>m2[id]=mv([p.Aline[id]],2600,'prone',toE(p.Aline[id])));
  CM.forEach(id=>m2[id]=mv([p.cmd[id]],3200,'prone',toE(p.cmd[id]),0,'crouchWalk'));
  ['bCE','bFUS1','bFUS2','bMED'].forEach(id=>m2[id]=mv([p.Bwait[id]],1800,'prone',fwd));
  const Am=[(p.Aline.aCE[0]+EC[0])/2,(p.Aline.aCE[1]+EC[1])/2];
  STEPS.push({ph:1,title:'Riposte et décision',clock:'H+00:00:10',moves:m2,showVis:true,cam:{t:Am,az:215,el:34,dist:150},
    fires:p.fA0.concat(p.eA0),
    text:`L'équipe A se déploie et riposte${t.aCover?', '+t.aCover:''}.${t.unprot?(t.unprot>1?` ${t.unprot} hommes n'ont qu'un masque et restent vulnérables.`:" Un homme n'a qu'un masque et reste vulnérable."):''} ${t.seenStart} hommes sur 4 sont dans la zone battue : l'ennemi a réglé ses tirs sur l'axe de la piste. Le chef de groupe décide un rock à droite de ${t.d3} m, à travers ${t.rkName}, pour y trouver ${t.why} et prendre la position d'écharpe.`});
  /* 3 — premier bond : l'équipe B se décale */
  const m3={};BF.forEach((id,k)=>m3[id]=mv(back(p.Bwait[id],p.B1[id],14),spd(p.Bwait[id],p.B1[id],0.0095),'kneel',toE(p.B1[id]),k*450,'sprint'));
  m3.bMED=mv(back(p.Bwait.bMED,p.B1.bMED,14),spd(p.Bwait.bMED,p.B1.bMED,0.008,4200),'prone',toE(p.B1.bMED),700,'jog');
  STEPS.push({ph:2,title:"Premier bond : l'équipe B se décale",clock:'H+00:00:35',moves:m3,smoke:p.smoke,showRoute:true,
    cam:{t:[(p.Aline.aCE[0]+p.B1.bCE[0])/2,(p.Aline.aCE[1]+p.B1.bCE[1])/2],az:200,el:34,dist:175},
    fires:p.fA0.concat(p.eA0),
    text:`L'équipe B se décale la première, d'un bond, à ${t.d1} m sur la droite${p.smoke.length?', derrière un rideau de fumée':''}. Elle passe en arrière de l'équipe A pour ne jamais couper son champ de tir. ${t.n0?`Pendant tout le bond, l'équipe A tient l'ennemi sous le feu : ${t.n0} hommes en batterie.`:`L'équipe A couvre le bond depuis le fossé.`} Le feu ne tombe pas.`});
  /* 4 — deuxième bond : l'équipe A se décale et dépasse B */
  const m4={};[['aFUS2',0],['aAT',250],['aCE',1900],['aFUS1',2150]].forEach(e=>{const id=e[0];
    m4[id]=mv(back(p.Aline[id],p.A2[id],16),spd(p.Aline[id],p.A2[id],0.0095),'kneel',toE(p.A2[id]),e[1],'sprint');});
  CM.forEach((id,k)=>m4[id]=mv(back(p.cmd[id],p.cmd2[id],8),spd(p.cmd[id],p.cmd2[id],0.008,4600),'kneel',toE(p.cmd2[id]),600+k*350,'jog'));
  STEPS.push({ph:2,title:"Deuxième bond : l'équipe A se décale",clock:'H+00:01:00',moves:m4,smokeKeep:true,showRoute:true,
    cam:{t:[(p.B1.bCE[0]+p.A2.aCE[0])/2,(p.B1.bCE[1]+p.A2.aCE[1])/2],az:200,el:34,dist:185},
    fires:p.fB1.concat(p.fA0.filter(x=>x[0]==='aCE'||x[0]==='aFUS1')).concat(p.eB1),
    cease:{t:1900,ids:['aCE','aFUS1'],label:'bond du binôme de tête'},
    text:`Les rôles s'inversent. ${t.n1?`L'équipe B, en batterie, prend l'ennemi à partie avec ${t.n1} hommes`:`L'équipe B couvre depuis sa nouvelle position`} pendant que l'équipe A se décale par binômes et la dépasse, à ${t.d2} m du point de contact. Le chef de groupe et le radio suivent le mouvement et se réinstallent en arrière de la nouvelle ligne.`});
  /* 5 — troisième bond : l'équipe B reprend la tête du décalage */
  const m5={};BF.forEach((id,k)=>m5[id]=mv(back(p.B1[id],p.B3[id],16),spd(p.B1[id],p.B3[id],0.0095),'kneel',toE(p.B3[id]),k*450,'sprint'));
  m5.bMED=mv(back(p.B1.bMED,p.B3.bMED,14),spd(p.B1.bMED,p.B3.bMED,0.008,4200),'kneel',toE(p.B3.bMED),600,'jog');
  STEPS.push({ph:2,title:"Troisième bond : l'équipe B reprend la tête",clock:'H+00:01:25',moves:m5,smokeKeep:true,showRoute:true,
    cam:{t:[(p.A2.aCE[0]+p.B3.bCE[0])/2,(p.A2.aCE[1]+p.B3.bCE[1])/2],az:205,el:36,dist:190},
    fires:p.fA2.concat(p.eA2),
    text:`Troisième bond, même principe : ${t.n2?`l'équipe A appuie avec ${t.n2} hommes`:`l'équipe A couvre`} et l'équipe B se décale à nouveau, jusqu'à ${t.d3} m du point de contact. À chaque arrêt, les hommes se remettent en batterie face à l'ennemi avant que l'autre équipe ne bouge.`});
  /* 6 — en place sur la nouvelle ligne */
  const m6={};AF.forEach(id=>m6[id]=mv([],600,'kneel',toE(p.A2[id])));
  BF.forEach(id=>m6[id]=mv([],600,'kneel',toE(p.B3[id])));
  m6.bMED=mv([],600,'prone',toE(p.B3.bMED));
  CM.forEach((id,k)=>m6[id]=mv([],600,'kneel',toE(p.cmd2[id]),k*150));
  const Fm=[(p.A2.aCE[0]+p.B3.bCE[0])/2,(p.A2.aCE[1]+p.B3.bCE[1])/2];
  STEPS.push({ph:3,title:'En place sur la nouvelle ligne',clock:'H+00:01:50',moves:m6,showVis:true,
    cam:{t:[(Fm[0]+EC[0])/2,(Fm[1]+EC[1])/2],az:215,el:38,dist:200},
    fires:p.fA2.concat(p.fB3).concat(p.eFin),
    text:`Le groupe est en place sur sa nouvelle ligne, décalé de ${t.d3} m${t.covFin?', '+t.covFin:''}, sous un angle de ${t.ang}° par rapport à l'axe du contact${t.n2+t.n3?` : la position ennemie est prise d'écharpe`:''}. ${t.n2+t.n3?(t.blind?`${t.blind} ennemi${t.blind>1?'s':''} sur ${t.nEn} n'${t.blind>1?'ont':'a'} plus de vue directe sur le groupe.`:'La position reste vue, mais le groupe tire désormais de flanc.'):`Le terrain est trop fermé pour voir l'objectif depuis cette ligne : le groupe tient le flanc, l'observation est reportée sur le drone.`} Le radio rend compte de la nouvelle implantation ; le groupe est prêt à appuyer un débordement ou à poursuivre sur ordre.`});
  /* état cumulé, étape par étape */
  STATE=[];let cur=start;
  STEPS.forEach((s,n)=>{STATE[n]=JSON.parse(JSON.stringify(cur));const nx=JSON.parse(JSON.stringify(cur));
    for(const id in s.moves){const m=s.moves[id];if(m.pts.length)nx[id].pos=m.pts[m.pts.length-1];nx[id].post=m.post;nx[id].face=m.face;}
    if(s.showE)ENE.forEach(id=>nx[id].vis=true);if(s.kill)s.kill.ids.forEach(id=>nx[id].dead=true);cur=nx;});
}
};
