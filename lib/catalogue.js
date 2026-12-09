/* Catalogue des drills. Pour en ajouter un : déposer son fichier dans drills/
   et ajouter une entrée ici. Rien d'autre à toucher. */
const CATALOGUE={
 "contact": {
  "file": "contact.js",
  "h1": "Contact frontal",
  "title": "TRC · Contact frontal",
  "route": "Débordement",
  "aria": "Vue 3D animée : réaction à un contact frontal sur terrain généré",
  "sum": "Le groupe est pris à partie de face. L'équipe au contact fixe l'ennemi, l'autre déborde par le côté que le terrain rend le plus sûr.",
  "phases": [
   "Progression",
   "Réaction",
   "Manœuvre",
   "Assaut"
  ],
  "note": "Le côté du débordement est choisi selon le terrain : couverts, angles morts et zones vues par l'ennemi."
 },
 "repli": {
  "file": "repli.js",
  "h1": "Repli par bonds",
  "title": "TRC · Repli par bonds",
  "route": "Itinéraire de repli",
  "aria": "Vue 3D animée : rupture de contact par bonds successifs sur terrain généré",
  "sum": "Rupture de contact : une équipe tient l'ennemi sous le feu pendant que l'autre décroche, par bonds successifs jusqu'au point de regroupement.",
  "phases": [
   "Progression",
   "Contact",
   "Rupture",
   "Regroupement"
  ],
  "note": "Les lignes d'appui et le point de regroupement sont choisis selon le terrain : couverts, vues de l'ennemi et masques du relief."
 },
 "rock": {
  "file": "rock.js",
  "h1": "Rock à droite",
  "title": "TRC · Rock à droite",
  "route": "Axe du rock",
  "aria": "Vue 3D animée : déplacement latéral par bonds sous le feu, sur terrain généré",
  "sum": "Le groupe sort de la zone battue en se décalant sur le côté, par bonds alternés, sans jamais cesser le feu, et prend la position d'écharpe.",
  "phases": [
   "Progression",
   "Contact",
   "Rock",
   "En place"
  ],
  "note": "L'ampleur du décalage est choisie selon le terrain : le rock se fait sur un arc centré sur l'ennemi, pour garder la vue et le feu sans s'éloigner."
 }
};
const CATALOGUE_ORDRE=["contact", "repli", "rock"];
