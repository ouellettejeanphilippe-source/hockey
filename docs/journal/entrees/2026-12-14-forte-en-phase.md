### 14 déc. 2026 · Forte en phase, faible à contre-pied (4.32.0)

JP a tranché sur deux cartes : une carte est « plus forte dans sa phase », et de combien : « Forte en phase, faible à contre-pied » (+50 % dans sa phase, −25 % dans la phase contraire). Ses mots : *c'est un gamble, mais si t'es dans ta zone, échappée est forte, pas si t'es en attaque* ; *context doit influencer*.

**Ce qui est livré** (js/combat.js, js/arret.js)

- `phaseDeLArret(M, x, c)` : où l'arrêt se joue pour chaque club (dans ta zone, en zone neutre, dans leur zone), lu du genre de l'arrêt ou de `lectureDuJeu` à la seconde d'avant ; gardé sur l'arrêt (`x.phase`) et sur le moment (`m.phase`).
- `phaseDeCarte(cle)` : la phase d'une carte, déduite de ses moments, sauf dix-neuf cartes nommées (`PHASE_A_PART`). 62 de leur zone, 47 de la tienne, 9 neutres, 57 sans phase.
- `REGLE.PHASE_FORTE` 1,5 et `REGLE.PHASE_CONTRE` 0,75, posés sur la chance de partir (bornée à 95 %) et sur la durée des effets de la carte jouée ; le fil le dit en une ligne.
- À l'écran : la rangée « Jeu » de l'arrêt, une pastille +50 % ou −25 % sur la carte de la main, une ligne verte ou rouge dans son détail ; la chance de partir affichée est celle qui sera tirée.

**Mesuré** : 40 matchs de robot, 397 arrêts : 210 en zone neutre, 99 dans leur zone, 88 dans la tienne ; 105 cartes jouées dans leur phase, 14 à contre-pied, 179 sans effet. 64 saisons du malin en bêta : 111,2 points (σ 21,0), 86 % en séries, 0 Coupe (la borne de la Coupe était déjà rouge sur main).

**Demandé ensuite par JP, pas fait ici** : *les cartes style début de période, coach, etc, aussi dans la main en bas* ; *cartes seulement dans le bas, lorsque glisse vers le haut jouer* ; *la carte en plein écran avec les mots au toucher long, sélection avec contour toucher court* ; *l'idée est que l'information soit plus facile à lire et comprendre et que le ui et ux soient naturels*.
