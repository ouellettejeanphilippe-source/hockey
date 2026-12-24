# 23 déc. 2026 — Le Rogue : ta chance du soir sur 60 matchs (4.359.0)

JP, 23 déc., sur carte (« Raccourcir l'attente avant "Au match" chaque soir du Rogue ? ») : **60 matchs simulés**.

**Fait.** `CHANCE_DU_SOIR.TRANCHE` 30 → 15 (js/run.js) : quatre tranches de 15 matchs au lieu de 30. La même constante sert
à l'écran (`compterLaChance`, js/run-jeu.js) et aux robots (`chanceComptee`).

**Mesuré** (Chromium, 390 × 844, processeur ralenti quatre fois, une sauvegarde de robot au 40e match, trois soirs neufs ;
un robot touche l'écran, personne n'a joué) : l'attente entre l'arrivée sur Ce soir et « Au match » allumé, sur main
d'aujourd'hui (4.358.0), 3,1 à 3,3 s à 120 matchs ; 1,2 à 2,1 s à 60. (Le 19 déc., main faisait 1,9 à 2,4 s à 120 : le
match simulé a grossi depuis.)

**Ce que ça coûte.** La chance affichée est une proportion sur 60 tirages : son erreur-type passe de 4,6 à 6,5 points près
de 50 %. Elle reste comptée une fois et fixe pour le soir.
