# Reflection Game : proposition d'amélioration pour le portfolio

Écrite le 30 décembre 2026, après lecture du code et une partie complète sur le build d'origine (`25de79c`).

## Constats

Critère : un recruteur, un client ou une agence ouvre le lien et décide en deux minutes.

| # | Constat | Preuve |
|---|---|---|
| C1 | **Il n'y a que deux niveaux**, et le second demande une visée presque impossible. Au niveau 1, 0,2 % des tirages (position et angle au hasard) gagnent. Au niveau 2, environ 7 sur un million. | 93 millions de tirages sur la géométrie d'origine |
| C2 | **Le jeu est injouable au téléphone.** Le doigt ne peut pas tourner le rayon, et le niveau 1 sort de l'écran : l'échelle est fixe (100 px par unité). | capture 390 × 844 |
| C3 | **La commande se bat contre le joueur.** Relâcher le bouton téléporte le rayon sous la souris : on perd sa visée. L'angle dépend du sens du glissement, déformé par les proportions de l'écran, et saute au passage de ± 180°. | `App.jsx`, `useFrame` |
| C4 | **La règle n'est pas comprise.** Une phrase s'affiche 4 s, sans montrer que l'on peut aussi déplacer le rayon. Le point de départ du rayon n'est pas dessiné. | capture d'accueil |
| C5 | **Le rendu ne montre rien** : aplats orange et rose, rayon gris à peine visible, fond uni. Rien n'est éclairé, dans un jeu qui parle de lumière. | captures |
| C6 | **La fin est une boîte `alert`**, puis le niveau 1 revient. Ni son, ni recommencer, ni choix du niveau. | partie jouée |
| C7 | **Les textures de halo sont en CC BY-NC-SA** (projet ROME), donc fermées à tout usage commercial. | `public/lensflare/LICENSE.txt` |
| C8 | La sphère est un polyèdre à facettes : un rebond dessus envoie le rayon hors du plan de jeu, où il ne touche plus rien. | `levels.jsx`, normales de face |
| C9 | Un `setState` par image, état de victoire en variables globales de module avec des minuteries jamais annulées, clé `level` partagée avec les autres jeux de `tolexia.github.io`, aucun test. | code, build |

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

## Relecture par Fable et arbitrages

Verdict de Fable : constats justes pour l'essentiel, mais un plan qui soigne l'image avant de régler ce qui rend le jeu pénible, et dont le meilleur contenu arrive trop tard.

**Retenu**

- **Séparer miroirs et cristaux.** Dans l'original, chaque cible est un petit miroir qui amplifie l'erreur de visée. De grands miroirs plans réfléchissent, les cristaux sont traversés.
- **Rail à crans** et choix discrets, au lieu d'un glissement continu.
- **Huit niveaux** au lieu de douze, une idée nouvelle dès le niveau 2 ou 3.
- **Ni partage ni prisme arc-en-ciel**, trop proches des copies de `nextjs-prism`. La couleur vient de verres teintés : le dernier traversé décide, ce qui fait raisonner sur l'ordre. La forme double la couleur.
- **Vue presque zénithale**, plongée réservée à l'ouverture et à la victoire.
- **Le tracé gagnant reste gravé** et devient la vignette du niveau. Cette idée a donné l'identité du jeu : une feuille de cyanotype que la lumière développe, à la place de la table d'obsidienne prévue.
- **Lumière calculée à basse résolution**, densité plafonnée à 2, aucune image rendue quand rien ne bouge. Ni bloom ni poussière.
- Tolérance de visée en pixels et robot balayeur dans les tests. Pas de molette.
- Constats C1, C2 et C9 corrigés ci-dessus. L'origine du code est retrouvée et créditée.

**Rejeté**

- **Victoire immédiate.** Un balayage suffirait alors à gagner. Un cristal se charge en 0,3 s et se vide plus lentement : le doigt peut trembler, balayer ne sert à rien.
- **« Icônes et manifeste en 404 »** : Vite réécrit ces chemins au build. Seules les icônes citées dans le manifeste étaient fautives ; elles sont corrigées.

**Limite assumée** : un joueur patient peut encore tout essayer, cran par cran, en tournant lentement. Les tests garantissent seulement qu'une minute de balayage à 60° par seconde échoue.

## Résultat

![Avant et après](./avant-apres.png)

Mesures du 30 décembre 2026 sur les builds de production, même poste, en alternance (deux passages). « Coût » : une image forcée avec relecture d'un pixel, médiane. Le profil mobile est émulé : 390 × 844, processeur ralenti × 4.

| | Avant | Après, niveau 1 | Après, niveau 8 en visée |
|---|---|---|---|
| Cadence, médiane / p95, 1440 × 900 | 16,7 / 17,3 ms | 16,7 / 17,1 ms | 16,6 / 17,1 ms |
| Coût, 1440 × 900 | 11,8 à 12,0 ms | 6,6 à 6,7 ms | 8,6 ms |
| Coût, profil mobile | 11,9 à 12,7 ms | 8,4 à 9,4 ms | 9,3 ms |
| Appels de dessin | 22 | 11 | 28 |
| Images rendues à l'arrêt | 60 par seconde | 0 | 0 |
| Build publié | 4,9 Mo | 1,2 Mo | |
| JavaScript compressé | 281 Ko | 279 Ko | |

Ces séries précèdent les derniers correctifs de relecture, qui touchent à peine au rendu. Refaites ensuite, elles sont inexploitables : le poste était occupé, et la version d'origine variait à elle seule de 15 à 39 ms.

- Les 8 niveaux sont terminés sur le build de production, à la souris et au tactile émulé, sans erreur console.
- 65 tests : optique, solution unique de chaque niveau, confort de visée, balayage, commandes, sauvegarde.
- Une relecture neuve du code a trouvé dix défauts, corrigés : le niveau 2 se gagnait seul avec l'angle hérité du niveau 1, page blanche si le stockage est bloqué, sauvegarde obsolète, bord du papier visible en paysage, son qui continuait onglet caché.

**Non vérifié** : un vrai téléphone, un GPU mobile, le son à l'oreille, et une personne qui découvre le jeu.
