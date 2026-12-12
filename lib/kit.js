/* =========================================================
   Équipement modelé (Blender) : le personnage porte toutes les pièces, nommées K_<pièce>.
   Ce module choisit celles de la fonction, applique la palette du camp et le brassard de groupe.
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const D={"base_allie":["veste","col","pantalon","poches","gants","chaussures","genouilleres","casque","gilet","ceinturon"],"dotation":{"FUS":["facade_fus","poche_plate","alternat","sac_assaut","fusil"],"CE":["facade_fus","poche_plate","alternat","sac_assaut","fusil","bande1","etui"],"CDG":["facade_fus","poche_plate","alternat","sac_cdg","fusil","bande1","bande2","etui"],"MIT":["facade_mit","poche_plate","alternat","sac_assaut","mitrailleuse","munitions","etui"],"RAD":["facade_fus","poche_plate","sac_radio","combine","fusil"],"MED":["facade_med","poche_plate","alternat","sac_sanitaire","carabine","trousse_cuisse"],"AT":["facade_fus","poche_plate","alternat","sac_leger","fusil","lance_roquettes"],"DRO":["facade_fus","tablette","alternat","sac_drone","carabine"],"DMR":["facade_fus","poche_plate","alternat","sac_leger","fusil_precision","etui"],"SNI":["fusil_elite","etui","camouflage","-casque","-gilet","-genouilleres"],"JTAC":["facade_fus","poche_plate","sac_jtac","combine","carabine","etui","balise","designateur"],"K9":["facade_fus","poche_plate","alternat","sac_leger","carabine","etui","laisse"],"BRE":["facade_fus","poche_plate","alternat","sac_effraction","carabine","etui"],"AA":["facade_fus","poche_plate","alternat","sac_leger","carabine","sol_air"],"GEN":["facade_fus","poche_plate","alternat","sac_genie","carabine","lunettes","outils"],"PAX":["facade_fus","poche_plate","alternat","fusil"],"CREW":["facade_fus","poche_plate","alternat","carabine"],"PARA":["poche_plate","alternat","carabine","etui","para_harnais","masque_o2","altimetre"],"NAG":["carabine","cagoule","masque_plongee","recycleur","lest","sac_etanche","palmes_dos","poignard","-casque","-gilet","-genouilleres","-ceinturon","-poches"],"PIL":["casque_pilote","gilet_survie","anti_g","etui","pistolet","-casque","-gilet","-genouilleres"],"EQP":["casque_pilote","gilet_survie","etui","pistolet","-casque","-gilet","-genouilleres"]},"base_ennemi":["veste","col","pantalon","poches","gants","chaussures","ceinturon","brelage","bonnet","brassard"],"dotation_en":{"FUS":["fusil_ennemi"],"MG":["mitrailleuse_ennemie","sac_leger"],"RPG":["fusil_ennemi","lance_roquettes_ennemi","sac_roquettes"]},"variantes":{"std":{"nom":"Standard"},"neige":{"nom":"Neige","plus":["lunettes","skis_dos","raquettes"]},"nrbc":{"nom":"NRBC","plus":["cagoule","masque","sac_masque"]},"fs":{"nom":"Forces spéciales","plus":["cagoule","lunettes_bal","casque_fs","radio_fs","poche_ventrale","etui_cuisse","genou_fs","ecussons","silencieux","jvn4"],"moins":["genouilleres","etui","alternat","combine","bande1","bande2"]},"nageur":{"nom":"Nageur de combat","nageur":true},"paraAuto":{"nom":"Para, ouverture automatique","para":["para_dorsal","para_ventral","gaine"]},"paraFS":{"nom":"Para FS (chute libre)","para":["para_harnais","masque_o2","altimetre","jvn4_releve","cagoule","casque_fs","radio_fs","etui_cuisse","genou_fs","ecussons","silencieux"],"moins":["genouilleres","etui","alternat","combine","bande1","bande2"]}},"sans_variante":["PIL","EQP","NAG","PARA"]};
const ARMES=["fusil", "carabine", "fusil_precision", "fusil_elite", "mitrailleuse", "mitrailleuse_ennemie", "fusil_ennemi"];
const BANDS=[['rouge','Rouge',0xd23a2e],['bleu','Bleu',0x2f6fd6],['vert','Vert',0x3aa655],['jaune','Jaune',0xe8c531],['orange','Orange',0xe8782a],['violet','Violet',0x8d55c9],['blanc','Blanc',0xf2f2ee],['noir','Noir',0x1c1e20]];
/* teintes par zone de matière ; une zone absente garde la teinte du modèle */
const PALETTES={
  realiste:{name:'Réaliste',
    ally:{},
    enemy:{kit_tenue:0x6f6450,kit_tissu:0x4d4638,kit_poche:0x423b2f,kit_sangle:0x33302a,kit_sac:0x4d4638,kit_ghillie:0x5c5a3c}},
  lisible:{name:'Lisibilité',
    ally:{kit_tenue:0xe9e8e3,kit_tissu:0x8a9094,kit_poche:0x747a7e,kit_sangle:0x5a5f63,kit_casque:0x6c7277,kit_sac:0x7d8387,kit_gant:0x4c5054,kit_botte:0x45494d,kit_velcro:0x9aa0a4,kit_ghillie:0xd9d8d0,kit_ghillie2:0xb9bbb6},
    enemy:{kit_tenue:0xc23b2e,kit_tissu:0x6d2a22,kit_poche:0x5a211b,kit_sangle:0x4a1a15,kit_casque:0x6d2a22,kit_sac:0x6d2a22,kit_gant:0x4a1a15,kit_botte:0x3a1512,kit_velcro:0x8a3a30,kit_ghillie:0xc23b2e,kit_ghillie2:0x9b2c22}}
};
/* teintes propres à une variante ou à une fonction, par palette */
const TEINTES_VAR={
  realiste:{neige:{kit_tenue:0xe6e8e6,kit_tissu:0xd7dad6,kit_poche:0xc2c6c3,kit_casque:0xdfe2df,kit_sac:0xd2d5d1,kit_sangle:0x8d9291,kit_ghillie:0xeceeed,kit_ghillie2:0xd3d7d6},
    nrbc:{kit_tenue:0x3f4a3a,kit_cagoule:0x39432f},fs:{kit_tenue:0x2b2f2b,kit_tissu:0x1b1d1d,kit_poche:0x171919,kit_casque:0x1a1c1c,kit_sac:0x1b1d1d,kit_sangle:0x101111,kit_velcro:0x2c2e2d,kit_botte:0x121212,kit_gant:0x0e0e0e,kit_cagoule:0x0c0d0d},
    nageur:{kit_tenue:0x25292c,kit_gant:0x16191b,kit_botte:0x16191b,kit_cagoule:0x1b1e21},paraFS:{kit_tenue:0x2b2f2b,kit_tissu:0x1b1d1d,kit_poche:0x171919,kit_casque:0x1a1c1c,kit_sac:0x1b1d1d,kit_sangle:0x101111,kit_velcro:0x2c2e2d,kit_botte:0x121212,kit_gant:0x0e0e0e,kit_cagoule:0x0c0d0d}},
  lisible:{neige:{kit_tenue:0xf4f5f3,kit_tissu:0xe3e5e2,kit_poche:0xcfd3d1,kit_casque:0xe9ebe8,kit_sac:0xdfe2df,kit_sangle:0x9aa0a3},
    nrbc:{kit_tenue:0xd5dac6,kit_cagoule:0x7b8468},fs:{kit_tissu:0x33373b,kit_poche:0x292d30,kit_casque:0x2b2f32,kit_sac:0x33373b,kit_sangle:0x1c1f21,kit_velcro:0x45494d,kit_botte:0x232628,kit_gant:0x1c1f21,kit_cagoule:0x202325},
    nageur:{kit_tenue:0x4d555c,kit_gant:0x2a2f33,kit_botte:0x2a2f33,kit_cagoule:0x3b4248},paraFS:{kit_tissu:0x33373b,kit_poche:0x292d30,kit_casque:0x2b2f32,kit_sac:0x33373b,kit_sangle:0x1c1f21,kit_velcro:0x45494d,kit_botte:0x232628,kit_gant:0x1c1f21,kit_cagoule:0x202325}}};
