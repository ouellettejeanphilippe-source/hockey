### 17 déc. 2026 · 4.63.0 · Le dernier changement au match à cartes

La tranche 3 de `docs/refonte-v35-maths-a.md` (Stackelberg : celui qui choisit en second voit le coup de l'autre), dans la nuit demandée par JP (*intégrer les concepts mathématiques, équilibrer*).

**Ce qui est codé** (js/combat.js, js/arret.js) : le visiteur choisit d'abord. Chez toi, la zone de jeu dit « Ils jouent … » avant ton choix (`montrerLeurChoix`, `eux.joue`). Sur la route, leur robot refait son choix en lisant la classe de ta carte (`robotChoisit(…, vu)`, `classesDuChoix`, `REGLE.LIT_CLASSE`) : il répond à une attaque par une carte ou par son option d'office.

**Mesuré** (`check_dernier`, 100 matchs, au CI) : sur la route ils répondent à 63 % de tes attaques, 28 % chez toi (33 % et 25 % avant). Sur 246 matchs, le pointage ne bouge pas de façon mesurable.

**Un piège rencontré** : le premier juge passait aussi sur le code d'avant (33 % contre 25 %, pour d'autres raisons). Sa borne exige maintenant 15 points d'écart, que seul le code neuf donne.

**Les rencontres en matrice de gains** (`scripts/mesure_rencontres.mjs`, 1 024 matchs, les deux bancs au hasard) : une rencontre déplace le pointage d'au plus un dixième de but sur cinq minutes ; passer quand ils attaquent coûte 0,08 but ; les contres (fermer, la meilleure unité) ne se voient pas au pointage. Le détail est au devis.

**Quand sortir le gardien** (l'arrêt optimal, calculé avec les rythmes du jeu) : 2 min 30 à jouer plutôt qu'une minute, pour moins d'un point de chances d'égaliser. Rien de changé.

**La suite** : poser à JP des contres plus forts ; voir l'arrêt à 390 px ; le lot B.
