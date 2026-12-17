### 16 déc. 2026 · Sur glace : le placement par la formation (Delaunay, Voronoï, l'échange de rôles)

JP : *faire en sorte que le positionnement des joueurs soit lié à leur position et leurs zones d'influence* ; *des « lignes » entre les joueurs et le but est qu'ils se remplacent constamment selon leur position relative et celle de la rondelle* ; *c'est ok que les joueurs permutent de position, tant que c'est logique et qu'ils jouent leur « nouvelle » position*. Sur la carte : « Sur glace d'abord, avec le tracé ». 4.44.0.

**Ce qui change**

- **`js/formation.js`, neuf et pur** : la triangulation de Delaunay, deux tables de rondelles de référence (on l'a, ils l'ont) qui portent chacune les cinq postes (AG, C, AD, DG, DD), `postesDe` qui les interpole, `partager` qui donne les postes par le trajet (on colle à son poste, on joue le nouveau), `cellules` et `lignes` pour les zones et le tracé. En unités de zone, pour que Sur table la lise ensuite.
- **`js/glace-ia.js`** : `soutenir` et `defendre` lisent la formation (`formationDe`). Le porteur, les chasseurs et l'avant à l'écran tiennent le poste le plus près ; les autres se partagent le reste. Chacun s'ouvre dans la zone de son poste (`souvrir`) et couvre l'adversaire qui y entre (`couvrir`). Celui qui file au banc ne tient plus de poste, et celui qui saute sur la glace dégage la porte (`SAUTE`).
- **Le tracé** (`js/sur-glace.js`, touche V) : les zones des dix patineurs et les lignes de chaque club.
- **`scripts/check_formation.mjs`**, dans `tout.mjs` : 20 vérifications.

**Ce qui part** : les listes de postes par zone de `soutenir` et de `defendre`, `marqueDe`, `PINCE_BLEUE`, `POINTE_D`, la trappe 1-3-1 (aucune stratégie ne la jouait). **Ce qui reste** : `posteDe` pour le désavantage hors de la zone, le parapluie et la boîte des unités spéciales, écrits pour quatre et cinq joueurs.

**Mesuré** (les mêmes graines, avant → après) : l'ailier de son côté 48-55 % → 58-66 % ; au rôle qu'il tient, 82 à 84 % ; les trois couloirs tenus en zone neutre 48 % → 66 % ; l'amas à la rondelle chez soi 37 % → 27 % ; la sortie de zone réussie 17 % → 20-22 %. Les buts et les revirements ne bougent pas au-delà du bruit. **Ce qui baisse** : la passe réussie 72 % → 69,5 % (`check_possession`, 30 matchs : sa borne de 70 % est rouge de peu, pas touchée) ; les tirs sur réception 3,8 → 1,4 par match de 9 min.

**Les juges** : `tout.mjs` 41 scripts verts, `check_mort` et `check_coquille` verts, `check_possession` une borne rouge (ci-dessus).

**Reste** : la borne de la passe (à régler ou à trancher avec JP), Sur table sur le même module, le tracé au téléphone (aucune touche V).

**Le même jour, à la suite** (JP : *aussi, éviter échappées trop faciles*). Mesuré (`check_possession`, 30 matchs de 6 min) : 14,7 échappées par match avant la formation, 12,8 avec, 7 % des possessions (la LNH : vers 2 %). À la reprise de la rondelle, les deux défenseurs étaient entre elle et leur filet 85 fois sur 100 ; 2 s plus tard le porteur les avait passés, à 8,9 m/s contre 5,4 : ils reculaient à reculons. Deux réglages : devant un porteur lancé (5,5 m/s ou plus, `RECULONS`, js/glace-ia.js) le défenseur se retourne et patine de face ; et la table de défense recule et recentre les défenseurs en zone neutre, le défenseur du côté faible ne pince plus quand l'adversaire a la rondelle chez lui. **Après : 6,4 échappées par match, 3 % des possessions** ; les entrées à surnombre 23 % → 18 % ; les buts 2,9 par match (3,2 avant). Essayés et écartés, sans effet mesuré : un écart plus grand (`ECART_D`), le dernier homme qui contient quel que soit son poste, le défenseur du côté faible plus bas à l'attaque.

**Repris le soir, après la fusion de la PR 503** (le jeu 10 % plus lent). Le seuil `RECULONS` réglé à 5,5 m/s sur l'ancienne vitesse vidait l'enclave : `check_physique` rouge, 27 % du temps pour 28 attendus (35 % sur main). Remesuré sur 30 matchs de 6 min : 9,6 échappées par match sur main (5 % des possessions), 6,8 à 5,5 m/s, 6,5 à 6,5 m/s (4 %), 8,2 à 7,5 m/s. `RECULONS` passe à 6,5 : l'enclave à 30 %, les 238 juges verts. Essayé et écarté : le demi-tour limité à l'extérieur de sa zone (enclave à 23 %).
