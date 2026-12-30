# Sur glace : tes coéquipiers jouent avec toi (30 déc. 2026)

JP : *Reste que le gameplay est pas encore au niveau*. Mesuré avec un joueur simulé : les jeux dessinés de l'attaque (`JEUX`) ne se choisissaient que quand l'ordinateur portait la rondelle ; avec toi, personne n'en jouait un.

- `AVEC_TOI`, `placeAvecToi` (js/glace-ia.js) : tu fonces, tu freines à la bande ou tu passes derrière le filet, et un avant prend la place dangereuse qui va avec (deux, au filet) ; quand tu remontes la bande, le relais au coin passe devant. `check_cycle` le juge (derrière le filet, les deux avants devant : 0 → 80 %).
- Un joueur derrière le filet le contourne au lieu de pousser dedans, pris jusqu'à 7,7 s (`parLeFilet`).

Mesuré, 24 matchs : une passe dangereuse ouverte 14 → 16 % du temps chez eux.

Écarté, mesuré : faire ressortir les coéquipiers plus tôt de la zone (moins de buts, les hors-jeu dans le bruit) ; garder son homme de plus loin (`HOMME.ecart`) et des courses plus courtes (`COURSE`), rien de plus que les places seules ; `COURSE.pause` à presque zéro, le Jeu d'un joueur ne se voyait plus (`check_fiche`).
