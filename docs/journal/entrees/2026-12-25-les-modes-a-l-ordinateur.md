# Les modes à l'ordinateur

Le 82-0, Simulé, Sur table et le match à cartes, regardés écran par écran à 1440 × 900.

**Le bogue.** Au bilan du 82-0, toucher deux chapitres en moins d'une seconde ramenait la page au premier : chaque saut pose un rattrapage 900 ms plus tard, et celui du premier chapitre passait après le second toucher. Un seul rattrapage à la fois maintenant (js/bilan.js). Vaut aussi au téléphone.

**Corrigé aussi.**
- Au sommaire du match à cartes, le carton des trois étoiles prend toute la largeur : à la moitié, « Ken Dryden » se lisait « Ken Dr… ».
- À l'arrêt, la colonne « Eux » collait deux phrases (« Déf. 17 20 cartes à leur paquet »).
- Simulé : la première étoile a une étoile, comme partout ailleurs dans le jeu ; elle en avait trois.
- Au bilan, « Infériorité numérique » n'est plus coupé.
- Les règles de Sur table tiennent dans 860 px au centre ; les lignes couraient sur tout l'écran.
- Aux trois portes du Rogue, au clavier, le cadre du focus passait sur « Le club battu » ; il en fait le tour.

**Regardé, rien d'autre à corriger** : les 36 écrans du Rogue à 1440 × 900 (les captures de `check_scene`).

**Le juge** : dans `smoke`, deux chapitres touchés à 300 ms d'écart ; la page ne revient jamais vers le premier. Rouge sur l'ancien code (616 px), vert sur le nouveau.
