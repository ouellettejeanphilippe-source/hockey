# Un seul Rogue, à cartes (31 déc. 2026)

- « Commencer » ouvre la run à cartes, la seule. Une bêta en cours continue telle quelle ; une ancienne run sans cartes se finit avec ses règles, par « Finir ton ancienne run ».
- Leur défense surveille le joueur que tes cartes servent trop : chaque chance de plus baisse de 40 % (JP, sur carte). Le deck le dit avant le match, et le deck d'office étale ses tireurs.
- Le chapeau se grave à quatre buts (JP, 22 déc.).
- Tests : `essai_un_rogue` est neuf ; `check_run`, `mesure_run`, `essai_run` et `check_scene` jouent maintenant la run à cartes ; au CI, `rogue-beta` est parti, `rogue-mesure` la mesure et bloque.
- Mesuré, 64 saisons par robot : le bâtisseur fait 116 points de moyenne et gagne 10 Coupes (4 à 12 visées), le chapeau se grave dans 36 % de ses saisons (98 % avant). « Ça explose » : 13 % des saisons pour 15 à 35 % visés, un chiffre qui se juge à 256 graines, pas encore fait.
- Au téléphone, « Simuler » dit « sans cartes » et « Au match » ce qu'il paie ; la fiche aux cartes monte dans le titre des dix derniers matchs. Ce soir et « Les clubs » ne débordent plus (`check_scene`, qui regardait encore l'ancien Rogue).
- Au téléphone couché, le match à cartes met la glace à gauche, la carte et les commandes à droite : « La fin » et « Continuer » sortaient de l'écran, et `check_scene` ne le voyait pas parce qu'il jouait l'ancien Rogue.
- Reste ouvert : retirer l'ancien Rogue du code, à la date que JP fixe (docs/refonte-v40-bascule.md, tranche 3).
