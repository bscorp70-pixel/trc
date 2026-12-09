# TRC — briefings tactiques animés

Site statique : une bibliothèque de drills (techniques de réaction au contact) rejoués en 3D,
étape par étape, sur un terrain généré aléatoirement. Aucun serveur, aucune base de données,
aucun compte : ce sont des fichiers posés sur un hébergement statique.

## Mettre en ligne sur GitHub Pages

1. Créer un compte sur github.com, puis un dépôt (bouton **New**). Nom au choix, par exemple `trc`.
   Le laisser **Public** (Pages est gratuit sur les dépôts publics).
2. Sur la page du dépôt vide : **uploading an existing file**, puis glisser **tout le contenu de ce
   dossier** (les fichiers `index.html`, `drill.html`, etc. *et* les dossiers `lib`, `drills`,
   `vignettes`). Valider avec **Commit changes**.
3. Onglet **Settings** → **Pages** → section *Build and deployment* → *Source* : **Deploy from a
   branch**, branche **main**, dossier **/ (root)**. **Save**.
4. Une à deux minutes plus tard, l'adresse apparaît en haut de cette même page :
   `https://<compte>.github.io/trc/`. C'est le lien à donner.

Limites utiles : 1 Go par dépôt, 100 Mo par fichier, 100 Go de trafic par mois. Le site pèse
environ 2 Mo au total : très loin des plafonds.

## Ajouter un drill

1. Déposer le fichier de scénario dans `drills/` (par exemple `drills/franchissement.js`).
2. Ajouter son entrée dans `lib/catalogue.js` (titre, phases, résumé, note).
3. Facultatif : une vignette `vignettes/franchissement.jpg` (800 × 500).
4. Ajouter ses trois chemins dans la liste `FILES` de `sw.js` et incrémenter `CACHE`
   (`trc-v1` → `trc-v2`) pour que les visiteurs reçoivent la mise à jour.

Rien d'autre à toucher : la page `drill.html` sert tous les drills, le moteur est commun.

## Comment c'est assemblé

- `index.html` — le sommaire.
- `drill.html` — la page de lecture, commune à tous les drills. Le scénario est choisi par
  l'adresse : `drill.html?d=rock`. Un terrain précis s'ajoute en fin d'adresse : `#t=1234`.
- `lib/engine.js` — le moteur : terrain, personnages, véhicules, effets, caméras, interface.
  Il est chargé **après** le fichier de scénario, dont il lit la constante `DRILL`.
- `lib/catalogue.js` — la liste des drills. Seul fichier à modifier pour en ajouter un.
- `lib/structures.js`, `gear.js`, `vehicles.js`, `fx.js` — bibliothèques de bâti, d'équipement,
  d'engins et d'effets.
- `lib/soldier-model.js` — le personnage 3D (modèle CC0, crédit dans l'en-tête du fichier).
- `lib/three.min.js`, `GLTFLoader.js`, `SkeletonUtils.js` — Three.js r128, embarqué pour que le
  site fonctionne sans réseau extérieur.
- `sw.js`, `manifest.webmanifest` — consultation hors connexion et installation comme application.
- `.nojekyll` — désactive le traitement Jekyll de GitHub Pages. Fichier caché : s'il se perd
  lors du dépôt, ce n'est pas grave, aucun fichier du site ne commence par `_`.

Les polices viennent de Google Fonts : si le réseau les bloque, le site s'affiche avec les
polices du système, sans autre conséquence.

## Mettre à jour

Remplacer le ou les fichiers dans le dépôt, puis incrémenter `CACHE` dans `sw.js`. Sans cela, les
visiteurs déjà venus continueraient de voir l'ancienne version, servie depuis leur cache.
