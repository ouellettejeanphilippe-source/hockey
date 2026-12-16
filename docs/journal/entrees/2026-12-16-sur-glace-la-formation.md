### 16 déc. 2026 · Sur glace : le placement par la formation (Delaunay, Voronoï, l'échange de rôles)

JP : *faire en sorte que le positionnement des joueurs soit lié à leur position et leurs zones d'influence* ; *des « lignes » entre les joueurs et le but est qu'ils se remplacent constamment selon leur position relative et celle de la rondelle* ; *c'est ok que les joueurs permutent de position, tant que c'est logique et qu'ils jouent leur « nouvelle » position*. Sur la carte : « Sur glace d'abord, avec le tracé ». **En local seulement** (branche `claude/project-thread-ogt4d8`, sans numéro de version : il se prend au moment de pousser, après les lots 4.42.0 à 4.44.0 de l'autre fil).

**Ce qui change**

- **`js/formation.js`, neuf et pur** : la triangulation de Delaunay, deux tables de rondelles de référence (on l'a, ils l'ont) qui portent chacune les cinq postes (AG, C, AD, DG, DD), `postesDe` qui les interpole, `partager` qui donne les postes par le trajet (on colle à son poste, on joue le nouveau), `cellules` et `lignes` pour les zones et le tracé. En unités de zone, pour que Sur table la lise ensuite.
- **`js/glace-ia.js`** : `soutenir` et `defendre` lisent la formation (`formationDe`). Le porteur, les chasseurs et l'avant à l'écran tiennent le poste le plus près ; les autres se partagent le reste. Chacun s'ouvre dans la zone de son poste (`souvrir`) et couvre l'adversaire qui y entre (`couvrir`). Celui qui file au banc ne tient plus de poste, et celui qui saute sur la glace dégage la porte (`SAUTE`).
- **Le tracé** (`js/sur-glace.js`, touche V) : les zones des dix patineurs et les lignes de chaque club.
- **`scripts/check_formation.mjs`**, dans `tout.mjs` : 20 vérifications.

**Ce qui part** : les listes de postes par zone de `soutenir` et de `defendre`, `marqueDe`, `PINCE_BLEUE`, `POINTE_D`, la trappe 1-3-1 (aucune stratégie ne la jouait). **Ce qui reste** : `posteDe` pour le désavantage hors de la zone, le parapluie et la boîte des unités spéciales, écrits pour quatre et cinq joueurs.

**Mesuré** (les mêmes graines, avant → après) : l'ailier de son côté 48-55 % → 58-66 % ; au rôle qu'il tient, 82 à 84 % ; les trois couloirs tenus en zone neutre 48 % → 66 % ; l'amas à la rondelle chez soi 37 % → 27 % ; la sortie de zone réussie 17 % → 20-22 %. Les buts et les revirements ne bougent pas au-delà du bruit. **Ce qui baisse** : la passe réussie 72 % → 69,5 % (`check_possession`, 30 matchs : sa borne de 70 % est rouge de peu, pas touchée) ; les tirs sur réception 3,8 → 1,4 par match de 9 min.

**Les juges** : `tout.mjs` 41 scripts verts, `check_mort` et `check_coquille` verts, `check_possession` une borne rouge (ci-dessus).

**Reste** : la borne de la passe (à régler ou à trancher avec JP), Sur table sur le même module, le numéro de version et `sw.js` au moment de pousser, le tracé au téléphone (aucune touche V).
