# Reflection Game : proposition d'amélioration pour le portfolio

Écrite le 30 décembre 2026, après lecture du code et une partie complète sur le build d'origine (`25de79c`).

## Constats

Critère : un recruteur, un client ou une agence ouvre le lien et décide en deux minutes.

| # | Constat | Preuve |
|---|---|---|
| C1 | **Il n'y a que deux niveaux**, et le second ne se gagne presque que par hasard. Au niveau 1, 0,2 % des tirages (position et angle au hasard) gagnent. Au niveau 2, environ 7 sur un million. | 93 millions de tirages sur la géométrie d'origine |
| C2 | **Le jeu est injouable au téléphone.** Le doigt ne déplace pas le rayon, et le niveau 1 sort de l'écran : l'échelle est fixe (100 px par unité). | capture 390 × 844 |
| C3 | **La commande se bat contre le joueur.** Relâcher le bouton téléporte le rayon sous la souris : on perd sa visée. L'angle dépend du sens du glissement, déformé par les proportions de l'écran, et saute au passage de ± 180°. | `App.jsx`, `useFrame` |
| C4 | **La règle n'est pas comprise.** Une phrase s'affiche 4 s, sans montrer que l'on peut aussi déplacer le rayon. Le point de départ du rayon n'est pas dessiné. | capture d'accueil |
| C5 | **Le rendu ne montre rien** : aplats orange et rose, rayon gris à peine visible, fond uni. Rien n'est éclairé, dans un jeu qui parle de lumière. | captures |
| C6 | **La fin est une boîte `alert`**, puis le niveau 1 revient. Ni son, ni recommencer, ni choix du niveau. | partie jouée |
| C7 | **Les textures de halo sont en CC BY-NC-SA** (projet ROME), donc interdites d'usage commercial. | `public/lensflare/LICENSE.txt` |
| C8 | La sphère est un polyèdre à facettes : un rebond dessus envoie le rayon hors du plan de jeu, où il ne touche plus rien. | `levels.jsx`, normales de face |
| C9 | Deux `setState` par image, écouteurs jamais retirés pour l'état de victoire (variables globales de module), aucun test, 1 Mo de JavaScript. | code, build |

Point fort à garder : l'idée elle-même, que l'on comprend en une phrase, et 60 images par seconde.

## Ce que je change, par ordre de valeur

1. **La lumière devient le sujet de l'image.** Une table d'obsidienne vue en légère plongée, des cristaux en volume, et le rayon pour seule source : chaque segment éclaire réellement la table (intégrale analytique d'une ligne lumineuse dans le shader du sol). Cristaux qui s'allument de l'intérieur, reflet dans la table, poussière dans le faisceau.
2. **Une commande unique, souris et tactile.** L'émetteur est un objet posé sur un rail : on le fait glisser pour le déplacer, on touche ailleurs pour viser. Rien ne bouge quand on relâche. Molette et clavier pour l'ajustement fin.
3. **12 niveaux en 4 chapitres**, une idée chacun : *réflexion* (la règle d'origine), *obstacles* (pierre qui absorbe), *partage* (lame semi-réfléchissante, deux rayons), *spectre* (prisme qui sépare le blanc en rouge, vert et bleu ; des cristaux n'acceptent que leur couleur).
4. **Des niveaux prouvés.** Moteur de rayons en 2D pur, sans Three.js. Un test résout chaque niveau, vérifie une tolérance minimale de visée et refuse un niveau gagné au hasard.
5. **On joue sans aucun clic préalable** : la page ouvre sur le niveau 1, rayon allumé, avec un geste montré plutôt qu'expliqué. Tous les niveaux sont ouverts, un indice est disponible.
6. **Le son est la récompense** : chaque cristal tient une note ; tout allumer complète l'accord. Synthèse Web Audio, coupée d'un clic.
7. **Cadrage** calculé pour tout écran, portrait compris ; densité et effets adaptatifs.
8. **Solidité** : textures ROME retirées, police auto-hébergée, `npm test`, drei retiré, sous-dossier GitHub Pages conservé.

## Ce que j'écarte

- **Éditeur de niveaux, score, chronomètre** : du contenu avant la première impression.
- **WebGPU** : le portfolio en montre déjà ; ici le risque mobile l'emporte.
- **Quitter React Three Fiber** : c'est la compétence que la fiche annonce. Le rendu passe seulement par `useFrame`, sans `setState`.
- **Niveaux générés au hasard** : douze niveaux dessinés valent mieux.

## Comment prouver que c'est mieux

- Captures avant et après aux mêmes moments : accueil, partie, victoire, mobile.
- Même protocole de mesure sur les deux builds de production, en alternance : cadence, 95e centile, coût d'un rendu forcé, processeur ralenti × 4 en 390 × 844.
- Les 12 niveaux terminés sur le build, à la souris et au tactile émulé, sans erreur console.
- Tests : loi de la réflexion, disque, partage, dispersion, solubilité et tolérance de chaque niveau.
