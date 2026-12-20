# V39, tranche 1 — les caméras de Sur glace

La tranche 1 de `docs/refonte-v39-sur-glace-complet.md` (§ 4, § 10), telle que JP l'a tranchée le 20 déc. 2026, sur carte : *La 94 un cran plus loin par défaut au téléphone debout* (sur son ressort, qu'il jugera) ; La large (la caméra d'avant) en option ; *La télé en option, à l'ordinateur et au téléphone couché* ; « vers le haut », *un réglage, éteint par défaut*.

## Ce que le joueur voit

- **La 94**, par défaut. 45 % de la longueur de la glace à l'écran, comme les 37 % de NHL 94 sur son écran presque carré. Au téléphone debout, elle est un cran plus loin : des joueurs de 53 px au lieu de 36, 26 m de glace en long. Elle suit la rondelle sur un ressort amorti et regarde où le porteur attaque (4 m devant, plus sa vitesse, 7 m au plus).
- **La large** : la caméra d'avant le 20 déc., telle quelle, sauf une chose : au téléphone couché, elle ne garde plus 150 px de glace en bas pour les pouces, qui tiennent les côtés.
- **La télé** : la glace couchée, vue de la bande d'en face, penchée de 49°. Toute sa largeur et 74 % de sa longueur à l'ordinateur. Elle n'est offerte que sur un écran plus large que haut.
- **Vers le haut** : ton club attaque toujours vers le haut de l'écran (vers la droite à la télé). La glace se retourne quand les clubs changent de côté.
- **Le choix** est dans la pause, onglet Commandes : « Caméra », qui fait le tour de celles que l'écran offre, et « Vers le haut ». Il est gardé dans `cap82_glace` (deux champs de plus, le défaut s'ils manquent). L'agent des menus refait l'avant-match et la pause : le choix va là où il les met.

Tout ce qui se dessine passe par la géométrie de la vue : la glace en plongée rendue une fois par vue (le rayon de chaque pixel suit l'axe de la vue), la foule (de face, de dos ou de profil selon la vue), l'écusson du centre, les filets, les sprites (leurs huit directions tournées avec la vue), les ellipses au sol, le radar, les voyants. Le bâton pousse là où on le voit (`versGlace`).

## Les chiffres (`check_camera`, 2 matchs IA contre IA)

| | La 94 | La large | La télé |
|---|---|---|---|
| Téléphone debout : un joueur ; défilement à la pointe ; devant le porteur ; à-coups | 53 px ; 0,30 écran/s ; 15,7 m ; 5,9 | 36 px ; 0,20 ; 17,7 m ; 8,8 | pas offerte |
| Téléphone couché | 33 px ; 0,41 ; 15,9 m ; 8,2 | 36 px ; 0,44 ; 10,2 m ; 14,1 | 30 px ; 0,19 ; 24,1 m ; 1,3 |
| Ordinateur | 77 px ; 0,41 ; 15,9 m ; 8,2 | 72 px ; 0,38 ; 11,9 m ; 11,5 | 69 px ; 0,25 ; 21 m ; 2,1 |

La rondelle ne sort jamais de l'écran, dans aucune caméra, aucune taille, aucun sens.

## Ce qui part

`CADRE`, `DEVANCE`, `DEVANCE_V`, `DEVANCE_T`, `SUIVI`, `RECUL`, `LISIBLE`, `TAILLE_JOUEUR`, `MARGE_VUE`, `ZONE_LOIN`, `ZONE_PRES`, `P_MAX`, `P_MIN`, `fondPlonge` (js/sur-glace.js) : la caméra se cadre dans le module neuf js/glace-camera.js, et la glace en plongée se garde par vue.

## Ce qui reste

La caméra d'avant reste, comme « La large » (ses réglages, déplacés dans le module) : c'est une des trois. Le fond de glace en 16 bits, la foule, les sprites et le moteur restent ; aucun dessin n'est refait, ils sont tournés.

## Les juges

`check_camera` (dans `tout.mjs`) ; `essai_glace_cameras` (`verifier.yml`, travail `navigateur`) ; `check_arena_props` (le filet se projette par la vue) ; à l'essai de JP : le ressort de La 94, et La télé.
