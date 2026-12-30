# Sur glace : tes coéquipiers jouent avec toi (30 déc. 2026)

JP : *Reste que le gameplay est pas encore au niveau*. Mesuré avec un joueur simulé : les jeux dessinés de l'attaque (`JEUX`) ne se choisissaient que quand l'ordinateur portait la rondelle ; avec toi, personne n'en jouait un.

- `AVEC_TOI`, `placeAvecToi` (js/glace-ia.js) : tu fonces, tu freines à la bande ou tu passes derrière le filet, et un avant prend la place dangereuse qui va avec (deux, au filet) ; quand tu remontes la bande, le relais au coin passe devant. `check_cycle` le juge (derrière le filet, les deux avants devant : 0 → 82 %).
- Ils se démarquent sans s'arrêter entre deux courses (`COURSE`), et chacun garde son homme d'un peu plus loin, les deux clubs (`HOMME.ecart` 1,3 → 1,6).
- Un joueur derrière le filet le contourne au lieu de pousser dedans, pris jusqu'à 7,7 s (`parLeFilet`).

Mesuré, 24 matchs : une passe dangereuse ouverte 14 → 17 % du temps chez eux ; les buts restent autour de 2,5 par club ; tes échappées 2,3 → 3 par match (le bruit est d'environ 0,6 sur 30 matchs), au-dessus des 2,6 que vise `mesure_arcade`, hors du CI.

Écarté : faire ressortir les coéquipiers plus tôt de la zone (moins de buts, les hors-jeu dans le bruit) ; l'écart à 1,9 (3,55 buts par club).
