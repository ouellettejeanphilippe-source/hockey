### 17 déc. 2026 · 4.55.0 · La vedette surveillée : celui par qui tout passe finit moins bien

La tranche 2 de `docs/refonte-v35-maths-a.md` (le paradoxe de Braess ; JP : *le but est pas de build une équipe de Mario Lemieux, mais une équipe variée et complète* ; sur carte : *30 % des buts sur dix matchs*).

**Mesuré d'abord**, sans rien changer : sur 96 clubs, le meilleur marqueur fait 15,4 % des buts de son club sur la saison (médiane), 20 % sur dix matchs ; 7 % des dizaines de matchs passent 30 %.

**Ce qui est codé** : `SURVEILLE` et `surveilleDe` (js/sim.js), pour les deux clubs, le Rogue seulement. L'habillé qui a marqué 30 % des buts des dix derniers matchs finit à 85 %. « surveillé · 33 % » à l'Alignement, une ligne à l'avant-match (js/run.js, js/run-scenes.js).

**Mesuré** (`check_surveillance`, trente secondes, au CI) : surveillé, 0,439 but par soir contre 0,560 sans l'effet ; 5,9 % des soirs ; 1,3 but de moins par club par saison. Dans la run (`mesure_run`, 256 runs avec, 256 sans) : aucun écart au-delà du bruit, le malin à 112,5 points avec et 110,8 sans. La règle se voit sur le joueur, pas sur le classement.

**La suite** : la tranche 3 (le dernier changement, les rencontres en matrice), à coordonner avec le fil du match à cartes ; Le substitut qui vole le filet et Le trio de l'heure.
