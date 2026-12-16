### 15 déc. 2026 · Le jus de la glace (4.36.0)

JP, devant la glace aux dix visages : *le jeu sur la glace avec les faces et cie, les animations n'ont pas tous du sens* ; *honnêtement, je comprends rien des animations sur la glace*. Trois directions de remplacement lui ont été montrées en maquette ; il les a écartées : *je veux juste version mieux de avant* ; *c'est qu'est-ce qui se passe, tir, mise en échec, animation, etc, c'est le juice qui fuck, pas le concept* ; *animation doit être assez rapide pour pas nuire au rythme, assez longue pour être lisible*.

La cause, mesurée : une pose de la glace par 900 ms vaut de 54 à 108 secondes de match à ×1 et ×2, donc dix visages neufs à chaque pose ; et `lectureDuJeu` tirait au sort, tranche par tranche, qui avait la rondelle et où.

- **La lecture est une chaîne** (`chaine`, js/combat.js) : la rondelle part de la mise en jeu, ou de là où la présence d'avant l'a laissée (un changement au vol), et d'une tranche de neuf secondes à l'autre elle avance d'un tiers, change de club sur place, ou reste. Le lancer qui vient ferme les chemins qui n'y arriveraient pas. Sur 6 matchs lus seconde par seconde (21 606 s) : 92 sauts restants dans une présence (deux lancers trop rapprochés), contre un tirage libre avant ; zone 53 %, sortie 21 %, neutre 20 %, tir 7 %. Toujours pure : aucun dé du match.
- **Les moments** (`tirer`, `signaler`, js/glace.js) : but, arrêt dangereux, mise en échec, bagarre, mêlée, punition. La glace se pose d'abord sur la seconde du moment (`jouer(…, net)`), puis joue le geste et son mot. Les gardiens sont sur la glace, devant leur filet : l'arrêt est le leur (un éclair blanc). L'arrêt dangereux retient l'horloge 450 ms au match à cartes (250 ailleurs).
- **Entre les moments** : l'écart d'un visage à sa place est le sien pour le match (plus de tremblement à chaque pose), un changement de trio apparaît sur place, un revirement a son mot, une passe fait filer la rondelle en 380 ms et la ligne dit « reçoit de ».
- Un tir ordinaire (deux par seconde à ×2) n'a que la rondelle qui file et son point.

Vérifié : au navigateur à 390 px, ×1 et ×2, les mots Arrêt, But, Revirement, Punition, Mêlée vus, aucune erreur de page ; pas de mise en échec dans l'échantillon. `tout.mjs`, `check_mort`, `check_css`, `check_scene`. Pas vérifié : sur un vrai téléphone.

En attente de JP : la glace à la verticale (carte de décision posée). Tranché le même jour, pas encore codé : *Tu choisis qui saute* (le trio et la paire à chaque arrêt) ; le momentum, *Les deux* (plus de tirs, et un point de budget quand il est plein).
