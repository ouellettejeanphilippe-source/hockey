# 12 déc. 2026 — La carte qui grandit

La deuxième des quatorze mécaniques neuves de la V35 (JP, 11 déc. : *Fais tout*), après la mesure.

**La mécanique** (js/collection.js) : une carte au paquet garde un compte d'un match à l'autre (`J.cartes[cle].compte`, au cartable). Après chaque match à cartes, `nourrirLaCollection` le nourrit de ce qui est arrivé à ton club (`resumeDuMatch` : la victoire, la prolongation, les buts pour et contre, le lieu), par la règle de la carte (`grandit` sur sa définition, `GRANDIT`) ; la carte le relit au match (`X.compte`, js/combat.js). Certaines se brisent : le compte retombe à zéro, ou la carte part (le bâton chanceux casse, `COLLECTION.BATON_CASSE`, tiré d'une graine). Seules les cartes au paquet grandissent : une carte posée.

Branché à la fin d'un match à cartes du Rogue (`siffler`, js/run-jeu.js) et de la mini-saison du menu (`apresLeMatchDeLaSuite`, js/match-cartes.js). Le compte suit le paquet jusqu'au moteur (`entamerLeMatch`, `creerMatch`).

**Les cartes** : huit grandissent dans la run — Gloria (victoires de suite), le bâton chanceux (buts, se casse), les bas pas lavés (victoires de suite), la série de blanchissages, trente-cinq sans défaite, les dix prolongations, la longue route, la longue série à domicile ; deux grandissent dans le match — la pression constante (les tirs sans but), le DJ de l'aréna (les buts à domicile). Le compte relu est borné (`REGLE.GRANDIT_MAX`).

**Vérifié** : `check_sauvegardes` (le compte se nourrit au paquet, se garde, se relit, part au match, se brise) ; 30 matchs de robots avec les dix cartes au paquet, sans erreur.

**Reste** : les cartes qui grandissent hors du match (le coach chanceux, la cravate du coach, les experts d'avant-saison, la barbe des séries) attendent leur maison dans la run ; les effets sont posés, pas mesurés en paires.
