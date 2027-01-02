# Le relais et les types de trios, Sur table et Sur glace (2 janv. 2027)

- JP, sur carte : *Oui, dans les deux*. Dans un trio, le passif de celui qui récupère appelle celui qui passe, qui appelle celui qui tire.
- JP : *plusieurs types de trio différents, avec avantages et inconvénients*, puis *les cinq types*. Relais, Feu roulant, Tic-tac-toe, Cadenas, Tannants : un plus et un moins chacun, mesurés (`mesure_types_trios`), aucun ne domine.
- Sur table : celui qu'on sert a +2 à son prochain dé. Le panneau « Qui saute ? » dit le type de chaque trio, le duel dit qui a servi.
- Sur glace : l'anneau doré saute au suivant à mi-temps. « Tes trios » dit le type de chaque trio, son plus et son moins.
- Un tournoi commencé avant finit sans le relais ni les types.
- Tests : cinq vérifications de plus à `check_passifs_modes`. `check_effectifs` joue 8 matchs par essai au lieu de 4, ses bornes n'ont pas bougé : sur 4, le hasard le faisait rougir (la 3e paire fait 28,5 % sur 24 matchs, 28,7 sans le relais).
- Reste : l'essai de JP.
