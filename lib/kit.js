/* =========================================================
   Équipement modelé (Blender) : le personnage porte toutes les pièces, nommées K_<pièce>.
   Ce module choisit celles de la fonction, applique la palette du camp et le brassard de groupe.
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const D={"base_allie":["veste","pantalon","poches","gants","chaussures","genouilleres","casque","gilet","ceinturon"],"dotation":{"FUS":["facade_fus","poche_plate","alternat","sac_assaut","fusil"],"CE":["facade_fus","poche_plate","alternat","sac_assaut","fusil","bande1","etui"],"CDG":["facade_fus","poche_plate","alternat","sac_cdg","fusil","bande1","bande2","etui"],"MIT":["facade_mit","poche_plate","alternat","sac_assaut","mitrailleuse","munitions","etui"],"RAD":["facade_fus","poche_plate","sac_radio","combine","fusil"],"MED":["facade_med","poche_plate","alternat","sac_sanitaire","carabine","brassard_san","trousse_cuisse"],"AT":["facade_fus","poche_plate","alternat","sac_leger","fusil","lance_roquettes"],"DRO":["facade_fus","tablette","alternat","sac_drone","carabine"],"DMR":["facade_fus","poche_plate","alternat","sac_leger","fusil_precision","etui"],"SNI":["fusil_elite","etui","camouflage","-casque","-gilet","-genouilleres"],"JTAC":["facade_fus","poche_plate","sac_jtac","combine","carabine","etui","balise","designateur"],"K9":["facade_fus","poche_plate","alternat","sac_leger","carabine","etui","laisse"],"BRE":["facade_fus","poche_plate","alternat","sac_effraction","carabine","etui"],"AA":["facade_fus","poche_plate","alternat","sac_leger","carabine","sol_air"],"GEN":["facade_fus","poche_plate","alternat","sac_genie","carabine","lunettes","outils"],"PAX":["facade_fus","poche_plate","alternat","fusil"],"CREW":["facade_fus","poche_plate","alternat","carabine"]},"base_ennemi":["veste","pantalon","poches","gants","chaussures","ceinturon","brelage","bonnet","brassard"],"dotation_en":{"FUS":["fusil_ennemi"],"MG":["mitrailleuse_ennemie","sac_leger"],"RPG":["fusil_ennemi","lance_roquettes_ennemi","sac_roquettes"]}};
const ARMES=['fusil','carabine','fusil_precision','fusil_elite','mitrailleuse','mitrailleuse_ennemie','fusil_ennemi'];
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
function pieces(role,camp){if(camp==='enemy')return D.base_ennemi.concat(D.dotation_en[role]||D.dotation_en.FUS);
  const d=D.dotation[role]||D.dotation.FUS,moins=d.filter(x=>x[0]==='-').map(x=>x.slice(1));
  return D.base_allie.filter(x=>!moins.includes(x)).concat(d.filter(x=>x[0]!=='-'));}
function bandColor(c){if(c==null||c===''||c===false)return null;if(typeof c==='string'){const b=BANDS.find(a=>a[0]===c);c=b?b[2]:parseInt(c.replace('#',''),16);}return isFinite(c)?c:null;}
const CACHE={};
function teinte(src,cle,hex){const k=cle+'|'+src.uuid+'|'+hex;if(!CACHE[k]){const m=CACHE[k]=src.clone();m.name=src.name;m.color.setHex(hex).convertSRGBToLinear();}return CACHE[k];}
/* Habille un clone du personnage. Rend de quoi changer le brassard et montrer ou cacher l'arme. */
function habiller(o,opt){opt=opt||{};const camp=opt.camp==='enemy'?'enemy':'ally',role=opt.role||'FUS',pal=PALETTES[opt.palette]?opt.palette:'realiste';
  const veut=new Set(pieces(role,camp)),P={},r={role,camp,palette:pal,pieces:[...veut]};
  o.traverse(n=>{if(!/^K_/.test(n.name)||(n.parent&&/^K_/.test(n.parent.name)))return;P[n.name.slice(2)]=n;});
  const tons=PALETTES[pal][camp];
  for(const k in P){const n=P[k];n.visible=veut.has(k);
    n.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;
      if(!m.userData.kitMat)m.userData.kitMat=m.material;const src=m.userData.kitMat,hex=tons[src.name];
      m.material=hex!=null?teinte(src,pal+camp,hex):src;});}
  r.armes=ARMES.filter(k=>veut.has(k)).map(k=>P[k]).filter(Boolean);
  r.arme=v=>{r.armes.forEach(n=>n.visible=!!v);return r;};
  r.setBand=c=>{c=bandColor(c);if(c==null&&camp==='enemy')c=BANDS[0][2];r.band=c;const n=P.brassard;if(!n)return r;n.visible=c!=null;
    if(c!=null)n.traverse(m=>{if(m.isMesh)m.material=teinte(m.userData.kitMat||m.material,'bande',c);});return r;};
  r.setBand(opt.brassard);
  return r;}
window.SoldierKit={PALETTES,BANDS,ROLES:{ally:Object.keys(D.dotation),enemy:Object.keys(D.dotation_en)},pieces,habiller};
})();