const TEINTES_ROLE={
  realiste:{MED:{kit_gant:0x3d6fb3},PIL:{kit_tenue:0x6f7a5c},EQP:{kit_tenue:0x6f7a5c},NAG:{kit_tenue:0x25292c,kit_gant:0x16191b,kit_botte:0x16191b,kit_cagoule:0x1b1e21}},
  lisible:{MED:{kit_gant:0x3d6fb3},PIL:{kit_tenue:0x8f9c7a,kit_vol:0x7a8668},EQP:{kit_tenue:0x8f9c7a,kit_vol:0x7a8668},NAG:{kit_tenue:0x4d555c,kit_gant:0x2a2f33,kit_botte:0x2a2f33,kit_cagoule:0x3b4248}}};
function pieces(role,camp,variante){if(camp==='enemy')return D.base_ennemi.concat(D.dotation_en[role]||D.dotation_en.FUS);
  const d=D.dotation[role]||D.dotation.FUS,moins=d.filter(x=>x[0]==='-').map(x=>x.slice(1));
  let L=D.base_allie.filter(x=>!moins.includes(x)).concat(d.filter(x=>x[0]!=='-'));
  const V=D.sans_variante.includes(role)?{}:(D.variantes[variante]||{}),arme=L.find(x=>ARMES.includes(x));
  const sil=P=>P.filter(x=>x!=='silencieux'||arme==='fusil'||arme==='carabine').map(x=>x==='silencieux'?'silencieux_'+arme:x);
  if(V.nageur){const N=D.dotation.NAG;L=N.filter(x=>x[0]!=='-'&&x!=='carabine').concat(D.base_allie.filter(x=>!N.includes('-'+x)),arme?[arme]:[]);}
  else if(V.para){let garde=D.base_allie.concat(['poche_plate','alternat','bande1','bande2','camouflage'],arme?[arme]:[]);if(V.para.includes('radio_fs'))garde=garde.concat(['facade_fus','facade_mit','facade_med']);
    L=L.filter(x=>garde.includes(x)).concat(sil(V.para));}
  else if(V.plus)L=L.concat(sil(V.plus).filter(x=>!L.includes(x)));
  if(V.moins)L=L.filter(x=>!V.moins.includes(x));
  if(L.includes('camouflage'))L=L.filter(x=>!['cagoule','lunettes','jvn4','jvn4_releve','lunettes_bal','casque_fs','radio_fs','poche_ventrale','genou_fs','ecussons'].includes(x));
  return L;}
