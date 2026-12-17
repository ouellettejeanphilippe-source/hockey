# 17 déc. 2026 · Les séries à dix étapes : la Coupe redevient gagnable

JP, le 17 déc., sur deux cartes : « Oui, adoucir les séries », puis « 10 étapes d'édition ».

## Le constat

La borne fixée par JP : le robot bâtisseur gagne la Coupe 4 à 12 fois sur 64. Mesuré sur main, 256 saisons (`ROBOTS=malin GRAINES=256 FILS=3 GRAINE0=4000 node scripts/mesure_run.mjs`) : 108,8 points, 82 % en séries, 6 Coupes sur 256, soit 1,5 sur 64. Sorties : 111 à la 1re ronde, 48 à la 2e, 32 à la 3e, 12 en finale, sur 209 entrées. En bêta (64 saisons), aucune Coupe.

## Ce qui change

`RUN.ETAPES` (js/run.js) : la dernière case, les étapes d'édition des adversaires en séries, passe de 12 à 10. Rien d'autre.

## Mesuré (128 saisons, mêmes graines de départ)

| étapes en séries | Coupes sur 64 | sorties à la 1re ronde |
|---|---|---|
| 12 (256 saisons) | 1,5 | 53 % |
| 10 | 6 | 30 % |
| 8 | 9 | 20 % |

La saison ne bouge pas (108,6 points, 80 % en séries) : le réglage ne touche que les séries.

## Où reprendre

- « Dur, mais ça explose » reste sous sa cible (9 % des runs, 15 à 35 % visés) : à poser à JP.
- La bêta n'a pas été remesurée à 10 étapes.
