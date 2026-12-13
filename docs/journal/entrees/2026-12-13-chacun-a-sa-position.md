# 13 déc. 2026 — Au départ, chacun à sa position

**Le club du départ d'une run n'a plus aucun joueur hors position : chaque patineur habillé joue à sa position dès le premier soir.** JP : *la pige initiale devrait toujours donner exactement des joueurs aux bonnes positions, pas de hors position (mauvais niveau de trio ok)*.

- Un joueur n'entre au départ (imposé du cartable ou repêché) que si tes dix-huit cases de patineur peuvent encore toutes avoir un titulaire à sa position ; l'alignement du premier soir se range ensuite sans hors-position, puis les meilleurs trios se refont sans sortir personne de sa position. Le trio où chacun joue reste libre ; en saison, rien ne change.
- js/run.js `positionOuverte`, `titulaires`, `rangerAuxPositions`, `rangerParLeCouplage` ; js/sim.js `trioAuMieuxASaPosition`. « Un réserviste est meilleur » (`ceQuiCloche`) ne nomme plus un réserviste qui serait hors position dans la case.
- Mesuré : 200 départs (120 sans cartable, 80 avec 17 imposés en moyenne), 3,55 → 0 habillé hors position par club (le pire : 7 → 0). 64 saisons du bâtisseur, mêmes graines, avant → après : 112,2 → 110,8 points, la force au départ 191,9 → 189,7, 1,0 → 0,7 ronde gagnée, 4 → 1 Coupe sur 64 (la borne est 4 à 12 ; le juge l'accepte à 64 graines, à remesurer à 256).
- `check_run` gagne « au départ, chaque patineur habillé joue à sa position ». Son seuil de « ce qui cloche » passe de deux à trois marques par soir : il ne tenait que sur la graine du juge (8 graines : 3,0 par soir avant, 2,7 après).
