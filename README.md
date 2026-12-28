# Sage-femme à travers le temps

Deux petits jeux éducatifs en français sur l’histoire des sages-femmes en Belgique :

- **Voyage à travers le temps** (`voyage/`) : huit portes, de 1800 à 2050, avec des défis, des pièces et une vitrine à remplir.
- **Midwife Through Time** (`midwife/`) : huit naissances à accompagner, de 1830 à 2026, et un diplôme à la clé. Une version 3D du même jeu se trouve dans `3d/`.

Jouables dans le navigateur, sur téléphone, tablette et ordinateur. Aucune installation, aucun compte, aucune donnée envoyée : la partie est gardée sur l’appareil.

## Commandes

- Téléphone : toucher le sol pour marcher, ou glisser le doigt. Le bouton « Y aller » emmène directement à l’objectif.
- Ordinateur : ZQSD ou flèches, E pour agir, ou la souris.

## Modifier les jeux

- Textes, faits historiques, questions : `voyage/data.js` et `midwife/data.js`
- Déroulement et points : `voyage/jeu.js` et `midwife/jeu.js`
- Personnages, tenues et pièces : `commun/personnages.js`
- Objets dessinés : `commun/objets.js`
- Déplacements et caméra : `commun/monde.js`

Le site est fait de fichiers simples : pas d’étape de construction. Pour l’essayer chez soi, il faut un petit serveur local (ouvrir `index.html` par double-clic ne suffit pas).

## Crédits

Idées, textes, personnages, décors peints et musiques : jeux originaux créés sur Rosebud AI.
Version 3D : [three.js](https://threejs.org) (licence MIT, `3d/lib/LICENSE-three.txt`). Polices : Baloo 2, Fredoka et Nunito (licence SIL OFL).