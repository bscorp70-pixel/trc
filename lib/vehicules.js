/* =========================================================
   Véhicules modelés (Blender). Chaque fichier contient la caisse et ses pièces mobiles, nommées par préfixe :
   R_ roue, DIR_ pivot de direction, P_ portière ou rampe, T_ tourelle, A_ arme, H_ rotor ou hélice.
   ========================================================= */
(function(){
"use strict";
const T=THREE;
const CATALOGUE=[
  {id:'vl',famille:'Terrestres',nom:'Véhicule léger 4x4',camp:'allié',fichier:'lib/veh/vl.glb',cote:'ally',recul:12,haut:1.0,fiche:'5,0 × 2,2 × 2,1 m. Pilote, chef de bord, deux passagers, tireur en circulaire. Mitrailleuse lourde de toit.'},
  {id:'quad',famille:'Terrestres',nom:'Quad de reconnaissance',camp:'allié',fichier:'lib/veh/quad.glb',cote:'ally',recul:6,haut:0.6,fiche:'2,2 × 1,25 × 1,3 m. Un pilote, sacs sur les porte-bagages. Sans armement de bord. Guidon et roues avant directeurs.'},
  {id:'apc',famille:'Terrestres',nom:'Blindé à roues, transport',camp:'allié',fichier:'lib/veh/apc.glb',cote:'ally',recul:17,haut:1.3,fiche:'7,7 × 2,9 × 2,3 m, 3,0 m avec le tourelleau. Équipage sous blindage et 8 fantassins. Mitrailleuse lourde téléopérée. Deux essieux directeurs, rampe arrière.'},
  {id:'canon',famille:'Terrestres',nom:'Blindé à roues, canon',camp:'allié',fichier:'lib/veh/canon.glb',cote:'ally',recul:18,haut:1.4,fiche:'Même caisse, 3,1 m au toit de tourelle, canon débordant de 1,5 m. Équipage sous blindage. Canon en tourelle biplace, mitrailleuse coaxiale, pots fumigènes.'},
  {id:'tank',famille:'Terrestres',nom:'Char de combat',camp:'allié',fichier:'lib/veh/char.glb',cote:'ally',recul:21,haut:1.3,fiche:'Caisse 7,3 m, 10,6 m avec le canon, largeur 3,7 m, 2,4 m au toit de tourelle. Canon de gros calibre, mitrailleuse de toit. Chenilles, jupes latérales.'},
  {id:'truck',famille:'Terrestres',nom:'Camion, transport de troupe',camp:'allié',fichier:'lib/veh/camion.glb',cote:'ally',recul:17,haut:1.6,fiche:'7,4 × 2,5 × 3,4 m. Pilote, chef de bord, 10 fantassins sur deux banquettes sous bâche. Sans armement. Portières et ridelle arrière mobiles.'},
  {id:'truckLog',famille:'Terrestres',nom:'Camion logistique',camp:'allié',fichier:'lib/veh/camionLog.glb',cote:'ally',recul:17,haut:1.5,fiche:'7,4 × 2,5 × 2,9 m. Pilote et chef de bord. Plateau chargé : lot bâché et sanglé, caisses, fûts, jerricans.'},
  {id:'helo',famille:'Aériens',nom:'Hélicoptère de manœuvre',camp:'allié',fichier:'lib/veh/helico.glb',cote:'ally',recul:26,haut:2.2,fiche:'Fuselage 15,1 m, rotor 15,5 m, hauteur 4,9 m. Deux pilotes, soute pour une dizaine de passagers. Portes de poste et rampe arrière mobiles, rotors tournants.'},
  {id:'heloAtk',famille:'Aériens',nom:'Hélicoptère de combat',camp:'allié',fichier:'lib/veh/helicoCombat.glb',cote:'ally',recul:22,haut:1.9,fiche:'Fuselage 13 m, rotor 12,6 m, hauteur 3,7 m. Tireur à l\'avant, pilote à l\'arrière. Canon en tourelle de nez, paniers de roquettes et missiles sous ailettes.'},
  {id:'plane',famille:'Aériens',nom:'Avion de transport tactique',camp:'allié',fichier:'lib/veh/avion.glb',cote:'ally',recul:46,haut:3.5,fiche:'Longueur 24,8 m, envergure 26 m, dérive à 8,4 m. Quatre turbopropulseurs, aile haute. Soute, portes de saut latérales, rampe arrière mobile.'},
  {id:'fighter',famille:'Aériens',nom:'Avion de chasse',camp:'allié',fichier:'lib/veh/chasse.glb',cote:'ally',recul:25,haut:2.0,fiche:'Longueur 15,8 m, envergure 10 m, dérives à 4,9 m. Un pilote, verrière mobile. Missiles en bout d\'aile et sous voilure, réservoir ventral.'},
  {id:'zodiac',famille:'Nautiques',nom:'Embarcation d\'assaut pneumatique',camp:'allié',fichier:'lib/veh/embarcation.glb',cote:'ally',recul:9,haut:0.5,fiche:'5,1 × 1,9 m, boudins de 50 cm. Un barreur et 6 équipiers assis sur les boudins. Moteur hors-bord orientable, pagaies, saisines.'},
  {id:'berline',famille:'Civils',nom:'Berline',camp:'civil',fichier:'lib/veh/berline.glb',cote:'civ',recul:10,haut:0.7,teintes:true,fiche:'4,6 × 1,8 × 1,45 m. Vitres sombres, occupants non représentés. Quatre portes et coffre mobiles. Six teintes au choix.'},
  {id:'van',famille:'Civils',nom:'Camionnette',camp:'civil',fichier:'lib/veh/camionnette.glb',cote:'civ',recul:12,haut:1.1,teintes:true,fiche:'5,4 × 2,0 × 2,4 m avec la galerie. Portes de cabine et portes arrière battantes mobiles. Six teintes au choix.'},
  {id:'pickup',famille:'Ennemis',nom:'Pick-up armé',camp:'ennemi',fichier:'lib/veh/pickup.glb',cote:'enemy',recul:12,haut:1.0,fiche:'5,0 × 2,2 × 2,4 m. Pilote, passager, tireur debout dans la benne. Mitrailleuse lourde sur affût.'},
  {id:'apcE',famille:'Ennemis',nom:'Blindé ennemi',camp:'ennemi',fichier:'lib/veh/apcE.glb',cote:'enemy',recul:17,haut:1.3,fiche:'7,8 × 2,9 × 2,2 m, 2,8 m avec la tourelle. Équipage sous blindage et 8 fantassins. Canon léger en tourelle monoplace. Avant en étrave, rampe arrière.'},
  {id:'tankE',famille:'Ennemis',nom:'Char ennemi',camp:'ennemi',fichier:'lib/veh/charE.glb',cote:'enemy',recul:20,haut:1.2,fiche:'Caisse 7,3 m, 9,6 m avec le canon, largeur 3,4 m, 2,1 m au toit de tourelle. Canon de gros calibre, tourelle en dôme, briques réactives, bidons arrière.'}];
/* teintes par zone de matière ; une zone absente garde la teinte du modèle */
const PALETTES={
  realiste:{ally:{},enemy:{veh_caisse:0x8d7f5f,veh_caisse2:0x6f6349,veh_toile:0x7a6c50,veh_jante:0x5d5340},civ:{}},
  lisible:{ally:{veh_caisse:0xe4e4df,veh_caisse2:0xb7babb,veh_toile:0xcfd1cc,veh_jante:0x8d9193},enemy:{veh_caisse:0xc23b2e,veh_caisse2:0x8f2a21,veh_toile:0xa8362b,veh_jante:0x6d2a22},civ:{}}};
const CACHE={},MODELES={};
function teinte(src,cle,hex){const k=cle+'|'+src.uuid+'|'+hex;if(!CACHE[k]){const m=CACHE[k]=src.clone();m.name=src.name;m.color.setHex(hex).convertSRGBToLinear();}return CACHE[k];}
function monter(gl,c,opt){
  const racine=gl.scene.clone(true),tons=Object.assign({},(PALETTES[opt.palette]||PALETTES.realiste)[c.cote]||{});
  if(c.cote==='civ'&&opt.teinte!=null)tons.veh_civil=opt.teinte;
  const v={id:c.id,racine,roues:[],direction:[],portes:[],tourelles:[],armes:[],rotors:[],e:{roule:0,braque:0,portes:0,tourelle:0,site:0,rotor:0}};
  racine.traverse(n=>{
    if(n.isMesh){n.castShadow=true;n.receiveShadow=true;const hex=tons[n.material.name];if(hex!=null)n.material=teinte(n.material,opt.palette+c.cote+hex,hex);
      if(n.material.name==='veh_vitre'){n.material=teinte(n.material,'vitre',0x1c2a33);n.material.roughness=0.15;n.material.metalness=0.3;}}
    const nm=n.name;
    if(n.parent&&/_\d+$/.test(nm)&&nm.indexOf(n.parent.name+'_')===0)return;        // morceau d'une pièce à plusieurs matières : c'est la pièce mère qui tourne
    if(/^R_/.test(nm))v.roues.push({n,r:n.userData.r||0.47});else if(/^DIR_/.test(nm))v.direction.push(n);
    else if(/^P_/.test(nm))v.portes.push({n,sens:n.userData.sens||(/d$/.test(nm)?1:-1),axe:n.userData.axe||'y',max:n.userData.max||1.05});
    else if(/^T_/.test(nm))v.tourelles.push(n);else if(/^A_/.test(nm))v.armes.push(n);else if(/^H_/.test(nm))v.rotors.push({n,axe:n.userData.axe||'y'});});
  const vers=(a,b,k)=>a+(b-a)*Math.min(1,k);
  /* E : vitesse (m/s), braquage, tourelle et site en degrés, portes et rotor 0 ou 1 */
  v.maj=(dt,E)=>{const e=v.e,rad=Math.PI/180;
    e.roule=vers(e.roule,E.roule||0,dt*2);e.braque=vers(e.braque,(E.braque||0)*rad,dt*6);e.portes=vers(e.portes,E.portes||0,dt*3);e.tourelle=vers(e.tourelle,(E.tourelle||0)*rad,dt*4);e.site=vers(e.site,(E.site||0)*rad,dt*5);e.rotor=vers(e.rotor,E.rotor||0,dt*0.7);
    v.roues.forEach(w=>{w.n.rotation.x+=e.roule*dt/w.r;});v.direction.forEach(n=>{n.rotation.y=e.braque;});
    v.portes.forEach(p=>{p.n.rotation[p.axe]=p.sens*p.max*e.portes;});v.tourelles.forEach(n=>{n.rotation.y=e.tourelle;});v.armes.forEach(n=>{n.rotation.x=-e.site;});
    v.rotors.forEach(h=>{h.n.rotation[h.axe]+=e.rotor*dt*26;});};
  return v;}
function charger(id,opt,cb){const c=CATALOGUE.find(x=>x.id===id);if(!c)return;opt=opt||{};
  if(MODELES[id])return cb(monter(MODELES[id],c,opt));
  new T.GLTFLoader().load(c.fichier,gl=>{MODELES[id]=gl;cb(monter(gl,c,opt));});}
const TEINTES=[['Gris argent',0x9a9da3],['Blanc',0xe6e6e2],['Noir',0x1b1c1f],['Bleu',0x2c4a73],['Rouge',0x8f1f1b],['Beige',0xb7a988]];
window.Vehicules={CATALOGUE,PALETTES,TEINTES,charger};
})();
