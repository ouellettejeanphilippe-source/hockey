# Sur glace : l'ordinateur décide selon la situation et ses cotes (29 déc. 2026)

JP : *l'ordinateur devrait toujours prendre décision logique selon la situation, bonne ou mauvaise selon ses cotes off et def*. Le même code pour les deux clubs, tes coéquipiers compris.

Le porteur compare maintenant tirer, passer et garder (`VALEUR`, `juger`, js/glace-ia.js), avec les chances mesurées sur 96 matchs. Un tir forcé quand un coéquipier a nettement mieux : 24 % des tirs en zone avant, 12 % après. Une vraie chance gardée pour rien : 5,9 % du temps avant, 0,3 % après. Le faible lit moins bien : en scène, un coéquipier seul devant le filet, un porteur coté 19 la donne 60 fois sur 60, un coté 4, 53 ou 54. En match, la différence se perd dans le bruit : le faible a moins de choix à faire. En défense, le bon attend que la rondelle soit à portée de son bâton, et ne se jette pas s'il est le dernier homme.

Trouvé en chemin : l'homme devant le filet contournait les défenseurs au lieu de s'y battre. En zone neutre, celui qui vient en appui garde son couloir.

`check_physique` a une scène neuve (« l'IA choisit ce qui vaut le plus ») ; `mesure_decisions` recompte les deux chiffres.

Reste : l'essai de JP.

À l'entracte d'un match sans but, la télé n'avait que les tirs, le gardien et la zone à raconter : les mises au jeu gagnées (« Dans le cercle ») s'ajoutent, js/glace-diffusion.js.
Le tableau des tirs perdait le premier tir du match quand il était arrêté sans lancer annoncé : réparé (`noterLeTir`), `check_diffusion` le juge.
