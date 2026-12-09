/* =========================================================
   Scénario : rupture de contact et repli par bonds.
   Le moteur (engine.js) fournit le terrain, les personnages, les effets et l'interface ;
   ce fichier ne décrit que la manœuvre.
   Principe : personne ne décroche sans être couvert. Une équipe tire pendant que l'autre
   recule, puis les rôles s'inversent, jusqu'à la rupture du contact.
   ========================================================= */
const DRILL={
id:'repli',
phases:['Progression','Contact','Rupture','Regroupement'],
enemies:['e1','e2','e3','e4','e5','e6'],
enemyRole:k=>(k===0||k===4)?'MG':'FUS',

plan(){
  const M=G.tracks[0],ct=G.contact;
  const fr=s=>polyAt(M.pts,M.cum,s),at=(s,lat)=>{const f=fr(s);return [f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat];};
  const sL=ct.sL,sE=ct.sE,F0=fr(sL),T0=F0.t,L0=F0.l;
  const OFF=[0,-8,-16,-24,-34,-38,-42,-52,-60,-68,-76],LAT=[0,1,-1,0.8,0,-1.4,1.4,-0.8,1,-1,0];
  const col={};TEAM.forEach((id,k)=>col[id]={s:sL+OFF[k],lat:LAT[k],p:at(sL+OFF[k],LAT[k])});
  const lead=col.aCE.p;
  /* ennemi : six hommes dont deux armes automatiques, en position, avec vue sur la tête de colonne */
  const nomE=[[-3,-23],[-1,-13],[1,-5],[0,5],[2,14],[-2,24]],EN={},usedE=[];
  ENE.forEach((id,k)=>{const c=at(sE+nomE[k][0],nomE[k][1]);
    EN[id]=searchSpot(c,14,(p,t)=>{let s=CSC[t]*2+(shelter(p,lead).prot?2:0);if(los(p[0],p[1],0.7,lead[0],lead[1],1.6))s+=3;usedE.forEach(u=>{if(dist(u,p)<5)s-=6;});return s;});
    usedE.push(EN[id]);});
  const EC=[0,1].map(a=>ENE.reduce((s,id)=>s+EN[id][a],0)/ENE.length);
  const dContact=Math.round(dist(lead,EC)/5)*5;
  const enemyCov=dominant(ENE.map(id=>clAt(EN[id][0],EN[id][1])),[C.PIS]);
  let used=[];const crowd=p=>used.reduce((s,u)=>s+(dist(u,p)<4?5:0),0);
  const fireSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);
    return (sh.prot?3:sh.how==='mask'?0.8:0)+(los(p[0],p[1],1.1,EC[0],EC[1],0.8)?2.4:0)-(t===C.PIS?0.4:0)-crowd(p);});used.push(p);return p;};
  const coverSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);return (sh.prot?3:sh.how==='mask'?1:0)+CSC[t]*0.5-crowd(p);});used.push(p);return p;};
  /* riposte immédiate puis ligne de l'équipe A */
  const S1={aCE:fireSpot(at(sL+2,-3),9),aFUS1:fireSpot(at(sL-5,4),9)};used=[];
  const Aline={aCE:fireSpot(at(sL+3,-4),7),aFUS1:fireSpot(at(sL+3,5),7),aAT:fireSpot(at(sL+2,12),8),aFUS2:fireSpot(at(sL+2,-11),8)};
  const cmd={CDG:coverSpot(at(sL-8,0),7)};
  cmd.RAD=coverSpot([cmd.CDG[0]-T0[0]*3+L0[0]*2.5,cmd.CDG[1]-T0[1]*3+L0[1]*2.5],4);
  cmd.DRO=coverSpot([cmd.CDG[0]-T0[0]*3-L0[0]*2.5,cmd.CDG[1]-T0[1]*3-L0[1]*2.5],4);
  const BID=['bCE','bFUS1','bFUS2','bMED'],Bwait={};BID.forEach(id=>Bwait[id]=coverSpot(col[id].p,6));
  const sh1=shelter(S1.aCE,EC),shA={};['aCE','aFUS1','aAT','aFUS2'].forEach(id=>shA[id]=shelter(Aline[id],EC));
  /* ce que voit l'ennemi : c'est ce calcul qui choisit l'axe de repli */
  computeVis(ENE.map(id=>EN[id]),EC,460);
  /* axe de repli : cinq directions vers l'arrière, on garde la moins vue et la plus praticable */
  const origin=at(sL-6,0),back=[-T0[0],-T0[1]];
  const cands=[-1,-0.5,0,0.5,1].map(k=>{const dx=back[0]+L0[0]*k*0.95,dz=back[1]+L0[1]*k*0.95,l=Math.hypot(dx,dz)||1;return {k,u:[dx/l,dz/l]};});
  let axis=null;
  cands.forEach(c=>{let ex=0,cost=0,n=0,far=0;
    for(let d=20;d<=300;d+=10){const p=[origin[0]+c.u[0]*d,origin[1]+c.u[1]*d];if(!inMap(p[0],p[1],25))break;far=d;n++;
      const q=cidx(p[0],p[1]),t=CL[q];
      if(d>=60&&visAt(p[0],p[1]))ex+=d<200?2:1;
      cost+=MCOST[t]+(t===C.EAU||t===C.MAR?6:0)+(t===C.RON?4:0)+(t===C.BAT||t===C.MURH?6:0)+(SBL[q]?2:0)+(SL[q]>0.45?3:0);}
    if(!n)return;const sc=far*0.25-(ex/n)*34-(cost/n)*3.2;if(!axis||sc>axis.sc)axis={k:c.k,u:c.u,sc,ex:ex/n,far};});
  if(!axis)axis={k:0,u:back,ex:1,far:160};
  const ua=axis.u,pa=[-ua[1],ua[0]],reach=Math.max(130,axis.far);
  const D1=Math.min(60,reach*0.26),D2=Math.min(130,reach*0.55),D3=Math.min(245,reach*0.97);
  const ptAt=d=>[origin[0]+ua[0]*d,origin[1]+ua[1]*d];
  const C1=ptAt(D1),C2=ptAt(D2),PRc=ptAt(D3);
  /* lignes d'appui : on veut du couvert et une vue sur l'ennemi ; au regroupement, l'inverse */
  const seesWho=p=>ENE.filter(id=>los(p[0],p[1],1.05,EN[id][0],EN[id][1],0.8));
  const losTo=p=>seesWho(p).length>0;
  /* un appui ne doit pas tirer par-dessus les camarades : on pénalise les positions dont l'axe de tir frôle les autres */
  const crossFire=(p,others)=>{let bad=0;const dx=EC[0]-p[0],dz=EC[1]-p[1],L2d=dx*dx+dz*dz||1;
    others.forEach(o=>{let t=((o[0]-p[0])*dx+(o[1]-p[1])*dz)/L2d;if(t<0.03||t>1)return;const ex=p[0]+dx*t-o[0],ez=p[1]+dz*t-o[1];if(ex*ex+ez*ez<15*15)bad++;});return bad;};
  const lineSpots=(c,ids,gap,r,avoid)=>{used=[];const o={};
    ids.forEach((id,k)=>{const off=(k-(ids.length-1)/2)*gap,cc=[c[0]+pa[0]*off,c[1]+pa[1]*off];
      o[id]=searchSpot(cc,r,(p,t)=>{const sh=shelter(p,EC);
        return (sh.prot?3.2:sh.how==='mask'?1:0)+Math.min(3,seesWho(p).length)*2.6+CSC[t]*0.6-crowd(p)-crossFire(p,avoid)*4;});
      used.push(o[id]);});return o;};
  /* les deux lignes sont échelonnées de part et d'autre de l'axe : chacune garde un champ de tir libre */
  const E1=14,E2=-14;
  const L1=lineSpots([C1[0]+pa[0]*E1,C1[1]+pa[1]*E1],['bCE','bFUS1','bFUS2'],11,18,Object.values(Aline));
  L1.bMED=coverSpot([C1[0]+pa[0]*E1-ua[0]*11,C1[1]+pa[1]*E1-ua[1]*11],6);
  const L2=lineSpots([C2[0]+pa[0]*E2,C2[1]+pa[1]*E2],['aCE','aFUS1','aAT','aFUS2'],10,18,Object.values(L1));
  used=[];
  const cmd2={CDG:coverSpot([C1[0]-ua[0]*18+pa[0]*5,C1[1]-ua[1]*18+pa[1]*5],7)};
  cmd2.RAD=coverSpot([cmd2.CDG[0]-ua[0]*4,cmd2.CDG[1]-ua[1]*4],4);
  cmd2.DRO=coverSpot([cmd2.CDG[0]-ua[0]*4+pa[0]*5,cmd2.CDG[1]-ua[1]*4+pa[1]*5],4);
  used=[];
  const PR={};TEAM.forEach((id,k)=>{const a=k/TEAM.length*Math.PI*2;
    PR[id]=searchSpot([PRc[0]+Math.cos(a)*13,PRc[1]+Math.sin(a)*13],4,(p,t)=>CSC[t]+(visAt(p[0],p[1])?-6:1.5)-crowd(p));used.push(PR[id]);});
  const route=chaikin([at(sL+2,0),origin,C1,C2,PRc],2);
  /* fumigènes : un rideau entre le groupe et l'ennemi, au moment du premier bond */
  const smoke=[];{const b=Aline.aCE,d=[EC[0]-b[0],EC[1]-b[1]],l=Math.hypot(d[0],d[1])||1,u=[d[0]/l,d[1]/l],q=[-u[1],u[0]],adv=Math.min(34,dist(lead,EC)*0.45);
    [-20,0,20].forEach(o=>{const p=[b[0]+u[0]*adv+q[0]*o,b[1]+u[1]*adv+q[1]*o];if(inMap(p[0],p[1],6)&&clAt(p[0],p[1])!==C.EAU&&clAt(p[0],p[1])!==C.BAT)smoke.push(p);});}
  /* textes */
  const L1c=[],R1c=[];for(let s=sL-40;s<=sL+40;s+=6)for(let l=12;l<=45;l+=6){const a=at(s,l),b=at(s,-l);L1c.push(clAt(a[0],a[1]));R1c.push(clAt(b[0],b[1]));}
  const dl1=dominant(L1c,[C.PIS]),dr1=dominant(R1c,[C.PIS]);
  const progTxt=dl1===dr1?` à travers ${NAMEI[dl1]}`:` entre ${NAMEI[dl1]} à gauche et ${NAMEI[dr1]} à droite`;
  const aCover=joinFr(['aCE','aFUS1','aAT','aFUS2'].map(id=>shA[id].prot?howTxt(shA[id].how):null));
  const unprot=['aCE','aFUS1','aAT','aFUS2'].filter(id=>!shA[id].prot).length;
  const axCls=[];for(let d=15;d<=D3;d+=8){const p=ptAt(d);axCls.push(clAt(p[0],p[1]));}
  const axName=NAMEI[dominant(axCls,[C.PIS])]||'le terrain';
  const axWord=axis.k>0.25?'par la gauche':axis.k<-0.25?'par la droite':"dans l'axe de la piste";
  const axTxt=axis.ex<0.12?`${axWord}, à travers ${axName}, hors des vues de l'ennemi`
    :axis.ex<0.35?`${axWord}, à travers ${axName}, en partie à couvert des vues`
    :`${axWord}, à travers ${axName} : c'est le moins mauvais des axes, une partie du trajet reste vue`;
  const pairs=(o,ids)=>{const out=[];ids.forEach(id=>{const w=seesWho(o[id]);if(w.length)out.push([id,w[Math.floor(w.length/2)]]);});return out;};
  const fire1=pairs(L1,['bCE','bFUS1','bFUS2']),fire2=pairs(L2,['aCE','aFUS1','aAT','aFUS2']);
  const cov1=joinFr(['bCE','bFUS1','bFUS2'].map(id=>{const s=shelter(L1[id],EC);return s.prot?howTxt(s.how):null;}));
  const cov2=joinFr(['aCE','aFUS1','aAT','aFUS2'].map(id=>{const s=shelter(L2[id],EC);return s.prot?howTxt(s.how):null;}));
  const prSeen=TEAM.filter(id=>visAt(PR[id][0],PR[id][1])).length;
  const seen1=['bCE','bFUS1','bFUS2'].some(id=>visAt(L1[id][0],L1[id][1]));
  PLAN={M,sL,sE,T0,L0,EC,EN,col,S1,Aline,cmd,cmd2,Bwait,L1,L2,PR,PRc,C1,C2,route,smoke,ua,pa,origin,fire1,fire2,E1,E2,seen1,
    hud:'Repli <b>'+(axis.k>0.25?'par la gauche':axis.k<-0.25?'par la droite':"dans l'axe")+'</b>',
    dorb:{c:EC,r:34,alt:50},
    txt:{progTxt,dContact,enemyAt:NAMEC[enemyCov]||'le bord de la piste',aCover,unprot,axTxt,axName,cov1,cov2,prSeen,n1:fire1.length,n2:fire2.length,
      d1:Math.round(D1/5)*5,d2:Math.round(D2/5)*5,d3:Math.round(D3/10)*10,
      lead:sh1.prot?howTxt(sh1.how):sh1.how==='mask'?'à plat ventre, masqué par la végétation mais sans protection':"à plat ventre, faute d'abri à portée"}};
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
  const A=['aCE','aFUS1','aAT','aFUS2'],B=['bCE','bFUS1','bFUS2','bMED'],BF=['bCE','bFUS1','bFUS2'],CM=['CDG','RAD','DRO'];
  /* déplacement d'un bond : on repasse derrière la ligne qui appuie */
  const bound=(from,to,extra)=>{const mid=[(from[0]+to[0])/2+p.pa[0]*(extra||0),(from[1]+to[1])/2+p.pa[1]*(extra||0)];return [mid,to];};
  /* chaque équipe appuie avec ceux qui voient vraiment l'ennemi */
  const F1=p.fire1,F2=p.fire2;
  /* 0 — progression */
  const m0={};TEAM.forEach(id=>{const c=p.col[id];m0[id]=mv(trackLine(c.s-70,c.s,c.lat),11000,'up',fwd,0,'walk');});
  STEPS.push({ph:0,title:'Progression',clock:'H-00:02',moves:m0,cam:{follow:'CDG',az:160,el:28,dist:150},
    text:`Le groupe progresse en colonne sur la piste${t.progTxt}. L'équipe A est en tête avec le tireur LRAC, l'élément de commandement au centre, l'équipe B en queue avec l'auxiliaire sanitaire.`});
  /* 1 — contact */
  const m1={aCE:mv([p.S1.aCE],900,'prone',toE(p.S1.aCE)),aFUS1:mv([p.S1.aFUS1],900,'prone',toE(p.S1.aFUS1))};
  TEAM.filter(id=>!m1[id]).forEach((id,k)=>m1[id]=mv([],400,'prone',fwd,250+k*70));
  const mid=[(p.col.aCE.p[0]+EC[0])/2,(p.col.aCE.p[1]+EC[1])/2];
  STEPS.push({ph:1,title:'Contact violent',clock:'H',moves:m1,showE:true,cam:{t:mid,az:205,el:22,dist:125},
    fires:[['e1','aCE'],['e2','aCE'],['e3','aFUS1'],['e5','aCE'],['aCE','e2'],['aFUS1','e3']],
    text:`Feu nourri de face à environ ${t.dContact} m, depuis ${t.enemyAt} : au moins deux armes automatiques. Le chef d'équipe A riposte aussitôt et se jette ${t.lead}. Le reste de la colonne se met au sol et cherche le premier abri.`});
  /* 2 — riposte, appréciation, décision */
  const m2={};A.forEach(id=>m2[id]=mv([p.Aline[id]],2600,'prone',toE(p.Aline[id])));
  CM.forEach(id=>m2[id]=mv([p.cmd[id]],3200,'prone',toE(p.cmd[id]),0,'crouchWalk'));
  B.forEach(id=>m2[id]=mv([p.Bwait[id]],1800,'prone',fwd));
  const Am=[(p.Aline.aCE[0]+EC[0])/2,(p.Aline.aCE[1]+EC[1])/2];
  STEPS.push({ph:1,title:'Riposte et appréciation',clock:'H+00:00:10',moves:m2,showVis:true,cam:{t:Am,az:215,el:34,dist:150},
    fires:[['aCE','e2'],['aFUS1','e3'],['aFUS2','e1'],['aAT','e5'],['e1','aFUS2'],['e2','aCE'],['e5','aAT'],['e4','aFUS1']],
    text:`L'équipe A se déploie et riposte${t.aCover?', '+t.aCover:''}.${t.unprot?(t.unprot>1?` ${t.unprot} hommes n'ont qu'un masque et restent vulnérables.`:" Un homme n'a qu'un masque et reste vulnérable."):''} Le chef de groupe apprécie : six ennemis en position préparée, deux armes automatiques, la tête de colonne est fixée à découvert. Le rapport de force et l'absence de cheminement couvert vers l'ennemi excluent l'assaut. Décision : rompre le contact.`});
  /* 3 — fumigènes et mise en place de l'appui */
  const m3={};BF.forEach((id,k)=>m3[id]=mv([p.L1[id]],Math.max(3200,dd(p.Bwait[id],p.L1[id])/0.008),'kneel',toE(p.L1[id]),k*250,'jog'));
  m3.bMED=mv([p.L1.bMED],3400,'prone',toE(p.L1.bMED),500,'crouchWalk');
  CM.forEach((id,k)=>m3[id]=mv([p.cmd2[id]],Math.max(3600,dd(p.cmd[id],p.cmd2[id])/0.0075),'kneel',toE(p.cmd2[id]),300+k*300,'jog'));
  STEPS.push({ph:2,title:"Fumigènes et appui de l'équipe B",clock:'H+00:00:40',moves:m3,smoke:p.smoke,showVis:true,showRoute:true,cam:{t:p.C1,az:180,el:40,dist:190},
    fires:[['aCE','e2'],['aFUS1','e3'],['aFUS2','e1'],['aAT','e4'],['e1','aCE'],['e2','aFUS1'],['e4','aFUS2']].concat(F1),
    text:`Fumigènes entre le groupe et l'ennemi pour masquer le décrochage. L'équipe B, déjà en arrière, s'installe en appui à environ ${t.d1} m${t.cov1?', '+t.cov1:''}, décalée sur le flanc pour ne pas tirer par-dessus l'équipe A. ${t.n1?`${t.n1} de ses hommes voient l'ennemi et ouvrent le feu.`:"De là, elle n'a pas de vue directe sur l'ennemi : elle surveille l'axe par lequel il pourrait déboucher."} Le chef de groupe et le radio se replient d'un bond et rendent compte. Le repli se fera ${t.axTxt}.`});
  /* 4 — premier bond : A décroche derrière B */
  const m4={};[['aFUS2',0],['aAT',200],['aCE',2000],['aFUS1',2200]].forEach(e=>{const id=e[0];
    m4[id]=mv(bound(p.Aline[id],p.L2[id],p.E2*0.9),Math.max(4200,dd(p.Aline[id],p.L2[id])/0.0095),'kneel',toE(p.L2[id]),e[1],'sprint');});
  STEPS.push({ph:2,title:"Premier bond : l'équipe A décroche",clock:'H+00:01:10',moves:m4,smokeKeep:true,showRoute:true,cam:{t:[(p.C1[0]+p.C2[0])/2,(p.C1[1]+p.C2[1])/2],az:180,el:32,dist:200},
    fires:F1.concat([['aCE','e2'],['aFUS1','e3'],['e1','aCE'],['e4','aFUS1'],['e2','aFUS2']]),
    cease:{t:2000,ids:['aCE','aFUS1'],label:'bond du binôme de tête'},
    text:`L'équipe A décroche par binômes : l'un tire, l'autre bouge. Le binôme le moins engagé part le premier pendant que le chef d'équipe et son équipier continuent de tirer, puis c'est leur tour. Ils franchissent la ligne de l'équipe B par son flanc et s'installent à environ ${t.d2} m${t.cov2?', '+t.cov2:''}. ${t.n1?`L'équipe B appuie : ${t.n1} hommes tiennent l'ennemi sous le feu.`:"L'équipe B n'a pas de vue sur la position ennemie : ce sont la fumée et le défilement du terrain qui couvrent le bond."} Personne ne se déplace sans être couvert.`});
  /* 5 — deuxième bond : B décroche derrière A */
  const m5={};BF.forEach((id,k)=>m5[id]=mv(bound(p.L1[id],p.PR[id],p.E1*0.9),Math.max(4600,dd(p.L1[id],p.PR[id])/0.0095),'kneel',toE(p.PR[id]),k*500,'sprint'));
  m5.bMED=mv([p.PR.bMED],4800,'kneel',toE(p.PR.bMED),300,'jog');
  CM.forEach((id,k)=>m5[id]=mv([p.PR[id]],Math.max(4600,dd(p.cmd2[id],p.PR[id])/0.0085),'kneel',toE(p.PR[id]),400+k*250,'jog'));
  STEPS.push({ph:2,title:"Deuxième bond : l'équipe B décroche",clock:'H+00:01:50',moves:m5,smokeKeep:true,showRoute:true,cam:{t:[(p.C2[0]+p.PRc[0])/2,(p.C2[1]+p.PRc[1])/2],az:180,el:38,dist:220},
    fires:F2.concat(p.seen1?[['e1','bCE'],['e4','bFUS1']]:[['e1','aCE']]),
    text:`Les rôles s'inversent : l'équipe B quitte sa position et gagne le point de regroupement, à ${t.d3} m du lieu du contact, en franchissant la ligne de l'équipe A par son flanc. ${t.n2?`L'équipe A appuie : ${t.n2} hommes tiennent l'ennemi sous le feu.`:"Installée en défilement, l'équipe A ne voit plus la position ennemie : elle couvre le cheminement que l'ennemi devrait emprunter pour poursuivre."} À mesure que la distance augmente, le feu ennemi perd son efficacité.`});
  /* 6 — rupture et regroupement */
  const m6={};A.forEach((id,k)=>m6[id]=mv(bound(p.L2[id],p.PR[id],p.E2*0.5),Math.max(4200,dd(p.L2[id],p.PR[id])/0.0095),'kneel',face(p.PRc,p.PR[id]),k*350,'sprint'));
  [].concat(B,CM).forEach(id=>m6[id]=mv([p.PR[id]],2200,'kneel',face(p.PRc,p.PR[id])));
  STEPS.push({ph:3,title:'Rupture et regroupement',clock:'H+00:02:40',moves:m6,cease:{t:2600,ids:A,label:'contact rompu'},cam:{t:p.PRc,az:200,el:50,dist:150},
    fires:F2.slice(0,2),
    text:`L'équipe A décroche à son tour et rejoint le point de regroupement${t.prSeen?'':', hors des vues de l\'ennemi'}. Sûreté à 360°, compte des hommes, point munitions et matériel ; l'auxiliaire sanitaire fait le point blessés. Le radio rend compte de la rupture de contact et de la position de l'ennemi.`});
  /* état cumulé, étape par étape */
  STATE=[];let cur=start;
  STEPS.forEach((s,n)=>{STATE[n]=JSON.parse(JSON.stringify(cur));const nx=JSON.parse(JSON.stringify(cur));
    for(const id in s.moves){const m=s.moves[id];if(m.pts.length)nx[id].pos=m.pts[m.pts.length-1];nx[id].post=m.post;nx[id].face=m.face;}
    if(s.showE)ENE.forEach(id=>nx[id].vis=true);if(s.kill)s.kill.ids.forEach(id=>nx[id].dead=true);cur=nx;});
}
};
