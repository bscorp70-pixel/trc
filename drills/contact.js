/* =========================================================
   Scénario : réaction à un contact frontal.
   Le moteur (engine.js) fournit le terrain, les personnages, les effets et l'interface ;
   ce fichier ne décrit que la manœuvre : où va chacun, quand, et ce qu'on en dit.
   ========================================================= */
const DRILL={
id:'contact',
phases:['Progression','Réaction','Manœuvre','Assaut'],
plan(){
  const M=G.tracks[0],ct=G.contact;
  const fr=s=>polyAt(M.pts,M.cum,s),at=(s,lat)=>{const f=fr(s);return [f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat];};
  const sL=ct.sL,sE=ct.sE,F0=fr(sL),T0=F0.t,L0=F0.l;
  const OFF=[0,-8,-16,-24,-34,-38,-42,-52,-60,-68,-76],LAT=[0,1,-1,0.8,0,-1.4,1.4,-0.8,1,-1,0];
  const col={};TEAM.forEach((id,k)=>col[id]={s:sL+OFF[k],lat:LAT[k],p:at(sL+OFF[k],LAT[k])});
  const lead=col.aCE.p;
  /* ennemis : à l'abri, avec vue sur la tête de colonne */
  const nomE=[[-2,-14],[0,-4],[2,6],[-1,15]],EN={},usedE=[];
  ENE.forEach((id,k)=>{const c=at(sE+nomE[k][0],nomE[k][1]);const p=searchSpot(c,14,(p,t)=>{let s=CSC[t]*2+(shelter(p,lead).prot?2:0);if(los(p[0],p[1],0.7,lead[0],lead[1],1.6))s+=3;usedE.forEach(u=>{if(dist(u,p)<5)s-=6;});return s;});EN[id]=p;usedE.push(p);});
  const EC=[0,1].map(a=>ENE.reduce((s,id)=>s+EN[id][a],0)/4);
  const dContact=Math.round(dist(lead,EC)/5)*5;
  const enemyCov=dominant(ENE.map(id=>clAt(EN[id][0],EN[id][1])),[C.PIS]);
  const used=[];const crowd=p=>used.reduce((s,u)=>s+(dist(u,p)<4?5:0),0);
  const fireSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);return (sh.prot?3:sh.how==='mask'?0.8:0)+(los(p[0],p[1],1.1,EC[0],EC[1],0.8)?2.4:0)-(t===C.PIS?0.4:0)-crowd(p);});used.push(p);return p;};
  const coverSpot=(c,r)=>{const p=searchSpot(c,r,(p,t)=>{const sh=shelter(p,EC);return (sh.prot?3:sh.how==='mask'?1:0)+CSC[t]*0.5-crowd(p);});used.push(p);return p;};
  const S1={aCE:fireSpot(at(sL+2,-3),9),aFUS1:fireSpot(at(sL-5,4),9)};used.length=0;
  const Aline={aCE:fireSpot(at(sL+4,-4),7),aFUS1:fireSpot(at(sL+4,5),7),aAT:fireSpot(at(sL+3,13),8),aFUS2:fireSpot(at(sL+3,-12),8)};
  const cmd={CDG:coverSpot(at(sL-7,0),7)};cmd.RAD=coverSpot([cmd.CDG[0]-T0[0]*3+L0[0]*2.5,cmd.CDG[1]-T0[1]*3+L0[1]*2.5],4);cmd.DRO=coverSpot([cmd.CDG[0]-T0[0]*3-L0[0]*2.5,cmd.CDG[1]-T0[1]*3-L0[1]*2.5],4);
  const BID=['bCE','bFUS1','bFUS2','bMED'],Bwait={};BID.forEach(id=>Bwait[id]=coverSpot(col[id].p,6));
  const cmd2={CDG:coverSpot([Aline.aCE[0]-T0[0]*6,Aline.aCE[1]-T0[1]*6],6)};cmd2.RAD=coverSpot([cmd2.CDG[0]-T0[0]*3,cmd2.CDG[1]-T0[1]*3],4);
  const sh1=shelter(S1.aCE,EC),shA={};['aCE','aFUS1','aAT','aFUS2'].forEach(id=>shA[id]=shelter(Aline[id],EC));
  /* vue ennemie */
  computeVis(ENE.map(id=>EN[id]),EC,380);
  /* itinéraire de débordement */
  const start=Bwait.bCE,bx0=Math.min(start[0],EC[0])-130,bz0=Math.min(start[1],EC[1])-130,bx1=Math.max(start[0],EC[0])+130,bz1=Math.max(start[1],EC[1])+130;
  const nx=Math.ceil((bx1-bx0)/2)+1,nz=Math.ceil((bz1-bz0)/2)+1,N=nx*nz,cc=new Float32Array(N),dd=new Float64Array(N).fill(Infinity),pv=new Int32Array(N).fill(-1);
  const Ac=at(sL+4,0),lane=(x,z)=>{const dx=EC[0]-Ac[0],dz=EC[1]-Ac[1],L2=dx*dx+dz*dz,t=((x-Ac[0])*dx+(z-Ac[1])*dz)/L2;if(t<-0.05||t>1.15)return false;const px=Ac[0]+dx*t-x,pz=Ac[1]+dz*t-z;return px*px+pz*pz<15*15;};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=bx0+i*2,z=bz0+j*2,k=j*nx+i;if(!inMap(x,z,2)){cc[k]=Infinity;continue;}const q=cidx(x,z),t=CL[q];
    if(t===C.BAT||t===C.MURH){cc[k]=Infinity;continue;}let c=1+MCOST[t];if(FEN[q])c+=8;if(DIT[q]===2)c+=5;if(LOGM[q])c+=1.5;c+=SCO[q];if(SBL[q]&&SPR[q]>0.7)c+=6;if(visAt(x,z))c+=14;if(lane(x,z))c+=45;
    let ne=1e9;for(const id of ENE)ne=Math.min(ne,dist(EN[id],[x,z]));if(ne<20)c+=30*(1-ne/20)+6;const sl=SL[q];if(sl>0.4)c+=(sl-0.4)*25;cc[k]=c;}
  const si=Math.round((start[0]-bx0)/2),sj=Math.round((start[1]-bz0)/2),s0=sj*nx+si,hp=new Heap();dd[s0]=0;hp.push(0,s0);
  while(hp.k.length){const a=hp.pop();if(hp.lastKey>dd[a])continue;const ai=a%nx,aj=(a/nx)|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const bi=ai+di,bj=aj+dj;if(bi<0||bj<0||bi>=nx||bj>=nz)continue;const b=bj*nx+bi;if(!isFinite(cc[b]))continue;
      const nd=dd[a]+((di&&dj)?2.828:2)*(cc[a]+cc[b])/2;if(nd<dd[b]){dd[b]=nd;pv[b]=a;hp.push(nd,b);}}}
  const side={};
  [1,-1].forEach(sg=>{let best=null;for(let ds=-30;ds<=6;ds+=4)for(let lat=28;lat<=60;lat+=4){const p=at(sE+ds,sg*lat);const i=Math.round((p[0]-bx0)/2),j=Math.round((p[1]-bz0)/2);if(i<0||j<0||i>=nx||j>=nz)continue;const k=j*nx+i;
      const t=clAt(p[0],p[1]);if(t===C.EAU||t===C.BAT||t===C.MAR||t===C.RON||t===C.MURH||!isFinite(dd[k]))continue;const sc=dd[k]+(visAt(p[0],p[1])?70:0)+Math.abs(lat-40)*0.6+Math.abs(ds+6)*1.2;if(!best||sc<best.sc)best={sc,k,p};}
    if(!best)return;const path=[];for(let k=best.k;k>=0;k=pv[k])path.push([bx0+(k%nx)*2,bz0+((k/nx)|0)*2]);path.reverse();
    let L=0,ex=0,fen=0,wet=0,ron=0,water=0;const cls=[];
    for(let k=1;k<path.length;k++){const d=dist(path[k],path[k-1]);L+=d;if(visAt(path[k][0],path[k][1]))ex+=d;const q=cidx(path[k][0],path[k][1]);cls.push(CL[q]);if(FEN[q])fen++;if(DIT[q]===2)wet++;if(CL[q]===C.EAU)water++;}
    /* obstacles rencontrés en ligne droite de ce côté (pour comparer) */
    const mid=at(sE-12,sg*40);for(let k=0;k<=20;k++){const p=[lerp(start[0],mid[0],k/20),lerp(start[1],mid[1],k/20)];if(clAt(p[0],p[1])===C.RON)ron++;}
    side[sg]={...best,path,L,exp:ex/(L||1),cls,fen,wet,ron,water};});
  let sg=1;if(!side[1]||(side[-1]&&side[-1].sc<side[1].sc))sg=-1;const F=side[sg],O=side[-sg];
  const coarse=[];F.path.forEach((p,k)=>{if(k%4===0||k===F.path.length-1)coarse.push(p);});const route=chaikin(coarse,2);
  const sideW=sg===1?'gauche':'droite',otherW=sg===1?'droite':'gauche';
  const frac=t=>F.cls.filter(c=>t.indexOf(c)>=0).length/(F.cls.length||1);
  let dead=0,vegm=0,nn=0;F.path.forEach((p,k)=>{if(k%2)return;nn++;if(visAt(p[0],p[1]))return;const t=clAt(p[0],p[1]);if(CSC[t]>=0.5)return;
    if(ENE.every(id=>!losT(EN[id][0],EN[id][1],0.7,p[0],p[1],1.6)))dead++;else vegm++;});dead/=nn||1;vegm/=nn||1;
  const why=[];
  if(frac([C.FF,C.FC,C.BCL])>0.35)why.push('à la faveur du bois');
  if(frac([C.HAIE])>0.04)why.push('en longeant une haie');
  if(frac([C.MUR])>0.03)why.push("en s'abritant derrière un muret");
  if(frac([C.MAIS])>0.2)why.push('à travers le maïs');
  if(frac([C.BRO])>0.25)why.push('dans les broussailles');
  if(frac([C.RIPI])>0.15)why.push('le long de la ripisylve');
  if(dead>0.3)why.push("dans l'angle mort que forme le relief");else if(vegm>0.3)why.push("à l'abri des vues derrière la végétation");
  if(!why.length)why.push('par le terrain le moins exposé');
  let whyTxt=why.slice(0,2).join(' et ');if(F.fen>0)whyTxt+=', en franchissant une clôture';
  let otherTxt='';
  if(O){const oc=dominant(O.cls,[C.PIS]),nm=NAMEI[oc]||'le terrain';
    if(O.ron>2)otherTxt=` À ${otherW}, un roncier barre le passage.`;
    else if(O.water>2)otherTxt=` À ${otherW}, un cours d'eau rendrait la manœuvre plus lente et plus exposée.`;
    else if(O.fen>F.fen+2)otherTxt=` À ${otherW}, plusieurs clôtures ralentiraient la progression.`;
    else if(O.exp>F.exp+0.1)otherTxt=` À ${otherW}, le cheminement à travers ${nm} serait ${O.exp>0.4?'largement':'en partie'} vu par l'ennemi.`;
    else otherTxt=` La ${otherW} offrait un cheminement plus long.`;}
  if(F.exp>0.3)otherTxt+=' Le terrain est découvert : le débordement se fera sous la protection de fumigènes.';
  /* fumigènes : on masque les portions de l'itinéraire vues par l'ennemi */
  const smoke=[];{const ex=F.path.filter(p=>visAt(p[0],p[1])),n=ex.length?(F.exp>0.12?3:F.exp>0.04?2:1):0;
    for(let k=0;k<n;k++){const p=ex[Math.floor((k+0.5)/n*ex.length)];const d=[EC[0]-p[0],EC[1]-p[1]],l=Math.hypot(d[0],d[1])||1;smoke.push([p[0]+d[0]/l*16,p[1]+d[1]/l*16]);}}
  /* base d'assaut, assaut */
  const base=F.p,dE=[EC[0]-base[0],EC[1]-base[1]],dl=Math.hypot(dE[0],dE[1])||1,ue=[dE[0]/dl,dE[1]/dl],pe=[-ue[1],ue[0]];
  const AS=['bCE','bFUS1','bFUS2'],Bbase={};[-6,0,6].forEach((o,k)=>{Bbase[AS[k]]=searchSpot([base[0]+pe[0]*o,base[1]+pe[1]*o],3,(p,t)=>CSC[t]);});
  Bbase.bMED=searchSpot([base[0]-ue[0]*7,base[1]-ue[1]*7],4,(p,t)=>(shelter(p,EC).prot?2:0)+CSC[t]);
  const eSorted=ENE.slice().sort((a,b)=>((EN[a][0]-EC[0])*pe[0]+(EN[a][1]-EC[1])*pe[1])-((EN[b][0]-EC[0])*pe[0]+(EN[b][1]-EC[1])*pe[1]));
  const Bas={bCE:{via:[EN[eSorted[0]],EN[eSorted[1]]],tgt:eSorted[0]},bFUS1:{via:[EN[eSorted[1]],EN[eSorted[2]]],tgt:eSorted[1]},bFUS2:{via:[EN[eSorted[2]],EN[eSorted[3]]],tgt:eSorted[3]}};
  AS.forEach(id=>{const v=Bas[id].via,l=v[v.length-1];Bas[id].end=[l[0]+ue[0]*12,l[1]+ue[1]*12];});
  /* consolidation */
  const ringIds=['aCE','aFUS1','aAT','aFUS2','bCE','bFUS1','bFUS2'],ring={};
  ringIds.forEach((id,k)=>{const a=k/ringIds.length*Math.PI*2;ring[id]=searchSpot([EC[0]+Math.cos(a)*17,EC[1]+Math.sin(a)*17],4,(p,t)=>CSC[t]);});
  ring.CDG=EC.slice();ring.RAD=[EC[0]-T0[0]*3+L0[0]*2,EC[1]-T0[1]*3+L0[1]*2];ring.DRO=[EC[0]-T0[0]*3-L0[0]*2,EC[1]-T0[1]*3-L0[1]*2];ring.bMED=[EC[0]+T0[0]*3,EC[1]+T0[1]*3];
  /* textes */
  const L1=[],R1=[];for(let s=sL-40;s<=sL+40;s+=6)for(let l=12;l<=45;l+=6){const a=at(s,l),b=at(s,-l);L1.push(clAt(a[0],a[1]));R1.push(clAt(b[0],b[1]));}
  const dl1=dominant(L1,[C.PIS]),dr1=dominant(R1,[C.PIS]);
  const progTxt=dl1===dr1?` à travers ${NAMEI[dl1]}`:` entre ${NAMEI[dl1]} à gauche et ${NAMEI[dr1]} à droite`;
  const aCover=joinFr(['aCE','aFUS1','aAT','aFUS2'].map(id=>shA[id].prot?howTxt(shA[id].how):null));
  const unprot=['aCE','aFUS1','aAT','aFUS2'].filter(id=>!shA[id].prot).length;
  const vT=(G.vehicles||[]).find(sp=>{if(sp.side!=='enemy')return false;const d=dist([sp.x,sp.z],EC);if(d>75)return false;
    const ax=Aline.aAT,dx=ax[0]-sp.x,dz=ax[1]-sp.z,l=Math.hypot(dx,dz)||1,px=sp.x+dx/l*4.5,pz=sp.z+dz/l*4.5;
    return losT(ax[0],ax[1],1.1,px,pz,1.6);});
  PLAN={M,sL,sE,T0,L0,EC,EN,col,S1,Aline,cmd,cmd2,Bwait,Bbase,Bas,ring,route,F,O,sg,sideW,smoke,base,ue,vTarget:vT||null,hud:'Débordement par la <b>'+sideW+'</b>',dorb:{c:EC,r:30,alt:45},
    txt:{progTxt,dContact,enemyAt:NAMEC[enemyCov]||'le bord de la piste',whyTxt,otherTxt,baseD:Math.round(dist(base,EC)/5)*5,
      lead:sh1.prot?howTxt(sh1.how):sh1.how==='mask'?'à plat ventre, masqué par la végétation mais sans protection':'à plat ventre, faute d\'abri à portée',aCover,unprot}};
  return PLAN;
},
steps(){
  const p=PLAN,M=p.M,EC=p.EC,t=p.txt;STEPS=[];
  const trackLine=(s0,s1,lat)=>{const o=[];for(let s=s0;s<s1;s+=6){const f=polyAt(M.pts,M.cum,s);o.push([f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat]);}const f=polyAt(M.pts,M.cum,s1);o.push([f.p[0]+f.l[0]*lat,f.p[1]+f.l[1]*lat]);return o;};
  const fwd=Math.atan2(p.T0[0],p.T0[1]);
  const start={};TEAM.forEach(id=>{const c=p.col[id];start[id]={pos:trackLine(c.s-70,c.s,c.lat)[0],post:'up',face:fwd,vis:true,dead:false};});
  ENE.forEach(id=>start[id]={pos:p.EN[id],post:'prone',face:face(p.EN[id],p.col.aCE.p),vis:false,dead:false});
  const mv=(pts,dur,post,fc,delay,gait)=>({pts,dur,post,face:fc,delay:delay||0,gait:gait||'jog'});
  const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const toE=pos=>face(pos,EC);
  const A=['aCE','aFUS1','aAT','aFUS2'],B=['bCE','bFUS1','bFUS2','bMED'],AS=['bCE','bFUS1','bFUS2'];
  /* 0 */
  const m0={};TEAM.forEach(id=>{const c=p.col[id];m0[id]=mv(trackLine(c.s-70,c.s,c.lat),11000,'up',fwd,0,'walk');});
  STEPS.push({ph:0,title:'Progression',clock:'H-00:02',moves:m0,cam:{follow:'CDG',az:160,el:28,dist:150},
    text:`Le groupe progresse en colonne sur la piste${t.progTxt}. L'équipe A est en tête avec le tireur LRAC, l'élément de commandement au centre (chef de groupe, radio, droniste), l'équipe B en queue avec l'auxiliaire sanitaire.`});
  /* 1 */
  const m1={aCE:mv([p.S1.aCE],900,'prone',toE(p.S1.aCE)),aFUS1:mv([p.S1.aFUS1],900,'prone',toE(p.S1.aFUS1))};
  TEAM.filter(id=>!m1[id]).forEach((id,k)=>m1[id]=mv([],400,'prone',fwd,300+k*70));
  const mid=[(p.col.aCE.p[0]+EC[0])/2,(p.col.aCE.p[1]+EC[1])/2];
  STEPS.push({ph:1,title:'Contact frontal',clock:'H',moves:m1,showE:true,cam:{t:mid,az:205,el:22,dist:125},
    fires:[['e1','aCE'],['e2','aCE'],['e3','aFUS1'],['aCE','e1'],['aFUS1','e2']],
    text:`L'ennemi ouvre le feu de face, à environ ${t.dContact} m, depuis ${t.enemyAt}. Le chef d'équipe A riposte aussitôt et se jette ${t.lead}. Le reste de la colonne se met au sol sur place et cherche le premier abri.`});
  /* 2 */
  const m2={};A.forEach(id=>m2[id]=mv([p.Aline[id]],2600,'prone',toE(p.Aline[id])));['CDG','RAD','DRO'].forEach(id=>m2[id]=mv([p.cmd[id]],3200,'prone',toE(p.cmd[id]),0,'crouchWalk'));
  B.forEach(id=>m2[id]=mv([p.Bwait[id]],1800,'prone',fwd));
  const Am=[(p.Aline.aCE[0]+EC[0])/2,(p.Aline.aCE[1]+EC[1])/2];
  STEPS.push({ph:1,title:"L'équipe A s'aligne et fixe",clock:'H+00:00:10',moves:m2,cam:{t:Am,az:215,el:32,dist:135},rocket:{t:3400,from:'aAT',to:p.vTarget?'veh':'e1'},
    fires:[['aCE','e1'],['aFUS1','e1'],['aFUS2','e2'],['e1','aFUS1'],['e2','aFUS2'],['e4','aCE']],
    text:`L'équipe A se déploie en ligne de part et d'autre de la piste${t.aCover?', '+t.aCover:''}, et délivre un volume de feu maximal pour fixer l'ennemi.${t.unprot?(t.unprot>1?` ${t.unprot} hommes n'ont qu'un masque et restent vulnérables.`:" Un homme n'a qu'un masque et reste vulnérable."):''} Le tireur LRAC traite ${p.vTarget?'le pick-up armé':"l'arme automatique"}. L'équipe B se met à couvert en arrière.`});
  /* 3 */
  const m3={CDG:mv([p.cmd2.CDG],Math.max(2500,dd(p.cmd.CDG,p.cmd2.CDG)/0.006),'kneel',toE(p.cmd2.CDG)),RAD:mv([p.cmd2.RAD],Math.max(2700,dd(p.cmd.RAD,p.cmd2.RAD)/0.006),'kneel',toE(p.cmd2.RAD))};
  const rm=p.route[Math.floor(p.route.length*0.55)];
  STEPS.push({ph:2,title:'Compte rendu et décision',clock:'H+00:00:30',moves:m3,showVis:true,showRoute:true,drone:'launch',cam:{t:rm,az:180-p.sg*40,el:58,dist:240},
    fires:[['aCE','e1'],['aFUS1','e1'],['aFUS2','e2'],['e1','aFUS1'],['e4','aCE']],
    text:`Le chef de groupe rejoint le chef d'équipe A ; le radio rend compte à l'échelon supérieur. Le droniste lance son drone : il confirme quatre ennemis et une arme automatique. Décision : déborder par la ${p.sideW}, ${t.whyTxt}.${t.otherTxt} La zone rouge montre ce que voit l'ennemi.`});
  /* 4 */
  const m4={};B.forEach((id,k)=>{const pts=[p.Bwait[id]].concat(p.route).concat([p.Bbase[id]]);const L=cumOf(pts);m4[id]=mv(pts,Math.max(5000,L[L.length-1]/0.0085),'prone',toE(p.Bbase[id]),k*600,'jog');});
  const md=p.route[Math.floor(p.route.length*0.6)];
  STEPS.push({ph:2,title:"Débordement de l'équipe B",clock:'H+00:01:15',moves:m4,showRoute:true,smoke:p.smoke,drone:'orbit',cam:{t:md,az:180-p.sg*70,el:46,dist:190},
    fires:[['aCE','e1'],['aFUS1','e1'],['aFUS2','e4'],['e1','aCE'],['e2','aFUS2']],
    text:`L'équipe B progresse ${t.whyTxt} jusqu'à une base d'assaut à environ ${t.baseD} m sur le flanc ${p.sg===1?'gauche':'droit'} de l'ennemi, hors de son champ de tir. Le droniste la guide et surveille la position.${p.smoke.length?(p.smoke.length>1?' Des fumigènes masquent les passages exposés.':' Un fumigène masque le passage le plus exposé.'):''} L'équipe A maintient la pression.`});
  /* 5 */
  const m5={};AS.forEach(id=>{const a=p.Bas[id];m5[id]=mv(a.via.concat([a.end]),4400,'aim',face(a.via[0],a.end),0,'sprint');});
  m5.bMED=mv([p.Bbase.bCE],3000,'kneel',toE(p.Bbase.bCE),800,'crouchWalk');
  STEPS.push({ph:3,title:'Assaut par le flanc',clock:'H+00:02:00',moves:m5,smokeKeep:true,drone:'orbit',cam:{t:EC,az:180+p.sg*35,el:36,dist:115},
    fires:AS.map(id=>[id,p.Bas[id].tgt]).concat([['bCE','e2'],['aCE','e1'],['aFUS1','e2'],['aFUS2','e2'],['e1','bCE']]),cease:{t:1100,ids:A,label:'cessez-le-feu équipe A'},kill:{t:2700,ids:ENE},
    text:"L'équipe B donne l'assaut et prend la position en enfilade. L'équipe A tire encore quelques secondes pendant le débouché, puis cesse le feu dès que B se rapproche de l'ennemi, pour éviter tout tir fratricide. L'auxiliaire sanitaire suit à distance."});
  /* 6 */
  const last={aCE:p.Aline.aCE,aFUS1:p.Aline.aFUS1,aAT:p.Aline.aAT,aFUS2:p.Aline.aFUS2,CDG:p.cmd2.CDG,RAD:p.cmd2.RAD,DRO:p.cmd.DRO,bCE:p.Bas.bCE.end,bFUS1:p.Bas.bFUS1.end,bFUS2:p.Bas.bFUS2.end,bMED:p.Bbase.bCE};
  const m6={};TEAM.forEach(id=>{const r=p.ring[id];m6[id]=mv([r],Math.max(2600,dd(last[id],r)/0.0065),'kneel',['CDG','RAD','DRO','bMED'].indexOf(id)>=0?fwd:face(EC,r),0,'jog');});
  STEPS.push({ph:3,title:'Consolidation',clock:'H+00:03:00',moves:m6,drone:'orbit',cam:{t:EC,az:200,el:60,dist:130},
    text:"L'équipe A et l'élément de commandement rejoignent la position. Sûreté à 360°, fouille, point munitions et matériel ; l'auxiliaire sanitaire fait le point blessés. Le radio rend compte, le drone reste en surveillance."});
  STATE=[];let cur=start;
  STEPS.forEach((s,n)=>{STATE[n]=JSON.parse(JSON.stringify(cur));const nx=JSON.parse(JSON.stringify(cur));
    for(const id in s.moves){const m=s.moves[id];if(m.pts.length)nx[id].pos=m.pts[m.pts.length-1];nx[id].post=m.post;nx[id].face=m.face;}
    if(s.showE)ENE.forEach(id=>nx[id].vis=true);if(s.kill)s.kill.ids.forEach(id=>nx[id].dead=true);cur=nx;});
}
};