function bandColor(c){if(c==null||c===''||c===false)return null;if(typeof c==='string'){const b=BANDS.find(a=>a[0]===c);c=b?b[2]:parseInt(c.replace('#',''),16);}return isFinite(c)?c:null;}
const CACHE={};
function teinte(src,cle,hex){const k=cle+'|'+src.uuid+'|'+hex;if(!CACHE[k]){const m=CACHE[k]=src.clone();m.name=src.name;m.color.setHex(hex).convertSRGBToLinear();}return CACHE[k];}
/* logement de l'arme dans le dos : l'os « weapon » (y = canon, z = dessus) est reposé contre l'omoplate droite, canon vers le bas */
const DOS_ARME=(()=>{const y=new T.Vector3(0.10,-0.97,-0.2).normalize(),z=new T.Vector3(-0.85,0,-0.5).normalize(),x=new T.Vector3().crossVectors(y,z).normalize();z.crossVectors(x,y);
  return new T.Matrix4().makeBasis(x,y,z).setPosition(-0.2,1.36,-0.2);})();
/* Habille un clone du personnage. Rend de quoi changer le brassard et ranger ou sortir l'arme. */
function habiller(o,opt){opt=opt||{};const camp=opt.camp==='enemy'?'enemy':'ally',role=opt.role||'FUS',pal=PALETTES[opt.palette]?opt.palette:'realiste';
  const variante=camp==='enemy'||D.sans_variante.includes(role)||!D.variantes[opt.variante]?'std':opt.variante;
  const veut=new Set(pieces(role,camp,variante)),P={},B={},r={role,camp,palette:pal,variante,pieces:[...veut]};
  o.traverse(n=>{if(n.isBone)B[n.name]=n;if(!/^K_/.test(n.name)||(n.parent&&/^K_/.test(n.parent.name)))return;P[n.name.slice(2)]=n;});
  const tons=Object.assign({},PALETTES[pal][camp],camp==='ally'?TEINTES_VAR[pal][variante]:null,camp==='ally'?TEINTES_ROLE[pal][role]:null);
  for(const k in P){const n=P[k];n.visible=veut.has(k);
    n.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;
      if(!m.userData.kitMat)m.userData.kitMat=m.material;const src=m.userData.kitMat,hex=tons[src.name];
      m.material=hex!=null?teinte(src,pal+camp,hex):src;});}
  r.armes=ARMES.concat(['silencieux_fusil','silencieux_carabine']).filter(k=>veut.has(k)).map(k=>P[k]).filter(Boolean);
  r.pistolet=veut.has('pistolet')||veut.has('etui')?P.pistolet:null;r.aArme=r.armes.length>0;
  /* etat : 'mains' (arme tenue), 'dos' (arme rangée), 'pistolet' (pistolet en main), 'nage' (palmes aux pieds, arme au dos) */
  let slot=null;
  if(B.weapon&&B.spine_03){o.updateMatrixWorld(true);slot=new T.Matrix4().copy(B.spine_03.matrixWorld).invert().multiply(new T.Matrix4().copy(o.matrixWorld).multiply(DOS_ARME));}
  const repos=B.weapon?{p:B.weapon.position.clone(),q:B.weapon.quaternion.clone()}:null,M1=new T.Matrix4(),M2=new T.Matrix4(),sc=new T.Vector3();
  /* etat : 'mains' (arme tenue), 'dos' (arme rangée), 'pistolet' (pistolet en main, fusil non montré), 'nage' (palmes aux pieds, arme au dos) */
  r.etat='mains';
  r.pose=e=>{if(e==='pistolet'&&!r.pistolet)e='dos';r.etat=e;const pist=e==='pistolet';
    r.armes.forEach(n=>n.visible=!pist);if(r.pistolet)r.pistolet.visible=pist;
    if(veut.has('palmes_dos')){if(P.palmes_pieds)P.palmes_pieds.visible=e==='nage';P.palmes_dos.visible=e!=='nage';}
    if(B.weapon&&(e==='mains'||pist)){B.weapon.position.copy(repos.p);B.weapon.quaternion.copy(repos.q);}return r;};
  /* à appeler après la mise à jour de l'animation : hors des états armés, l'arme est tenue contre le dos */
  r.update=()=>{if(!slot||!r.aArme||r.etat==='mains'||r.etat==='pistolet')return;const w=B.weapon;
    o.updateMatrixWorld(true);M1.copy(w.parent.matrixWorld).invert();M2.copy(B.spine_03.matrixWorld).multiply(slot);M1.multiply(M2).decompose(w.position,w.quaternion,sc);};
  r.setBand=c=>{c=bandColor(c);if(c==null&&camp==='enemy')c=BANDS[0][2];r.band=c;const n=P.brassard;if(!n)return r;n.visible=c!=null;
    if(c!=null)n.traverse(m=>{if(m.isMesh)m.material=teinte(m.userData.kitMat||m.material,'bande',c);});return r;};
  r.setBand(opt.brassard);r.pose('mains');
  return r;}
window.SoldierKit={PALETTES,BANDS,VARIANTES:D.variantes,SANS_VARIANTE:D.sans_variante,ROLES:{ally:Object.keys(D.dotation),enemy:Object.keys(D.dotation_en)},pieces,habiller};
})();
