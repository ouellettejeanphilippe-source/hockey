# Sur glace · Le décor de l’aréna

## 1. Ce que JP a dit
17 décembre 2026, *Glace, foule, etc, tout refaire les sprites dans ce style*. Les patineurs de la 4.50 et les gestes de la 4.52 servent de référence.

## 2. Ce que le joueur ressent
On distingue le jeu avant la foule. Au but, les gradins se soulèvent et le gyrophare s’allume. Pendant le jeu, le fond reste fixe.

## 3. Les règles du jeu
Les tribunes font face à la patinoire. Les deux bancs se trouvent côté changements, les cachots en face. La caméra, les commandes et les collisions restent celles du match.

## 4. Les chiffres
Le fond a 24 pixels par mètre. La largeur utile vaut W × 24. La profondeur se raccourcit par le cosinus de la plongée comme les déplacements. À deux mètres du centre en largeur, un repère tombe à 48 pixels sur le fond.

## 5. Les cas limites
Sans écusson, le point et les anneaux du centre restent visibles. On prépare les deux états du public à la première image et au changement de club. La version hors ligne contient les textures. La reprise retrouve le même décor.

## 6. Ce qu'il touche
`js/sur-glace.js`, `js/arena.js`, `js/textures-arena.js`, `js/version.js`, `sw.js`. Aucune sauvegarde ne change.

## 7. Ce qui part
Les lignes 961 à 1275 de la 4.67 mêlaient dessin des gradins, des buts et projection. Les couleurs et la trame de `BAYER`, les panneaux de `PUB`, les silhouettes de `glaceDeHaut`, le relief de `hauteurAutour`, le lancer de rayons de `fondDeGlace`, le damier de `dessinerBut` et le redimensionnement de `glaceALEchelle` cèdent la place à une scène composée directement en plongée et à des textures indexées.

## Ce qui reste
Les joueurs, les gardiens et les coordonnées de la physique garantissent les mêmes appuis. Les commandes, le radar et les indicateurs de contrôle gardent leurs fonctions.

## 8. Les réglages
Le rayon des coins et les positions des cercles viennent du moteur. La foule s’arrête à la vitre. Les reflets restent hors de l’aire de jeu.

## 9. Les critères d’acceptation
- [x] Vérifier le retrait avec check_refonte et les imports avec check_mort.
- [x] Vérifier la coquille et la version avec check_coquille et check_maj.
- [x] Voir deux buts, l’écusson, la rondelle et les bancs en match à 390 pixels et en vue entière.

## Les tranches
Une seule livraison pour garder le rendu et le cache ensemble.

## Décision de rendu
Une image de patinoire entière dessinée à l’avance aurait figé le logo, les couleurs et la position des lignes. On indexe donc seulement le givre et les portraits des spectateurs. Le jeu compose le reste avec les mesures du match. Les deux états du public partagent le même tracé. Les captures sur canevas à 390 pixels de large et en vue entière montrent les mêmes emplacements lors des changements de caméra.
