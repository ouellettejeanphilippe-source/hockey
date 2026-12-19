# 19 déc. 2026 — Le Rogue : les badges d'un joueur monté ne se recalculent plus (4.84.0)

JP (18 déc.) : *continue, arrête pas*. Le lot 11 de l'amélioration continue, côté Rogue : une lenteur mesurée, aucune règle touchée.

**Mesuré.** Une run entière du robot malin (graine 7), profilée : 84 % du temps est dans les matchs (ton match, les quarante
matchs de ta chance, la soirée de la ligue), et `badgesCalcules` (js/sim.js) en prenait 15 % à lui seul. `badgesDe` ne
gardait les badges que d'un joueur que rien ne monte ; dès qu'une carte, l'entraînement, le mentor de son trio ou un
galon le montait, ils se recalculaient à chaque lecture (la chimie d'une ligne les lit à chaque plage).

**Fait.** `badgesDe` garde les badges avec la signature de ce qui les monte (`_carte.rar`, `_palier`, `_palierTrio`,
`_galon`) ; ils se refont quand elle change. Un joueur muté (`_mutProfils`) se recalcule comme avant.

**Avant → après** (trois passes chacune, même machine, même graine) : la run 10,5 à 12,6 s → 7,9 à 8,7 s ; un soir
médian 61 à 68 ms → 52 à 55 ms ; le pire soir 1,1 s → 0,5 s. Sur un téléphone, quatre à six fois plus lent, c'est le
délai entre « Au match » et le match.

**Prouvé.** `BASE=HEAD node scripts/check_pareil.mjs` : à graine égale, les mêmes points, le même rang, le même pointage à
chaque match, le même banc, 12 vérifications vertes. `tout.mjs` 43 verts, `check_mort`, `check_pouvoirs` 19, `essai_run` 39.

**Reste, vu au profil** : `classerLesClubs` à la création de la run (1,2 s ici, une fois) ; le ramasse-miettes (15 %).
